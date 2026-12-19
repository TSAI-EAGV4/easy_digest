import { afterEach, describe, expect, it, vi } from 'vitest';
import { callStructured, newReport } from '../../src/background/openai';
import { coreSchema } from '../../src/background/schema';

const good = {
  title: 'T',
  overview: 'O.',
  points: Array.from({ length: 4 }, (_, i) => ({ heading: `H${i}`, summary: 'S.', source_quote: 'q' })),
  conclusion: 'C.',
};

/** A fake streamed Gemini reply, split across two chunks. */
function geminiSse(text: string, finishReason = 'STOP') {
  const half = Math.floor(text.length / 2);
  const chunks = [
    { candidates: [{ content: { role: 'model', parts: [{ text: text.slice(0, half) }] } }] },
    {
      candidates: [{ content: { role: 'model', parts: [{ text: text.slice(half) }] }, finishReason }],
      usageMetadata: { promptTokenCount: 120, cachedContentTokenCount: 20, candidatesTokenCount: 30, thoughtsTokenCount: 5 },
    },
  ];
  const body = chunks.map((c) => `data: ${JSON.stringify(c)}\r\n\r\n`).join('');
  return new Response(new ReadableStream({ start(c) { c.enqueue(new TextEncoder().encode(body)); c.close(); } }), { status: 200 });
}

describe('Gemini models', () => {
  afterEach(() => vi.unstubAllGlobals());
  const base = { apiKey: 'g-key', model: 'gemini-3.5-flash-lite', effort: 'none' as const, system: 'sys', user: 'page', schemaName: 'n', schema: coreSchema(500) };

  it('streams from the Gemini API with the JSON schema and maps usage', async () => {
    const calls: Array<{ url: string; init: any }> = [];
    vi.stubGlobal('fetch', vi.fn(async (url: string, init: any) => (calls.push({ url, init }), geminiSse(JSON.stringify(good)))));
    const seen: string[] = [];
    const report = newReport();
    const r = await callStructured<any>({ ...base, report, onText: (t) => seen.push(t) });
    expect(r.ok && r.data.title).toBe('T');
    expect(seen).toHaveLength(2); // drawn while it arrives
    expect(calls[0].url).toBe('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:streamGenerateContent?alt=sse');
    expect(calls[0].init.headers['x-goog-api-key']).toBe('g-key');
    const body = JSON.parse(calls[0].init.body);
    expect(body.systemInstruction.parts[0].text).toBe('sys');
    expect(body.generationConfig).toMatchObject({ responseMimeType: 'application/json', thinkingConfig: { thinkingLevel: 'minimal' } });
    expect(body.generationConfig.responseJsonSchema.required).toContain('points');
    expect(report.usage).toEqual({ input: 120, cached: 20, output: 35 });
  });

  it('validates the reply and retries once with the errors as a user turn', async () => {
    const bodies: any[] = [];
    const replies = [JSON.stringify({ ...good, points: [] }), JSON.stringify(good)];
    vi.stubGlobal('fetch', vi.fn(async (_u: string, init: any) => (bodies.push(JSON.parse(init.body)), geminiSse(replies.shift()!))));
    const r = await callStructured<any>({ ...base });
    expect(r.ok).toBe(true);
    const contents = bodies[1].contents;
    expect(contents.map((c: any) => c.role)).toEqual(['user', 'model', 'user']);
    expect(contents[2].parts[0].text).toContain('points: needs at least');
  });

  it('explains a depleted prepaid balance', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ error: { code: 402, status: 'RESOURCE_EXHAUSTED', message: 'Your prepayment credits are depleted.' } }), { status: 402 })));
    const r = await callStructured<any>({ ...base });
    expect(!r.ok && r.error.code).toBe('quota');
    if (!r.ok) expect(r.error.message).toContain('aistudio.google.com');
  });
});
