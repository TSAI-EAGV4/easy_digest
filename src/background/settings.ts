// Settings stored in chrome.storage.local (SPEC §7).

import { DEFAULT_SETTINGS, isClaude, isKnownModel, type Settings, type SettingsPatch } from '../shared/types';
import type { ModelAccess } from './llm/types';
import { REVIEWER_MODEL, reviewerConnection } from './reviewer';
import { readModelKey, saveModelKey } from './modelKeyVault';

const KEY = 'settings';

type Stored = Partial<Settings> & { envModel?: string; library?: unknown };
let migration: Promise<void> | undefined;
let pendingWrites = Promise.resolve();

function migratePlaintextKey() {
  if (__TEST_BUILD__) return Promise.resolve();
  migration ??= (async () => {
    const stored = (await chrome.storage.local.get(KEY))[KEY] as Stored | undefined;
    if (!stored || !('apiKeyOverride' in stored)) return;
    const { apiKeyOverride, ...settings } = stored;
    const provider = isClaude(stored.model ?? DEFAULT_SETTINGS.model) ? 'anthropic' : 'openai';
    if (apiKeyOverride?.trim() && !(await readModelKey(provider))) await saveModelKey(provider, apiKeyOverride.trim());
    await chrome.storage.local.set({ [KEY]: settings });
  })().catch((error) => {
    migration = undefined;
    throw error;
  });
  return migration;
}

async function readSettings(): Promise<Settings> {
  await migratePlaintextKey();
  const stored = { ...((await chrome.storage.local.get(KEY))[KEY] as Stored | undefined) };
  // A model picked in settings wins, until EASYDIGEST_MODEL in .env changes.
  if (stored.envModel !== __DEFAULT_MODEL__) delete stored.model;
  delete stored.envModel;
  // Only the two offered models; anything older falls back to the default.
  if (stored.model && !isKnownModel(stored.model)) delete stored.model;
  if (stored.askModel && !isKnownModel(stored.askModel)) delete stored.askModel;
  delete stored.library;
  return { ...DEFAULT_SETTINGS, ...stored };
}

export async function getSettings(): Promise<Settings> {
  await pendingWrites;
  return readSettings();
}

function preferenceChanges(patch: SettingsPatch): SettingsPatch {
  const { model, askModel, effort, theme, fastFirstView, priority } = patch;
  if ((model !== undefined && !isKnownModel(model)) || (askModel !== undefined && !isKnownModel(askModel))) {
    throw new Error('Choose an available model in Settings.');
  }
  if ((effort !== undefined && !['low', 'medium', 'high'].includes(effort))
    || (theme !== undefined && !['auto', 'light', 'dark'].includes(theme))
    || (fastFirstView !== undefined && typeof fastFirstView !== 'boolean')
    || (priority !== undefined && typeof priority !== 'boolean')) {
    throw new Error('One or more preferences could not be saved.');
  }
  return {
    ...(model === undefined ? {} : { model }),
    ...(askModel === undefined ? {} : { askModel }),
    ...(effort === undefined ? {} : { effort }),
    ...(theme === undefined ? {} : { theme }),
    ...(fastFirstView === undefined ? {} : { fastFirstView }),
    ...(priority === undefined ? {} : { priority }),
  };
}

/** Merge with the latest preferences inside the worker's write queue. */
export function saveSettings(patch: SettingsPatch, testApiKeyOverride?: string): Promise<void> {
  const result = pendingWrites.then(async () => {
    const changes = preferenceChanges(patch);
    const { apiKeyOverride, ...settings } = await readSettings();
    await chrome.storage.local.set({
      [KEY]: {
        ...settings,
        ...changes,
        ...(__TEST_BUILD__ ? { apiKeyOverride: testApiKeyOverride ?? apiKeyOverride } : {}),
        envModel: __DEFAULT_MODEL__,
      },
    });
  });
  pendingWrites = result.catch(() => {});
  return result;
}

/** The key built in from .env for this model's provider. */
export function envKeyFor(model: string): string {
  return isClaude(model) ? __ANTHROPIC_API_KEY__ : __OPENAI_API_KEY__;
}

/**
 * The key for a model: a key pasted in settings belongs to the digest model's provider
 * and wins over the one built in from .env for that provider.
 */
export async function apiKeyFor(s: Settings, model = s.model): Promise<string> {
  const override = s.apiKeyOverride.trim();
  if (override && isClaude(model) === isClaude(s.model)) return override;
  return (await readModelKey(isClaude(model) ? 'anthropic' : 'openai')) || envKeyFor(model);
}

export async function modelAccessFor(settings: Settings, model = settings.model): Promise<ModelAccess> {
  const apiKey = await apiKeyFor(settings, model);
  if (apiKey || model !== REVIEWER_MODEL) return { apiKey };
  return { apiKey, reviewer: await reviewerConnection() };
}
