// Runs the Ask agent from the command line on a few example questions and saves the
// full LLM logs (every exact request and response, every tool call and result, the answer) to logs/.
//
//   npm run agent                              # all examples, gpt-6-luna and claude-haiku-5-5
//   npm run agent -- --models gpt-6-luna       # one model
//   npm run agent -- --only 2                  # one example
//
// Run npm run server for Exa research. Debate examples use a scratch library in memory.
//
// It uses the extension's own agent loop, tools and harness (src/background/agent.ts).
// Pages are read in Chromium with the extension's own extractor.

import { build } from 'esbuild';
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import { runAgent } from '../src/background/agent';
import { localDebateLibrary } from '../src/background/debateLibrary';
import { researchClient } from '../src/background/mcp';
import { cachedResearch } from '../src/background/research';
import type { Msg } from '../src/background/llm/types';
import { debateAfter } from '../src/ui/chat';
import { debatePrompt } from '../src/ui/debatePrompt';
import { readRequest, readResponse, type Entry } from '../src/shared/exchange';
import { isClaude, type AskStep, type ChatKind, type DebateRef, type PageInput, type PageLink } from '../src/shared/types';

interface Example {
  /** The tab it is asked in. */
  tab: ChatKind;
  url: string;
  selected: string;
  question: string;
  /** What the user answers when a change needs approval. */
  approve?: boolean;
  /** Use the read-only token. */
  readOnly?: boolean;
}

const EXAMPLES: Example[] = [
  {
    tab: 'ask',
    url: 'https://en.wikipedia.org/wiki/Sourdough',
    selected: 'lactic acid bacteria',
    question: 'What is the usual ratio of these bacteria to yeast in a starter, and is there recent research on it?',
  },
  {
    tab: 'ask',
    url: 'https://paulgraham.com/greatwork.html',
    selected: '',
    question: 'What does the essay say about curiosity? Quote the key line.',
  },
  {
    tab: 'ask',
    url: 'https://www.anthropic.com/engineering/building-effective-agents',
    selected: '',
    question: 'Which links on this page are about tools or tool use? Read one and summarize what it adds.',
  },
  {
    tab: 'ask',
    url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching',
    selected: 'stale-while-revalidate',
    question: 'Is this supported in all major browsers today?',
  },
  {
    // What a click on a suggested question sends: web research, the local library and the Debate viewer (create).
    tab: 'debate',
    url: 'https://paulgraham.com/foundermode.html',
    selected: '',
    question: debatePrompt('Should founders stay hands-on as their company grows?', 3),
    approve: true,
  },
  {
    // Read and update the debate that is open.
    tab: 'debate',
    url: 'https://paulgraham.com/foundermode.html',
    selected: '',
    question: 'Add one more source to this debate, from someone who studies management.',
    approve: true,
  },
  {
    // Delete, declined by the user.
    tab: 'debate',
    url: 'https://paulgraham.com/foundermode.html',
    selected: '',
    question: 'Delete this debate from my library.',
    approve: false,
  },
  {
    // The server refuses a read-only caller.
    tab: 'debate',
    url: 'https://paulgraham.com/foundermode.html',
    selected: '',
    question: 'Delete this debate from my library.',
    readOnly: true,
  },
];

/** USD per 1M tokens (Dec 2026). Exa: $7 per 1k searches with text, $1 per 1k pages read. */
const PRICES: Record<string, { input: number; cached: number; output: number }> = {
  'gpt-6-luna': { input: 0.1, cached: 0.01, output: 0.5 },
  'claude-haiku-5-5': { input: 0.1, cached: 0.01, output: 0.5 },
};

const arg = (name: string) => {
  const i = process.argv.indexOf(name);
  return i > 0 ? process.argv[i + 1] : undefined;
};
const MODELS = (arg('--models') ?? 'gpt-6-luna,claude-haiku-5-5').split(',');
const ONLY = arg('--only') ? [Number(arg('--only'))] : EXAMPLES.map((_, i) => i + 1);

