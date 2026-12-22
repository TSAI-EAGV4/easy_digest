import { describe, expect, it } from 'vitest';
import { keptBefore, readRequest, readResponse, shortenHidden } from '../../src/shared/exchange';
import { timeline } from '../../src/ui/Inspector';

const openai = {
  model: 'gpt-6-luna',
  reasoning: { effort: 'medium' },
  input: [
    { role: 'developer', content: 'SYSTEM' },
    { role: 'user', content: '{"question":"q"}' },
    { type: 'reasoning', summary: [], encrypted_content: 'x'.repeat(500) },
    { type: 'function_call', call_id: 'c', name: 'search_page', arguments: '{"query":"a"}' },
    { type: 'function_call_output', call_id: 'c', output: '{"ok":true}' },
  ],
  tools: [{ type: 'function', name: 'search_page', description: 'D', parameters: { type: 'object' } }],
};
const claude = {
  model: 'claude-haiku-5-5',
  system: 'SYSTEM',
  messages: [
    { role: 'user', content: '{"question":"q"}' },
    { role: 'assistant', content: [{ type: 'thinking', thinking: '', signature: 's'.repeat(500) }, { type: 'tool_use', id: 'c', name: 'search_page', input: { query: 'a' } }] },
    { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'c', content: '{"ok":true}' }] },
  ],
  tools: [{ name: 'search_page', description: 'D', input_schema: { type: 'object' } }],
};

describe('reading exchanges', () => {
  it.each([['OpenAI', openai, 4], ['Claude', claude, 3]])('%s requests read the same way', (_name, request, count) => {
    const r = readRequest(request);
    expect(r.system).toBe('SYSTEM');
    expect(r.count).toBe(count);
    expect(r.tools).toEqual([{ name: 'search_page', description: 'D', schema: { type: 'object' } }]);
    expect(r.settings.model).toBe(request.model);
    expect(r.settings).not.toHaveProperty('tools');
    expect(r.entries.map((e) => e.kind)).toEqual(['user', 'thinking', 'call', 'result']);
    expect(r.entries[0].body).toEqual({ question: 'q' });
    expect(r.entries[2]).toMatchObject({ name: 'search_page', body: { query: 'a' } });
    expect(r.entries[3].body).toEqual({ ok: true });
  });

  it('reads replies of both providers', () => {
    expect(readResponse({ output: [{ type: 'message', role: 'assistant', content: [{ type: 'output_text', text: 'hi' }] }] })).toMatchObject([{ kind: 'text', body: 'hi' }]);
    expect(readResponse({ content: [{ type: 'text', text: 'hi' }] })).toMatchObject([{ kind: 'text', body: 'hi' }]);
    expect(readResponse(null)).toEqual([]);
  });

  it('knows what the provider kept, for both ways of continuing', () => {
    const reply = (id: string, text: string) => ({ id, content: [{ type: 'text', text }] });
    const ask = (content: string, more: object) => ({ messages: [{ role: 'user', content }], ...more });
    const x = (request: unknown, response: unknown) => ({ endpoint: '', request, response });
    const kept = keptBefore([
      x(ask('q1', { thread: { type: 'create' } }), reply('m1', 'a1')),
      x(ask('q2', { thread: { type: 'continue', previous_message_id: 'm1' } }), { status: 404 }), // lost
      x(ask('q2', { previous_response_id: 'm1' }), reply('m2', 'a2')),
      x(ask('q3', { previous_response_id: 'm2' }), null),
    ]);
    expect(kept.map((k) => k.map((e) => e.body))).toEqual([[], ['q1', 'a1'], ['q1', 'a1'], ['q1', 'a1', 'q2', 'a2']]);
  });

  it('shortens encrypted reasoning without touching the original', () => {
    expect(JSON.stringify(shortenHidden(openai))).toContain('[500 encrypted characters]');
    expect(JSON.stringify(shortenHidden(claude))).toContain('[500 encrypted characters]');
    expect(openai.input[2].encrypted_content).toHaveLength(500);
  });

  it('lists LLM calls and tool calls separately, in order', () => {
    const model: any = { type: 'model', step: 1, text: '', calls: [], ms: 1, usage: { input: 1, cached: 0, output: 1 }, exchange: { endpoint: '', request: claude, response: null } };
    const tool: any = { type: 'tool', step: 1, id: 'c', name: 'search_page', args: {}, result: { ok: true, data: {} }, ms: 1 };
    expect(timeline([model, tool, tool, model, tool]).map((c) => (c.kind === 'llm' ? `llm ${c.n}` : `tool ${c.n} from ${c.from}`))).toEqual([
      'llm 1',
      'tool 1 from 1',
      'tool 2 from 1',
      'llm 2',
      'tool 3 from 2',
    ]);
  });
});
