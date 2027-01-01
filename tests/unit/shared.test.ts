import { describe, expect, it } from 'vitest';
import { clampLevel, countWords, hash, normalizeForMatch, normalizeUrl, readingTime, truncateWords } from '../../src/shared/util';
import { missingDeep, showsPoints, toMarkdown, viewWords } from '../../src/shared/view';
import { SAMPLE_DEEP, SAMPLE_DIGEST } from '../fixtures/sample-digest';
import { deepenPrompt, zoomPrompt } from '../../src/background/prompts';
import { coreSchema, deepenSchema, zoomSchema, pointRange } from '../../src/background/schema';
import { coreToDigest } from '../../src/background/digest';
import { mergeDigestLevel, savedDigestLevel } from '../../src/shared/view';
import { MAX_LEVEL, MIN_LEVEL, POINT_MIN_LEVEL, type PageInput } from '../../src/shared/types';

describe('normalizeUrl', () => {
  it('drops hash and tracking params, keeps real ones sorted', () => {
    expect(normalizeUrl('https://ex.com/a/?utm_source=x&b=2&a=1#top')).toBe('https://ex.com/a?a=1&b=2');
    expect(normalizeUrl('https://ex.com/?fbclid=1')).toBe('https://ex.com/');
  });
  it('returns non-URLs unchanged', () => {
    expect(normalizeUrl('not a url')).toBe('not a url');
  });
});

describe('text helpers', () => {
  it('hash is stable and short', () => {
    expect(hash('abc')).toBe(hash('abc'));
    expect(hash('abc')).not.toBe(hash('abd'));
    expect(hash('abc')).toMatch(/^[0-9a-f]{8}$/);
  });
  it('counts words', () => {
    expect(countWords('  one two\nthree ')).toBe(3);
    expect(countWords('')).toBe(0);
  });
  it('formats reading time', () => {
    expect(readingTime(10)).toBe('~5 s read');
    expect(readingTime(77)).toBe('~20 s read');
    expect(readingTime(460)).toBe('~2 min read');
  });
  it('truncates to a word budget and reports coverage', () => {
    const t = truncateWords('a b c d e f g h i j', 4);
    expect(t.text).toBe('a b c d');
    expect(t.pct).toBe(40);
    expect(truncateWords('a b', 4)).toEqual({ text: 'a b', pct: 100 });
  });
  it('normalises typography for quote matching', () => {
    expect(normalizeForMatch('It’s  “Great” — really…')).toBe(`it's "great" - really...`);
  });
  it('clamps levels', () => {
    expect(clampLevel(5, MIN_LEVEL, MAX_LEVEL)).toBe(2);
    expect(clampLevel(-5, MIN_LEVEL, MAX_LEVEL)).toBe(-2);
    expect(clampLevel(-5, POINT_MIN_LEVEL, MAX_LEVEL)).toBe(-1);
  });
});

describe('view', () => {
  it('shows points only from level -1', () => {
    expect(showsPoints(-2)).toBe(false);
    expect(showsPoints(-1)).toBe(true);
  });
  it('level 0 markdown has overview, numbered "Heading: summary" and conclusion', () => {
    const md = toMarkdown(SAMPLE_DIGEST, 0, {}, {});
    expect(md).toContain(SAMPLE_DIGEST.overview);
    expect(md).toContain(`1. **${SAMPLE_DIGEST.points[0].heading}:** ${SAMPLE_DIGEST.points[0].summary}`);
    expect(md).toContain(`**In short:** ${SAMPLE_DIGEST.conclusion}`);
  });
  it('word count grows with level', () => {
    const words = ([-2, -1, 0, 1] as const).map((l) => viewWords(SAMPLE_DIGEST, l, {}, {}));
    for (let i = 1; i < words.length; i++) expect(words[i]).toBeGreaterThan(words[i - 1]);
  });
  it('per-point overrides change only that point', () => {
    const md = toMarkdown(SAMPLE_DIGEST, 0, { p2: 1 }, {});
    expect(md).toContain(SAMPLE_DIGEST.points[1].detail);
    expect(md).not.toContain(SAMPLE_DIGEST.points[0].detail);
  });
  it('lists points that still need a deepen call', () => {
    expect(missingDeep(SAMPLE_DIGEST, 0, {}, {})).toEqual([]);
    expect(missingDeep(SAMPLE_DIGEST, 0, { p2: 2, p3: 2 }, SAMPLE_DEEP)).toEqual([{ id: 'p3', level: 2 }]);
    expect(missingDeep(SAMPLE_DIGEST, 2, {}, SAMPLE_DEEP)).toHaveLength(SAMPLE_DIGEST.points.length - 1);
    expect(missingDeep(SAMPLE_DIGEST, -2, { p1: 2 }, {})).toEqual([]);
  });
});

