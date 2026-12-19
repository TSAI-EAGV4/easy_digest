// Settings stored in chrome.storage.local (SPEC §7).

import { DEFAULT_SETTINGS, isClaude, type Settings } from '../shared/types';

const KEY = 'settings';

type Stored = Partial<Settings> & { envModel?: string };

export async function getSettings(): Promise<Settings> {
  const stored = { ...((await chrome.storage.local.get(KEY))[KEY] as Stored | undefined) };
  // A model picked in settings wins, until EASYDIGEST_MODEL in .env changes.
  if (stored.envModel !== __DEFAULT_MODEL__) delete stored.model;
  delete stored.envModel;
  return { ...DEFAULT_SETTINGS, ...stored };
}

export async function saveSettings(s: Settings): Promise<void> {
  await chrome.storage.local.set({ [KEY]: { ...s, envModel: __DEFAULT_MODEL__ } });
}

/** The key built in from .env for this model's provider. */
export function envKeyFor(model: string): string {
  return isClaude(model) ? __ANTHROPIC_API_KEY__ : __OPENAI_API_KEY__;
}

/** The key to use: the settings override wins over the one built in from .env. */
export function apiKeyFor(s: Settings): string {
  return s.apiKeyOverride.trim() || envKeyFor(s.model);
}
