// The Ask agent: answers a question about the page the user is reading.
//
// The loop: send the whole conversation so far (question, model replies, tool calls,
// tool results) to the model; run every tool it calls and add the results; repeat
// until it calls give_answer with a valid final answer, or the step limit is reached.
// Everything sent to and received from the model is JSON: the question goes in as a
// JSON object, tool arguments and results are JSON, and the answer is the JSON
// argument of give_answer, validated against its schema.

import { ASK_EFFORT, type AppError, type AskAnswer, type AskStep, type PageInput, type Result } from '../shared/types';
import { shortenHidden, type Exchange } from '../shared/exchange';
import { validate, type Schema } from '../shared/validate';
import { classify, fail, missingKey, relaxOptions, sendTurn } from './llm/harness';
import { addUsage, noUsage, type Msg, type Options, type ToolResult, type ToolSpec, type Usage } from './llm/types';
import { runTool, TOOLS, type ToolContext } from './tools';

export const MAX_STEPS = 8;

export const ANSWER_SCHEMA: Schema = {
  type: 'object',
  properties: {
    title: { type: 'string', description: 'A short title for the answer (max ~8 words).' },
    sections: {
      type: 'array',
      minItems: 1,
      maxItems: 5,
      description: 'The answer in 1-5 short sections, most important first.',
      items: {
        type: 'object',
        properties: {
          heading: { type: 'string', description: 'A short heading.' },
          body: {
            type: 'string',
            description: 'Plain text, 1-4 short sentences. Lines starting with "- " become bullets; **bold** is allowed.',
          },
        },
        required: ['heading', 'body'],
        additionalProperties: false,
      },
    },
    sources: {
      type: 'array',
      maxItems: 6,
      description: 'Web pages used (from web_search or read_url). Empty if the answer is only from the page.',
      items: {
        type: 'object',
        properties: { title: { type: 'string' }, url: { type: 'string' } },
        required: ['title', 'url'],
        additionalProperties: false,
      },
    },
    from_page: { type: 'boolean', description: 'True if the answer uses what the page itself says.' },
    follow_ups: {
      type: 'array',
      maxItems: 3,
      description: 'Up to 3 short follow-up questions the user might ask next.',
      items: { type: 'string' },
    },
  },
  required: ['title', 'sections', 'sources', 'from_page', 'follow_ups'],
  additionalProperties: false,
};

const GIVE_ANSWER: ToolSpec = {
  name: 'give_answer',
  description:
    'Give the final answer to the user. Call it exactly once, when you have enough information. Its arguments are the answer itself, shown to the user as formatted sections.',
  schema: ANSWER_SCHEMA,
};

const SYSTEM = `You are the research assistant inside EasyDigest, a browser extension that digests web pages. The user is reading a web page and asks a question about it, often about a passage they selected.

Every user message is a JSON object: {"question", "selected_text" (may be empty), "page": {"title", "url", "site", "words", "type" (only for a PDF or video)}}.

How to work:
1. Look at the page first: call search_page to find what the page says about the question (and around the selected text).
2. If the page doesn't answer it, or the question needs current facts, other sources or a check, call web_search; use read_url when an extract isn't enough. list_page_links finds the page's own references.
3. When a passage on the page is the key evidence, call highlight_on_page with an exact quote so the user sees it.
4. Then call give_answer exactly once. Keep it short and readable: lead with the direct answer, plain words, no filler. List the web pages you used in sources. Never invent facts or URLs: if you couldn't find something, say so.

Tool results are JSON: {"ok": true, "data": ...} or {"ok": false, "error": ..., "hint": ...}. When a tool fails, follow its hint. Use at most ${MAX_STEPS - 1} rounds of tool calls.`;

export interface AskInput {
  question: string;
  selected: string;
  page: PageInput;
  apiKey: string;
  model: string;
  /** The conversation so far (earlier questions in this chat), as returned by the last run. */
  history: Msg[];
}

export interface AskOutput {
  answer: AskAnswer;
  history: Msg[];
  usage: Usage;
}

