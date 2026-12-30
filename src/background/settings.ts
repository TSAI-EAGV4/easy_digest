// Settings stored in chrome.storage.local (SPEC §7).

import { DEFAULT_SETTINGS, isClaude, isKnownModel, type Settings } from '../shared/types';

const KEY = 'settings';

type Stored = Partial<Settings> & { envModel?: string };

export async function getSettings(): Promise<Settings> {
  const stored = { ...((await chrome.storage.local.get(KEY))[KEY] as Stored | undefined) };
  // A model picked in settings wins, until EASYDIGEST_MODEL in .env changes.
  if (stored.envModel !== __DEFAULT_MODEL__) delete stored.model;
  delete stored.envModel;
  // Only the two offered models; anything older falls back to the default.
  if (stored.model && !isKnownModel(stored.model)) delete stored.model;
  if (stored.askModel && !isKnownModel(stored.askModel)) delete stored.askModel;
  if (stored.library && !['full', 'read', 'off'].includes(stored.library)) delete stored.library;
  return { ...DEFAULT_SETTINGS, ...stored };
}

export async function saveSettings(s: Settings): Promise<void> {
  await chrome.storage.local.set({ [KEY]: { ...s, envModel: __DEFAULT_MODEL__ } });
}

/** The key built in from .env for this model's provider. */
export function envKeyFor(model: string): string {
  return isClaude(model) ? __ANTHROPIC_API_KEY__ : __OPENAI_API_KEY__;
}

/**
 * The key for a model: a key pasted in settings belongs to the digest model's provider
 * and wins over the one built in from .env for that provider.
 */
export function apiKeyFor(s: Settings, model = s.model): string {
  const override = s.apiKeyOverride.trim();
  return (override && isClaude(model) === isClaude(s.model) ? override : '') || envKeyFor(model);
}
