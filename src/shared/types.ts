// Shared data shapes for the background worker, content script and options page.
// The digest/deep shapes mirror the JSON schemas in ./schema.ts (SPEC §10).

export type Level = -3 | -2 | -1 | 0 | 1 | 2 | 3;
export const MIN_LEVEL: Level = -3;
export const MAX_LEVEL: Level = 3;
/** A single point can be zoomed between these levels (SPEC §4.1). */
export const POINT_MIN_LEVEL: Level = -1;

export const LEVEL_NAMES: Record<Level, string> = {
  [-3]: 'Takeaway',
  [-2]: 'Three bullets',
  [-1]: 'Outline',
  [0]: 'Default',
  [1]: 'Explained',
  [2]: 'Detailed',
  [3]: 'Walkthrough',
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
  takeaway: string;
  three_bullets: string[];
  overview_short: string;
  overview: string;
  points: DigestPoint[];
  conclusion: string;
  coverage_note: string;
}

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
}

export type Effort = 'low' | 'medium' | 'high';

export interface Settings {
  model: string;
  effort: Effort;
  apiKeyOverride: string;
}

export const DEFAULT_SETTINGS: Settings = {
  model: 'gpt-6-luna',
  effort: 'medium',
  apiKeyOverride: '',
};

export type ErrorCode =
  | 'no_key'
  | 'bad_key'
  | 'bad_model'
  | 'rate_limit'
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

export type Result<T> = { ok: true; data: T } | { ok: false; error: AppError };

export interface DigestResponse {
  digest: Digest;
  deep: DeepCache;
  cached: boolean;
  model: string;
}
