// The extension worker owns this library. Only source URLs leave Chrome for quote checking.

import type { DebateDetail } from '../shared/debateView';
import type { Result, SavedDebate } from '../shared/types';
import { normalizeUrl } from '../shared/util';
import { validate, type Schema } from '../shared/validate';
import type { ToolOutput } from './tools';

type Source = DebateDetail['sources'][number];
type DebateDraft = Pick<
  DebateDetail,
  'question' | 'page_title' | 'page_url' | 'page_side' | 'page_position' | 'sources' | 'common_ground' | 'still_disputed' | 'left_out'
> & { arguments: string[] };
type Debate = DebateDraft & { id: string; created: string; updated: string };
type Library = { next_id: number; debates: Debate[] };

interface LibrarySchema extends Schema {
  properties?: Record<string, LibrarySchema>;
  items?: LibrarySchema;
  maxLength?: number;
  minimum?: number;
  maximum?: number;
}

const KEY = 'debateLibrary';
const keyFor = (account?: string) => account === undefined ? KEY : KEY + ':' + encodeURIComponent(account);
const MAX_DEBATES = 200;
const MAX_ID = 999_999_999;
const DEBATE_ID = /^D-[0-9]{1,9}$/;
const LOCAL_FAILURE = 'The local Debate library could not be accessed. Try again from the extension.';

const text = (minLength: number, maxLength: number, description?: string): LibrarySchema =>
  ({ type: 'string', minLength, maxLength, description });
const number = (minimum: number, maximum: number, description: string): LibrarySchema =>
  ({ type: 'integer', minimum, maximum, description });
const array = (items: LibrarySchema, minItems: number, maxItems: number, description?: string): LibrarySchema =>
  ({ type: 'array', items, minItems, maxItems, description });
const object = (properties: Record<string, LibrarySchema>) =>
  ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
const side = (description: string): LibrarySchema => ({ type: 'string', enum: ['yes', 'depends', 'no'], description });

const reply = object({
  argument: number(1, 5, "Number of the article's argument, starting at 1."),
  stance: { type: 'string', enum: ['agrees', 'partly', 'disagrees'] },
  reason: text(5, 400, 'Why, in one everyday sentence of at most 20 words.'),
  quote: text(15, 400, "A short passage copied exactly from what read_url returned. EasyDigest verifies it locally."),
});
const source = object({
  name: text(1, 60, 'The author or publication speaking, in one to four words.'),
  title: text(1, 300),
  url: text(8, 2000, 'A page you read with read_url.'),
  side: side("This source's answer to the exact question: yes, no or depends."),
  position: text(5, 400, 'Why it answers that, in one everyday sentence of at most 20 words.'),
  replies: array(reply, 1, 5, 'Only the arguments this source really speaks to.'),
});
const summary = {
  common_ground: text(3, 800, 'What the article and sources agree on in one everyday sentence of at most 25 words.'),
  still_disputed: text(3, 800, 'Where they really differ in one everyday sentence of at most 25 words. Say so if they mostly agree.'),
  left_out: text(3, 800, "What the sources bring up that the article doesn't, in one everyday sentence of at most 25 words."),
};
export const DEBATE_COMPARISON_SCHEMA = object({
  page_side: side("The article's answer to the exact question: yes, no or depends."),
  page_position: text(5, 400, 'Why it answers that, in one everyday sentence of at most 20 words.'),
  arguments: array(text(5, 400), 1, 5, "The article's 2–4 main arguments, each one everyday sentence of at most 20 words."),
  sources: array(source, 1, 8, 'The other sources, each read with read_url before.'),
  ...summary,
});

const draftSchema = object({
  question: text(8, 200),
  page_title: text(1, 300),
  page_url: text(1, 2000),
  ...DEBATE_COMPARISON_SCHEMA.properties,
});

class LibraryError extends Error {}

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