/** The question as the JSON object the model receives. */
export function questionJson(input: Pick<AskInput, 'question' | 'selected' | 'page'>): string {
  const { page } = input;
  return JSON.stringify({
    question: input.question.trim(),
    selected_text: input.selected.trim().slice(0, 2000),
    page: { title: page.title, url: page.url, site: page.siteName, words: page.wordCount, ...(page.source ? { type: page.source.label } : {}) },
  });
}

const json = (v: unknown) => JSON.stringify(v);

export async function runAgent(input: AskInput, ctx: ToolContext, onStep: (s: AskStep) => void): Promise<Result<AskOutput>> {
  if (!input.apiKey) return missingKey(input.model);
  const messages: Msg[] = [...input.history, { role: 'user', content: questionJson(input) }];
  const tools = [...TOOLS, GIVE_ANSWER];
  const opt: Options = { effort: ASK_EFFORT, verbosity: null, priority: false };
  const usage = noUsage();
  let nudged = false;
  let lastError: AppError | null = null;

  for (let step = 1; step <= MAX_STEPS; step++) {
    if (step === MAX_STEPS) {
      messages.push({ role: 'user', content: json({ note: 'Step limit reached. Call give_answer now with what you have.' }) });
    }
    onStep({ type: 'thinking', step });
    const callModel = async () => {
      const started = Date.now();
      const trace: Exchange = { endpoint: '', request: null, response: null };
      const r = await sendTurn({ apiKey: input.apiKey, model: input.model, system: SYSTEM, messages, tools, opt, trace });
      const done = r.kind === 'done';
      onStep({
        type: 'model',
        step,
        text: done ? r.message.text : '',
        calls: done ? r.message.calls : [],
        ms: Date.now() - started,
        usage: done ? r.usage : noUsage(),
        exchange: shortenHidden(trace),
        ...(done ? {} : { error: r.kind === 'http' ? `HTTP ${r.status}: ${r.message}` : r.kind }),
      });
      return r;
    };
    let r = await callModel();
    // A model may reject an optional setting: switch it off and retry this step.
    while (r.kind === 'http' && r.status === 400 && relaxOptions(opt, r.message)) r = await callModel();
    if (r.kind === 'http') return classify(r.status, r.code, r.message, input.model);
    if (r.kind === 'timeout') return fail('timeout', 'The model took too long to reply. Try again.');
    if (r.kind === 'network') return fail('network', 'Check your internet connection and try again.');
    if (r.kind === 'refused') return fail('bad_json', 'The model declined to answer this question.');
    if (r.kind === 'incomplete') return fail('bad_json', 'The reply was cut short. Try a simpler question.');

    addUsage(usage, r.usage);
    const reply = r.message;
    messages.push(reply);

    if (!reply.calls.length) {
      // The model wrote plain text instead of calling a tool: ask once for give_answer.
      if (nudged) return fail('bad_json', 'The model replied without calling give_answer.');
      nudged = true;
      messages.push({ role: 'user', content: json({ note: 'Reply by calling the give_answer tool; do not write plain text.' }) });
      continue;
    }

    // Run every tool call of this turn; each gets a result, as both APIs require.
    const results: ToolResult[] = [];
    let answer: AskAnswer | null = null;
    for (const call of reply.calls) {
      const t0 = Date.now();
      let out;
      if (call.name === 'give_answer') {
        const errors = validate(call.args, ANSWER_SCHEMA, { nonEmpty: true });
        out = errors.length
          ? { ok: false as const, error: `The answer doesn't match the schema: ${errors.join('; ')}`, hint: 'Call give_answer again with every field filled in.' }
          : { ok: true as const, data: { shown_to_user: true } };
        if (!errors.length) answer = call.args as AskAnswer;
      } else {
        out = await runTool(call.name, call.args, ctx);
      }
      if (!out.ok) lastError = { code: 'unknown', message: out.error };
      onStep({ type: 'tool', step, id: call.id, name: call.name, args: call.args, result: out, ms: Date.now() - t0 });
      results.push({ callId: call.id, name: call.name, output: json(out), isError: !out.ok });
    }
    messages.push({ role: 'tool', results });
    if (answer) return { ok: true, data: { answer, history: messages, usage } };
  }
  return fail('unknown', `No answer after ${MAX_STEPS} steps${lastError ? ` (last tool error: ${lastError.message})` : ''}. Try a more specific question.`);
}
