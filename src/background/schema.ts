import type { DigestZoom } from '../shared/types';
import type { Schema } from '../shared/validate';

// JSON schemas for OpenAI structured outputs (SPEC §10). strict: true requires
// every property to be listed in `required` and additionalProperties: false.
//
// The model writes properties in schema order, so the core schema is ordered for
// streaming: title → overview → points → conclusion.

/** How many points to ask for, scaled to page length (SPEC §4: 4–9 points). */
export function pointRange(words: number): { min: number; max: number } {
  if (words < 600) return { min: 4, max: 5 };
  if (words < 1500) return { min: 5, max: 6 };
  if (words < 4000) return { min: 6, max: 8 };
  return { min: 7, max: 9 };
}

const str = (description: string) => ({ type: 'string', description });

/** Call 1 (fast, streamed): the default level-0 view only. */
export function coreSchema(words: number) {
  const { min, max } = pointRange(words);
  return {
    type: 'object',
    additionalProperties: false,
    required: ['title', 'overview', 'points', 'conclusion'],
    properties: {
      title: str('Short, clear title for the page, in plain English.'),
      overview: str('1 to 3 sentences giving an overview of the whole page.'),
      points: {
        type: 'array',
        minItems: min,
        maxItems: max,
        description: `The key points of the page, in the order they appear. Between ${min} and ${max}.`,
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['heading', 'summary', 'source_quote'],
          properties: {
            heading: str('2 to 6 words, title-like, no trailing colon.'),
            summary: str('1 to 2 short sentences, under 35 words in total.'),
            source_quote: str(
              'A passage of 8 to 25 words copied EXACTLY, character for character, from the page text where this point is made.',
            ),
          },
        },
      },
      conclusion: str('1 to 2 sentences: what the reader should take away or do.'),
    },
  };
}

/** Describe only the level the reader requested. */
export function zoomSchema(level: DigestZoom, ids: string[]): Schema {
  if (level === -2) {
    return {
      type: 'object',
      additionalProperties: false,
      required: ['three_bullets'],
      properties: {
        three_bullets: {
          type: 'array',
          minItems: 3,
          maxItems: 3,
          description: 'Exactly three short bullets, each under 14 words.',
          items: { type: 'string' },
        },
      },
    };
  }
  const field = level === -1 ? 'gist' : 'detail';
  const points = {
    type: 'array',
    minItems: ids.length,
    maxItems: ids.length,
    items: {
      type: 'object',
      additionalProperties: false,
      required: ['id', field],
      properties: {
        id: { type: 'string', enum: ids },
        [field]: str(level === -1 ? 'Under 10 words.' : 'A short paragraph of 3 to 5 sentences explaining the point.'),
      },
    },
  };
  return {
    type: 'object',
    additionalProperties: false,
    required: level === -1 ? ['overview_short', 'points'] : ['points'],
    properties: level === -1 ? { overview_short: str('One-sentence overview, under 25 words.'), points } : { points },
  };
}

/**
 * Level +2, on demand. The same for all point requests: a different schema would miss the
 * prompt cache. The ids are checked after the reply (checkIds).
 */
export function deepenSchema() {
  return {
    type: 'object',
    additionalProperties: false,
    required: ['points'],
    properties: {
      points: {
        type: 'array',
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['id', 'blocks', 'figures', 'quotes'],
          properties: {
            id: str('The id of the point, e.g. p2.'),
            blocks: {
              type: 'array',
              items: {
                type: 'object',
                additionalProperties: false,
                required: ['heading', 'text'],
                properties: {
                  heading: str('2 to 6 words.'),
                  text: str('Plain-English explanation.'),
                },
              },
            },
            figures: {
              type: 'array',
              items: { type: 'string' },
              description: 'Concrete numbers, examples or facts stated on the page. Empty if there are none.',
            },
            quotes: {
              type: 'array',
              items: { type: 'string' },
              description: 'Short passages (under 25 words) copied exactly from the page.',
            },
          },
        },
      },
    },
  };
}
