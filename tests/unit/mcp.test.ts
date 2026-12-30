import { afterEach, describe, expect, it, vi } from 'vitest';
import { runAgent, type AgentContext } from '../../src/background/agent';
import { connect, MCP_URL, type Server } from '../../src/background/mcp';
import type { AskStep, PageInput } from '../../src/shared/types';

const TOKENS = { full: 'full-token', read: 'read-token' };
const page: PageInput = { url: 'https://x.org/a', title: 'T', siteName: 'x.org', text: 'Some text.', wordCount: 2, coveragePct: 100 };
const answer = { title: 'Done', sections: [{ heading: 'A', body: 'B' }], sources: [], from_page: true, follow_ups: ['a?', 'b?', 'c?'] };
const TOOLS = [
  { name: 'list_findings', description: 'List', inputSchema: { type: 'object', properties: {} }, annotations: { readOnlyHint: true } },
  { name: 'get_finding', description: 'Get', inputSchema: { type: 'object', properties: {} }, annotations: { readOnlyHint: true } },
  { name: 'delete_finding', description: 'Delete', inputSchema: { type: 'object', properties: {} }, annotations: { readOnlyHint: false } },
  { name: 'mystery', description: 'No hint', inputSchema: { type: 'object', properties: {} } },
];
const rpcReply = (result: unknown) => Response.json({ jsonrpc: '2.0', id: 1, result });
const text = (v: unknown, more = {}) => ({ content: [{ type: 'text', text: typeof v === 'string' ? v : JSON.stringify(v) }], ...more });

afterEach(() => vi.unstubAllGlobals());

/** A pretend server: `answer` gets each tools/call. */
async function connected(onCall: (name: string, args: any) => unknown) {
  const fetch = vi.fn(async (_u: string, init: any) => {
    const m = JSON.parse(init.body);
    if (m.method === 'tools/list') return rpcReply({ tools: TOOLS });
    const r = onCall(m.params.name, m.params.arguments);
    return r instanceof Response ? r : rpcReply(r);
  });
  vi.stubGlobal('fetch', fetch);
  return { fetch, server: (await connect('full', TOKENS)) as Server };
}

describe('MCP client', () => {
  it('lists tools with the token, the version and who is asking', async () => {
    const { fetch, server } = await connected(() => text(''));
    const [url, init] = fetch.mock.calls[0] as any;
    expect(url).toBe(MCP_URL);
    expect(init.headers).toMatchObject({ authorization: 'Bearer full-token', 'mcp-protocol-version': '2026-07-28', 'mcp-method': 'tools/list' });
    expect(JSON.parse(init.body).params._meta).toHaveProperty('io.modelcontextprotocol/clientInfo');
    // Without a hint a tool counts as one that changes something.
    expect(server.tools.map((t) => t.readOnly)).toEqual([true, true, false, false]);
  });

  it('uses the read-only token, and no token at all when it is off', async () => {
    const fetch = vi.fn(async () => rpcReply({ tools: [] }));
    vi.stubGlobal('fetch', fetch);
    await connect('read', TOKENS);
    expect((fetch.mock.calls[0] as any)[1].headers.authorization).toBe('Bearer read-token');
    expect(await connect('off', TOKENS)).toMatchObject({ problem: expect.stringMatching(/turned off/) });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('says what to do when the server is off or refuses the token', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new TypeError('Failed to fetch'))));
    expect(await connect('full', TOKENS)).toMatchObject({ problem: expect.stringMatching(/npm run server/) });
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 401 })));
    expect(await connect('full', TOKENS)).toMatchObject({ problem: expect.stringMatching(/npm run build/) });
    vi.stubGlobal('fetch', vi.fn(async () => new Response('<html>another program</html>')));
    expect(await connect('full', TOKENS)).toHaveProperty('problem');
  });

  it('turns replies, tool errors and protocol errors into tool results', async () => {
    const replies = [text({ total: 1 }), text('Not there. Call list_findings.', { isError: true }), Response.json({ jsonrpc: '2.0', id: 1, error: { code: -32601, message: 'Method not found' } })];
    const { server } = await connected(() => replies.shift());
    expect((await server.call('list_findings', {})).out).toEqual({ ok: true, data: { total: 1 } });
    expect((await server.call('get_finding', {})).out).toMatchObject({ ok: false, error: 'Not there. Call list_findings.' });
    expect((await server.call('get_finding', {})).out).toMatchObject({ ok: false, error: 'Method not found' });
  });

  it('never says a change failed when it only was not confirmed', async () => {
    const { server } = await connected(() => new Response('', { status: 500 }));
    expect((await server.call('list_findings', {})).out).toMatchObject({ error: expect.stringMatching(/not answering/) });
    expect((await server.call('delete_finding', {})).out).toMatchObject({ error: expect.stringMatching(/may or may not/), hint: expect.stringMatching(/Do not repeat/) });
  });

  it("opens only the server's own pages", async () => {
    const urls = ['http://127.0.0.1:8765/dashboard?key=k', 'https://evil.example/', 'javascript:alert(1)', 'http://127.0.0.1:87650/', 7];
    const { server } = await connected(() => text('{}', { _meta: { 'easydigest/open': urls.shift() } }));
    const opened = [];
    for (let i = 0; i < 5; i++) opened.push((await server.call('list_findings', {})).open);
    expect(opened).toEqual(['http://127.0.0.1:8765/dashboard?key=k', undefined, undefined, undefined, undefined]);
  });
});