function envKey(name: string): string {
  if (process.env[name]) return process.env[name]!;
  const env = fs.existsSync('.env') ? fs.readFileSync('.env', 'utf8') : '';
  return env.match(new RegExp(`^${name}=(.*)$`, 'm'))?.[1].trim() ?? '';
}

async function readPages(urls: string[]): Promise<Map<string, { page: PageInput; links: PageLink[] }>> {
  const bundle = await build({
    entryPoints: ['src/content/extract.ts'],
    bundle: true,
    write: false,
    format: 'iife',
    globalName: 'EasyDigestExtract',
    logLevel: 'warning',
  });
  const browser = await chromium.launch();
  const context = await browser.newContext({ bypassCSP: true });
  const out = new Map();
  for (const url of urls) {
    const tab = await context.newPage();
    await tab.goto(url, { waitUntil: 'domcontentloaded', timeout: 60_000 });
    await tab.addScriptTag({ content: bundle.outputFiles[0].text });
    out.set(
      url,
      await tab.evaluate(() => {
        const x = (window as any).EasyDigestExtract;
        return { page: x.extractPage(document), links: x.extractLinks(document) };
      }),
    );
    await tab.close();
  }
  await browser.close();
  return out;
}

/** The conversation without each provider's opaque copy (encrypted reasoning, signatures). */
const readable = (history: Msg[]) => history.map((m) => (m.role === 'assistant' ? { role: m.role, text: m.text, calls: m.calls } : m));

const short = (v: unknown, n = 160) => {
  const s = typeof v === 'string' ? v : JSON.stringify(v);
  return s.length > n ? s.slice(0, n) + '…' : s;
};

/** A collapsible block with messages as JSON. */
const details = (title: string, entries: Entry[]) =>
  ['', `<details><summary>${title}</summary>`, '', '```json', ...entries.map((e) => short(JSON.stringify({ type: e.kind, name: e.name, content: e.body }, null, 2), 1500)), '```', '', '</details>', ''].join('\n');

function markdown(model: string, ex: Example, steps: AskStep[], answer: any, error: string | null, ms: number, cost: number): string {
  const lines = [
    `# ${model} · ${new URL(ex.url).hostname}`,
    '',
    `- Tab: ${ex.tab === 'ask' ? 'Ask' : 'Debate'}`,
    `- Page: ${ex.url}`,
    `- Selected text: ${ex.selected ? `"${ex.selected}"` : '(none)'}`,
    `- Question: ${ex.question}`,
    `- Time: ${(ms / 1000).toFixed(1)} s · model cost: $${cost.toFixed(4)}`,
    `- Tools used: ${[...new Set(steps.filter((s) => s.type === 'tool').map((s) => (s as any).name))].join(', ')}`,
    '',
    '## Reasoning chain',
    '',
    'The first request carries the system prompt, the tools and the question. Later ones send only what is new: the provider',
    'keeps the conversation (OpenAI `previous_response_id`, Anthropic message threads) and the model reads all of it.',
    'The `.json` file next to this one has every request and response in full (`steps[].exchange`).',
  ];
  for (const s of steps) {
    if (s.type === 'model') {
      lines.push('', `**Step ${s.step} · model** (${(s.ms / 1000).toFixed(1)} s)${s.error ? `: failed, ${s.error}` : ''}`);
      const req = readRequest(s.exchange.request ?? {});
      const sent = [req.system && 'system prompt', req.tools.length && `${req.tools.length} tools`, `${req.count} message(s)`].filter(Boolean).join(' + ');
      const kept = req.continues ? ` · continues from ${req.continues.slice(0, 12)}…` : '';
      lines.push(details(`Request: ${sent}${kept} · ${s.usage.input} tokens read`, req.entries));
      lines.push(details(`Response · ${s.usage.output} tokens out`, readResponse(s.exchange.response)));
    } else if (s.type === 'approval') {
      lines.push(`- **Waits for approval:** \`${s.name}\``);
    } else if (s.type === 'tool') {
      const by = s.via === 'mcp' ? 'MCP server' : 'extension';
      lines.push(`- \`${s.name}\` (${by}${s.approved === undefined ? '' : s.approved ? ', approved by the user' : ', declined by the user'}) ${short(s.args, 200)}`);
      lines.push(`  → ${s.result.ok ? 'ok' : 'error'}: ${short(s.result.ok ? s.result.data : { error: s.result.error, hint: s.result.hint }, 300)}`);
    }
  }
  lines.push('', '## Answer', '');
  if (error) lines.push(`Error: ${error}`);
  else {
    lines.push(`### ${answer.title}`, '');
    for (const sec of answer.sections) lines.push(`**${sec.heading}**`, '', sec.body, '');
    if (answer.sources.length) lines.push('Sources:', ...answer.sources.map((x: any) => `- [${x.title}](${x.url})`), '');
    if (answer.follow_ups.length) lines.push('Follow-ups:', ...answer.follow_ups.map((f: string) => `- ${f}`), '');
  }
  return lines.join('\n') + '\n';
}

