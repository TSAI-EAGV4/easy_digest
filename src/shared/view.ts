// Pure functions that decide what is shown at each zoom level.
// Used by the overlay (rendering + reading time) and by "Copy as Markdown".

import type { DeepCache, DeepPoint, Digest, DigestPoint, Level } from './types';
import { countWords, readingTime } from './util';

export type PointLevels = Record<string, Level>;

/** Whether the numbered points are visible at this global level. */
export function showsPoints(global: Level): boolean {
  return global >= -1;
}

/** The level a point is rendered at: its own override, else the global level. */
export function effectiveLevel(id: string, global: Level, pointLevels: PointLevels): Level {
  return pointLevels[id] ?? global;
}

export function deepFor(deep: DeepCache, level: Level, id: string): DeepPoint | undefined {
  if (level !== 2 && level !== 3) return undefined;
  return deep[level]?.[id];
}

function pointMarkdown(p: DigestPoint, n: number, level: Level, deep: DeepCache): string {
  if (level <= -1) return `${n}. **${p.heading}:** ${p.gist}`;
  if (level === 0) return `${n}. **${p.heading}:** ${p.summary}`;
  const d = deepFor(deep, level, p.id);
  if (level === 1 || !d) return `${n}. **${p.heading}**\n\n   ${p.detail}`;
  const lines = [`${n}. **${p.heading}**`, ''];
  for (const b of d.blocks) lines.push(`   - **${b.heading}:** ${b.text}`);
  if (d.figures.length) {
    lines.push('', '   Key figures:');
    for (const f of d.figures) lines.push(`   - ${f}`);
  }
  for (const q of d.quotes) lines.push('', `   > ${q}`);
  return lines.join('\n');
}

/** The current view as Markdown (also the basis for word counts). */
export function toMarkdown(
  digest: Digest,
  global: Level,
  pointLevels: PointLevels,
  deep: DeepCache,
): string {
  const out: string[] = [`# ${digest.title}`, ''];
  if (global === -3) {
    out.push(digest.takeaway);
  } else if (global === -2) {
    for (const b of digest.three_bullets) out.push(`- ${b}`);
  } else {
    out.push(global === -1 ? digest.overview_short : digest.overview, '');
    digest.points.forEach((p, i) => {
      out.push(pointMarkdown(p, i + 1, effectiveLevel(p.id, global, pointLevels), deep), '');
    });
    if (global >= 0 && digest.conclusion) out.push(`**In short:** ${digest.conclusion}`);
  }
  if (digest.coverage_note) out.push('', `_${digest.coverage_note}_`);
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
}

/** Word count of the visible text (Markdown syntax stripped, title excluded). */
export function viewWords(
  digest: Digest,
  global: Level,
  pointLevels: PointLevels,
  deep: DeepCache,
): number {
  const md = toMarkdown(digest, global, pointLevels, deep)
    .split('\n')
    .slice(1)
    .join(' ')
    .replace(/[*_>#-]+/g, ' ');
  return countWords(md);
}

export function viewReadingTime(
  digest: Digest,
  global: Level,
  pointLevels: PointLevels,
  deep: DeepCache,
): string {
  return readingTime(viewWords(digest, global, pointLevels, deep));
}

/** IDs of points that need a deepen call to render at their current level. */
export function missingDeep(
  digest: Digest,
  global: Level,
  pointLevels: PointLevels,
  deep: DeepCache,
): Array<{ id: string; level: 2 | 3 }> {
  if (!showsPoints(global)) return [];
  const out: Array<{ id: string; level: 2 | 3 }> = [];
  for (const p of digest.points) {
    const lvl = effectiveLevel(p.id, global, pointLevels);
    if ((lvl === 2 || lvl === 3) && !deep[lvl]?.[p.id]) out.push({ id: p.id, level: lvl });
  }
  return out;
}
