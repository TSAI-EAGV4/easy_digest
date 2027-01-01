import { researchArgs, type NoServer, type ResearchClient } from './mcp';
import { bad, type ToolOutput } from './tools';

const CACHE_KEY = 'webResearchCache:v1';
const TTL_MS = 10 * 60 * 1000;
const MAX_ENTRIES = 32;
const MAX_RESULT_CHARS = 32_000;

type Success = Extract<ToolOutput, { ok: true }>;
type Entry = { expiresAt: number; result: Success };
type Cache = Record<string, Entry>;

interface ResearchCacheScope {
  scope: string;
  canReuse: () => Promise<boolean>;
}

const inFlight = new Map<string, Promise<ToolOutput>>();
let pendingWrite = Promise.resolve();

async function getEntries(): Promise<Cache> {
  const stored = (await chrome.storage.session.get(CACHE_KEY))[CACHE_KEY] as Cache | undefined;
  return stored ?? {};
}

async function requestKey(scope: string, name: string, args: unknown): Promise<string> {
  const request = new TextEncoder().encode(JSON.stringify([scope, name, args]));
  const digest = await crypto.subtle.digest('SHA-256', request);
  return btoa(String.fromCharCode(...new Uint8Array(digest)));
}

function remember(key: string, result: Success) {
  if (JSON.stringify(result).length > MAX_RESULT_CHARS) return;
  pendingWrite = pendingWrite.then(async () => {
    const entries = await getEntries();
    const now = Date.now();
    const fresh = Object.entries(entries).filter(([entryKey, { expiresAt }]) => entryKey !== key && expiresAt > now);
    fresh.sort(([, a], [, b]) => b.expiresAt - a.expiresAt);
    const cache = Object.fromEntries(fresh.slice(0, MAX_ENTRIES - 1));
    cache[key] = { result, expiresAt: now + TTL_MS };
    await chrome.storage.session.set({ [CACHE_KEY]: cache });
  }).catch(() => {});
  return pendingWrite;
}

function lookup(key: string, call: () => Promise<ToolOutput>): Promise<ToolOutput> {
  const existing = inFlight.get(key);
  if (existing) return existing;
  const result = (async () => {
    const entries = await getEntries().catch(() => ({} as Cache));
    const cached = entries[key];
    if (cached?.expiresAt > Date.now() && cached.result?.ok) return cached.result;

    const fresh = await call();
    if (fresh.ok) await remember(key, fresh);
    return fresh;
  })().finally(() => {
    inFlight.delete(key);
  });
  inFlight.set(key, result);
  return result;
}

/** Share identical web lookups within a profile and retain reads for local quote verification. */
export function cachedResearch(client: ResearchClient | NoServer, cache: ResearchCacheScope) {
  if ('problem' in client) return { client, readSource: undefined };

  const reads = new Map<string, Promise<ToolOutput>>();
  const call = async (name: string, args: unknown): Promise<ToolOutput> => {
    const normalized = researchArgs(name, args);
    if (!normalized || !await cache.canReuse()) return client.call(name, args);

    const key = await requestKey(cache.scope, name, normalized);
    const existing = reads.get(key);
    const result = existing ?? lookup(key, () => client.call(name, args));
    // Keep source text within this run for quote verification, even if local storage is full.
    if (!existing && name === 'read_url') {
      reads.set(key, result);
      void result.then((value) => {
        if (!value.ok) reads.delete(key);
      }, () => { reads.delete(key); });
    }

    const value = await result;
    return await cache.canReuse() ? value
      : bad('Verify your EasyDigest sign-in to continue web research.', 'Check your account under Settings.');
  };

  return {
    readSource: (url: string) => call('read_url', { url }),
    client: { tools: client.tools, call },
  };
}
