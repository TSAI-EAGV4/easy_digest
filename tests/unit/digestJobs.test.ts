import { afterEach, expect, it, vi } from 'vitest';
import { generateDigest, generateZoom } from '../../src/background/digestJobs';
import { DEFAULT_SETTINGS, type PageInput } from '../../src/shared/types';

const record = vi.hoisted(() => vi.fn());
vi.mock('../../src/background/performance', () => ({ performanceReporter: async () => record }));

const model = 'gpt-6-luna';
const settings = { ...DEFAULT_SETTINGS, model, apiKeyOverride: 'test-key' };
const page: PageInput = {
  url: 'https://example.com/article', title: 'Example article', siteName: 'example.com',
  text: 'Sample source text.', wordCount: 3, coveragePct: 100,
};

afterEach(() => vi.unstubAllGlobals());

it('records provider usage once for shared Digest and zoom jobs, then skips saved results', async () => {
  const data: Record<string, unknown> = { settings: { ...settings, envModel: model } };
  vi.stubGlobal('__TEST_BUILD__', true);
  vi.stubGlobal('__DEFAULT_MODEL__', model);
  vi.stubGlobal('chrome', { storage: { local: {
    get: async (key: string) => ({ [key]: structuredClone(data[key]) }),
    set: async (values: Record<string, unknown>) => { Object.assign(data, structuredClone(values)); },
  } } });
  const counts = {
    model_requests: 1, input_tokens: 50, cached_input_tokens: 10, cache_write_tokens: 7, output_tokens: 8,
  };
  const fetch = vi.fn(async (_url: string, init: RequestInit) => {
    const request = JSON.parse(String(init.body));
    const output = request.text.format.name === 'easydigest_core'
      ? {
          title: 'Example article', overview: 'An article overview.', conclusion: 'The conclusion.',
          points: Array.from({ length: 4 }, (_, i) => ({ heading: `Point ${i + 1}`, summary: 'A summary.', source_quote: 'Sample source text.' })),
        }
      : { three_bullets: ['First', 'Second', 'Third'] };
    const response = {
      output: [{ type: 'message', content: [{ type: 'output_text', text: JSON.stringify(output) }] }],
      usage: { input_tokens: 50, input_tokens_details: { cached_tokens: 10, cache_write_tokens: 7 }, output_tokens: 8 },
    };
    return new Response(`data: ${JSON.stringify({ type: 'response.completed', response })}\n\n`);
  });
  vi.stubGlobal('fetch', fetch);

  const read = () => generateDigest(page, settings, false, () => {});
  const [first, second] = await Promise.all([read(), read()]);
  expect(second).toEqual(first);
  if (!first.ok) throw new Error(first.error.message);
  const zoom = () => generateZoom(page, first.data, -2);
  const [zoomed, other] = await Promise.all([zoom(), zoom()]);
  expect(other).toEqual(zoomed);
  expect(zoomed.ok).toBe(true);
  expect((await read()).ok).toBe(true);
  expect(await zoom()).toEqual(zoomed);

  expect(fetch).toHaveBeenCalledTimes(2);
  expect(record.mock.calls).toEqual([['digest', model, 0, counts], ['digest', model, -2, counts]]);
});
