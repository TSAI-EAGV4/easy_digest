import { afterEach, describe, expect, it, vi } from 'vitest';
import { parseAndValidate, validate } from '../../src/shared/validate';
import { coreSchema, zoomSchema } from '../../src/background/schema';
import { checkIds } from '../../src/background/digest';
import { callStructured, newReport } from '../../src/background/llm/harness';

const good = {
  title: 'T',
  overview: 'O.',
  points: Array.from({ length: 4 }, (_, i) => ({ heading: `H${i}`, summary: 'S.', source_quote: 'q' })),
  conclusion: 'C.',
};

describe('validate', () => {
  it('accepts a reply that fits the schema', () => {
    expect(validate(good, coreSchema(500))).toEqual([]);
  });
  it('reports missing, extra, wrong-type and out-of-range fields by path', () => {
    const bad = { ...good, title: 3, extra: 1, points: good.points.slice(0, 1) } as any;
    delete bad.conclusion;
    const errors = validate(bad, coreSchema(500));
    expect(errors).toContain('conclusion: missing');
    expect(errors).toContain('extra: not allowed');
    expect(errors).toContain('title: expected a string, got number');
    expect(errors.some((e) => e.startsWith('points: needs at least'))).toBe(true);
  });
  it('checks enums and nested items', () => {
    const errors = validate({ points: [{ id: 'p9', detail: 'd' }] }, zoomSchema(1, ['p1']));
    expect(errors[0]).toMatch(/^points\[0\]\.id: must be one of "p1"/);
  });
  it('rejects empty strings and unparseable text', () => {
    const empty = { ...good, points: [{ ...good.points[0], heading: '  ' }, ...good.points.slice(1)] };
    expect(parseAndValidate(JSON.stringify(empty), coreSchema(500)).errors).toEqual(['points[0].heading: must not be empty']);
    expect(parseAndValidate('{"title": ', coreSchema(500)).errors[0]).toMatch(/^not valid JSON/);
  });
  it('checkIds catches duplicates and gaps the schema allows', () => {
    expect(checkIds(['p1', 'p2'])({ points: [{ id: 'p1' }, { id: 'p1' }] })).toEqual([
      'points: id "p1" appears 2 times',
      'points: missing an entry for id "p2"',
    ]);
  });
});

/** A fake streamed Responses API reply. */
function sse(text: string) {
  const events = [
    { type: 'response.output_text.delta', delta: text },
    { type: 'response.completed', response: { output: [{ type: 'message', content: [{ type: 'output_text', text }] }], usage: { input_tokens: 100, output_tokens: 10, input_tokens_details: { cached_tokens: 40 } } } },
  ];
  const body = events.map((e) => `data: ${JSON.stringify(e)}\n\n`).join('');
  return new Response(new ReadableStream({ start(c) { c.enqueue(new TextEncoder().encode(body)); c.close(); } }), { status: 200 });
}

describe('callStructured: validate every reply, retry once with the errors', () => {
  afterEach(() => vi.unstubAllGlobals());
  const base = { apiKey: 'k', model: 'gpt-test', effort: 'low' as const, system: 's', user: 'u', schemaName: 'n', schema: coreSchema(500) };

  it('retries once with the validation errors, then succeeds', async () => {
    const bodies: any[] = [];
    const replies = [JSON.stringify({ ...good, conclusion: undefined }), JSON.stringify(good)];
    vi.stubGlobal('fetch', vi.fn(async (_u: string, init: any) => (bodies.push(JSON.parse(init.body)), sse(replies.shift()!))));
    const report = newReport();
    const r = await callStructured<any>({ ...base, report });
    expect(r.ok).toBe(true);
    expect(bodies).toHaveLength(2);
    const repair = bodies[1].input.at(-1);
    expect(repair.role).toBe('user');
    expect(repair.content).toContain('conclusion: missing');
    expect(bodies[1].input.at(-2).role).toBe('assistant');
    expect(report).toMatchObject({ requests: 2, firstValid: false, repaired: true, usage: { input: 200, cached: 80, output: 20 } });
  });

  it('gives up after one repair with a clear error', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => sse('{"title": "only"}')));
    const report = newReport();
    const r = await callStructured<any>({ ...base, report });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.code).toBe('bad_json');
    expect(report.requests).toBe(2);
    expect(report.errors).toHaveLength(2);
  });

  it('counts the silent connection and its retry as separate model attempts', async () => {
    vi.useFakeTimers();
    try {
      const fetch = vi.fn<(_url: string, init: RequestInit) => Promise<Response>>();
      fetch.mockImplementationOnce((_url, init) => new Promise<Response>((_resolve, reject) => {
        init.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')), { once: true });
      })).mockResolvedValueOnce(sse(JSON.stringify(good)));
      vi.stubGlobal('fetch', fetch);

      const report = newReport();
      const result = callStructured({ ...base, report });
      await vi.advanceTimersByTimeAsync(25_000);
      expect((await result).ok).toBe(true);
      expect(report).toMatchObject({ requests: 2, usage: { input: 100, cached: 40, output: 10 } });
    } finally {
      vi.useRealTimers();
    }
  });

  it('a valid first reply makes one request', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => sse(JSON.stringify(good))));
    const report = newReport();
    expect((await callStructured<any>({ ...base, report })).ok).toBe(true);
    expect(report).toMatchObject({ requests: 1, firstValid: true, repaired: false });
  });
});
