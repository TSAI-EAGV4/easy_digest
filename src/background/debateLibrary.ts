// The extension worker owns this library. Only source URLs leave Chrome for quote checking.

import type { DebateDetail } from '../shared/debateView';
import type { LibraryAccess, Result, SavedDebate } from '../shared/types';
import { validate, type Schema } from '../shared/validate';
import type { AgentTool } from './mcp';
import { bad, type ToolOutput } from './tools';

type Source = DebateDetail['sources'][number];
type DebateDraft = Pick<
  DebateDetail,
  'question' | 'page_title' | 'page_url' | 'page_side' | 'page_position' | 'sources' | 'common_ground' | 'still_disputed' | 'left_out'
> & { arguments: string[] };
type Debate = DebateDraft & { id: string; created: string; updated: string };
type SummaryChanges = Partial<Pick<DebateDraft, 'common_ground' | 'still_disputed' | 'left_out'>>;
type Library = { next_id: number; debates: Debate[] };
type Mutation =
  | { name: 'save_debate'; draft: DebateDraft }
  | { name: 'update_debate'; id: string; added: Source[]; removed: string[]; summary: SummaryChanges }
  | { name: 'delete_debate'; id: string };

interface LibrarySchema extends Schema {
  properties?: Record<string, LibrarySchema>;
  items?: LibrarySchema;
  maxLength?: number;
  pattern?: string;
  minimum?: number;
  maximum?: number;
  anyOf?: LibrarySchema[];
}

const KEY = 'debateLibrary';
const keyFor = (account?: string) => account === undefined ? KEY : KEY + ':' + encodeURIComponent(account);
const MAX_DEBATES = 200;
const MAX_ID = 999_999_999;
const ID_PATTERN = '^D-[0-9]{1,9}$';
const DEBATE_ID = new RegExp(ID_PATTERN);
const FIX_ARGS = 'Check the arguments and try again. Nothing was changed.';
const LOCAL_FAILURE = 'The local Debate library could not be accessed. Try again from the extension.';

const text = (minLength: number, maxLength: number, description?: string): LibrarySchema =>
  ({ type: 'string', minLength, maxLength, description });
const number = (minimum: number, maximum: number, description: string): LibrarySchema =>
  ({ type: 'integer', minimum, maximum, description });
const array = (items: LibrarySchema, minItems: number, maxItems: number, description?: string): LibrarySchema =>
  ({ type: 'array', items, minItems, maxItems, description });
const object = (properties: Record<string, LibrarySchema>, required = Object.keys(properties)): LibrarySchema =>
  ({ type: 'object', properties, required, additionalProperties: false });
const optional = (schema: LibrarySchema): LibrarySchema =>
  ({ anyOf: [schema, { type: 'null' }], description: schema.description });
const id = (description: string): LibrarySchema => ({ type: 'string', pattern: ID_PATTERN, description });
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
const draftSchema = object({
  question: text(8, 200, 'The question the article and the sources answer differently. Use a short, everyday yes-or-no question.'),
  page_title: text(1, 300, 'Title of the article the user is reading.'),
  page_url: text(1, 2000, 'URL of that article.'),
  page_side: side("The article's answer to the exact question: yes, no or depends."),
  page_position: text(5, 400, 'Why it answers that, in one everyday sentence of at most 20 words.'),
  arguments: array(text(5, 400), 1, 5, "The article's 2–4 main arguments, each one everyday sentence of at most 20 words."),
  sources: array(source, 1, 8, 'The other sources, each read with read_url before.'),
  ...summary,
});
const idSchema = object({ debate_id: id("The debate's id, such as D-12.") });
const tools = [
  {
    name: 'list_debates',
    description: 'List saved debates, newest first: id, question, article and sources. Use get_debate for the arguments and quotes.',
    schema: object({
      query: text(0, 200, 'Words that must all appear in the question, article, arguments or source titles. An empty string lists all.'),
      page_url: optional(text(0, 2000, 'Only the debates of this article. Leave out for all.')),
      limit: number(1, MAX_DEBATES, 'How many to list at most. Defaults to 30.'),
    }, []),
    strict: false,
    readOnly: true,
  },
  {
    name: 'get_debate',
    description: "Read one debate in full: the article's numbered arguments, and every source's replies with quotes.",
    schema: idSchema,
    readOnly: true,
  },
  {
    name: 'save_debate',
    description: "Save a debate to the user's local library: the article they are reading against other sources, argument by argument. One debate per question of an article. Quotes that are not on the source's page are refused.",
    schema: draftSchema,
    readOnly: false,
  },
  {
    name: 'update_debate',
    description: 'Add, remove or replace sources of a debate (to replace one, remove it and add the new one in the same call), and rewrite its summary to match. Read it with get_debate first.',
    schema: object({
      ...idSchema.properties,
      add_sources: array(source, 0, 8, 'New sources, each read with read_url before.'),
      remove_urls: array(text(1, 2000), 0, 8, 'URLs of sources to take out.'),
      common_ground: optional(summary.common_ground),
      still_disputed: optional(summary.still_disputed),
      left_out: optional(summary.left_out),
    }, ['debate_id']),
    strict: false,
    readOnly: false,
  },
  {
    name: 'delete_debate',
    description: 'Delete one debate for good. Only when the user asks for it.',
    schema: idSchema,
    readOnly: false,
  },
  {
    name: 'show_debate',
    description: 'Show the user an interactive screen, right in the chat: what the article says next to what the others say, point by point, with quotes. Save the debate first.',
    schema: object({ debate_id: optional(id('The debate to show. Leave out to show all saved debates.')) }, []),
    strict: false,
    readOnly: true,
  },
] satisfies (AgentTool & { schema: LibrarySchema })[];

