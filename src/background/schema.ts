// JSON schemas for OpenAI structured outputs (SPEC §10). strict: true requires
// every property to be listed in `required` and additionalProperties: false.

/** How many points to ask for, scaled to page length (SPEC §4: 4–9 points). */
export function pointRange(words: number): { min: number; max: number } {
  if (words < 600) return { min: 4, max: 5 };
  if (words < 1500) return { min: 5, max: 6 };
  if (words < 4000) return { min: 6, max: 8 };
  return { min: 7, max: 9 };
}

const str = (description: string) => ({ type: 'string', description });

export function digestSchema(words: number) {
  const { min, max } = pointRange(words);
  return {
    type: 'object',
    additionalProperties: false,
    required: [
      'title',
      'takeaway',
      'three_bullets',
      'overview_short',
      'overview',
      'points',
      'conclusion',
      'coverage_note',
    ],
    properties: {
      title: str('Short, clear title for the page, in plain English.'),
      takeaway: str('Level -3: the single most important idea, one sentence, under 30 words.'),
      three_bullets: {
        type: 'array',
        minItems: 3,
        maxItems: 3,
        description: 'Level -2: exactly three short bullets, each under 14 words.',
        items: { type: 'string' },
      },
      overview_short: str('Level -1: one-sentence overview, under 25 words.'),
      overview: str('Level 0+: 1 to 3 sentences giving an overview of the whole page.'),
      points: {
        type: 'array',
        minItems: min,
        maxItems: max,
        description: `The key points of the page, in the order they appear. Between ${min} and ${max}.`,
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['id', 'heading', 'gist', 'summary', 'detail', 'source_quote'],
          properties: {
            id: str('p1, p2, p3 … in order.'),
            heading: str('2 to 6 words, title-like, no trailing colon.'),
            gist: str('Level -1: under 10 words.'),
            summary: str('Level 0: 1 to 2 short sentences, under 35 words in total.'),
            detail: str('Level +1: a short paragraph of 3 to 5 sentences.'),
            source_quote: str(
              'A passage of 8 to 25 words copied EXACTLY, character for character, from the page text where this point is made.',
            ),
          },
        },
      },
      conclusion: str('1 to 2 sentences: what the reader should take away or do.'),
      coverage_note: str('Empty string unless told the input was truncated.'),
    },
  };
}

export function deepenSchema(ids: string[]) {
  return {
    type: 'object',
    additionalProperties: false,
    required: ['points'],
    properties: {
      points: {
        type: 'array',
        minItems: ids.length,
        maxItems: ids.length,
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['id', 'blocks', 'figures', 'quotes'],
          properties: {
            id: { type: 'string', enum: ids },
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
