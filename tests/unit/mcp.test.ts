import { afterEach, describe, expect, it, vi } from 'vitest';
import { runAgent, type AgentContext } from '../../src/background/agent';
import { hostedAnalyticsPreference, MCP_URL, recordHostedUsage, researchClient } from '../../src/background/mcp';
import type { AskStep, DebateRef, PageInput } from '../../src/shared/types';

const page: PageInput = { url: 'https://x.org/a', title: 'T', siteName: 'x.org', text: 'Some text.', wordCount: 2, coveragePct: 100 };
const answer = { title: 'Done', sections: [{ heading: 'A', body: 'B' }], sources: [], from_page: true, follow_ups: ['a?', 'b?', 'c?'] };
const LIBRARY_TOOLS = [
  { name: 'list_debates', description: 'List', schema: { type: 'object', properties: {} }, readOnly: true },
  { name: 'get_debate', description: 'Get', schema: { type: 'object', properties: {} }, readOnly: true },
  { name: 'save_debate', description: 'Save', schema: { type: 'object', properties: {} }, readOnly: false },
  { name: 'update_debate', description: 'Edit', schema: { type: 'object', properties: {} }, readOnly: false },
  { name: 'delete_debate', description: 'Delete', schema: { type: 'object', properties: {} }, readOnly: false },
];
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
    await expect(research.call('read_url', { url: 'file:///Users/local/private.pdf' })).resolves.toMatchObject({ ok: false });
    await research.call('web_search', { query: 'public source', num_results: 4, draft: 'Private draft' });
    expect(fetch).toHaveBeenCalledTimes(1);
    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe(MCP_URL);
    expect(JSON.parse(String(init.body)).params.arguments).toEqual({ query: 'public source', num_results: 4 });
  });
});

