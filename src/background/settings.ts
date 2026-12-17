// Settings stored in chrome.storage.local (SPEC §7).

import { DEFAULT_SETTINGS, type Settings } from '../shared/types';

const KEY = 'settings';

export async function getSettings(): Promise<Settings> {
  const stored = (await chrome.storage.local.get(KEY))[KEY] as Partial<Settings> | undefined;
  return { ...DEFAULT_SETTINGS, ...(stored ?? {}) };
}

export async function saveSettings(s: Settings): Promise<void> {
  await chrome.storage.local.set({ [KEY]: s });
}

/** The key to use: the settings override wins over the one built in from .env. */
export function apiKeyFor(s: Settings): string {
  return s.apiKeyOverride.trim() || __OPENAI_API_KEY__;
}
