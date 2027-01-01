import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cachedResearch } from '../../src/background/research';
import type { ToolOutput } from '../../src/background/tools';

const hit: ToolOutput = { ok: true, data: { title: 'Public source', text: 'Source text.' } };
const failure: ToolOutput = { ok: false, error: 'Research is unavailable.', hint: 'Try again.' };

function setup(scope = 'account-1', canReuse = async () => true, call = vi.fn(async (): Promise<ToolOutput> => hit)) {
  const research = cachedResearch({ tools: [], call }, { scope, canReuse });
  if ('problem' in research.client) throw new Error(research.client.problem);
  return { research: { ...research, client: research.client }, call };
}

function search() {
  return { query: 'current subject', num_results: 4 };
}

beforeEach(() => {
  const data: Record<string, unknown> = {};
  vi.stubGlobal('chrome', {
    storage: { session: {
      get: async (key: string) => structuredClone({ [key]: data[key] }),
      set: async (values: Record<string, unknown>) => { Object.assign(data, structuredClone(values)); },
    } },
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('local research cache', () => {
  it('reuses matching search results across runs until their TTL expires', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const first = setup();
    const next = setup();
    await first.research.client.call('web_search', search());
    await expect(next.research.client.call('web_search', { query: ' current subject ' })).resolves.toEqual(hit);
    expect(next.call).not.toHaveBeenCalled();
    await next.research.client.call('web_search', { ...search(), num_results: 6 });
    expect(next.call).toHaveBeenCalledTimes(1);
    vi.setSystemTime(Date.now() + 10 * 60 * 1000);
    await next.research.client.call('web_search', search());
    expect(next.call).toHaveBeenCalledTimes(2);
  });

  it('reuses a source across runs and shares concurrent calls and quote verification', async () => {
    const url = 'https://example.org/source';
    const first = setup();
    const second = setup();
    await Promise.all([
      first.research.client.call('read_url', { url }),
      second.research.readSource?.(url + '#quote'),
      first.research.readSource?.(url),
    ]);
    expect(first.call.mock.calls.length + second.call.mock.calls.length).toBe(1);
    const next = setup();
    await expect(next.research.readSource?.(url)).resolves.toEqual(hit);
    expect(next.call).not.toHaveBeenCalled();
  });

  it('isolates accounts and lets the server check requests without verified cache access', async () => {
    await setup().research.client.call('web_search', search());
    const other = setup('account-2');
    await other.research.client.call('web_search', search());
    expect(other.call).toHaveBeenCalledTimes(1);

    const unverified = setup('account-1', async () => false);
    unverified.call.mockResolvedValue(failure);
    await expect(unverified.research.client.call('web_search', search())).resolves.toEqual(failure);
    expect(unverified.call).toHaveBeenCalledTimes(1);

    const changed = setup('account-1', vi.fn().mockResolvedValueOnce(true).mockResolvedValueOnce(false));
    await expect(changed.research.client.call('web_search', search())).resolves.toMatchObject({ ok: false });
    expect(changed.call).not.toHaveBeenCalled();
  });

  it('retries failures and never caches account control requests or invalid research', async () => {
    const { research, call } = setup();
    call.mockResolvedValueOnce(failure);
    await expect(research.client.call('web_search', search())).resolves.toEqual(failure);
    await expect(research.client.call('web_search', search())).resolves.toEqual(hit);

    for (let i = 0; i < 2; i++) {
      await research.client.call('research_usage', {});
      await research.client.call('read_url', { url: 'file:///private/document.pdf' });
    }
    expect(call).toHaveBeenCalledTimes(6);
  });
});