describe('approval', () => {
  /** Runs the agent; the model makes these calls, one per turn. */
  async function run(calls: Array<[string, unknown]>, over: Partial<AgentContext> = {}) {
    const ran: string[] = [];
    const { fetch: rpc, server } = await connected((name, args) => {
      ran.push(name);
      if (name === 'get_finding') return args.finding_id === 'F-1' ? text({ id: 'F-1', claim: 'Old claim' }) : text('There is no finding F-9.', { isError: true });
      return text({ done: true });
    });
    const bodies: any[] = [];
    vi.stubGlobal('fetch', vi.fn(async (url: string, init: any) => {
      if (url === MCP_URL) return rpc(url, init);
      bodies.push(JSON.parse(init.body));
      const [name, args] = calls.shift() ?? ['give_answer', answer];
      const output = [{ type: 'function_call', call_id: `c${bodies.length}`, name, arguments: JSON.stringify(args) }];
      return new Response(`data: ${JSON.stringify({ type: 'response.completed', response: { output } })}\n\n`);
    }));
    const steps: AskStep[] = [];
    const ctx: AgentContext = { page, links: [], server, askFirst: true, approve: vi.fn(async () => true), open: vi.fn(), ...over };
    const r = await runAgent({ question: 'q', selected: '', page, apiKey: 'k', model: 'gpt-test', history: [] }, ctx, (s) => steps.push(s));
    const tool = (name: string) => steps.find((s) => s.type === 'tool' && s.name === name) as any;
    return { r, ran, steps, ctx, bodies, tool };
  }

  it('runs reading tools at once and asks before a change, showing what it is about', async () => {
    const { r, ran, steps, ctx, tool } = await run([['list_findings', {}], ['delete_finding', { finding_id: 'F-1' }]]);
    expect(r.ok).toBe(true);
    expect(ctx.approve).toHaveBeenCalledTimes(1);
    expect(steps.find((s) => s.type === 'approval')).toMatchObject({ name: 'delete_finding', before: { claim: 'Old claim' } });
    expect(ran).toEqual(['list_findings', 'get_finding', 'delete_finding']);
    expect(tool('delete_finding')).toMatchObject({ approved: true, via: 'mcp', result: { ok: true } });
    expect(tool('list_findings')).not.toHaveProperty('approved');
  });

  it('a declined change never reaches the server, and the model is told', async () => {
    const { ran, tool, bodies } = await run([['delete_finding', { finding_id: 'F-1' }]], { approve: async () => false });
    expect(ran).toEqual(['get_finding']);
    expect(tool('delete_finding')).toMatchObject({ approved: false, result: { ok: false } });
    expect(bodies[1].input.at(-1).output).toContain('The user declined this change');
  });

  it('asks for a tool that does not say whether it changes something', async () => {
    const { ctx } = await run([['mystery', {}]]);
    expect(ctx.approve).toHaveBeenCalledTimes(1);
  });

  it('does not ask about a finding that does not exist', async () => {
    const { ctx, tool, ran } = await run([['delete_finding', { finding_id: 'F-9' }]]);
    expect(ctx.approve).not.toHaveBeenCalled();
    expect(ran).toEqual(['get_finding']);
    expect(tool('delete_finding').result.error).toContain('no finding F-9');
  });

  it('read-only access leaves the refusal to the server', async () => {
    const { ctx, ran } = await run([['delete_finding', { finding_id: 'F-1' }]], { askFirst: false });
    expect(ctx.approve).not.toHaveBeenCalled();
    expect(ran).toEqual(['delete_finding']);
  });

  it('Stop while a change waits: nothing runs, and the model is not called again', async () => {
    const stop = new AbortController();
    const { r, ran, bodies } = await run([['delete_finding', { finding_id: 'F-1' }]], { signal: stop.signal, approve: async () => (stop.abort(), true) });
    expect(r.ok).toBe(false);
    expect(ran).toEqual(['get_finding']);
    expect(bodies).toHaveLength(1);
  });

  it('without a server it still answers, and the model knows what the user can do', async () => {
    const { r, steps, bodies } = await run([], { server: { problem: 'Start it with "npm run server".' } });
    expect(r.ok).toBe(true);
    expect(steps[0]).toEqual({ type: 'server', tools: 0, problem: 'Start it with "npm run server".' });
    expect(bodies[0].tools.map((t: any) => t.name)).toEqual(['search_page', 'list_page_links', 'give_answer']);
    expect(JSON.parse(bodies[0].input[1].content).server).toContain('npm run server');
  });

  it('server tools are not sent as strict, because they have optional fields', async () => {
    const { bodies } = await run([]);
    expect(bodies[0].tools.map((t: any) => t.strict)).toEqual([true, true, false, false, false, false, true]);
  });
});