class LibraryError extends Error {}

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

// The shared validator handles the common schema rules. These tools also have size,
// numeric and pattern constraints, and accept null for a few optional arguments.
function constrained(value: unknown, schema: LibrarySchema, path = 'arguments'): unknown {
  if (schema.anyOf) return value === null ? null : validateArgs(value, schema.anyOf[0], path);
  if (typeof value === 'string') {
    const cleaned = value.trim();
    if (schema.maxLength !== undefined && cleaned.length > schema.maxLength) {
      throw new LibraryError(path + ': use at most ' + schema.maxLength + ' characters.');
    }
    if (schema.pattern && !new RegExp(schema.pattern).test(cleaned)) {
      throw new LibraryError(path + ': use a Debate ID such as D-12.');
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

function validateArgs<T>(value: unknown, schema: LibrarySchema, path?: string): T {
  const errors = validate(value, schema);
  if (errors.length) throw new LibraryError(errors.join('. '));
  return constrained(value, schema, path) as T;
}

function samePage(url: string): string {
  return url.split('#', 1)[0].replace(/\/+$/, '');
}

function fold(value: string): string {
  return value.toLowerCase().replace(/ß/g, 'ss').replace(/ς/g, 'σ');
}

const questionKey = (question: string) => fold(question).replace(/[^\p{L}\p{N}]/gu, '');

function checkDebate(debate: DebateDraft) {
  const pages = new Set([samePage(debate.page_url)]);
  for (const source of debate.sources) {
    const url = URL.canParse(source.url) ? new URL(source.url) : null;
    if (!url || !['http:', 'https:'].includes(url.protocol) || url.username || url.password || /[\s\\]/u.test(source.url)) {
      throw new LibraryError('Use a complete public HTTP or HTTPS source URL.');
    }
    const page = samePage(source.url);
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

function getDebate(library: Library, debateId: string): Debate {
  const debate = library.debates.find(({ id }) => id === debateId);
  if (!debate) throw new LibraryError('There is no debate ' + debateId + '. Call list_debates to see the valid IDs.');
  return debate;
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
        validateArgs(draft, draftSchema);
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

const oldSides: Record<string, string> = { for: 'yes', mixed: 'depends', against: 'no' };
const olderSide = (value: unknown) => typeof value === 'string' && Object.hasOwn(oldSides, value) ? oldSides[value] : value;

/** Accept the standalone development library without making any research requests. */
function parseImportedLibrary(json: string): Library {
  if (typeof json !== 'string' || json.length > 8 * 1024 * 1024) throw new LibraryError('Choose a library JSON file under 8 MB.');
  const raw: unknown = JSON.parse(json);
  if (!record(raw) || !Array.isArray(raw.debates) || raw.debates.length > MAX_DEBATES) {
    throw new LibraryError('Choose an EasyDigest library JSON file.');
  }
  const debates = raw.debates.map((draft: unknown) => {
    if (!record(draft) || !Array.isArray(draft.sources)) return draft;
    return {
      ...draft,
      page_side: olderSide(draft.page_side),
      sources: draft.sources.map((source: unknown) => {
        if (!record(source)) return source;
        const host = typeof source.url === 'string' && URL.canParse(source.url) ? new URL(source.url).hostname : '';
        return { name: host.replace(/^www\./, '').slice(0, 60), ...source, side: olderSide(source.side) };
      }),
    };
  });
  const library = parseLibrary({ ...raw, debates });
  library.debates.forEach(checkDebate);
  return library;
}

export async function importDebateLibrary(json: string, account?: string): Promise<Result<{ imported: number; skipped: number }>> {
  let incoming: Library;
  try {
    incoming = parseImportedLibrary(json);
  } catch {
    return { ok: false, error: { code: 'bad_json', message: 'EasyDigest couldn’t read this library. Choose a valid EasyDigest library JSON file under 8 MB.' } };
  }
  const key = keyFor(account);
  try {
    return await serialize(async () => {
      const current = await load(key);
      const debates = [...current.debates];
      let nextId = current.next_id;
      let skipped = 0;
      const preserveIds = current.next_id === 1 && debates.length === 0;
      for (const old of incoming.debates) {
        if (debates.some((existing) => samePage(existing.page_url) === samePage(old.page_url)
          && questionKey(existing.question) === questionKey(old.question))) {
          skipped++;
          continue;
        }
        if (debates.length === MAX_DEBATES || (!preserveIds && nextId > MAX_ID)) {
          throw new LibraryError('The imported debates would exceed this local library’s capacity.');
        }
        debates.push(preserveIds ? old : { ...old, id: 'D-' + nextId++ });
      }
      const imported = incoming.debates.length - skipped;
      if (imported) await chrome.storage.local.set({ [key]: { next_id: preserveIds ? incoming.next_id : nextId, debates } });
      return { ok: true, data: { imported, skipped } };
    });
  } catch (error) {
    return { ok: false, error: { code: 'unknown', message: error instanceof LibraryError ? error.message : LOCAL_FAILURE } };
  }
}

function mutation(name: string, args: unknown): Mutation | undefined {
  if (name === 'save_debate') return { name, draft: args as DebateDraft };
  if (name === 'delete_debate') return { name, id: (args as { debate_id: string }).debate_id };
  if (name !== 'update_debate') return;
  const { debate_id, add_sources = [], remove_urls = [], common_ground, still_disputed, left_out } = args as {
    debate_id: string;
    add_sources?: Source[];
    remove_urls?: string[];
    common_ground?: string | null;
    still_disputed?: string | null;
    left_out?: string | null;
  };
  const changes: SummaryChanges = {};
  if (common_ground !== undefined && common_ground !== null) changes.common_ground = common_ground;
  if (still_disputed !== undefined && still_disputed !== null) changes.still_disputed = still_disputed;
  if (left_out !== undefined && left_out !== null) changes.left_out = left_out;
  if (!add_sources.length && !remove_urls.length && !Object.keys(changes).length) {
    throw new LibraryError('Nothing to change. Pass add_sources, remove_urls or a new summary.');
  }
  return { name, id: debate_id, added: add_sources, removed: remove_urls, summary: changes };
}

function plan(library: Library, change: Mutation): { before: Debate | null; after: Library; data: unknown } {
  if (change.name === 'save_debate') {
    checkDebate(change.draft);
    const duplicate = library.debates.find((debate) => samePage(debate.page_url) === samePage(change.draft.page_url)
      && questionKey(debate.question) === questionKey(change.draft.question));
    if (duplicate) {
      throw new LibraryError('This page already has a debate on this question, ' + duplicate.id
        + '. Use show_debate to open it or update_debate to add sources.');
    }
    if (library.debates.length >= MAX_DEBATES || library.next_id > MAX_ID) {
      throw new LibraryError('The local library is full. Remove an existing debate before saving another.');
    }
    const now = new Date().toISOString();
    const debate = { ...change.draft, id: 'D-' + library.next_id, created: now, updated: now };
    return { before: null, after: { next_id: library.next_id + 1, debates: [...library.debates, debate] }, data: { saved: brief(debate) } };
  }

  const before = getDebate(library, change.id);
  if (change.name === 'delete_debate') {
    return { before, after: { ...library, debates: library.debates.filter(({ id }) => id !== change.id) }, data: { deleted: brief(before) } };
  }

  const removed = new Set(change.removed.map(samePage));
  const existingPages = new Set(before.sources.map(({ url }) => samePage(url)));
  for (const url of removed) {
    if (!existingPages.has(url)) throw new LibraryError(before.id + ' has no source ' + url + '. Call get_debate to see its sources.');
  }
  const sources = before.sources.filter(({ url }) => !removed.has(samePage(url))).concat(change.added);
  if (!sources.length || sources.length > 8) {
    throw new LibraryError('A debate has one to eight sources. Adjust the changes or use delete_debate.');
  }
  const updated = { ...before, ...change.summary, sources, updated: new Date().toISOString() };
  checkDebate(updated);
  return {
    before,
    after: { ...library, debates: library.debates.map((debate) => debate.id === change.id ? updated : debate) },
    data: { updated: brief(updated) },
  };
}

function read(name: string, args: unknown, library: Library): unknown {
  if (name === 'list_debates') {
    const { query = '', page_url, limit = 30 } = args as { query?: string; page_url?: string; limit?: number };
    const terms = fold(query).split(/\s+/u).filter(Boolean);
    const matches = library.debates.toReversed().filter((debate) => {
      if (page_url && samePage(debate.page_url) !== samePage(page_url)) return false;
      if (!terms.length) return true;
      const text = fold([debate.question, debate.page_title, ...debate.arguments, ...debate.sources.map(({ title }) => title)].join(' '));
      return terms.every((term) => text.includes(term));
    });
    return { total: matches.length, debates: matches.slice(0, limit).map(brief) };
  }
  const { debate_id } = args as { debate_id?: string | null };
  if (name === 'show_debate') {
    if (debate_id) getDebate(library, debate_id);
    return { shown_to_user: true, showing: debate_id ?? 'all debates' };
  }
  const debate = getDebate(library, debate_id!);
  return { ...debate, arguments: debate.arguments.map((text, index) => ({ number: index + 1, text })) };
}

export function localDebateLibrary(access: LibraryAccess, readSource?: (url: string) => Promise<ToolOutput>, account?: string) {
  const key = keyFor(account);
  let lastPreview: { request: string; before: string } | undefined;

  async function run(name: string, args: unknown, previewing: boolean): Promise<ToolOutput> {
    if (access === 'off') return bad('The local Debate library is off.', 'Open EasyDigest Settings to change Library access.');
    const tool = tools.find((tool) => tool.name === name);
    if (!tool) return bad('There is no tool named ' + name + '.', 'Use one of the listed tools.');
    if (!tool.readOnly && access !== 'full') {
      return bad('Permission denied: the local Debate library is read-only. Nothing was changed.', 'Tell the user to set Library access to Full in EasyDigest Settings.');
    }
    if (previewing && tool.readOnly) return bad('This tool needs no preview.', 'Preview only a library change.');
    try {
      const input = validateArgs(args, tool.schema);
      const change = mutation(name, input);
      if (!change) return { ok: true, data: read(name, input, await load(key)) };

      const request = JSON.stringify([name, input]);
      const initial = plan(await load(key), change);
      const sources = change.name === 'save_debate' ? change.draft.sources : change.name === 'update_debate' ? change.added : [];
      await verifyQuotes(sources, readSource);
      if (previewing) {
        // Check again after source retrieval so the preview corresponds to the current library.
        const { before } = sources.length ? plan(await load(key), change) : initial;
        lastPreview = { request, before: JSON.stringify(before) };
        return { ok: true, data: { before } };
      }

      return await serialize(async () => {
        const { before, after, data } = plan(await load(key), change);
        if (lastPreview?.request === request && lastPreview.before !== JSON.stringify(before)) {
          throw new LibraryError('This debate changed in another tab. Review the current version before trying again.');
        }
        await chrome.storage.local.set({ [key]: after });
        lastPreview = undefined;
        return { ok: true, data };
      });
    } catch (error) {
      return error instanceof LibraryError ? bad(error.message, FIX_ARGS) : bad(LOCAL_FAILURE, 'Tell the user and do not retry automatically.');
    }
  }

  return {
    tools: access === 'off' ? [] : tools,
    call: (name: string, args: unknown) => run(name, args, false),
    preview: (name: string, args: unknown) => run(name, args, true),
  };
}
