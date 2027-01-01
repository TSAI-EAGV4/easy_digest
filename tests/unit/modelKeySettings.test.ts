import { beforeEach, expect, it, vi } from 'vitest';
import { handleModelKey } from '../../src/background/modelKeySettings';
import { fail } from '../../src/background/llm/harness';
import type { ModelProvider } from '../../src/background/modelKeyVault';

const mocks = vi.hoisted(() => {
  const keys: Partial<Record<ModelProvider, string>> = {};
  return {
    keys,
    save: vi.fn(async (provider: ModelProvider, key: string) => { keys[provider] = key; }),
    remove: vi.fn(async (provider: ModelProvider) => { delete keys[provider]; }),
    check: vi.fn(),
  };
});

vi.mock('../../src/background/llm/harness', async (load) => ({
  ...await load<typeof import('../../src/background/llm/harness')>(),
  callStructured: mocks.check,
}));
vi.mock('../../src/background/settings', () => ({
  getSettings: async () => ({}),
  apiKeyFor: async (_settings: unknown, model: string) => mocks.keys[model.startsWith('claude') ? 'anthropic' : 'openai'],
}));
vi.mock('../../src/background/modelKeyVault', () => ({
  saveModelKey: mocks.save,
  removeModelKey: mocks.remove,
  modelKeyPresence: async () => ({ openai: !!mocks.keys.openai, anthropic: !!mocks.keys.anthropic }),
}));

const model = 'gpt-6-luna';
const goodCheck = { ok: true, data: { ok: true } };

beforeEach(() => {
  vi.clearAllMocks();
  mocks.check.mockReset();
  mocks.keys.openai = 'old-fixture-key';
  delete mocks.keys.anthropic;
});

it('tests the candidate and preserves the existing key on failure without leaking provider errors', async () => {
  mocks.check.mockResolvedValueOnce(fail('unknown', 'The provider returned candidate-fixture-key.'));

  const result = await handleModelKey({ type: 'modelKeySave', model, key: ' candidate-fixture-key ' });

  expect(mocks.check).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
    apiKey: 'candidate-fixture-key', model,
  }));
  expect(mocks.save).not.toHaveBeenCalled();
  expect(mocks.keys.openai).toBe('old-fixture-key');
  expect(result.ok).toBe(false);
  expect(JSON.stringify(result)).not.toContain('candidate-fixture-key');
});

it('saves only a passing candidate, then can test the stored credential without rewriting it', async () => {
  mocks.check.mockResolvedValue(goodCheck);

  await expect(handleModelKey({ type: 'modelKeySave', model: 'claude-haiku-5-5', key: 'new-fixture-key' }))
    .resolves.toEqual({ ok: true, data: { openai: true, anthropic: true } });
  expect(mocks.save).toHaveBeenCalledAfter(mocks.check);
  await handleModelKey({ type: 'modelKeyTest', model });

  expect(mocks.save).toHaveBeenCalledExactlyOnceWith('anthropic', 'new-fixture-key');
  expect(mocks.check).toHaveBeenLastCalledWith(expect.objectContaining({ apiKey: 'old-fixture-key', model }));
});

it('applies removal after any earlier pending validation for the same provider', async () => {
  let release!: (result: typeof goodCheck) => void;
  mocks.check.mockReturnValueOnce(new Promise((resolve) => { release = resolve; }));

  const saving = handleModelKey({ type: 'modelKeySave', model, key: 'new-fixture-key' });
  const removing = handleModelKey({ type: 'modelKeyRemove', model });
  await vi.waitFor(() => expect(mocks.check).toHaveBeenCalledOnce());
  expect(mocks.remove).not.toHaveBeenCalled();
  expect(mocks.keys.openai).toBe('old-fixture-key');

  release(goodCheck);
  await Promise.all([saving, removing]);
  expect(mocks.remove).toHaveBeenCalledExactlyOnceWith('openai');
  expect(mocks.keys.openai).toBeUndefined();
});
