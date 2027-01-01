// Settings stored in chrome.storage.local (SPEC §7).

import { DEFAULT_SETTINGS, isClaude, isKnownModel, type Settings } from '../shared/types';
import type { ModelAccess } from './llm/types';
import { REVIEWER_MODEL, reviewerConnection } from './reviewer';
import { readModelKey, saveModelKey } from './modelKeyVault';

const KEY = 'settings';

type Stored = Partial<Settings> & { envModel?: string; library?: unknown };
let migration: Promise<void> | undefined;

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

export async function getSettings(): Promise<Settings> {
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

export async function saveSettings(s: Settings): Promise<void> {
  await migratePlaintextKey();
  const { apiKeyOverride, library: _legacyLibrary, ...settings } = s as Settings & Stored;
  await chrome.storage.local.set({ [KEY]: { ...settings, ...(__TEST_BUILD__ ? { apiKeyOverride } : {}), envModel: __DEFAULT_MODEL__ } });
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