describe('schemas', () => {
  it('scales point count with page length', () => {
    expect(pointRange(300)).toEqual({ min: 4, max: 5 });
    expect(pointRange(10_000)).toEqual({ min: 7, max: 9 });
  });
  it('are strict-mode compatible (every property required, no extras)', () => {
    const check = (s: any) => {
      if (s?.type === 'object') {
        expect(s.additionalProperties).toBe(false);
        expect([...s.required].sort()).toEqual(Object.keys(s.properties).sort());
        Object.values(s.properties).forEach(check);
      }
      if (s?.type === 'array') check(s.items);
    };
    check(coreSchema(1000));
    for (const level of [-2, -1, 1] as const) check(zoomSchema(level, ['p1', 'p2']));
    check(deepenSchema());
  });
  it('builds Outline from the default Digest and keeps the article for other zoom levels', () => {
    const page: PageInput = {
      url: 'https://ex.com', title: 'T', siteName: '', text: 'Original article body', wordCount: 100, coveragePct: 100,
    };
    const outline = zoomPrompt(page, SAMPLE_DIGEST, -1).user;
    expect(outline).not.toContain(page.text);
    expect(outline).toContain(SAMPLE_DIGEST.overview);
    for (const point of SAMPLE_DIGEST.points) {
      expect(outline).toContain(`${point.id}. ${point.heading}: ${point.summary}`);
    }
    expect(zoomPrompt(page, SAMPLE_DIGEST, -2).user).toContain(page.text);
    expect(zoomPrompt(page, SAMPLE_DIGEST, 1).user).toContain(page.text);
  });
  it('every deepen call of a page starts with the same text, so the prompt cache matches', () => {
    const page: PageInput = { url: 'https://ex.com', title: 'T', siteName: '', text: 'Body', wordCount: 100, coveragePct: 100 };
    const a = deepenPrompt(page, SAMPLE_DIGEST, ['p1']);
    const b = deepenPrompt(page, SAMPLE_DIGEST, ['p2', 'p3']);
    expect(a.shared).toBe(b.shared);
    expect(a.shared).toContain('Body');
    expect(b.user).toContain('p2, p3');
  });
  it('core schema streams in reading order: title, overview, points, conclusion', () => {
    expect(Object.keys(coreSchema(1000).properties)).toEqual(['title', 'overview', 'points', 'conclusion']);
  });
});

describe('coreToDigest / mergeDigestLevel', () => {
  const page: PageInput = { url: 'https://ex.com', title: 'T', siteName: '', text: '', wordCount: 100, coveragePct: 40 };
  const core = {
    title: ' ',
    overview: ' Overview. ',
    points: [
      { heading: ' First: ', summary: 'One.', source_quote: '"quoted text"' },
      { heading: 'Second', summary: 'Two.', source_quote: 'more' },
    ],
    conclusion: 'End.',
  };
  it('numbers points, trims, strips colons and quotes, adds the truncation note', () => {
    const d = coreToDigest(core, page);
    expect(d.title).toBe('T');
    expect(d.overview).toBe('Overview.');
    expect(d.points.map((p) => p.id)).toEqual(['p1', 'p2']);
    expect(d.points[0].heading).toBe('First');
    expect(d.points[0].source_quote).toBe('quoted text');
    expect(d.points[0].gist).toBe('');
    expect(d.coverage_note).toBe('Covers the first 40% of the page.');
  });
  it('drops half-streamed points with no heading yet', () => {
    const d = coreToDigest({ ...core, points: [core.points[0], { summary: 'x' } as any] }, page, true);
    expect(d.points).toHaveLength(1);
    expect(d.title).toBe('');
  });
  it('merges levels by id and falls back for missing points', () => {
    const previous = { ...coreToDigest(core, page), takeaway: 'Big idea.' };
    const withBullets = mergeDigestLevel(previous, { level: -2, three_bullets: ['a', 'b', 'c'] });
    const withOutline = mergeDigestLevel(withBullets, {
      level: -1, overview_short: 'Short.', points: [{ id: 'p2', gist: 'Two gist' }],
    });
    expect(savedDigestLevel(withOutline, 1)).toBeNull();
    const d = mergeDigestLevel(withOutline, { level: 1, points: [{ id: 'p2', detail: 'Two detail' }] });
    expect(d.takeaway).toBe(previous.takeaway);
    expect(d.three_bullets).toEqual(['a', 'b', 'c']);
    expect(d.points[1]).toMatchObject({ gist: 'Two gist', detail: 'Two detail', summary: 'Two.' });
    expect(d.points[0]).toMatchObject({ gist: 'First', detail: 'One.' });
  });
});
