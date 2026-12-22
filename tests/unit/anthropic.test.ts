import { afterEach, describe, expect, it, vi } from 'vitest';
import { callStructured, newReport } from '../../src/background/llm/harness';
import { coreSchema } from '../../src/background/schema';

const good = {
  title: 'T',
  overview: 'O.',
  points: Array.from({ length: 4 }, (_, i) => ({ heading: `H${i}`, summary: 'S.', source_quote: 'q' })),
  conclusion: 'C.',
};

/** A fake streamed Messages API reply (server-sent events), text split in two deltas. */
function claudeSse(text: string, stop_reason = 'end_turn') {
  const half = Math.floor(text.length / 2);
  const events: Array<[string, unknown]> = [
    ['message_start', { type: 'message_start', message: { id: 'msg_1', type: 'message', role: 'assistant', model: 'claude-haiku-5-5', content: [], stop_reason: null, usage: { input_tokens: 100, cache_read_input_tokens: 20, output_tokens: 1 } } }],
    ['content_block_start', { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } }],
    ['content_block_delta', { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: text.slice(0, half) } }],
    ['content_block_delta', { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: text.slice(half) } }],
    ['content_block_stop', { type: 'content_block_stop', index: 0 }],
    ['message_delta', { type: 'message_delta', delta: { stop_reason }, usage: { output_tokens: 30 } }],
    ['message_stop', { type: 'message_stop' }],
  ];
  const body = events.map(([e, d]) => `event: ${e}\ndata: ${JSON.stringify(d)}\n\n`).join('');
  return new Response(new ReadableStream({ start(c) { c.enqueue(new TextEncoder().encode(body)); c.close(); } }), {
    status: 200,
    headers: { 'content-type': 'text/event-stream' },
  });
}

describe('Claude models', () => {
  afterEach(() => vi.unstubAllGlobals());
  const base = { apiKey: 'sk-ant-test', model: 'claude-haiku-5-5', effort: 'none' as const, system: 'sys', user: 'page', schemaName: 'n', schema: coreSchema(500) };

  it('streams from the Messages API with the JSON schema and maps usage', async () => {
    const calls: Array<{ url: string; init: any }> = [];
    vi.stubGlobal('fetch', vi.fn(async (url: any, init: any) => (calls.push({ url: String(url), init }), claudeSse(JSON.stringify(good)))));
    const seen: string[] = [];
    const report = newReport();
    const r = await callStructured<any>({ ...base, report, onText: (t) => seen.push(t) });
    expect(r.ok && r.data.title).toBe('T');
    expect(seen).toHaveLength(2); // drawn while it arrives
    expect(calls[0].url).toBe('https://api.anthropic.com/v1/messages');
    const body = JSON.parse(calls[0].init.body);
    expect(body).toMatchObject({ model: 'claude-haiku-5-5', system: 'sys', stream: true, thinking: { type: 'disabled' } });
    expect(body.output_config.format.type).toBe('json_schema');
    expect(body.output_config.format.schema.required).toContain('points');
    expect(report.usage).toEqual({ input: 120, cached: 20, written: 0, output: 30 });
  });

  it('validates the reply and retries once with the errors', async () => {
    const bodies: any[] = [];
    const replies = [JSON.stringify({ ...good, points: [] }), JSON.stringify(good)];
    vi.stubGlobal('fetch', vi.fn(async (_u: any, init: any) => (bodies.push(JSON.parse(init.body)), claudeSse(replies.shift()!))));
    const r = await callStructured<any>({ ...base, effort: 'medium' });
    expect(r.ok).toBe(true);
    expect(bodies[0].output_config.effort).toBe('medium');
    expect(bodies[1].messages.map((m: any) => m.role)).toEqual(['user', 'assistant', 'user']);
    expect(bodies[1].messages[2].content).toContain('points: needs at least');
  });

  it('explains a rejected key and an empty credit balance', async () => {
    const err = (status: number, type: string, message: string) =>
      new Response(JSON.stringify({ type: 'error', error: { type, message } }), { status, headers: { 'content-type': 'application/json' } });
    vi.stubGlobal('fetch', vi.fn(async () => err(401, 'authentication_error', 'invalid x-api-key')));
    let r = await callStructured<any>({ ...base });
    expect(!r.ok && r.error.code).toBe('bad_key');
    vi.stubGlobal('fetch', vi.fn(async () => err(400, 'invalid_request_error', 'Your credit balance is too low to access the Anthropic API.')));
    r = await callStructured<any>({ ...base });
    expect(!r.ok && r.error.code).toBe('quota');
    if (!r.ok) expect(r.error.message).toContain('platform.claude.com');
  });
});