async function main() {
  const examples = ONLY.map((n) => ({ n, ex: EXAMPLES[n - 1] }));
  console.log(`Reading ${examples.length} page(s)…`);
  const pages = await readPages([...new Set(examples.map((e) => e.ex.url))]);
  fs.mkdirSync('logs', { recursive: true });
  const tokens = JSON.parse(fs.readFileSync('server/data/tokens.json', 'utf8'));

  // Reuse the Chrome library implementation without touching any saved user debates.
  const library: Record<string, unknown> = {};
  Object.assign(globalThis, { chrome: { storage: { local: {
    async get(key: string) { return { [key]: structuredClone(library[key]) }; },
    async set(values: Record<string, unknown>) { Object.assign(library, structuredClone(values)); },
  } } } });

  for (const model of MODELS) {
    /** The debate that is open, as in the Debate tab. */
    let debate: DebateRef | undefined;
    const apiKey = envKey(isClaude(model) ? 'ANTHROPIC_API_KEY' : 'OPENAI_API_KEY');
    const research = cachedResearch(researchClient(tokens.read));
    for (const { n, ex } of examples) {
      const { page, links } = pages.get(ex.url)!;
      const ctx = {
        page,
        links,
        library: ex.tab === 'debate' ? localDebateLibrary(ex.readOnly ? 'read' : 'full', research.readSource, model) : undefined,
        webResearch: research.client,
        useProviderThread: true,
        askFirst: !ex.readOnly,
        approve: async () => ex.approve === true,
      };
      const steps: AskStep[] = [];
      console.log(`\n[${model}] example ${n}: ${ex.question}`);
      const t0 = Date.now();
      const r = await runAgent({ kind: ex.tab, debate: ex.tab === 'debate' ? debate : undefined, question: ex.question, selected: ex.selected, page, apiKey, model, history: [] }, ctx, (s) => {
        if (s.type === 'thinking') return;
        steps.push(s);
        debate = debateAfter(steps, debate);
        if (s.type === 'tool') console.log(`  ${s.result.ok ? '✓' : '✗'} ${s.name} ${short(s.args, 100)}`);
      });
      const ms = Date.now() - t0;
      const usage = r.ok ? r.data.usage : { input: 0, cached: 0, output: 0 };
      const p = PRICES[model];
      const cost = p ? ((usage.input - usage.cached + 0.25 * usage.written) * p.input + usage.cached * p.cached + usage.output * p.output) / 1e6 : NaN;
      console.log(r.ok ? `  → "${r.data.answer.title}" in ${(ms / 1000).toFixed(1)} s, $${cost.toFixed(4)}` : `  → error: ${r.error.message}`);

      const base = `logs/example-${n}-${model}`;
      const log = {
        model,
        example: ex,
        page: { title: page.title, url: page.url, words: page.wordCount, links: links.length },
        ms,
        usage,
        cost_usd: cost,
        steps,
        answer: r.ok ? r.data.answer : null,
        error: r.ok ? null : r.error,
        conversation: r.ok ? readable(r.data.history) : null,
      };
      fs.writeFileSync(`${base}.json`, JSON.stringify(log, null, 2) + '\n');
      fs.writeFileSync(`${base}.md`, markdown(model, ex, steps, log.answer, r.ok ? null : r.error.message, ms, cost));
    }
  }
}

await main();
