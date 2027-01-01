// Digest cache in chrome.storage.local (SPEC §11).
// Key = normalised URL + hash of the extracted text + model, so an edited page
// or a different model can keep a distinct version. Debate topic suggestions have their own limit.

import type { DeepCache, DeepResult, Digest, DigestLevelOutput, DigestRef, PageInput, SavedDigest, SavedDigestData, Topics } from '../shared/types';
import { hash, normalizeUrl } from '../shared/util';
import { validate } from '../shared/validate';
import { mergeDigestLevel } from '../shared/view';
import { deepenSchema } from './schema';

const PREFIX = 'cache:';
const CACHE_KEY = /^cache:[0-9a-f]{8}$/;
const INDEX = 'cacheIndex';
export const MAX_ENTRIES = 50;
const MAX_TOPICS = 20;

type CacheKind = 'digest' | 'topic';
type IndexedEntry = { usedAt: number; kind: CacheKind };
/** Before digests and topics had separate limits, the index held timestamps alone. */
type CacheIndex = Record<string, IndexedEntry | number>;

export interface CacheEntry {
  url: string;
  model: string;
  digest: Digest;
  deep: DeepCache;
  /** Retained when reading records from the eager level generation release. */
  levelsReady?: boolean;
  generation?: string;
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

async function index(): Promise<CacheIndex> {
  return ((await chrome.storage.local.get(INDEX))[INDEX] as CacheIndex) ?? {};
}

async function indexWithKinds(): Promise<Record<string, IndexedEntry>> {
  const items = Object.entries(await index()).filter(([key]) => CACHE_KEY.test(key));
  const legacy = items.filter(([, item]) => typeof item === 'number').map(([key]) => key);
  const cache = legacy.length ? await chrome.storage.local.get(legacy) : {};
  const updated: Record<string, IndexedEntry> = {};
  for (const [key, item] of items) {
    if (typeof item === 'number') {
      if (!Object.hasOwn(cache, key)) continue;
      const entry: unknown = cache[key];
      const kind = record(entry) && Array.isArray(entry.topics) ? 'topic' : 'digest';
      updated[key] = { usedAt: item, kind };
    } else if (item && Number.isFinite(item.usedAt) && (item.kind === 'digest' || item.kind === 'topic')) {
      updated[key] = item;
    }
  }
  return updated;
}

async function touch(key: string, kind: CacheKind) {
  const idx = await indexWithKinds();
  idx[key] = { usedAt: Date.now(), kind };
  const keys = Object.keys(idx).sort((a, b) => idx[b].usedAt - idx[a].usedAt);
  const evict = [
    ...keys.filter((key) => idx[key].kind === 'digest').slice(MAX_ENTRIES),
    ...keys.filter((key) => idx[key].kind === 'topic').slice(MAX_TOPICS),
  ];
  for (const k of evict) delete idx[k];
  if (evict.length) await chrome.storage.local.remove(evict);
  await chrome.storage.local.set({ [INDEX]: idx });
}

export function getCached(page: PageInput, model: string): Promise<CacheEntry | null> {
  return locked(async () => {
    const key = cacheKey(page, model);
    const entry = await getSavedDigest(key);
    if (entry) await touch(key, 'digest');
    return entry;
  });
}

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

const hasStrings = (value: Record<string, unknown>, keys: string[]) => keys.every((key) => typeof value[key] === 'string');
const deepPointSchema = deepenSchema().properties.points.items;

function isSavedEntry(value: unknown): value is CacheEntry {
  if (!record(value)) return false;
  const { url, model, digest, deep, levelsReady, createdAt, generation } = value;
  if (typeof url !== 'string' || !URL.canParse(url) || typeof model !== 'string' || !model.trim()
    || typeof createdAt !== 'number' || !Number.isFinite(createdAt)
    || (levelsReady !== undefined && typeof levelsReady !== 'boolean')
    || (generation !== undefined && typeof generation !== 'string')) return false;

  if (!record(digest) || !hasStrings(digest, ['title', 'takeaway', 'overview_short', 'overview', 'conclusion', 'coverage_note'])
    || !Array.isArray(digest.three_bullets) || !digest.three_bullets.every((bullet) => typeof bullet === 'string')
    || !Array.isArray(digest.points) || !digest.points.every((point) =>
      record(point) && hasStrings(point, ['id', 'heading', 'gist', 'summary', 'detail', 'source_quote']))) return false;

  return record(deep) && [deep[2], deep[3]].every((level) => level === undefined
    || (record(level) && Object.values(level).every((point) => !validate(point, deepPointSchema).length)));
}

/** Reopening or listing history never changes the cache or its eviction order. */
export async function getSavedDigest(key: string): Promise<CacheEntry | null> {
  if (typeof key !== 'string' || !CACHE_KEY.test(key)) return null;
  const value: unknown = (await chrome.storage.local.get(key))[key];
  return isSavedEntry(value) ? value : null;
}

async function savedEntries(): Promise<Array<{ key: string; entry: CacheEntry }>> {
  const keys = Object.entries(await index())
    .filter(([key, item]) => CACHE_KEY.test(key) && !(record(item) && item.kind === 'topic'))
    .map(([key]) => key);
  if (!keys.length) return [];
  const values = await chrome.storage.local.get(keys);
  return keys.flatMap((key) => {
    const entry: unknown = values[key];
    return isSavedEntry(entry) ? [{ key, entry }] : [];
  }).sort((a, b) => b.entry.createdAt - a.entry.createdAt);
}

export async function listSavedDigests(): Promise<SavedDigest[]> {
  return (await savedEntries()).map(({ key, entry: { url, model, createdAt, digest } }) =>
    ({ key, title: digest.title, url, model, createdAt }));
}

export async function getLatestDigestForUrl(url: string) {
  const normalized = normalizeUrl(url);
  return (await savedEntries()).find(({ entry }) => normalizeUrl(entry.url) === normalized) ?? null;
}

export function deleteSavedDigest(key: string): Promise<boolean> {
  return locked(async () => {
    if (!(await getSavedDigest(key))) return false;
    const idx = await index();
    delete idx[key];
    await chrome.storage.local.remove(key);
    await chrome.storage.local.set({ [INDEX]: idx });
    return true;
  });
}

async function write(key: string, entry: CacheEntry | Topics, kind: CacheKind) {
  try {
    await chrome.storage.local.set({ [key]: entry });
  } catch {
    // Reclaim space from the same kind, keeping saved digests safe from topic writes.
    const idx = await indexWithKinds();
    const keys = Object.keys(idx).filter((other) => other !== key && idx[other].kind === kind);
    const old = keys.sort((a, b) => idx[a].usedAt - idx[b].usedAt).slice(0, Math.ceil(keys.length / 2));
    if (old.length) {
      for (const other of old) delete idx[other];
      await chrome.storage.local.remove(old);
      await chrome.storage.local.set({ [INDEX]: idx });
    }
    await chrome.storage.local.set({ [key]: entry });
  }
  await touch(key, kind);
}

export function digestGeneration(entry: CacheEntry): string {
  return entry.generation ?? `saved:${entry.createdAt}`;
}

export function savedDigestData(key: string, entry: CacheEntry): SavedDigestData {
  const { digest, deep, model } = entry;
  return { digest, deep, model, cacheKey: key, generation: digestGeneration(entry) };
}

export function putDigest(page: PageInput, model: string, digest: Digest): Promise<CacheEntry> {
  return locked(async () => {
    const entry: CacheEntry = { url: page.url, model, digest, deep: {}, generation: crypto.randomUUID(), createdAt: Date.now() };
    await write(cacheKey(page, model), entry, 'digest');
    return entry;
  });
}

/** Merge against the latest saved fields, but never update a different generation. */
function updateDigest(ref: DigestRef, update: (entry: CacheEntry) => CacheEntry): Promise<boolean> {
  return locked(async () => {
    const entry = await getSavedDigest(ref.cacheKey);
    if (!entry || digestGeneration(entry) !== ref.generation) return false;
    await write(ref.cacheKey, update(entry), 'digest');
    return true;
  });
}

export function putLevel(ref: DigestRef, result: DigestLevelOutput): Promise<boolean> {
  return updateDigest(ref, (entry) => ({ ...entry, digest: mergeDigestLevel(entry.digest, result) }));
}

/** Merge deepened points into the same saved generation. */
export function putDeep(ref: DigestRef, result: DeepResult): Promise<boolean> {
  return updateDigest(ref, (entry) => {
    const lvl = { ...(entry.deep[result.level] ?? {}) };
    for (const p of result.points) lvl[p.id] = p;
    return { ...entry, deep: { ...entry.deep, [result.level]: lvl } };
  });
}

// ---------- Suggested debates ----------

const topicsKey = (page: PageInput) => PREFIX + hash(`topics|${normalizeUrl(page.url)}|${hash(page.text)}`);

export async function getTopics(page: PageInput): Promise<Topics | undefined> {
  const key = topicsKey(page);
  return (await chrome.storage.local.get(key))[key] as Topics | undefined;
}

export const putTopics = (page: PageInput, topics: Topics): Promise<void> => locked(() => write(topicsKey(page), topics, 'topic'));

export function clearCache(): Promise<number> {
  return locked(async () => {
    const all = await chrome.storage.local.get(null);
    const keys = Object.keys(all).filter((k) => k.startsWith(PREFIX));
    await chrome.storage.local.remove([...keys, INDEX]);
    return keys.length;
  });
}
