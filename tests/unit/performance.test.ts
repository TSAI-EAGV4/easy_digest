import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fail } from '../../src/background/llm/harness';

const mock = vi.hoisted(() => ({
  account: vi.fn<() => Promise<string | null>>(),
  token: vi.fn<(account: string) => Promise<(() => Promise<string>) | undefined>>(),
  preference: vi.fn(),
  record: vi.fn(),
}));

vi.mock('../../src/background/account', () => ({
  sessionAccountId: mock.account,
  hostedTokenProvider: mock.token,
}));

vi.mock('../../src/background/mcp', () => ({
  hostedPerformancePreference: mock.preference,
  recordHostedPerformance: mock.record,
}));

let stored: Record<string, unknown>;
const consent = (enabled: boolean) => ({ ok: true, data: { enabled, available: true } });
const mod = () => import('../../src/background/performance');

beforeEach(() => {
  vi.resetModules();
  vi.resetAllMocks();
  vi.useFakeTimers();
  vi.stubGlobal('__HOSTED_MCP_URL__', 'https://metrics.example.test/mcp');
  stored = {};
  vi.stubGlobal('chrome', { storage: { session: {
    get: vi.fn(async (key: string) => ({ [key]: structuredClone(stored[key]) })),
    set: vi.fn(async (items: Record<string, unknown>) => { Object.assign(stored, structuredClone(items)); }),
    remove: vi.fn(async (key: string) => { delete stored[key]; }),
  } } });
  mock.account.mockResolvedValue('alice');
  mock.token.mockImplementation(async (account) => account === await mock.account() ? async () => 'test-session-token' : undefined);
  mock.preference.mockImplementation(async (_connection, enabled?: boolean) => consent(enabled ?? false));
  mock.record.mockResolvedValue(true);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('performance reporting', () => {
  it('requires both sign-in and explicit performance consent', async () => {
    const { performanceReporter } = await mod();
    mock.account.mockResolvedValueOnce(null);
    expect(await performanceReporter()).toBeUndefined();
    expect(mock.preference).not.toHaveBeenCalled();
    expect(await performanceReporter()).toBeUndefined();
    expect(mock.preference).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(30_000);
    expect(mock.record).not.toHaveBeenCalled();
  });

  it('batches views and numeric provider usage by feature, provider and level', async () => {
    const { performanceReporter, handlePerformancePreference, modelPerformance } = await mod();
    await handlePerformancePreference({ type: 'setPerformance', enabled: true });
    const record = await performanceReporter();
    record?.('digest', 'gpt-6-luna', -1, { views: 1, reuses: 1 });
    record?.('digest', 'gpt-6-luna', -1, { views: 1, ...modelPerformance({ input: 100, cached: 50, written: 5, output: 25 }) });
    record?.('ask', 'claude-haiku-5-5', null, { views: 1, ...modelPerformance() });
    await vi.advanceTimersByTimeAsync(9_000);
    expect(mock.record).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1_000);
    expect(mock.record).toHaveBeenCalledTimes(1);
    expect(mock.record.mock.calls[0][2]).toEqual([
      { feature: 'digest', provider: 'openai', level: -1, views: 2, reuses: 1, model_requests: 1,
        input_tokens: 100, cached_input_tokens: 50, cache_write_tokens: 5, output_tokens: 25 },
      { feature: 'ask', provider: 'anthropic', level: null, views: 1, reuses: 0, model_requests: 1,
        input_tokens: 0, cached_input_tokens: 0, cache_write_tokens: 0, output_tokens: 0 },
    ]);
  });

  it('drops pending data on withdrawal and invalidates old recorders across opt-out and opt-in', async () => {
    const { performanceReporter, handlePerformancePreference } = await mod();
    await handlePerformancePreference({ type: 'setPerformance', enabled: true });
    const record = await performanceReporter();
    record?.('digest', 'gpt-6-luna', 0, { views: 1, reuses: 1 });
    mock.preference.mockResolvedValueOnce(fail('server', 'Unavailable'));
    await handlePerformancePreference({ type: 'setPerformance', enabled: false });
    expect(await performanceReporter()).toBeUndefined();
    await handlePerformancePreference({ type: 'setPerformance', enabled: true });
    record?.('digest', 'gpt-6-luna', 0, { views: 1 });
    await vi.advanceTimersByTimeAsync(20_000);
    expect(mock.record).not.toHaveBeenCalled();
  });

  it('drops a batch when the account changes before delivery', async () => {
    const { performanceReporter, handlePerformancePreference } = await mod();
    await handlePerformancePreference({ type: 'setPerformance', enabled: true });
    const record = await performanceReporter();
    record?.('debate', 'claude-haiku-5-5', null, { views: 1 });
    mock.account.mockResolvedValue('bob');
    await vi.advanceTimersByTimeAsync(10_000);
    expect(mock.record).not.toHaveBeenCalled();
    expect(await performanceReporter()).toBeUndefined();
  });
});