describe('approval', () => {
  /** Runs the agent; the model makes these calls, one per turn. */
  async function run(calls: Array<[string, unknown]>, { kind = 'debate', debate, newDebateQuestion, ...over }: Partial<AgentContext> & { kind?: 'ask' | 'debate'; debate?: DebateRef; newDebateQuestion?: string } = {}) {
    const ran: string[] = [];
    const library: NonNullable<AgentContext['library']> = {
      tools: LIBRARY_TOOLS,
      async call(name) {
        ran.push(name);
        return { ok: true, data: { done: true } };
      },
      async preview(_name, args) {
        ran.push('preview');
        if ((args as { debate_id?: string }).debate_id === 'D-9') {
          return { ok: false, error: 'There is no debate D-9.', hint: 'Open a saved debate.' };
        }
        return { ok: true, data: { before: { question: 'Old question' } } };
      },
    };
    const bodies: any[] = [];
    vi.stubGlobal('fetch', vi.fn(async (_url: string, init: any) => {
      bodies.push(JSON.parse(init.body));
      const [name, args] = calls.shift() ?? ['give_answer', answer];
      const output = [{ type: 'function_call', call_id: `c${bodies.length}`, name, arguments: JSON.stringify(args) }];
      return new Response(`data: ${JSON.stringify({ type: 'response.completed', response: { output } })}\n\n`);
    }));
    const steps: AskStep[] = [];
    const ctx: AgentContext = { page, links: [], library, approve: vi.fn(async () => true), ...over };
    const r = await runAgent({ kind, debate, newDebateQuestion, question: 'q', selected: '', page, apiKey: 'k', model: 'gpt-test', history: [] }, ctx, (s) => steps.push(s));
    const tool = (name: string) => steps.find((s) => s.type === 'tool' && s.name === name) as any;
    return { r, ran, steps, ctx, bodies, tool };
  }

  it('runs reading tools at once and asks before editing or deleting a saved debate', async () => {
    const { r, ran, steps, ctx, tool } = await run([
      ['list_debates', {}], ['update_debate', { debate_id: 'D-1' }], ['delete_debate', { debate_id: 'D-1' }],
    ]);
    expect(r.ok).toBe(true);
    expect(ctx.approve).toHaveBeenCalledTimes(2);
    expect(steps.filter((s) => s.type === 'approval')).toMatchObject([
      { name: 'update_debate', before: { question: 'Old question' } },
      { name: 'delete_debate', before: { question: 'Old question' } },
    ]);
    expect(ran).toEqual(['list_debates', 'preview', 'update_debate', 'preview', 'delete_debate']);
    expect(tool('delete_debate')).toMatchObject({ approved: true, via: 'extension', result: { ok: true } });
    expect(tool('list_debates')).not.toHaveProperty('approved');
  });

  it('saves new debates directly through the local library', async () => {
    const question = 'Should founders stay hands-on?';
    const { r, ran, steps, ctx, tool } = await run([['save_debate', { question, page_url: page.url }]], { newDebateQuestion: question });
    expect(r.ok).toBe(true);
    expect(ctx.approve).not.toHaveBeenCalled();
    expect(steps.some((s) => s.type === 'approval')).toBe(false);
    expect(ran).toEqual(['save_debate']);
    expect(tool('save_debate')).toMatchObject({ via: 'extension', result: { ok: true } });
  });

  it('only saves the new debate explicitly started on the current page', async () => {
    const question = 'Should founders stay hands-on?';
    const draft = { question, page_url: page.url };
    const unrequested = await run([['save_debate', draft]]);
    expect(unrequested.ran).toEqual([]);
    const mismatched = await run([
      ['save_debate', { ...draft, question: 'A different question' }],
      ['save_debate', { ...draft, page_url: 'https://elsewhere.example' }],
    ], { newDebateQuestion: question });
    expect(mismatched.ran).toEqual([]);
  });

  it('a declined change never reaches the library, and the model is told', async () => {
    const { ran, tool, bodies } = await run([['delete_debate', { debate_id: 'D-1' }]], { approve: async () => false });
    expect(ran).toEqual(['preview']);
    expect(tool('delete_debate')).toMatchObject({ approved: false, result: { ok: false } });
    expect(bodies[1].input.at(-1).output).toContain('The user declined this change');
  });

  it('does not ask about a change that would fail', async () => {
    const { ctx, tool, ran } = await run([['delete_debate', { debate_id: 'D-9' }]]);
    expect(ctx.approve).not.toHaveBeenCalled();
    expect(ran).toEqual(['preview']);
    expect(tool('delete_debate').result.error).toContain('no debate D-9');
  });

  it('Stop while a change waits: nothing runs, and the model is not called again', async () => {
    const stop = new AbortController();
    const { r, ran, bodies } = await run([['delete_debate', { debate_id: 'D-1' }]], { signal: stop.signal, approve: async () => (stop.abort(), true) });
    expect(r.ok).toBe(false);
    expect(ran).toEqual(['preview']);
    expect(bodies).toHaveLength(1);
  });

  it('without a server it still answers, and the model knows what the user can do', async () => {
    const { r, steps, bodies } = await run([], { library: undefined, webResearch: { problem: 'Start it with "npm run server".' } });
    expect(r.ok).toBe(true);
    expect(steps[0]).toEqual({ type: 'server', tools: 0, problem: 'Start it with "npm run server".' });
    expect(bodies[0].tools.map((t: any) => t.name)).toEqual(['read_page', 'search_page', 'list_page_links', 'give_answer']);
    expect(JSON.parse(bodies[0].input[1].content).server).toContain('npm run server');
  });

  it.each(['ask', 'debate'] as const)('routes %s web search to MCP', async (kind) => {
    const webResearch = researchClient('local-read-token');
    const webCall = vi.spyOn(webResearch, 'call').mockResolvedValue({ ok: true, data: { results: [] } });
    const { ran, tool } = await run([['web_search', { query: 'public topic', num_results: 4 }]], { kind, webResearch });
    expect(webCall).toHaveBeenCalledWith('web_search', { query: 'public topic', num_results: 4 });
    expect(tool('web_search')).toMatchObject({ via: 'mcp', result: { ok: true } });
    expect(ran).toEqual([]);
  });

  it('Ask cannot use the Debate library; Debate is told which debate is open', async () => {
    const names = (body: any) => body.tools.map((t: any) => t.name);
    const debate = { id: 'D-4', question: 'Q?', page_title: 'T', page_url: 'https://elsewhere.org/' };
    const inDebate = await run([], { debate });
    expect(names(inDebate.bodies[0])).toEqual(expect.arrayContaining(['list_debates', 'delete_debate']));
    expect(JSON.stringify(inDebate.bodies[0].input)).toContain('about_this_page');
    const inAsk = await run([['delete_debate', { debate_id: 'D-1' }]], { kind: 'ask' });
    expect(names(inAsk.bodies[0]).some((n: string) => n.includes('debate'))).toBe(false);
    expect(inAsk.ran).toEqual([]); // even if the model calls it anyway
    expect(inAsk.tool('delete_debate').result.ok).toBe(false);
  });
});
