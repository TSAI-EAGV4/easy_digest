import { afterEach, describe, expect, it, vi } from 'vitest';
import { runAgent, type AgentContext } from '../../src/background/agent';
import { hostedAnalyticsPreference, MCP_URL, recordHostedUsage, researchClient, submitHostedFeedback } from '../../src/background/mcp';
import type { Msg } from '../../src/background/llm/types';
import type { DebateDetail } from '../../src/shared/debateView';
import type { AskStep, PageInput, Result, SavedDebate } from '../../src/shared/types';

const page: PageInput = { url: 'https://x.org/a', title: 'T', siteName: 'x.org', text: 'Some text.', wordCount: 2, coveragePct: 100 };
const answer = { title: 'Done', sections: [{ heading: 'A', body: 'B' }], sources: [], from_page: true, follow_ups: ['a?', 'b?', 'c?'] };
const rpcReply = (result: unknown) => Response.json({ jsonrpc: '2.0', id: 1, result });
const text = (v: unknown, more = {}) => ({ content: [{ type: 'text', text: typeof v === 'string' ? v : JSON.stringify(v) }], ...more });

afterEach(() => vi.unstubAllGlobals());

describe('MCP client', () => {
  it('uses the current hosted credential on every request', async () => {
    const token = vi.fn().mockResolvedValueOnce('firebase-session-token').mockResolvedValueOnce('firebase-refreshed-token');
    const fetch = vi.fn(async (_url: string, _init: RequestInit) => rpcReply(text({ results: [] })));
    vi.stubGlobal('fetch', fetch);
    const url = 'https://easydigest.example.com/mcp';
    const research = researchClient('', { url, token });
    expect(research.tools.map((tool) => tool.name)).toEqual(['web_search', 'read_url']);
    await expect(research.call('web_search', { query: 'public topic' })).resolves.toEqual({ ok: true, data: { results: [] } });
    await research.call('web_search', { query: 'another topic' });
    expect(fetch.mock.calls.map(([target, init]) => [target, new Headers(init.headers).get('authorization')]))
      .toEqual([[url, 'Bearer firebase-session-token'], [url, 'Bearer firebase-refreshed-token']]);
    const [, first] = fetch.mock.calls[0];
    expect(new Headers(first.headers).get('mcp-protocol-version')).toBe('2026-07-28');
    expect(JSON.parse(String(first.body)).params._meta).toHaveProperty('io.modelcontextprotocol/clientInfo');
  });

  it('reports one usage category without content or page details', async () => {
    const fetch = vi.fn(async (_url: string, _init: RequestInit) => rpcReply(text({ recorded: true })));
    vi.stubGlobal('fetch', fetch);
    const url = 'https://easydigest.example.com/mcp';
    await recordHostedUsage({ url, token: async () => 'firebase-session-token' }, 'digest');
    expect(fetch).toHaveBeenCalledTimes(1);
    const [target, init] = fetch.mock.calls[0];
    expect(target).toBe(url);
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer firebase-session-token');
    const message = JSON.parse(String(init.body));
    expect(message.method).toBe('tools/call');
    expect(message.params.name).toBe('record_usage');
    expect(message.params.arguments).toEqual({ kind: 'digest' });
  });

  it('uses the authenticated control path for Analytics status and opt-out', async () => {
    const fetch = vi.fn(async (_url: string, _init: RequestInit) => rpcReply(text({ enabled: false, available: true })))
      .mockResolvedValueOnce(rpcReply(text({ enabled: false, available: true, consentRequired: true })));
    vi.stubGlobal('fetch', fetch);
    const connection = { url: 'https://easydigest.example.com/mcp', token: async () => 'firebase-session-token' };
    await expect(hostedAnalyticsPreference(connection, { type: 'analyticsStatus' })).resolves
      .toEqual({ ok: true, data: { enabled: false, available: true, consentRequired: true } });
    await expect(hostedAnalyticsPreference(connection, { type: 'setAnalytics', enabled: false })).resolves
      .toEqual({ ok: true, data: { enabled: false, available: true } });
    expect(fetch.mock.calls.map(([, init]) => {
      const request = JSON.parse(String(init.body));
      return { auth: new Headers(init.headers).get('authorization'), name: request.params.name, arguments: request.params.arguments };
    })).toEqual([
      { auth: 'Bearer firebase-session-token', name: 'analytics_status', arguments: {} },
      { auth: 'Bearer firebase-session-token', name: 'set_analytics', arguments: { enabled: false } },
    ]);
  });

  it('submits feedback with the signed-in token and a retry ID', async () => {
    const fetch = vi.fn(async (_url: string, _init: RequestInit) => rpcReply(text({ status: 'saved' })))
      .mockResolvedValueOnce(rpcReply(text({ status: 'rate_limit' })));
    vi.stubGlobal('fetch', fetch);
    const connection = { url: 'https://easydigest.example.com/mcp', token: async () => 'firebase-session-token' };
    const id = '00000000-0000-4000-8000-000000000001';
    const message = 'The Digest outline was helpful.';
    await expect(submitHostedFeedback(connection, id, message, '1.0.2', 'praise')).resolves.toMatchObject({ ok: false, error: { code: 'rate_limit' } });
    await expect(submitHostedFeedback(connection, id, message, '1.0.2', 'praise')).resolves.toEqual({ ok: true, data: { saved: true } });
    for (const [target, init] of fetch.mock.calls) {
      expect(target).toBe(connection.url);
      expect(new Headers(init.headers).get('authorization')).toBe('Bearer firebase-session-token');
      expect(JSON.parse(String(init.body)).params).toMatchObject({
        name: 'submit_feedback', arguments: { submission_id: id, message, extension_version: '1.0.2', category: 'praise' },
      });
      expect(Object.keys(JSON.parse(String(init.body)).params.arguments).sort()).toEqual(['category', 'extension_version', 'message', 'submission_id']);
    }
  });

  it('reports connection, authentication and tool errors', async () => {
    const args = { query: 'test topic' };
    const local = researchClient('local-read-token');
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('offline'); }));
    expect(await local.call('web_search', args)).toMatchObject({ error: expect.stringMatching(/npm run server/) });
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 401 })));
    expect(await local.call('web_search', args)).toMatchObject({ error: expect.stringMatching(/npm run build/) });
    vi.stubGlobal('fetch', vi.fn(async () => rpcReply(text('Verify your email for web research.', { isError: true }))));
    expect(await local.call('web_search', args)).toMatchObject({ ok: false, error: 'Verify your email for web research.' });
  });
});

