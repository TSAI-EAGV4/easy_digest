import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { DEFAULT_SETTINGS } from '../../src/shared/types';

const vault = vi.hoisted(() => ({
  readModelKey: vi.fn(async () => ''),
  saveModelKey: vi.fn(async () => {}),
}));

vi.mock('../../src/background/modelKeyVault', () => vault);
vi.mock('../../src/background/reviewer', () => ({
  REVIEWER_MODEL: 'gpt-6-luna',
  reviewerConnection: async () => undefined,
}));

const configureStorage = (initial?: Record<string, unknown>) => {
  let stored = initial;
  const set = vi.fn(async (values: { settings: Record<string, unknown> }) => {
    stored = structuredClone(values.settings);
  });
  vi.stubGlobal('chrome', { storage: { local: {
    get: async () => ({ settings: structuredClone(stored) }),
    set,
  } } });
  return { set, stored: () => stored };
};

beforeEach(() => {
  vi.resetModules();
  vi.clearAllMocks();
  vi.stubGlobal('__TEST_BUILD__', false);
  vi.stubGlobal('__DEFAULT_MODEL__', DEFAULT_SETTINGS.model);
});

afterEach(() => vi.unstubAllGlobals());

it('merges concurrent changes and lets readers observe queued preference saves', async () => {
  const { stored } = configureStorage();
  const { getSettings, saveSettings } = await import('../../src/background/settings');

  const writes = [
    saveSettings({ theme: 'dark' }),
    saveSettings({ askModel: 'claude-haiku-5-5' }),
    saveSettings({ effort: 'high', fastFirstView: true }),
  ];
  const settings = getSettings();

  await expect(settings).resolves.toMatchObject({
    theme: 'dark', effort: 'high', askModel: 'claude-haiku-5-5', fastFirstView: true,
  });
  await Promise.all(writes);
  expect(stored()).not.toHaveProperty('apiKeyOverride');
});

it('keeps saving after a failed storage write and retains unrelated preferences', async () => {
  const { set } = configureStorage({ theme: 'dark' });
  set.mockRejectedValueOnce(new Error('Storage is unavailable.'));
  const { saveSettings, getSettings } = await import('../../src/background/settings');

  const failed = expect(saveSettings({ priority: true })).rejects.toThrow('Storage is unavailable.');
  await saveSettings({ effort: 'low' });
  await failed;
  await expect(getSettings()).resolves.toMatchObject({ theme: 'dark', effort: 'low', priority: false });
});

it('migrates an older credential before a preference write and keeps it out of storage', async () => {
  const { stored } = configureStorage({
    envModel: DEFAULT_SETTINGS.model,
    model: 'claude-haiku-5-5',
    apiKeyOverride: ' legacy-fixture ',
    library: ['legacy value'],
  });
  const { saveSettings, getSettings } = await import('../../src/background/settings');

  await saveSettings({ effort: 'high' });

  expect(vault.saveModelKey).toHaveBeenCalledExactlyOnceWith('anthropic', 'legacy-fixture');
  expect(stored()).not.toHaveProperty('apiKeyOverride');
  expect(stored()).not.toHaveProperty('library');
  await expect(getSettings()).resolves.toMatchObject({ model: 'claude-haiku-5-5', effort: 'high' });
});

it('keeps the test-build key override through a preference-only patch', async () => {
  vi.stubGlobal('__TEST_BUILD__', true);
  configureStorage();
  const { saveSettings, getSettings } = await import('../../src/background/settings');

  await saveSettings({ theme: 'dark' }, 'test-key');
  await saveSettings({ priority: true });

  await expect(getSettings()).resolves.toMatchObject({ apiKeyOverride: 'test-key', theme: 'dark', priority: true });
});
