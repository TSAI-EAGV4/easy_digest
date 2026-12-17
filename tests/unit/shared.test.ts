import { describe, expect, it } from 'vitest';
import { clampLevel, countWords, hash, normalizeForMatch, normalizeUrl, readingTime, truncateWords } from '../../src/shared/util';
import { missingDeep, showsPoints, toMarkdown, viewWords } from '../../src/shared/view';
import { SAMPLE_DEEP, SAMPLE_DIGEST } from '../../src/shared/sample';
import { digestSchema, deepenSchema, pointRange } from '../../src/background/schema';
import { sanitizeDigest } from '../../src/background/digest';
import type { PageInput } from '../../src/shared/types';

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
    expect(clampLevel(5, -3, 3)).toBe(3);
    expect(clampLevel(-9, -1, 3)).toBe(-1);
  });
});

describe('view', () => {
  it('shows points only from level -1', () => {
    expect(showsPoints(-3)).toBe(false);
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
    const words = ([-3, -2, -1, 0, 1] as const).map((l) => viewWords(SAMPLE_DIGEST, l, {}, {}));
    for (let i = 1; i < words.length; i++) expect(words[i]).toBeGreaterThan(words[i - 1]);
  });
  it('per-point overrides change only that point', () => {
    const md = toMarkdown(SAMPLE_DIGEST, 0, { p2: 1 }, {});
    expect(md).toContain(SAMPLE_DIGEST.points[1].detail);
    expect(md).not.toContain(SAMPLE_DIGEST.points[0].detail);
  });
  it('lists points that still need a deepen call', () => {
    expect(missingDeep(SAMPLE_DIGEST, 0, {}, {})).toEqual([]);
    expect(missingDeep(SAMPLE_DIGEST, 0, { p2: 2, p3: 3 }, SAMPLE_DEEP)).toEqual([{ id: 'p3', level: 3 }]);
    expect(missingDeep(SAMPLE_DIGEST, 2, {}, SAMPLE_DEEP)).toHaveLength(SAMPLE_DIGEST.points.length - 1);
    expect(missingDeep(SAMPLE_DIGEST, -2, { p1: 3 }, {})).toEqual([]);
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
    check(digestSchema(1000));
    check(deepenSchema(['p1', 'p2']));
  });
});

describe('sanitizeDigest', () => {
  const page: PageInput = { url: 'https://ex.com', title: 'T', siteName: '', text: '', wordCount: 100, coveragePct: 40 };
  it('renumbers ids, trims, strips colons and adds the truncation note', () => {
    const d = sanitizeDigest(
      {
        ...SAMPLE_DIGEST,
        title: ' ',
        three_bullets: ['a', 'b', 'c', 'd'],
        points: SAMPLE_DIGEST.points.map((p) => ({ ...p, id: 'x', heading: ` ${p.heading}: ` })),
      },
      page,
    );
    expect(d.title).toBe('T');
    expect(d.three_bullets).toEqual(['a', 'b', 'c']);
    expect(d.points.map((p) => p.id)).toEqual(['p1', 'p2', 'p3', 'p4', 'p5']);
    expect(d.points[0].heading).toBe(SAMPLE_DIGEST.points[0].heading);
    expect(d.coverage_note).toBe('Covers the first 40% of the page.');
  });
});
