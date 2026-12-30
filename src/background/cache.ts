// Digest cache in chrome.storage.local (SPEC §11).
// Key = normalised URL + hash of the extracted text + model, so an edited page
// or a different model gets a fresh digest. Keeps the 50 most recently used.

import type { DeepCache, DeepResult, Digest, PageInput, Topics } from '../shared/types';
import { hash, normalizeUrl } from '../shared/util';

const PREFIX = 'cache:';
const INDEX = 'cacheIndex';
export const MAX_ENTRIES = 50;

export interface CacheEntry {
  url: string;
  model: string;
  digest: Digest;
  deep: DeepCache;
  /** False until levels -3..-1 and +1 have been generated. */
  levelsReady: boolean;
  createdAt: number;
}

// Serialise writes: two deepen calls finishing together must not overwrite each other.
let chain: Promise<unknown> = Promise.resolve();
function locked<T>(fn: () => Promise<T>): Promise<T> {
  const run = chain.then(fn, fn);
  chain = run.catch(() => {});
  return run;
}

export function cacheKey(page: PageInput, model: string): string {
  return PREFIX + hash(`${normalizeUrl(page.url)}|${hash(page.text)}|${model}`);
}

async function index(): Promise<Record<string, number>> {
  return ((await chrome.storage.local.get(INDEX))[INDEX] as Record<string, number>) ?? {};
}

async function touch(key: string, drop: string[] = []) {
  const idx = await index();
  idx[key] = Date.now();
  for (const k of drop) delete idx[k];
  const keys = Object.keys(idx).sort((a, b) => idx[b] - idx[a]);
  const evict = keys.slice(MAX_ENTRIES);
  for (const k of evict) delete idx[k];
  if (evict.length) await chrome.storage.local.remove(evict);
  await chrome.storage.local.set({ [INDEX]: idx });
}

export async function getCached(page: PageInput, model: string): Promise<CacheEntry | null> {
  const key = cacheKey(page, model);
  const entry = (await chrome.storage.local.get(key))[key] as CacheEntry | undefined;
  if (!entry) return null;
  await touch(key);
  return entry;
}

async function write(key: string, entry: CacheEntry | Topics) {
  try {
    await chrome.storage.local.set({ [key]: entry });
  } catch {
    // Storage full: drop the older half and try once more.
    const idx = await index();
    const old = Object.keys(idx)
      .sort((a, b) => idx[a] - idx[b])
      .slice(0, Math.ceil(Object.keys(idx).length / 2));
    await chrome.storage.local.remove(old);
    await touch(key, old);
    await chrome.storage.local.set({ [key]: entry });
  }
  await touch(key);
}

export function putDigest(page: PageInput, model: string, digest: Digest, levelsReady: boolean): Promise<void> {
  return locked(() =>
    write(cacheKey(page, model), { url: page.url, model, digest, deep: {}, levelsReady, createdAt: Date.now() }),
  );
}

/** Store the digest once the background levels call has filled in -3..-1 and +1. */
export function putLevels(page: PageInput, model: string, digest: Digest): Promise<void> {
  return locked(async () => {
    const key = cacheKey(page, model);
    const entry = (await chrome.storage.local.get(key))[key] as CacheEntry | undefined;
    if (!entry) return;
    await write(key, { ...entry, digest, levelsReady: true });
  });
}

/** Merge deepened points into the page's entry (if it is still cached). */
export function putDeep(page: PageInput, model: string, result: DeepResult): Promise<void> {
  return locked(async () => {
    const key = cacheKey(page, model);
    const entry = (await chrome.storage.local.get(key))[key] as CacheEntry | undefined;
    if (!entry) return;
    const lvl = { ...(entry.deep[result.level] ?? {}) };
    for (const p of result.points) lvl[p.id] = p;
    entry.deep = { ...entry.deep, [result.level]: lvl };
    await write(key, entry);
  });
}

// ---------- Suggested debates ----------

const topicsKey = (page: PageInput) => PREFIX + hash(`topics|${normalizeUrl(page.url)}|${hash(page.text)}`);

export async function getTopics(page: PageInput): Promise<Topics | undefined> {
  const key = topicsKey(page);
  return (await chrome.storage.local.get(key))[key] as Topics | undefined;
}

export const putTopics = (page: PageInput, topics: Topics): Promise<void> => locked(() => write(topicsKey(page), topics));

export function clearCache(): Promise<number> {
  return locked(async () => {
    const all = await chrome.storage.local.get(null);
    const keys = Object.keys(all).filter((k) => k.startsWith(PREFIX));
    await chrome.storage.local.remove([...keys, INDEX]);
    return keys.length;
  });
}
