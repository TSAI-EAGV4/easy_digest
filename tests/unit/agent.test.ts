import { afterEach, describe, expect, it, vi } from 'vitest';
import { runAgent, type AgentContext } from '../../src/background/agent';
import type { Msg } from '../../src/background/llm/types';
import { runTool, searchPage } from '../../src/background/tools';
import type { PageInput } from '../../src/shared/types';

const page: PageInput = {
  url: 'https://example.com/sourdough',
  title: 'Sourdough',
  siteName: 'example.com',
  text: '## Starter\nA starter is a culture of lactic acid bacteria and wild yeast in flour and water.\n\n## Baking\nBake the loaf in a hot oven until the crust is deep brown.',
  wordCount: 30,
  coveragePct: 100,
};

const ctx = (over: Partial<AgentContext> = {}): AgentContext => ({
  page,
  links: [
    { text: 'Lactic acid bacteria', url: 'https://en.wikipedia.org/wiki/Lactic_acid_bacteria' },
    { text: 'Home', url: 'https://example.com/' },
  ],
  useProviderThread: true,
  ...over,
});

const answer = {
  title: 'Bacteria and yeast',
  sections: [{ heading: 'Answer', body: 'A starter holds both.' }],
  sources: [],
  from_page: true,
  follow_ups: ['What does it eat?', 'Why is it sour?', 'How long does it live?'],
};

describe('tools', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('search_page returns the best-matching passages as written', () => {
    const m = searchPage(page.text, 'lactic acid bacteria', 3);
    expect(m[0].passage).toContain('A starter is a culture of lactic acid bacteria');
    expect(m.some((x) => x.passage.includes('oven'))).toBe(false);
  });

  it('search_page gives the text under a matching heading', () => {
    const [m] = searchPage(page.text, 'Baking', 1);
    expect(m.passage).toBe('Baking');
    expect(m.followed_by).toContain('hot oven');
    expect(searchPage(page.text, 'crust', 1)[0].passage).toContain('hot oven');
  });

  it('every failure says what went wrong and how to fix the call', async () => {
    const cases: Array<[string, unknown]> = [
      ['search_page', { query: 'chocolate', max_results: 3 }],
      ['list_page_links', { filter: 'zzz' }],
      ['no_such_tool', {}],
    ];
    for (const [name, args] of cases) {
      const r = await runTool(name, args, ctx());
      expect(r.ok, name).toBe(false);
      if (!r.ok) {
        expect(r.error.length, name).toBeGreaterThan(5);
        expect(r.hint.length, name).toBeGreaterThan(5);
      }
    }
  });

  it('list_page_links filters by text or URL', async () => {
    const r = await runTool('list_page_links', { filter: 'bacteria' }, ctx());
    expect(r).toEqual({ ok: true, data: { total: 1, links: [ctx().links[0]] } });
  });


});

/** A fake streamed Responses API reply whose output is the given items. */
function openaiReply(output: unknown[], id?: string) {
  const ev = { type: 'response.completed', response: { id, output, usage: { input_tokens: 50, output_tokens: 5 } } };
  return new Response(`data: ${JSON.stringify(ev)}\n\n`, { status: 200 });
}
const call = (id: string, name: string, args: unknown) => ({ type: 'function_call', call_id: id, name, arguments: JSON.stringify(args) });