// The shared validator handles the basic shape. Local saves also enforce text and numeric limits.
function constrained(value: unknown, schema: LibrarySchema, path = 'debate'): unknown {
  if (typeof value === 'string') {
    const cleaned = value.trim();
    if (schema.maxLength !== undefined && cleaned.length > schema.maxLength) {
      throw new LibraryError(path + ': use at most ' + schema.maxLength + ' characters.');
    }
    return cleaned;
  }
  if (typeof value === 'number' && ((schema.minimum !== undefined && value < schema.minimum)
    || (schema.maximum !== undefined && value > schema.maximum))) {
    throw new LibraryError(path + ': enter a number from ' + schema.minimum + ' to ' + schema.maximum + '.');
  }
  if (Array.isArray(value) && schema.items) {
    return value.map((item, index) => constrained(item, schema.items!, path + '[' + index + ']'));
  }
  if (record(value) && schema.properties) {
    for (const key of Object.keys(value)) {
      if (!Object.hasOwn(schema.properties, key)) throw new LibraryError(path + '.' + key + ': not allowed.');
    }
    return Object.fromEntries(Object.entries(schema.properties).filter(([key]) => Object.hasOwn(value, key))
      .map(([key, prop]) => [key, constrained(value[key], prop, path + '.' + key)]));
  }
  return value;
}

function validateDraft(value: unknown): DebateDraft {
  const errors = validate(value, draftSchema);
  if (errors.length) throw new LibraryError(errors.join('. '));
  return constrained(value, draftSchema) as DebateDraft;
}

function fold(value: string): string {
  return value.toLowerCase().replace(/ß/g, 'ss').replace(/ς/g, 'σ');
}

const questionKey = (question: string) => fold(question).replace(/[^\p{L}\p{N}]/gu, '');

function checkDebate(debate: DebateDraft) {
  const pages = new Set([normalizeUrl(debate.page_url)]);
  for (const source of debate.sources) {
    const url = URL.canParse(source.url) ? new URL(source.url) : null;
    if (!url || !['http:', 'https:'].includes(url.protocol) || url.username || url.password || /[\s\\]/u.test(source.url)) {
      throw new LibraryError('Use a complete public HTTP or HTTPS source URL.');
    }
    const page = normalizeUrl(source.url);
    if (pages.has(page)) throw new LibraryError('Each source must be a different web page from the article and the other sources.');
    pages.add(page);
    const numbers = source.replies.map((reply) => reply.argument);
    if (Math.max(...numbers) > debate.arguments.length || new Set(numbers).size !== numbers.length) {
      throw new LibraryError('The replies from "' + source.title + '" must point to distinct arguments in the article.');
    }
  }
}

