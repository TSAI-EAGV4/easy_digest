// Shared data shapes for the background worker, content script and options page.
// The digest/deep shapes mirror the JSON schemas in ./schema.ts (SPEC §10).

import type { Exchange } from './exchange';

export type Level = -2 | -1 | 0 | 1 | 2;
export const MIN_LEVEL: Level = -2;
export const MAX_LEVEL: Level = 2;
/** A single point can be zoomed between these levels (SPEC §4.1). */
export const POINT_MIN_LEVEL: Level = -1;

export const LEVEL_NAMES: Record<Level, string> = {
  [-2]: 'Three bullets',
  [-1]: 'Outline',
  [0]: 'Default',
  [1]: 'Explained',
  [2]: 'Detailed',
};

export interface DigestPoint {
  id: string;
  heading: string;
  gist: string;
  summary: string;
  detail: string;
  source_quote: string;
}

export interface Digest {
  title: string;
  /** Retained in the digest schema so older saved entries remain readable. */
  takeaway: string;
  three_bullets: string[];
  overview_short: string;
  overview: string;
  points: DigestPoint[];
  conclusion: string;
  coverage_note: string;
}

/** First, fast call: just the default (level 0) view. Field order = streaming order. */
export interface CorePoint {
  heading: string;
  summary: string;
  source_quote: string;
}

export interface DigestCore {
  title: string;
  overview: string;
  points: CorePoint[];
  conclusion: string;
}

/** Levels −2 and the −1 overview, written alongside the first view. */
export interface OverviewLevels {
  three_bullets: string[];
  overview_short: string;
}

/** Each point's -1 gist and +1 detail: written once the first view's points exist. */
export interface PointDetails {
  points: Array<{ id: string; gist: string; detail: string }>;
}

export type LevelsResult = OverviewLevels & PointDetails;

export interface DeepBlock {
  heading: string;
  text: string;
}

export interface DeepPoint {
  id: string;
  blocks: DeepBlock[];
  figures: string[];
  quotes: string[];
}

/** The stored/request format still accepts the former +3 detail level. */
export type DeepLevel = 2 | 3;

export interface DeepResult {
  level: DeepLevel;
  points: DeepPoint[];
}

/** Deepened points cached per level: deep[2]['p3'] */
export type DeepCache = Partial<Record<DeepLevel, Record<string, DeepPoint>>>;

export interface PageInput {
  url: string;
  title: string;
  siteName: string;
  text: string;
  wordCount: number;
  /** Percent of the page covered after truncation (100 when not truncated). */
  coveragePct: number;
  /** Set when the text did not come from an ordinary web page. */
  source?: PageSource;
}

/** Where the text of a PDF or video came from. Its passages can't be highlighted, only located. */
export interface PageSource {
  kind: 'pdf' | 'video';
  /** What was read, e.g. "PDF, 15 pages" or "Video transcript". */
  label: string;
  /** Where each PDF page or stretch of video starts in `text`, e.g. {label: "p. 7", start: 21040}. */
  parts: Array<{ label: string; start: number }>;
  /** Why there is no text, in words for the user. */
  problem?: string;
}

/** A link on the page, offered to the Ask agent's list_page_links tool. */
export interface PageLink {
  text: string;
  url: string;
}

export type Effort = 'low' | 'medium' | 'high';

/** auto = match the page's own light/dark look. */
export type PageTheme = 'light' | 'dark';
export type ThemeChoice = 'auto' | PageTheme;

export function resolveTheme(choice: ThemeChoice, pageTheme: PageTheme): PageTheme {
  return choice === 'auto' ? pageTheme : choice;
}

export interface Settings {
  model: string;
  effort: Effort;
  apiKeyOverride: string;
  theme: ThemeChoice;
  /**
   * Write the first (default) view without reasoning and with low verbosity: it starts
   * in under a second. Background levels and +2 still use `effort`.
   */
  fastFirstView: boolean;
  /** OpenAI priority processing: about 40% faster replies, billed at a higher rate. */
  priority: boolean;
  /** The model the Ask agent uses (switchable in the Ask tab). */
  askModel: string;
}

/** Claude models (claude-…) go to Anthropic's API; everything else to OpenAI. */
export const isClaude = (model: string) => model.startsWith('claude');

/** The two models EasyDigest offers, for the digest and for Ask. */
export const MODELS = [
  { id: 'gpt-6-luna', label: 'GPT-6 Luna (OpenAI)' },
  { id: 'claude-haiku-5-5', label: 'Claude Haiku 5.5 (Anthropic)' },
] as const;

export const isKnownModel = (model: string) => MODELS.some((m) => m.id === model);