describe('agent loop (OpenAI)', () => {
  afterEach(() => vi.unstubAllGlobals());

  const lostReply = () => Response.json({ error: { code: 'previous_response_not_found', message: 'Previous response not found.' } }, { status: 400 });

  it('uses local conversation history without requesting provider storage', async () => {
    const fetch = vi.fn(async (_url: string, _init: RequestInit) => openaiReply([call('final', 'give_answer', answer)], 'latest'));
    vi.stubGlobal('fetch', fetch);
    await runAgent({ kind: 'ask', question: 'Test question', selected: '', page, apiKey: 'k', model: 'gpt-test', history: [] },
      ctx({ useProviderThread: undefined }), () => {});
    const body = JSON.parse(String(fetch.mock.calls[0][1].body));
    expect(body.store).toBe(false);
    expect(body).not.toHaveProperty('previous_response_id');
  });

  it('sends only what is new, and everything again when OpenAI lost the conversation', async () => {
    const bodies: any[] = [];
    const replies = [
      () => openaiReply([call('c1', 'search_page', { query: 'bacteria', max_results: 3 })], 'r1'),
      lostReply,
      () => openaiReply([call('c2', 'search_page', { query: 'yeast', max_results: 3 })], 'r2'),
      () => openaiReply([call('c3', 'give_answer', answer)], 'r3'),
    ];
    vi.stubGlobal('fetch', vi.fn(async (_u: string, init: any) => (bodies.push(JSON.parse(init.body)), replies.shift()!())));
    const steps: any[] = [];
    const onModelUsage = vi.fn();
    const r = await runAgent({ kind: 'ask', question: 'q', selected: '', page, apiKey: 'k', model: 'gpt-test', history: [] }, ctx({ onModelUsage }), (s) => steps.push(s));
    expect(r.ok).toBe(true);
    const usage = { input: 50, cached: 0, written: 0, output: 5 };
    expect(onModelUsage.mock.calls).toEqual([[usage], [undefined], [usage], [usage]]);
    expect(bodies.map((b) => b.previous_response_id)).toEqual([undefined, 'r1', undefined, 'r2']);
    expect(bodies.map((b) => b.input.map((i: any) => i.role ?? i.type))).toEqual([
      ['developer', 'user'],
      ['function_call_output'],
      ['developer', 'user', 'function_call', 'function_call_output'],
      ['function_call_output'],
    ]);
    // OpenAI doesn't keep the tools, so they go with every request.
    expect(bodies.every((b) => b.store && b.tools.length === 4)).toBe(true);
    expect(steps.filter((s) => s.type === 'model').map((s) => !!s.error)).toEqual([false, true, false, false]);
  });

  it('stops asking OpenAI to keep the conversation if it never does', async () => {
    const bodies: any[] = [];
    vi.stubGlobal('fetch', vi.fn(async (_u: string, init: any) => {
      const b = JSON.parse(init.body);
      bodies.push(b);
      if (b.previous_response_id) return lostReply();
      return openaiReply([bodies.length > 6 ? call('z', 'give_answer', answer) : call(`c${bodies.length}`, 'search_page', { query: 'yeast', max_results: 1 })], `r${bodies.length}`);
    }));
    const r = await runAgent({ kind: 'ask', question: 'q', selected: '', page, apiKey: 'k', model: 'gpt-test', history: [] }, ctx(), () => {});
    expect(r.ok).toBe(true);
    expect(bodies.map((b) => !!b.previous_response_id)).toEqual([false, true, false, true, false, false, false]);
    expect(bodies.at(-1).store).toBe(false);
  });

  it('sends the full history when a reply has no id, runs tools, and retries an invalid answer', async () => {
    const bodies: any[] = [];
    const replies = [
      [{ type: 'reasoning', id: 'rs_1', encrypted_content: 'xyz' }, call('c1', 'search_page', { query: 'bacteria', max_results: 3 })],
      [call('c2', 'give_answer', { ...answer, sources: undefined })], // invalid: no sources
      [call('c3', 'give_answer', answer)],
    ];
    vi.stubGlobal('fetch', vi.fn(async (_u: string, init: any) => (bodies.push(JSON.parse(init.body)), openaiReply(replies.shift()!))));
    const steps: any[] = [];
    const r = await runAgent({ kind: 'ask', question: 'What is in a starter?', selected: 'starter', page, apiKey: 'k', model: 'gpt-test', history: [] }, ctx(), (s) => steps.push(s));

    expect(r.ok && r.data.answer.title).toBe('Bacteria and yeast');
    expect(bodies).toHaveLength(3);
    // The question goes in as JSON.
    const q = JSON.parse(bodies[0].input[1].content);
    expect(q).toMatchObject({ question: 'What is in a starter?', selected_text: 'starter', page: { title: 'Sourdough' } });
    expect(bodies[0].reasoning).toEqual({ effort: 'medium' });
    expect(bodies[0].tools.map((t: any) => t.name)).toEqual(['read_page', 'search_page', 'list_page_links', 'give_answer']);
    // Turn 2 carries everything so far: the reasoning item replayed, the call and its JSON result.
    const t2 = bodies[1].input;
    expect(t2.find((i: any) => i.type === 'reasoning')).toMatchObject({ encrypted_content: 'xyz' });
    const out = t2.find((i: any) => i.type === 'function_call_output');
    expect(out.call_id).toBe('c1');
    expect(JSON.parse(out.output).data.matches[0].passage).toContain('lactic acid bacteria');
    // The invalid answer comes back as an error with the schema problem and a hint.
    const err = JSON.parse(bodies[2].input.at(-1).output);
    expect(err).toMatchObject({ ok: false });
    expect(err.error).toContain('sources');
    // Steps for the UI: model turns and tool results, in order.
    expect(steps.filter((s) => s.type === 'tool').map((s) => s.name)).toEqual(['search_page', 'give_answer', 'give_answer']);
    // The returned history ends with the accepted give_answer result, ready for a follow-up.
    expect(r.ok && r.data.history.at(-1)).toMatchObject({ role: 'tool' });
  });

  it('sends an answer with fewer than 3 follow-ups back to the model', async () => {
    const bodies: any[] = [];
    const replies = [[call('c1', 'give_answer', { ...answer, follow_ups: ['Only one?'] })], [call('c2', 'give_answer', answer)]];
    vi.stubGlobal('fetch', vi.fn(async (_u: string, init: any) => (bodies.push(JSON.parse(init.body)), openaiReply(replies.shift()!))));
    const r = await runAgent({ kind: 'ask', question: 'q', selected: '', page, apiKey: 'k', model: 'gpt-test', history: [] }, ctx(), () => {});
    expect(r.ok && r.data.answer.follow_ups).toHaveLength(3);
    expect(bodies[1].input.at(-1).output).toContain('follow_ups: needs at least 3');
  });

  it('nudges once when the model answers in plain text', async () => {
    const replies = [[{ type: 'message', content: [{ type: 'output_text', text: 'It has yeast.' }] }], [call('c1', 'give_answer', answer)]];
    const bodies: any[] = [];
    vi.stubGlobal('fetch', vi.fn(async (_u: string, init: any) => (bodies.push(JSON.parse(init.body)), openaiReply(replies.shift()!))));
    const r = await runAgent({ kind: 'ask', question: 'q', selected: '', page, apiKey: 'k', model: 'gpt-test', history: [] }, ctx(), () => {});
    expect(r.ok).toBe(true);
    expect(bodies[1].input.at(-1).content).toContain('give_answer');
  });

  it('stops with a clear error after the step limit', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => openaiReply([call(`c${Math.random()}`, 'search_page', { query: 'nothing here', max_results: 2 })])));
    const r = await runAgent({ kind: 'ask', question: 'q', selected: '', page, apiKey: 'k', model: 'gpt-test', history: [] }, ctx(), () => {});
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.message).toMatch(/No answer after 12 steps.*No passage/);
  });
});

