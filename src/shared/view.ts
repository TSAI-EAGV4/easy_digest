// Pure functions that decide what is shown at each zoom level.
// Used by the overlay (rendering + reading time) and by "Copy as Markdown".

import type { DeepCache, DeepPoint, Digest, DigestLevelOutput, DigestPoint, DigestZoom, Level } from './types';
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

/** Read the generated fields directly so legacy and partially completed entries still work. */
export function savedDigestLevel(digest: Digest, level: DigestZoom): DigestLevelOutput | null {
  if (level === -2) return digest.three_bullets.length ? { level, three_bullets: digest.three_bullets } : null;
  if (level === -1) {
    const points = digest.points.map(({ id, gist }) => ({ id, gist }));
    return digest.overview_short && points.every(({ gist }) => gist) ? { level, overview_short: digest.overview_short, points } : null;
  }
  const points = digest.points.map(({ id, detail }) => ({ id, detail }));
  return points.every(({ detail }) => detail) ? { level, points } : null;
}

export function mergeDigestLevel(digest: Digest, output: DigestLevelOutput): Digest {
  if (output.level === -2) return { ...digest, three_bullets: output.three_bullets };
  if (output.level === -1) {
    const gists = new Map(output.points.map(({ id, gist }) => [id, gist]));
    return { ...digest, overview_short: output.overview_short, points: digest.points.map((p) => ({ ...p, gist: gists.get(p.id) || p.heading })) };
  }
  const details = new Map(output.points.map(({ id, detail }) => [id, detail]));
  return { ...digest, points: digest.points.map((p) => ({ ...p, detail: details.get(p.id) || p.summary })) };
}

export function deepFor(deep: DeepCache, level: Level, id: string): DeepPoint | undefined {
  return level === 2 ? deep[2]?.[id] : undefined;
}

function pointMarkdown(p: DigestPoint, n: number, level: Level, deep: DeepCache): string {
  if (level <= -1) return p.gist ? `${n}. **${p.heading}:** ${p.gist}` : `${n}. **${p.heading}**`;
  if (level === 0) return `${n}. **${p.heading}:** ${p.summary}`;
  const d = deepFor(deep, level, p.id);
  if (level === 1 || !d) return `${n}. **${p.heading}**\n\n   ${p.detail || p.summary}`;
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
  if (global === -2) {
    for (const b of digest.three_bullets) out.push(`- ${b}`);
  } else {
    out.push(global === -1 ? digest.overview_short || digest.overview : digest.overview, '');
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
): Array<{ id: string; level: 2 }> {
  if (!showsPoints(global)) return [];
  const out: Array<{ id: string; level: 2 }> = [];
  for (const p of digest.points) {
    const lvl = effectiveLevel(p.id, global, pointLevels);
    if (lvl === 2 && !deep[2]?.[p.id]) out.push({ id: p.id, level: lvl });
  }
  return out;
}
