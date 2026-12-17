import { describe, expect, it } from 'vitest';
import { parsePartialJson } from '../../src/shared/partialJson';

describe('parsePartialJson', () => {
  const full = {
    title: 'Sourdough',
    overview: 'It is "alive", mostly.',
    points: [
      { heading: 'Starter', summary: 'Yeast and bacteria.', source_quote: 'a stable community' },
      { heading: 'Timing', summary: 'Use it at peak.', source_quote: 'at or just before' },
    ],
    conclusion: 'Watch the dough.',
    n: 12,
    ok: true,
  };
  const json = JSON.stringify(full);

  it('parses complete JSON', () => {
    expect(parsePartialJson(json)).toEqual(full);
  });

  it('never throws and is always an object for every prefix', () => {
    for (let i = 1; i <= json.length; i++) {
      const v = parsePartialJson<Record<string, unknown>>(json.slice(0, i));
      if (v !== undefined) expect(typeof v).toBe('object');
    }
  });

  it('grows string values as they stream', () => {
    const cut = json.indexOf('mostly');
    const v = parsePartialJson<any>(json.slice(0, cut + 3));
    expect(v.title).toBe('Sourdough');
    expect(v.overview).toBe('It is "alive", mos');
  });

  it('keeps finished array items and the partial last one', () => {
    const cut = json.indexOf('Use it');
    const v = parsePartialJson<any>(json.slice(0, cut + 3));
    expect(v.points).toHaveLength(2);
    expect(v.points[0]).toEqual(full.points[0]);
    expect(v.points[1]).toEqual({ heading: 'Timing', summary: 'Use' });
  });

  it('drops a dangling key', () => {
    const cut = json.indexOf('"conclusion"') + 5;
    const v = parsePartialJson<any>(json.slice(0, cut));
    expect(v.conclusion).toBeUndefined();
    expect(v.points).toHaveLength(2);
  });

  it('handles escapes cut in the middle', () => {
    const v = parsePartialJson<any>('{"a":"say \\');
    expect(v).toEqual({ a: 'say ' });
  });
});