/** A fake streamed Messages API reply with one tool_use block. */
function claudeToolUse(id: string, name: string, input: unknown) {
  const events: Array<[string, unknown]> = [
    ['message_start', { type: 'message_start', message: { id: `msg_${id}`, type: 'message', role: 'assistant', model: 'claude-haiku-5-5', content: [], stop_reason: null, usage: { input_tokens: 80, output_tokens: 1 } } }],
    ['content_block_start', { type: 'content_block_start', index: 0, content_block: { type: 'tool_use', id, name, input: {} } }],
    ['content_block_delta', { type: 'content_block_delta', index: 0, delta: { type: 'input_json_delta', partial_json: JSON.stringify(input) } }],
    ['content_block_stop', { type: 'content_block_stop', index: 0 }],
    ['message_delta', { type: 'message_delta', delta: { stop_reason: 'tool_use' }, usage: { output_tokens: 20 } }],
    ['message_stop', { type: 'message_stop' }],
  ];
  const body = events.map(([e, d]) => `event: ${e}\ndata: ${JSON.stringify(d)}\n\n`).join('');
  return new Response(body, { status: 200, headers: { 'content-type': 'text/event-stream' } });
}

describe('agent loop (Claude)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('sends a request again when the API does not start to reply', async () => {
    vi.useFakeTimers();
    try {
      for (const model of ['claude-haiku-5-5', 'gpt-6-luna']) {
        let calls = 0;
        const hang = (init: any) => new Promise((_, no) => init.signal.addEventListener('abort', () => no(new DOMException('aborted', 'AbortError'))));
        vi.stubGlobal('fetch', vi.fn((_u: any, init: any) => (++calls === 1 ? hang(init) : Promise.resolve(Response.json({ error: { message: 'second' } }, { status: 401 })))));
        const run = runAgent({ kind: 'ask', question: 'q', selected: '', page, apiKey: 'k', model, history: [] }, ctx(), () => {});
        await vi.advanceTimersByTimeAsync(26_000);
        const r = await run;
        expect(calls).toBe(2);
        expect(!r.ok && r.error.code).toBe('bad_key');
      }
    } finally {
      vi.useRealTimers();
    }
  });

  it('continues a message thread with only what is new, and starts a new one when it expired', async () => {
    const bodies: any[] = [];
    const urls: string[] = [];
    const expired = () => Response.json({ type: 'error', error: { type: 'not_found_error', message: 'No thread state was found.', details: { error_code: 'thread_not_found' } } }, { status: 404 });
    const replies = [() => claudeToolUse('tu_1', 'list_page_links', { filter: '' }), () => claudeToolUse('tu_2', 'list_page_links', { filter: 'home' }), expired, () => claudeToolUse('tu_3', 'give_answer', answer)];
    vi.stubGlobal('fetch', vi.fn(async (u: any, init: any) => (urls.push(String(u)), bodies.push(JSON.parse(init.body)), replies.shift()!())));
    const r = await runAgent({ kind: 'ask', question: 'links?', selected: '', page, apiKey: 'sk-ant', model: 'claude-haiku-5-5', history: [] }, ctx(), () => {});
    expect(r.ok).toBe(true);
    expect(bodies.map((b) => b.thread)).toEqual([{ type: 'create' }, { type: 'continue', previous_message_id: 'msg_tu_1' }, { type: 'continue', previous_message_id: 'msg_tu_2' }, { type: 'create' }]);
    expect(bodies.map((b) => b.messages.length)).toEqual([1, 1, 1, 5]);
    // The thread keeps the system prompt and tools; sending them again is an error.
    expect(bodies.map((b) => 'system' in b && 'tools' in b)).toEqual([true, false, false, true]);
    expect(bodies[1]).not.toHaveProperty('tools');
    expect(bodies[1].output_config).toEqual(bodies[0].output_config);
    // Cached: system prompt + tools, and the conversation so far (the same setting on every request).
    expect(bodies[0].system[0].cache_control).toEqual({ type: 'ephemeral' });
    expect(bodies.every((b) => b.cache_control.type === 'ephemeral')).toBe(true);
  });

  it('a new reasoning level starts a new thread instead of a request that would fail', async () => {
    const bodies: any[] = [];
    const replies = [claudeToolUse('tu_1', 'give_answer', answer), claudeToolUse('tu_2', 'give_answer', answer)];
    vi.stubGlobal('fetch', vi.fn(async (_u: any, init: any) => (bodies.push(JSON.parse(init.body)), replies.shift()!)));
    const input = { kind: 'ask' as const, question: 'q', selected: '', page, apiKey: 'sk-ant', model: 'claude-haiku-5-5' };
    const first = await runAgent({ ...input, history: [] }, ctx(), () => {});
    await runAgent({ ...input, effort: 'high', history: first.ok ? first.data.history : [] }, ctx(), () => {});
    expect(bodies[1].thread).toEqual({ type: 'create' });
    expect(bodies[1].output_config).toEqual({ effort: 'high' });
    expect(bodies[1].messages.length).toBeGreaterThan(2);
  });

  it('uses tool_use / tool_result blocks with the same loop', async () => {
    const bodies: any[] = [];
    const replies = [claudeToolUse('tu_1', 'list_page_links', { filter: '' }), claudeToolUse('tu_2', 'give_answer', answer)];
    vi.stubGlobal('fetch', vi.fn(async (_u: any, init: any) => (bodies.push(JSON.parse(init.body)), replies.shift()!)));
    const r = await runAgent({ kind: 'ask', question: 'links?', selected: '', page, apiKey: 'sk-ant', model: 'claude-haiku-5-5', history: [] }, ctx(), () => {});
    expect(r.ok && r.data.answer.title).toBe('Bacteria and yeast');
    expect(bodies[0].tools.find((t: any) => t.name === 'search_page').input_schema.required).toEqual(['query', 'max_results']);
    expect(bodies[0].output_config).toEqual({ effort: 'medium' });
    const [results] = bodies[1].messages;
    expect(results.content[0]).toMatchObject({ type: 'tool_result', tool_use_id: 'tu_1', is_error: false });
    expect(JSON.parse(results.content[0].content).data.total).toBe(2);
  });
});

