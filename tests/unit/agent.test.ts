import { afterEach, describe, expect, it, vi } from 'vitest';
import { runAgent, type AgentContext } from '../../src/background/agent';
import { runTool, searchPage } from '../../src/background/tools';
import { WEB_TOOLS } from '../../src/background/web';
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
  exaKey: 'exa-key',
  askFirst: true,
  approve: async () => true,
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

  it('web_search and read_url call Exa from the extension, with the key only in the header', async () => {
    const fetch = vi.fn(async (url: string, _init: any) =>
      Response.json(url.endsWith('/search') ? { results: [{ title: 'Study', url: 'https://a.org/x', publishedDate: '2026-03-01T00:00:00Z', text: 'Ten  to\none.' }] } : { results: [{ title: 'Study', url: 'https://a.org/x', text: 'All of it.' }], statuses: [{ status: 'success' }] }));
    vi.stubGlobal('fetch', fetch);
    expect(await runTool('web_search', { query: 'ratio', num_results: 3 }, ctx(), WEB_TOOLS)).toEqual({ ok: true, data: { query: 'ratio', results: [{ title: 'Study', url: 'https://a.org/x', published: '2026-03-01', extract: 'Ten to one.' }] } });
    expect(await runTool('read_url', { url: 'https://a.org/x' }, ctx(), WEB_TOOLS)).toMatchObject({ ok: true, data: { text: 'All of it.', truncated: false } });
    expect(fetch.mock.calls.map(([url]) => url)).toEqual(['https://api.exa.ai/search', 'https://api.exa.ai/contents']);
    for (const [url, init] of fetch.mock.calls) {
      expect(init.headers['x-api-key']).toBe('exa-key');
      expect(url + init.body).not.toContain('exa-key');
    }
  });

  it('every web failure says what to do next', async () => {
    const search = (over = {}) => runTool('web_search', { query: 'x', num_results: 1 }, ctx(over), WEB_TOOLS);
    expect(await search({ exaKey: '' })).toMatchObject({ ok: false, error: expect.stringMatching(/not set up/), hint: expect.stringMatching(/search_page/) });
    for (const status of [401, 429, 500]) {
      vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status })));
      expect(await search()).toMatchObject({ ok: false, hint: expect.stringMatching(/\w{4}/) });
    }
    vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new TypeError('offline'))));
    expect(await search()).toMatchObject({ ok: false, error: expect.stringMatching(/reach/) });
    expect(await runTool('read_url', { url: 'a.org' }, ctx(), WEB_TOOLS)).toMatchObject({ ok: false, error: expect.stringMatching(/not a full URL/) });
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
    const r = await runAgent({ kind: 'ask', question: 'q', selected: '', page, apiKey: 'k', model: 'gpt-test', history: [] }, ctx(), (s) => steps.push(s));
    expect(r.ok).toBe(true);
    expect(bodies.map((b) => b.previous_response_id)).toEqual([undefined, 'r1', undefined, 'r2']);
    expect(bodies.map((b) => b.input.map((i: any) => i.role ?? i.type))).toEqual([
      ['developer', 'user'],
      ['function_call_output'],
      ['developer', 'user', 'function_call', 'function_call_output'],
      ['function_call_output'],
    ]);
    // OpenAI doesn't keep the tools, so they go with every request.
    expect(bodies.every((b) => b.store && b.tools.length === 6)).toBe(true);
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
    expect(bodies[0].tools.map((t: any) => t.name)).toEqual(['read_page', 'search_page', 'list_page_links', 'web_search', 'read_url', 'give_answer']);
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