function words(value: string): string {
  const clean = fold(value.replace(/\]\([^)]*\)/g, ' ')).replace(/[’']/g, '');
  return ' ' + (clean.match(/[\p{L}\p{N}_]+/gu) ?? []).join(' ') + ' ';
}

function hasQuote(value: string, quote: string): boolean {
  const content = words(value);
  const parts = quote.split(/\.\.\.|…|\[[^\p{L}\p{N}_]*\]/u).map(words).filter((part) => part.trim());
  if (!parts.length || parts.some((part) => part.trim().split(' ').length < 3)) return false;
  let cursor = 0;
  for (const part of parts) {
    const match = content.indexOf(part, cursor);
    if (match < 0) return false;
    cursor = match + part.length - 1;
  }
  return true;
}

async function verifyQuotes(sources: Source[], readSource?: (url: string) => Promise<ToolOutput>) {
  if (!sources.length) return;
  if (!readSource) throw new LibraryError('Sign in to use web research before adding sources with quotes.');
  const pages = await Promise.all(sources.map((source) => readSource(source.url)));
  const failures = sources.flatMap((source, index) => {
    const page = pages[index];
    if (!page.ok) return [source.url + ': ' + page.error];
    const text = record(page.data) ? page.data.text : undefined;
    if (typeof text !== 'string') return [source.url + " couldn't be read, so its quotes can't be checked"];
    return source.replies.filter((reply) => !hasQuote(text, reply.quote))
      .map((reply) => 'not on ' + source.url + ': "' + reply.quote.slice(0, 120) + '"');
  });
  if (failures.length) {
    throw new LibraryError('Quotes could not be confirmed. ' + failures.slice(0, 6).join('; ')
      + '. Copy at least three words exactly as read_url returned them, or leave the reply out.');
  }
}

function brief(debate: Debate): SavedDebate {
  const { id, question, page_title, page_url, page_side, sources, updated } = debate;
  return { id, question, page_title, page_url, page_side, sources: sources.map(({ title, url, side }) => ({ title, url, side })), updated };
}

function checkId(id: string) {
  if (typeof id !== 'string' || !DEBATE_ID.test(id)) throw new LibraryError('Use a Debate ID such as D-12.');
}

function parseLibrary(raw: unknown): Library {
  if (record(raw) && Number.isSafeInteger(raw.next_id) && Array.isArray(raw.debates)
    && (raw.next_id as number) >= 1 && raw.debates.length <= MAX_DEBATES) {
    const library = raw as Library;
    // A damaged record must never cause the next write to replace the whole library.
    try {
      const ids = new Set<string>();
      for (const { id, created, updated, ...draft } of library.debates) {
        if (typeof id !== 'string' || !DEBATE_ID.test(id) || typeof created !== 'string' || typeof updated !== 'string'
          || Number(id.slice(2)) >= library.next_id || ids.has(id)) throw new LibraryError('Invalid Debate ID.');
        validateDraft(draft);
        ids.add(id);
      }
      return library;
    } catch {
      // Report the corruption below without touching any stored record.
    }
  }
  throw new LibraryError('The local Debate library is damaged. Its saved data was left untouched.');
}

async function load(key: string): Promise<Library> {
  const raw: unknown = (await chrome.storage.local.get(key))[key];
  return raw === undefined ? { next_id: 1, debates: [] } : parseLibrary(raw);
}

// All library instances share the worker and replace one Chrome storage key per account.
// Keep reads and replacements in order, even after a failed write.
let writes: Promise<unknown> = Promise.resolve();
function serialize<T>(operation: () => Promise<T>): Promise<T> {
  const result = writes.then(operation);
  writes = result.catch(() => undefined);
  return result;
}

function existingDebate(library: Library, draft: DebateDraft): Debate | undefined {
  const question = questionKey(draft.question);
  const page = normalizeUrl(draft.page_url);
  return library.debates.find((debate) => questionKey(debate.question) === question && normalizeUrl(debate.page_url) === page);
}

function checkCapacity(library: Library) {
  if (library.debates.length >= MAX_DEBATES || library.next_id > MAX_ID) {
    throw new LibraryError('The local library is full. Remove an existing debate before saving another.');
  }
}

function checkActive(signal?: AbortSignal) {
  if (signal?.aborted) throw new LibraryError('The debate was stopped before saving.');
}

async function result<T>(operation: () => Promise<T>): Promise<Result<T>> {
  try {
    return { ok: true, data: await operation() };
  } catch (error) {
    return { ok: false, error: { code: 'unknown', message: error instanceof LibraryError ? error.message : LOCAL_FAILURE } };
  }
}

export function localDebateLibrary(readSource?: (url: string) => Promise<ToolOutput>, account?: string) {
  const key = keyFor(account);

  return {
    save: (value: unknown, signal?: AbortSignal): Promise<Result<SavedDebate>> => result(async () => {
      checkActive(signal);
      const draft = validateDraft(value);
      const before = await load(key);
      checkActive(signal);
      const existing = existingDebate(before, draft);
      if (existing) return brief(existing);
      checkCapacity(before);
      checkDebate(draft);
      await verifyQuotes(draft.sources, readSource);

      return serialize(async () => {
        const library = await load(key);
        checkActive(signal);
        const existing = existingDebate(library, draft);
        if (existing) return brief(existing);
        checkCapacity(library);
        const now = new Date().toISOString();
        const debate = { ...draft, id: 'D-' + library.next_id, created: now, updated: now };
        await chrome.storage.local.set({
          [key]: { next_id: library.next_id + 1, debates: [...library.debates, debate] },
        });
        return brief(debate);
      });
    }),

    list: (): Promise<Result<SavedDebate[]>> => result(async () => (await load(key)).debates.toReversed().map(brief)),

    get: (id: string): Promise<Result<DebateDetail>> => result(async () => {
      checkId(id);
      const debate = (await load(key)).debates.find((debate) => debate.id === id);
      if (!debate) throw new LibraryError('There is no debate ' + id + ' in My Debates.');
      return { ...debate, arguments: debate.arguments.map((text, index) => ({ number: index + 1, text })) };
    }),

    remove: (id: string): Promise<Result<{ id: string }>> => result(() => serialize(async () => {
      checkId(id);
      const library = await load(key);
      const debates = library.debates.filter((debate) => debate.id !== id);
      if (debates.length !== library.debates.length) {
        await chrome.storage.local.set({ [key]: { ...library, debates } });
      }
      return { id };
    })),
  };
}