describe('follow-up context', () => {
  afterEach(() => vi.unstubAllGlobals());

  function savedTurn(index: number, question: string, evidence: string): Msg[] {
    const lookup = { id: `research_${index}`, name: 'search_page', args: { query: 'starter' } };
    const final = {
      id: `answer_${index}`, name: 'give_answer', args: {
        ...answer,
        sections: [{ heading: 'Evidence', body: question }],
        sources: [{ title: 'Starter notes', url: 'https://example.com/notes' }],
      },
    };
    return [
      { role: 'user', content: JSON.stringify({ question, selected_text: 'fermented dough' }) },
      { role: 'assistant', text: '', calls: [lookup] },
      { role: 'tool', results: [{ callId: lookup.id, name: lookup.name, output: evidence, isError: false }] },
      { role: 'assistant', text: '', calls: [final] },
      { role: 'tool', results: [{ callId: final.id, name: final.name, output: '{"ok":true}', isError: false }] },
    ];
  }

  it.each(['gpt-6-luna', 'claude-haiku-5-5'])('sends less saved history with complete tool pairs on %s', async (model) => {
    const longEvidence = JSON.stringify({ ok: true, data: { text: 'OLD-WEB-PAYLOAD '.repeat(3_000) } });
    const history = [
      ...savedTurn(0, 'How does hydration change starter feeding?', longEvidence),
      ...Array.from({ length: 6 }, (_, i) => savedTurn(i + 1, `Baking question ${i + 1}`, '{"ok":true}')).flat(),
    ];
    const openai = model.startsWith('gpt');
    const fetch = vi.fn(async (_url: string, _init: RequestInit) =>
      openai ? openaiReply([call('final', 'give_answer', answer)]) : claudeToolUse('final', 'give_answer', answer));
    vi.stubGlobal('fetch', fetch);
    const question = 'What did we say about hydration?';
    const result = await runAgent({ kind: 'ask', question, selected: 'starter', page, model, apiKey: 'key', history }, ctx({ useProviderThread: false }), () => {});
    expect(result.ok && result.data.history.slice(0, history.length)).toEqual(history);
    expect(fetch).toHaveBeenCalledTimes(1);
    const body = JSON.parse(String(fetch.mock.calls[0][1].body));
    const sent = openai ? body.input : body.messages;
    expect(JSON.parse(sent.at(-1).content)).toMatchObject({
      question,
      selected_text: 'starter',
      prior_turns: expect.arrayContaining([expect.objectContaining({
        question: 'How does hydration change starter feeding?',
        answer_excerpts: ['Evidence: How does hydration change starter feeding?'],
        sources: [{ title: 'Starter notes', url: 'https://example.com/notes' }],
      })]),
    });
    const blocks = openai ? sent : sent.flatMap((message: any) => Array.isArray(message.content) ? message.content : []);
    const use = blocks.filter((item: any) => item.type === (openai ? 'function_call' : 'tool_use'));
    const out = blocks.filter((item: any) => item.type === (openai ? 'function_call_output' : 'tool_result'));
    expect(use.map((item: any) => item.call_id ?? item.id)).toEqual([
      'research_4', 'answer_4', 'research_5', 'answer_5', 'research_6', 'answer_6',
    ]);
    expect(out.map((item: any) => item.call_id ?? item.tool_use_id)).toEqual(use.map((item: any) => item.call_id ?? item.id));
    expect(JSON.stringify(sent)).not.toContain('OLD-WEB-PAYLOAD');
    expect(JSON.stringify(sent).length).toBeLessThan(JSON.stringify(history).length / 4);
  });

  it('keeps the attached debate and current evidence across research steps', async () => {
    const history = savedTurn(1, 'Does this compare the sources?', 'older tool result '.repeat(2_000));
    const replies = [
      openaiReply([call('active', 'search_page', { query: 'bacteria', max_results: 2 })]),
      openaiReply([call('final', 'give_answer', answer)]),
    ];
    const fetch = vi.fn(async (_url: string, _init: RequestInit) => replies.shift()!);
    vi.stubGlobal('fetch', fetch);
    const debateContext = {
      id: 'debate', question: 'Is a starter more than yeast?', page_title: page.title, page_url: page.url,
      updated: '2026-07-01', page_side: 'yes', page_position: 'It is a culture.',
      arguments: [{ number: 1, text: 'A starter contains bacteria.' }],
      sources: [{ name: 'Researcher', title: 'Starter study', url: 'https://example.com/study', side: 'yes', position: 'Both microbes matter.',
        replies: [{ argument: 1, stance: 'agrees', reason: 'Samples support it.', quote: 'The samples contained both bacteria and yeast.' }] }],
      common_ground: 'Yeast is in the starter.', still_disputed: 'Which microbes dominate?', left_out: '',
    };
    const result = await runAgent({ kind: 'debate', question: 'Explain the evidence again', selected: '', page, model: 'gpt-6-luna', apiKey: 'key', history }, ctx({ useProviderThread: false, debateContext }), () => {});
    expect(result.ok && result.data.history.slice(0, history.length)).toEqual(history);
    expect(fetch).toHaveBeenCalledTimes(2);
    const bodies = fetch.mock.calls.map(([, init]) => JSON.parse(String(init.body)));
    const current = JSON.parse(bodies[0].input[1].content);
    expect(current).toMatchObject({ question: 'Explain the evidence again', debate: { sources: debateContext.sources } });
    expect(JSON.parse(bodies[1].input[1].content)).toEqual(current);
    expect(bodies[1].input.at(-2)).toMatchObject({ type: 'function_call', call_id: 'active' });
    expect(bodies[1].input.at(-1)).toMatchObject({ type: 'function_call_output', call_id: 'active' });
    expect(JSON.parse(bodies[1].input.at(-1).output).data.matches[0].passage).toContain('lactic acid bacteria');
  });
});
