// Ask chats per tab and page, in chrome.storage.session: kept in memory only, and
// removed when the tab closes (or with the browser).

import { normalizeUrl } from '../shared/util';
import type { SavedChat } from '../ui/chat';

const PREFIX = 'chat:';
const tabPrefix = (tabId: number) => `${PREFIX}${tabId}:`;
const keyOf = (tabId: number, url: string) => tabPrefix(tabId) + normalizeUrl(url);

type Entry = SavedChat & { savedAt: number };

export async function loadChat(tabId: number, url: string): Promise<SavedChat | null> {
  const key = keyOf(tabId, url);
  return ((await chrome.storage.session.get(key))[key] as Entry | undefined) ?? null;
}

export async function saveChat(tabId: number, url: string, chat: SavedChat): Promise<void> {
  const key = keyOf(tabId, url);
  if (!chat.state.turns.length && !chat.older?.length) return chrome.storage.session.remove(key);
  let entry: Entry = { ...chat, savedAt: Date.now() };
  for (;;) {
    try {
      return await chrome.storage.session.set({ [key]: entry });
    } catch (e) {
      // Chrome allows about 10 MB in all: make room by dropping the page used longest ago,
      // then this page's own oldest chats.
      const all = (await chrome.storage.session.get(null)) as Record<string, Entry>;
      const oldest = Object.keys(all)
        .filter((k) => k.startsWith(PREFIX) && k !== key)
        .sort((a, b) => all[a].savedAt - all[b].savedAt)[0];
      if (oldest) await chrome.storage.session.remove(oldest);
      else if (entry.older?.length) entry = { ...entry, older: entry.older.slice(0, -1) };
      else throw e;
    }
  }
}

export async function forgetTab(tabId: number): Promise<void> {
  const keys = Object.keys(await chrome.storage.session.get(null)).filter((k) => k.startsWith(tabPrefix(tabId)));
  if (keys.length) await chrome.storage.session.remove(keys);
}
