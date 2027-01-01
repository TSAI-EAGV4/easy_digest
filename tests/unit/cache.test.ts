import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  MAX_ENTRIES, cacheKey, deleteSavedDigest, digestGeneration, getCached, getLatestDigestForUrl, getSavedDigest,
  listSavedDigests, putDeep, putDigest, putLevel, putTopics, type CacheEntry,
} from '../../src/background/cache';
import type { PageInput, Topics } from '../../src/shared/types';

const MODEL = 'gpt-6-luna';
const page = (url = 'https://example.com/article'): PageInput => ({
  url, title: 'The article', siteName: 'example.com', text: 'A reading excerpt.', wordCount: 3, coveragePct: 100,
});

function saved(url: string, title: string, createdAt: number): CacheEntry {
  return {
    url,
    model: MODEL,
    digest: {
      title,
      takeaway: '',
      three_bullets: [],
      overview_short: '',
      overview: 'An overview of the page.',
      points: [{ id: 'p1', heading: 'An argument', gist: '', summary: 'The argument in brief.', detail: '', source_quote: '' }],
      conclusion: 'The main conclusion.',
      coverage_note: '',
    },
    deep: {},
    createdAt,
  };
}

describe('saved digests', () => {
  let stored: Record<string, unknown>;
  const get = vi.fn(async (keys: string | string[]) => {
    const selected = typeof keys === 'string' ? [keys] : keys;
    return structuredClone(Object.fromEntries(
      selected.filter((key) => Object.hasOwn(stored, key)).map((key) => [key, stored[key]]),
    ));
  });
  const set = vi.fn(async (patch: Record<string, unknown>) => { Object.assign(stored, structuredClone(patch)); });
  const remove = vi.fn(async (keys: string | string[]) => {
    for (const key of typeof keys === 'string' ? [keys] : keys) delete stored[key];
  });

  beforeEach(() => {
    stored = {};
    vi.clearAllMocks();
    vi.stubGlobal('chrome', { storage: { local: { get, set, remove } } });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('lists digest metadata by creation date, excluding topics, corrupt records, and untracked keys', async () => {
    const url = 'https://example.com/article';
    stored = {
      cacheIndex: { 'cache:00000001': 500, 'cache:00000002': 100, 'cache:00000003': 200, 'cache:00000004': 300, settings: 400 },
      'cache:00000001': { ...saved(url, 'Older digest', 100), levelsReady: true },
      'cache:00000002': { ...saved(url, 'New digest', 300), levelsReady: false },
      'cache:00000003': { topics: [] },
      'cache:00000004': { ...saved(url, 'Damaged digest', 900), digest: { title: 'Damaged digest', points: null } },
      'cache:00000005': saved(url, 'Untracked digest', 1_000),
      settings: saved(url, 'Unrelated storage', 1_000),
    };
    const before = structuredClone(stored);

    expect(await listSavedDigests()).toEqual([
      { key: 'cache:00000002', title: 'New digest', url, model: 'gpt-6-luna', createdAt: 300 },
      { key: 'cache:00000001', title: 'Older digest', url, model: 'gpt-6-luna', createdAt: 100 },
    ]);
    expect(get.mock.calls).toEqual([['cacheIndex'], [['cache:00000001', 'cache:00000002', 'cache:00000003', 'cache:00000004']]]);
    expect(set).not.toHaveBeenCalled();
    expect(remove).not.toHaveBeenCalled();
    expect(stored).toEqual(before);
  });

  it('opens the exact cache key and supports entries saved before levelsReady existed', async () => {
    const older = saved('https://example.com/article', 'Older format', 100);
    stored = { 'cache:0000face': older, 'cache:0000babe': { topics: [] } };

    expect(await getSavedDigest('cacheIndex')).toBeNull();
    expect(await getSavedDigest('cache:0000face-extra')).toBeNull();
    expect(await getSavedDigest('cache:0000FACE')).toBeNull();
    expect(get).not.toHaveBeenCalled();
    expect(await getSavedDigest('cache:0000face')).toEqual(older);
    expect(await getSavedDigest('cache:0000babe')).toBeNull();
    expect(await getSavedDigest('cache:00000000')).toBeNull();
    expect(set).not.toHaveBeenCalled();
  });

  it('finds the newest saved version of the normalized URL across models', async () => {
    const older = saved('https://example.com/article/?section=a&view=large#earlier', 'Older version', 100);
    const newer = { ...saved('https://example.com/article?utm_source=weekly&view=large&section=a', 'Newer version', 300),
      model: 'claude-haiku-5-5', levelsReady: false };
    stored = {
      cacheIndex: { 'cache:00000001': 500, 'cache:00000002': 300, 'cache:00000003': 600 },
      'cache:00000001': older,
      'cache:00000002': newer,
      'cache:00000003': saved('https://example.com/article?section=b&view=large', 'Another page', 600),
    };

    expect(await getLatestDigestForUrl('https://example.com/article?section=a&view=large&fbclid=tracked#heading')).toEqual({ key: 'cache:00000002', entry: newer });
    expect(await getLatestDigestForUrl('https://example.com/article?section=c&view=large')).toBeNull();
    expect(set).not.toHaveBeenCalled();
  });

  it('removes the digest and its index entry before subsequent cache updates and reads', async () => {
    const article = page();
    const { digest } = saved(article.url, 'An in-progress digest', 100);
    const key = cacheKey(article, MODEL);
    const entry = await putDigest(article, MODEL, digest);
    const ref = { cacheKey: key, generation: digestGeneration(entry) };
    const deleted = deleteSavedDigest(key);
    await Promise.all([
      putLevel(ref, { level: -2, three_bullets: ['One.', 'Two.', 'Three.'] }),
      putDeep(ref, { level: 2, points: [{ id: 'p1', blocks: [], figures: [], quotes: [] }] }),
    ]);

    expect(await deleted).toBe(true);
    expect(stored.cacheIndex).toEqual({});
    expect(stored[key]).toBeUndefined();
    expect(await getCached(article, MODEL)).toBeNull();
    expect(await getLatestDigestForUrl(article.url)).toBeNull();
    expect(await listSavedDigests()).toEqual([]);
    expect(await deleteSavedDigest(key)).toBe(false);
  });

  it('merges separate zoom levels without writing results into a regenerated Digest', async () => {
    const article = page();
    const { digest } = saved(article.url, 'Original', 100);
    const key = cacheKey(article, MODEL);
    const original = await putDigest(article, MODEL, digest);
    const oldRef = { cacheKey: key, generation: digestGeneration(original) };
    const regenerated = await putDigest(article, MODEL, { ...digest, title: 'Regenerated' });
    const ref = { cacheKey: key, generation: digestGeneration(regenerated) };
    const [stale, outlined, explained] = await Promise.all([
      putLevel(oldRef, { level: -2, three_bullets: ['Stale', 'Invalid', 'Discarded'] }),
      putLevel(ref, { level: -1, overview_short: 'New outline', points: [{ id: 'p1', gist: 'New gist' }] }),
      putLevel(ref, { level: 1, points: [{ id: 'p1', detail: 'New detail' }] }),
    ]);
    expect([stale, outlined, explained]).toEqual([false, true, true]);
    expect((await getSavedDigest(key))?.digest).toMatchObject({
      title: 'Regenerated', overview_short: 'New outline', three_bullets: [],
      points: [{ id: 'p1', gist: 'New gist', detail: 'New detail' }],
    });
  });

  it('does not delete topic suggestions when given their shared cache-key format', async () => {
    const key = 'cache:0000face';
    stored = { cacheIndex: { [key]: 100 }, [key]: { topics: [] } };

    expect(await deleteSavedDigest(key)).toBe(false);
    expect(remove).not.toHaveBeenCalled();
    expect(set).not.toHaveBeenCalled();
  });

  it('retains digests when new topics evict old topic records from the legacy mixed cache', async () => {
    const article = page();
    const key = cacheKey(article, MODEL);
    const legacyTopic = 'cache:0000face';
    const topics: Topics = { topics: [], step: { type: 'thinking', step: 1 } };
    stored = {
      cacheIndex: { [key]: 100, [legacyTopic]: 101 },
      [key]: saved(article.url, 'A legacy digest', 100),
      [legacyTopic]: topics,
    };

    for (let i = 0; i < MAX_ENTRIES - 1; i++) {
      const other = page('https://example.com/digest-' + i);
      await putDigest(other, MODEL, saved(other.url, 'Another digest', 0).digest);
    }
    for (let i = 0; i < 21; i++) await putTopics(page('https://example.com/topic-' + i), topics);

    const digests = await listSavedDigests();
    expect(digests).toHaveLength(MAX_ENTRIES);
    expect(digests.map(({ key }) => key)).toContain(key);
    expect(stored[legacyTopic]).toBeUndefined();
    expect(Object.values(stored.cacheIndex as Record<string, { kind: string }>).filter(({ kind }) => kind === 'topic')).toHaveLength(20);

    await putDigest(page('https://example.com/final'), MODEL, saved(article.url, 'New digest', 0).digest);
    expect(await getSavedDigest(key)).toBeNull();
    expect(await listSavedDigests()).toHaveLength(MAX_ENTRIES);
  });
});