describe('extension research client', () => {
  it('forwards only research fields and refuses library tools or local file addresses', async () => {
    const fetch = vi.fn(async (_url: string, _init: RequestInit) => rpcReply(text({ results: [] })));
    vi.stubGlobal('fetch', fetch);
    const research = researchClient('local-read-token');
    await expect(research.call('save_debate', { question: 'Private draft' })).resolves.toMatchObject({ ok: false });
    await expect(research.call('submit_feedback', { message: 'Private feedback' })).resolves.toMatchObject({ ok: false });
    await expect(research.call('read_url', { url: 'file:///Users/local/private.pdf' })).resolves.toMatchObject({ ok: false });
    await research.call('web_search', { query: 'public source', num_results: 4, draft: 'Private draft' });
    expect(fetch).toHaveBeenCalledTimes(1);
    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe(MCP_URL);
    expect(JSON.parse(String(init.body)).params.arguments).toEqual({ query: 'public source', num_results: 4 });
  });
});

describe('agent tool selection', () => {
  const question = 'Should founders stay hands-on?';
  const comparison = {
    page_side: 'yes', page_position: 'Founders can offer a useful perspective.',
    arguments: ['Founders understand the product.'],
    sources: [{
      name: 'An author', title: 'Founder leadership', url: 'https://other.org/leadership', side: 'depends',
      position: 'It helps to delegate some decisions.',
      replies: [{ argument: 1, stance: 'partly', reason: 'Closeness helps establish priorities.', quote: 'Knowledge of the product is useful.' }],
    }],
    common_ground: 'Founders understand the product.',
    still_disputed: 'The best level of involvement.',
    left_out: 'The role of senior staff.',
  };
  const saved: Result<SavedDebate> = {
    ok: true,
    data: {
      id: 'D-1', question, page_title: page.title, page_url: page.url, page_side: 'yes',
      sources: [], updated: '2026-01-01',
    },
  };
  const toolNames = (body: { tools: Array<{ name: string }> }) => body.tools.map(({ name }) => name);

  async function run(calls: Array<[string, unknown]>, {
    kind = 'debate', newDebateQuestion, history = [], ...over
  }: Partial<AgentContext> & {
    kind?: 'ask' | 'debate'; newDebateQuestion?: string; history?: Msg[];
  } = {}) {
    const bodies: any[] = [];
    vi.stubGlobal('fetch', vi.fn(async (_url: string, init: RequestInit) => {
      bodies.push(JSON.parse(String(init.body)));
      const [name, args] = calls.shift() ?? ['give_answer', answer];
      const output = [{ type: 'function_call', call_id: `c${bodies.length}`, name, arguments: JSON.stringify(args) }];
      return new Response(`data: ${JSON.stringify({ type: 'response.completed', response: { output } })}\n\n`);
    }));
    const steps: AskStep[] = [];
    const ctx: AgentContext = { page, links: [], ...over };
    const r = await runAgent({ kind, newDebateQuestion, question: 'q', selected: '', page, apiKey: 'k', model: 'gpt-test', history }, ctx, (s) => steps.push(s));
    return { r, steps, bodies };
  }

  it('saves a new verified comparison through Chrome using just the research and answer tools', async () => {
    const saveComparison = vi.fn(async () => saved);
    const webResearch = researchClient('local-read-token');
    const { r, bodies } = await run([['give_answer', { ...answer, comparison }]], { newDebateQuestion: question, saveComparison, webResearch });
    expect(toolNames(bodies[0])).toEqual(['read_page', 'search_page', 'web_search', 'read_url', 'give_answer']);
    expect(bodies[0].tools.at(-1).parameters.required).toContain('comparison');
    expect(saveComparison).toHaveBeenCalledExactlyOnceWith(comparison);
    expect(r).toMatchObject({ ok: true, data: { answer, debate: { id: 'D-1', question } } });
    if (r.ok) expect(r.data.answer).not.toHaveProperty('comparison');
  });

  it('rejects a bad comparison and can still answer without saving', async () => {
    const saveComparison = vi.fn(async (): Promise<Result<SavedDebate>> => ({
      ok: false, error: { code: 'unknown', message: 'Quotes could not be confirmed.' },
    }));
    const { r, bodies } = await run([
      ['give_answer', { ...answer, comparison: { sources: 'invalid' } }],
      ['give_answer', { ...answer, comparison }],
      ['give_answer', { ...answer, comparison: null }],
    ], { newDebateQuestion: question, saveComparison });
    expect(saveComparison).toHaveBeenCalledExactlyOnceWith(comparison);
    expect(bodies[1].input.at(-1).output).toContain('does not match the schema');
    expect(bodies[2].input.at(-1).output).toContain('Quotes could not be confirmed');
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.data.debate).toBeUndefined();
  });

  it('routes web search to MCP in Ask and Debate', async () => {
    for (const kind of ['ask', 'debate'] as const) {
      const webResearch = researchClient('local-read-token');
      const webCall = vi.spyOn(webResearch, 'call').mockResolvedValue({ ok: true, data: { results: [] } });
      const { steps } = await run([['web_search', { query: 'public topic', num_results: 4 }]], { kind, webResearch });
      expect(webCall).toHaveBeenCalledWith('web_search', { query: 'public topic', num_results: 4 });
      expect(steps).toContainEqual(expect.objectContaining({ name: 'web_search', via: 'mcp', result: { ok: true, data: { results: [] } } }));
    }
  });

  it('gives a follow-up only the selected debate, with no legacy library traffic or unrelated page tools', async () => {
    const debateContext: DebateDetail = {
      ...comparison, id: 'D-4', question, page_title: 'A saved article', page_url: 'https://elsewhere.org/',
      arguments: [{ number: 1, text: 'Founders understand the product.' }], updated: '2026-01-01',
    };
    const history: Msg[] = [
      { role: 'user', content: JSON.stringify({ question: 'A previous question', debate: { id: 'D-9' } }) },
      { role: 'assistant', text: '', calls: [{ id: 'old', name: 'list_debates', args: {} }] },
      { role: 'tool', results: [{ callId: 'old', name: 'list_debates', output: 'Another private debate', isError: false }] },
    ];
    const saveComparison = vi.fn(async () => saved);
    const { r, bodies } = await run([], { debateContext, history, saveComparison });
    const request = bodies[0];
    const contents = JSON.stringify(request.input);
    expect(toolNames(request)).toEqual(['give_answer']);
    expect(contents).not.toMatch(/list_debates|Another private debate|D-4|D-9|https:\/\/x\.org/);
    expect(JSON.parse(request.input.at(-1).content).debate).toMatchObject({
      question, arguments: [{ number: 1, text: 'Founders understand the product.' }],
    });
    expect(saveComparison).not.toHaveBeenCalled();
    expect(r.ok).toBe(true);
  });

  it('keeps Ask page links and refuses library actions even if the model asks for them', async () => {
    const saveComparison = vi.fn(async () => saved);
    const { r, steps, bodies } = await run([['delete_debate', { debate_id: 'D-1' }]], { kind: 'ask', saveComparison });
    expect(r.ok).toBe(true);
    expect(toolNames(bodies[0])).toEqual(['read_page', 'search_page', 'list_page_links', 'give_answer']);
    expect(steps).toContainEqual(expect.objectContaining({ name: 'delete_debate', result: expect.objectContaining({ ok: false }) }));
    expect(saveComparison).not.toHaveBeenCalled();
  });

  it('answers with the tools available when MCP is disconnected', async () => {
    const { r, steps, bodies } = await run([], { webResearch: { problem: 'Start it with npm run server.' } });
    expect(r.ok).toBe(true);
    expect(steps[0]).toEqual({ type: 'server', tools: 0, problem: 'Start it with npm run server.' });
    expect(toolNames(bodies[0])).toEqual(['read_page', 'search_page', 'give_answer']);
    expect(JSON.parse(bodies[0].input[1].content).server).toContain('npm run server');
  });
});