export const DEFAULT_SETTINGS: Settings = {
  model: typeof __DEFAULT_MODEL__ === 'string' && __DEFAULT_MODEL__ ? __DEFAULT_MODEL__ : 'gpt-6-luna',
  effort: 'medium',
  apiKeyOverride: '',
  theme: 'auto',
  fastFirstView: false,
  priority: false,
  askModel: 'gpt-6-luna',
};

/** Reasoning levels of the Ask agent that both models accept, for its slider. */
export const ASK_EFFORTS = [
  { id: 'low', label: 'Low' },
  { id: 'medium', label: 'Medium' },
  { id: 'high', label: 'High' },
  { id: 'xhigh', label: 'Extra high' },
  { id: 'max', label: 'Max' },
] as const;
export type AskEffort = (typeof ASK_EFFORTS)[number]['id'];

/** Every new chat starts here. */
export const ASK_EFFORT: AskEffort = 'medium';

export type ErrorCode =
  | 'sign_in'
  | 'no_key'
  | 'bad_key'
  | 'bad_model'
  | 'rate_limit'
  | 'reviewer_limit'
  | 'reviewer_quota'
  | 'quota'
  | 'timeout'
  | 'network'
  | 'server'
  | 'bad_json'
  | 'unknown';

export interface AppError {
  code: ErrorCode;
  message: string;
}

export const REVIEWER_LIMIT_MESSAGE = 'This test account has used all its model requests. Contact EasyDigest support if you need more test access.';

export function isReviewerModelError(code: ErrorCode): boolean {
  return code === 'reviewer_limit' || code === 'reviewer_quota';
}

export type Result<T> = { ok: true; data: T } | { ok: false; error: AppError };

export interface DigestResponse {
  digest: Digest;
  deep: DeepCache;
  cached: boolean;
  model: string;
  cacheKey?: string;
  /** False until the background call for levels −2, −1 and +1 has finished. */
  levelsReady: boolean;
}

export interface SavedDigest {
  key: string;
  title: string;
  url: string;
  model: string;
  createdAt: number;
}

export type SavedDigestData = Pick<DigestResponse, 'digest' | 'deep' | 'levelsReady' | 'model' | 'cacheKey'>;

export type HistoryTab = 'digest' | ChatKind;

// ---------- Ask agent ----------

/** The final answer: the JSON arguments of the agent's give_answer tool. */
export interface AskAnswer {
  title: string;
  sections: Array<{ heading: string; body: string }>;
  sources: Array<{ title: string; url: string }>;
  from_page: boolean;
  follow_ups: string[];
}

export type ToolOutputView = { ok: true; data: unknown } | { ok: false; error: string; hint: string };

/** One step of the agent's reasoning chain, shown live behind the scenes and kept in the log. */
export type AskStep =
  | { type: 'thinking'; step: number }
  /** Whether the MCP server was there when the question was asked. */
  | { type: 'server'; tools: number; problem?: string }
  /** A tool that changes data waits for the user. `before`: the debate it would change. */
  | { type: 'approval'; step: number; id: string; name: string; args: unknown; before?: unknown; approved?: boolean }
  | {
      type: 'model';
      step: number;
      text: string;
      calls: Array<{ id: string; name: string; args: unknown }>;
      ms: number;
      usage: { input: number; cached: number; written: number; output: number };
      /** The exact request and response of this model call (encrypted parts shortened). */
      exchange: Exchange;
      /** Set when the call failed. */
      error?: string;
    }
  | { type: 'tool'; step: number; id: string; name: string; args: unknown; result: ToolOutputView; ms: number; via: 'extension' | 'mcp'; /** What the user decided, if they were asked. */ approved?: boolean; };

// ---------- Ask and Debate chats ----------

/** The two tabs with an agent. Each has its own tools, instructions and chats. */
export type ChatKind = 'ask' | 'debate';

/** A saved debate, as far as a chat needs to know it. */
export interface DebateRef {
  id: string;
  question: string;
  page_title: string;
  page_url: string;
}

/** A saved debate as the server lists it. */
export interface SavedDebate extends DebateRef {
  page_side: string;
  sources: Array<{ title: string; url: string; side: string }>;
  updated: string;
}

/** A past chat in the list of them. */
export interface ChatInfo {
  id: string;
  kind: ChatKind;
  page: { title: string; url: string };
  /** The first question. */
  question: string;
  turns: number;
  model: string;
  usedAt: number;
  /** The saved debate it is about. */
  debate?: DebateRef;
}

/** A question the page takes a side on. */
export interface Topic {
  question: string;
  side: 'yes' | 'depends' | 'no';
  why: string;
}

/** `step`: the model call that found them, for Behind the scenes. */
export interface Topics {
  topics: Topic[];
  step: AskStep;
  /** Questions suggested before these. */
  earlier?: string[];
  /** New ones were asked for, but there are none. */
  noNew?: boolean;
}
