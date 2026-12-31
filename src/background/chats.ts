// Every Ask and Debate chat, in chrome.storage.local, so past questions can be opened from any
// page. A small index lists them; each chat's text and steps are stored apart, because they are
// large. chrome.storage.session remembers which chats a page in a tab was showing.

import type { AskState, SavedPage } from '../ui/chat';
import type { ChatInfo, ChatKind } from '../shared/types';
import { askQuestionKey, normalizeUrl } from '../shared/util';

const INDEX = 'chatIndex';
const BODY = 'chat:';
const TAB = 'tab:';
/** How many are kept. A debate itself stays in the library; this is its conversation. */
export const KEEP: Record<ChatKind, number> = { ask: 100, debate: 30 };

type Shown = { view: SavedPage['view'] } & Partial<Record<ChatKind, string>>;

const namespace = (account?: string) => account ? `account:${encodeURIComponent(account)}:` : '';
const indexKey = (account?: string) => namespace(account) + INDEX;
const bodyKey = (account: string | undefined, id: string) => namespace(account) + BODY + id;
const tabKey = (tabId: number, url: string, account?: string) => `${TAB}${tabId}:${namespace(account)}${normalizeUrl(url)}`;
const deletedDebateKey = (account: string | undefined, id: string) => `${namespace(account)}deletedDebate:${id}`;
const deletedAskKey = (account: string | undefined, id: string) => `${namespace(account)}deletedAsk:${id}`;

// One at a time: tabs share the index.
let chain: Promise<unknown> = Promise.resolve();
function locked<T>(fn: () => Promise<T>): Promise<T> {
  const run = chain.then(fn, fn);
  chain = run.catch(() => {});
  return run;
}

const local = async <T>(key: string) => (await chrome.storage.local.get(key))[key] as T | undefined;
const shownAt = async (key: string) => ((await chrome.storage.session.get(key))[key] as Shown | undefined) ?? { view: 'digest' };
const index = async (account?: string) => (await local<ChatInfo[]>(indexKey(account))) ?? [];
const isDeletedAsk = async (account: string | undefined, id: string) => {
  const key = deletedAskKey(account, id);
  return (await chrome.storage.session.get(key))[key] === true;
};

export const loadPage = (tabId: number, url: string, account?: string): Promise<SavedPage> =>
  locked(async () => {
    const shown = await shownAt(tabKey(tabId, url, account));
    const load = async (id?: string) => (id ? ((await local<AskState>(bodyKey(account, id))) ?? null) : null);
    return { view: shown.view, ask: await load(shown.ask), debate: await load(shown.debate) };
  });

export const saveView = (tabId: number, url: string, view: SavedPage['view'], account?: string): Promise<void> =>
  locked(async () => {
    const key = tabKey(tabId, url, account);
    await chrome.storage.session.set({ [key]: { ...(await shownAt(key)), view } });
  });

export const saveChat = (tabId: number, url: string, chat: AskState, shown = true, account?: string): Promise<void> =>
  locked(async () => {
    if (chat.kind === 'ask' && await isDeletedAsk(account, chat.id)) return;
    if (chat.debate) {
      const key = deletedDebateKey(account, chat.debate.id);
      if ((await chrome.storage.session.get(key))[key]) return;
    }
    const begun = chat.turns.length > 0;
    if (shown) {
      const key = tabKey(tabId, url, account);
      const { [chat.kind]: _, ...others } = await shownAt(key);
      await chrome.storage.session.set({ [key]: begun ? { ...others, [chat.kind]: chat.id } : others });
    }
    if (!begun) return;
    const info: ChatInfo = {
      id: chat.id,
      kind: chat.kind,
      page: chat.page!,
      question: chat.turns[0].question,
      turns: chat.turns.length,
      model: chat.model,
      usedAt: chat.usedAt,
      ...(chat.debate ? { debate: chat.debate } : {}),
    };
    const all = [info, ...(await index(account)).filter((c) => c.id !== chat.id)].sort((a, b) => b.usedAt - a.usedAt);
    const old = all.filter((c) => c.kind === chat.kind).slice(KEEP[chat.kind]);
    await chrome.storage.local.set({ [bodyKey(account, chat.id)]: chat, [indexKey(account)]: all.filter((c) => !old.includes(c)) });
    if (old.length) await chrome.storage.local.remove(old.map((c) => bodyKey(account, c.id)));
  });

/** Last used first. */
export const listChats = (kind: ChatKind, account?: string): Promise<ChatInfo[]> => locked(async () => (await index(account)).filter((c) => c.kind === kind));

export const openChat = (id: string, account?: string): Promise<AskState | null> => locked(async () => (await local<AskState>(bodyKey(account, id))) ?? null);

/** On a new question, reuse a successful first answer from the same page and selection. */
export const findAskChat = (url: string, question: string, selected: string, account?: string): Promise<{ id: string } | null> =>
  locked(async () => {
    const page = normalizeUrl(url);
    const query = askQuestionKey(question);
    const matches = (await index(account)).filter((chat) =>
      chat.kind === 'ask' && normalizeUrl(chat.page.url) === page && askQuestionKey(chat.question) === query);
    if (!matches.length) return null;
    const records = await chrome.storage.local.get<Record<string, AskState>>(matches.map(({ id }) => bodyKey(account, id)));
    const match = matches.find(({ id }) => {
      const turn = records[bodyKey(account, id)]?.turns?.[0];
      return !!turn?.answer && turn.selected === selected;
    });
    return match ? { id: match.id } : null;
  });

export const deleteAskChat = (id: string, account?: string): Promise<boolean> =>
  locked(async () => {
    const all = await index(account);
    if (!all.some((c) => c.id === id && c.kind === 'ask')) return false;
    // Other open tabs can still hold this chat. Ignore their queued saves until the browser restarts.
    const deletedKey = deletedAskKey(account, id);
    await chrome.storage.session.set({ [deletedKey]: true });
    const key = bodyKey(account, id);
    try {
      await chrome.storage.local.set({ [key]: null, [indexKey(account)]: all.filter((c) => c.id !== id) });
    } catch (error) {
      await chrome.storage.session.remove(deletedKey).catch(() => {});
      throw error;
    }
    await chrome.storage.local.remove(key).catch(() => {});
    return true;
  });

export const deleteDebateChats = (debateId: string, account?: string): Promise<void> =>
  locked(async () => {
    await chrome.storage.session.set({ [deletedDebateKey(account, debateId)]: true });
    const all = await index(account);
    const remaining = all.filter((chat) => chat.kind !== 'debate' || chat.debate?.id !== debateId);
    if (remaining.length === all.length) return;
    const deleted = all.filter((chat) => !remaining.includes(chat)).map(({ id }) => bodyKey(account, id));
    await chrome.storage.local.set({ [indexKey(account)]: remaining, ...Object.fromEntries(deleted.map((key) => [key, null])) });
    await chrome.storage.local.remove(deleted);
  });

export const clearChats = (account?: string): Promise<number> =>
  locked(async () => {
    const all = await index(account);
    await chrome.storage.local.remove([indexKey(account), ...all.map((c) => bodyKey(account, c.id))]);
    return all.length;
  });

/** A closed tab shows nothing any more; its chats stay. */
export async function forgetTab(tabId: number): Promise<void> {
  const keys = Object.keys(await chrome.storage.session.get(null)).filter((k) => k.startsWith(`${TAB}${tabId}:`));
  if (keys.length) await chrome.storage.session.remove(keys);
}
