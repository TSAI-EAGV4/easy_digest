// The two model calls: digest (levels -3..+1) and deepen (+2/+3).

import type { DeepLevel, DeepResult, Digest, PageInput, Result, Settings } from '../shared/types';
import { callStructured } from './openai';
import { deepenPrompt, digestPrompt } from './prompts';
import { deepenSchema, digestSchema } from './schema';
import { apiKeyFor } from './settings';

/** Defensive clean-up: stable sequential ids, trimmed strings, exact counts. */
export function sanitizeDigest(d: Digest, page: PageInput): Digest {
  const t = (s: unknown) => (typeof s === 'string' ? s.trim() : '');
  return {
    title: t(d.title) || page.title,
    takeaway: t(d.takeaway),
    three_bullets: (d.three_bullets ?? []).map(t).filter(Boolean).slice(0, 3),
    overview_short: t(d.overview_short),
    overview: t(d.overview),
    points: (d.points ?? []).map((p, i) => ({
      id: `p${i + 1}`,
      heading: t(p.heading).replace(/:$/, ''),
      gist: t(p.gist),
      summary: t(p.summary),
      detail: t(p.detail),
      source_quote: t(p.source_quote).replace(/^["“]|["”]$/g, ''),
    })),
    conclusion: t(d.conclusion),
    coverage_note: page.coveragePct < 100 ? `Covers the first ${page.coveragePct}% of the page.` : '',
  };
}

export async function runDigest(page: PageInput, settings: Settings): Promise<Result<Digest>> {
  const { system, user } = digestPrompt(page);
  const r = await callStructured<Digest>({
    apiKey: apiKeyFor(settings),
    model: settings.model,
    effort: settings.effort,
    system,
    user,
    schemaName: 'easydigest_digest',
    schema: digestSchema(page.wordCount),
  });
  return r.ok ? { ok: true, data: sanitizeDigest(r.data, page) } : r;
}

export async function runDeepen(
  page: PageInput,
  digest: Digest,
  level: DeepLevel,
  ids: string[],
  settings: Settings,
): Promise<Result<DeepResult>> {
  const valid = ids.filter((id) => digest.points.some((p) => p.id === id));
  if (!valid.length) return { ok: false, error: { code: 'unknown', message: 'Nothing to expand.' } };
  const { system, user } = deepenPrompt(page, digest, level, valid);
  const r = await callStructured<{ points: DeepResult['points'] }>({
    apiKey: apiKeyFor(settings),
    model: settings.model,
    effort: settings.effort,
    system,
    user,
    schemaName: `easydigest_level_${level}`,
    schema: deepenSchema(valid),
  });
  if (!r.ok) return r;
  const t = (s: unknown) => (typeof s === 'string' ? s.trim() : '');
  return {
    ok: true,
    data: {
      level,
      points: r.data.points
        .filter((p) => valid.includes(p.id))
        .map((p) => ({
          id: p.id,
          blocks: (p.blocks ?? []).map((b) => ({ heading: t(b.heading), text: t(b.text) })).filter((b) => b.text),
          figures: (p.figures ?? []).map(t).filter(Boolean),
          quotes: (p.quotes ?? []).map(t).filter(Boolean).map((q) => q.replace(/^["“]|["”]$/g, '')),
        })),
    },
  };
}
