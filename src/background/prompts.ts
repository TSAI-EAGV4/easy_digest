// Prompt text for the digest and deepen calls (SPEC §10.3).

import type { Digest, DigestZoom, PageInput } from '../shared/types';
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

export function zoomPrompt(page: PageInput, digest: Digest, level: DigestZoom): { system: string; user: string } {
  if (level === -2) {
    return {
      system: RULES,
      user: `${pageBlock(page)}

Write exactly three short bullets covering the page's most important points, in the page's order.`,
    };
  }
  const summary = `A default digest of this page already exists:
Overview: ${digest.overview}
${outline(digest)}
Conclusion: ${digest.conclusion}`;
  if (level === -1) {
    return {
      system: RULES,
      user: `Use the existing digest below as the source for the outline. Only shorten what it already says.

${summary}

Write a one-sentence overview and a gist under 10 words for each point, keeping the same ids.`,
    };
  }
  return {
    system: RULES,
    user: `${pageBlock(page)}

${summary}

Write a short paragraph explaining each point with the page’s specifics, keeping the same ids.`,
  };
}

/** The shared article and outline are reused across requests to expand different points. */
export function deepenPrompt(
  page: PageInput,
  digest: Digest,
  ids: string[],
): { system: string; shared: string; user: string } {
  return {
    system: RULES,
    shared: `${pageBlock(page)}

A digest of this page already exists. Its points are:
${outline(digest)}`,
    user: `

Expand ONLY ${ids.length === 1 ? 'this point' : `these ${ids.length} points`}: ${ids.join(', ')}. Go deeper into the page than the summary does. Stay within what each point covers; do not repeat other points.
For each point give 2 to 4 blocks. Each block has a short sub-heading and 1 to 3 sentences with the specifics: how, why, examples, numbers. Add up to 4 figures (concrete numbers, examples or facts stated on the page) and up to 2 exact quotes. Use empty arrays when the page has none.
Return exactly one entry per expanded point, using the same id.`,
  };
}
