// Prompt text for the digest and deepen calls (SPEC §10.3).

import type { DeepLevel, Digest, PageInput } from '../shared/types';
import { pointRange } from './schema';

const RULES = `You are EasyDigest, a reading assistant that helps busy people understand long web pages.

Rules:
- Use ONLY information from the page. Do not add outside facts, opinions or advice the page does not give.
- Write in plain, simple English with short sentences, even if the page is in another language.
- Avoid jargon. If the page depends on a technical term, keep it and explain it in a few words.
- Be specific: prefer the page's own names, numbers and examples over vague statements.
- Never invent quotes. Every quote and source_quote must be copied exactly from the page text, character for character.
- Do not use Markdown formatting inside the JSON strings.`;

export function pageBlock(page: PageInput): string {
  const truncated =
    page.coveragePct < 100
      ? `\nNOTE: The page was too long and was cut. The text below is the first ${page.coveragePct}% of it.`
      : '';
  return `PAGE TITLE: ${page.title || '(none)'}
SITE: ${page.siteName || '(unknown)'}${page.source ? `\nTYPE: ${page.source.label}` : ''}
URL: ${page.url}
LENGTH: about ${page.wordCount} words${truncated}

<page>
${page.text}
</page>`;
}

export function corePrompt(page: PageInput): { system: string; user: string } {
  const { min, max } = pointRange(page.wordCount);
  return {
    system: RULES,
    user: `${pageBlock(page)}

Write the default digest of this page: a 1–3 sentence overview, then ${min} to ${max} numbered key points that cover the whole page in reading order with no overlap (each a short heading plus a 1–2 sentence summary and an exact source quote), then a 1–2 sentence conclusion.`,
  };
}

function outline(digest: Digest): string {
  return digest.points.map((p) => `${p.id}. ${p.heading}: ${p.summary}`).join('\n');
}

export function overviewLevelsPrompt(page: PageInput): { system: string; user: string } {
  return {
    system: RULES,
    user: `${pageBlock(page)}

Write the shortest views of this page:
- takeaway (level -3): the one idea to remember.
- three_bullets (level -2): the three most important points, in the page's order.
- overview_short (level -1): a one-sentence overview.`,
  };
}

export function pointDetailsPrompt(page: PageInput, digest: Digest): { system: string; user: string } {
  return {
    system: RULES,
    user: `${pageBlock(page)}

A default digest of this page already exists:
Overview: ${digest.overview}
${outline(digest)}
Conclusion: ${digest.conclusion}

For each of these points, keeping the same ids, write:
- gist (level -1): the point in under 10 words, for an outline.
- detail (level +1): a short paragraph explaining the point with the page's specifics.`,
  };
}

const DEPTH: Record<DeepLevel, string> = {
  2: `Level +2 (Detailed): for each point give 2 to 4 blocks. Each block has a short sub-heading and 1 to 3 sentences with the specifics: how, why, examples, numbers. Add up to 4 figures (concrete numbers, examples or facts stated on the page) and up to 2 exact quotes. Use empty arrays when the page has none.`,
  3: `Level +3 (Walkthrough): for each point walk through the part of the page it covers, in the page's order, in 3 to 6 blocks. Each block has a short sub-heading and 2 to 4 sentences, close to the original but in plain English. Add up to 6 figures and up to 3 exact quotes. Use empty arrays when the page has none.`,
};

/** `shared` is the same for every point and level of a page, so only the first zoom pays for it in full. */
export function deepenPrompt(
  page: PageInput,
  digest: Digest,
  level: DeepLevel,
  ids: string[],
): { system: string; shared: string; user: string } {
  return {
    system: RULES,
    shared: `${pageBlock(page)}

A digest of this page already exists. Its points are:
${outline(digest)}`,
    user: `

Expand ONLY ${ids.length === 1 ? 'this point' : `these ${ids.length} points`}: ${ids.join(', ')}. Go deeper into the page than the summary does. Stay within what each point covers; do not repeat other points.
${DEPTH[level]}
Return exactly one entry per expanded point, using the same id.`,
  };
}
