// Typed messages between the content script / options page and the background worker.

import type { Msg, Usage } from '../background/llm/types';
import type { AskState, SavedPage } from '../ui/chat';
import type { DebateViewData } from './debateView';
import type { AccountRequest, AccountStatus } from './account';
import type { ModelKeyRequest, ModelKeyStatus } from './modelKeys';
import type {
  AppError,
  AskAnswer,
  AskEffort,
  AskStep,
  ChatInfo,
  ChatKind,
  DebateRef,
  DeepLevel,
  DeepResult,
  Digest,
  DigestResponse,
  PageInput,
  PageLink,
  Result,
  SavedDebate,
  Settings,
  Topics,
} from './types';

export type AnalyticsRequest = { type: 'analyticsStatus' } | { type: 'setAnalytics'; enabled: boolean };

export interface AnalyticsPreference {
  enabled: boolean;
  available: boolean;
  consentRequired?: boolean;
}

export type Request =
  | AnalyticsRequest
  | AccountRequest
  | ModelKeyRequest
  | { type: 'debateFrameGrant' }
  | { type: 'debateData'; id: string | null; grant: string }
  | { type: 'researchUsage' }
  | { type: 'accountFeatures' }
  | { type: 'levels'; page: PageInput; digest: Digest }
  | { type: 'deepen'; page: PageInput; digest: Digest; level: DeepLevel; ids: string[] }
  | { type: 'getSettings' }
  | { type: 'saveSettings'; settings: Settings }
  | { type: 'clearCache' }
  | { type: 'openAccountSettings' }
  /** Inject pdf-reader.js into the sender's tab. */
  | { type: 'loadPdfReader' }
  /** Read the local PDF open in the sender's tab; returns base64. */
  | { type: 'readLocalPdf' }
  /** What a page in the sender's tab was showing: its view and its two chats. */
  | { type: 'loadPage'; url: string }
  | { type: 'saveView'; url: string; view: SavedPage['view'] }
  /** Keeps a chat, and that this page shows it. */
  | { type: 'saveChat'; url: string; chat: AskState; shown: boolean }
  /** Past chats from every page. */
  | { type: 'listChats'; kind: ChatKind }
  | { type: 'openChat'; id: string }
  | { type: 'clearChats' }
  /** Questions the page takes a side on. */
  /** `besides`: find new questions, other than the ones suggested before and these. */
  | { type: 'topics'; page: PageInput; besides?: string[] }
  /** Every saved debate, from the server's library. */
  | { type: 'listDebates' }
  | { type: 'importDebates'; json: string };

export interface ResearchUsage {
  searches: { used: number; limit: number };
  source_reads: { used: number; limit: number };
  resets_at: string;
  available: boolean;
}

export interface SettingsView {
  settings: Settings;
  hasEnvKey: boolean;
}

type AccountResponses = Record<AccountRequest['type'], Result<AccountStatus>>;
type KeyResponses = Record<ModelKeyRequest['type'], Result<ModelKeyStatus>>;

export interface ResponseMap extends AccountResponses, KeyResponses {
  debateFrameGrant: Result<{ grant: string }>;
  debateData: Result<DebateViewData>;
  researchUsage: Result<ResearchUsage>;
  analyticsStatus: Result<AnalyticsPreference>;
  setAnalytics: Result<AnalyticsPreference>;
  levels: Result<Digest>;
  deepen: Result<DeepResult>;
  getSettings: SettingsView;
  saveSettings: { ok: true };
  clearCache: { ok: true; removed: number };
  openAccountSettings: { ok: true };
  loadPdfReader: { ok: true };
  readLocalPdf: Result<string>;
  loadPage: SavedPage;
  saveView: { ok: true };
  saveChat: { ok: true };
  listChats: ChatInfo[];
  openChat: AskState | null;
  clearChats: { ok: true; removed: number };
  topics: Result<Topics>;
  listDebates: Result<SavedDebate[]>;
  importDebates: Result<{ imported: number; skipped: number }>;
  accountFeatures: { allowed: boolean };
}

/**
 * The digest itself streams over a long-lived port (name "digest"):
 * the page sends `start`, the worker answers with partial digests while the
 * model writes, then `core` (level 0 done), then `levels` as each set of the other
 * levels arrives (`done` once all are in), or `levelsError`.
 */
export const DIGEST_PORT = 'digest';

export type DigestPortIn = { type: 'start'; page: PageInput; force: boolean };

export type DigestPortOut =
  | { type: 'partial'; digest: Digest }
  | { type: 'core'; data: DigestResponse }
  | { type: 'levels'; digest: Digest; done: boolean }
  | { type: 'levelsError'; error: AppError }
  | { type: 'error'; error: AppError };

export const ASK_PORT = 'ask';

/** UI → worker: a question, with the chat so far; then a decision for each step that needs approval. */
export type AskPortIn = { type: 'decide'; id: string; approved: boolean } | AskQuestion;

export type AskQuestion = { type: 'ask'; kind: ChatKind; /** The saved debate that is open. */ debate?: DebateRef; question: string; selected: string; page: PageInput; links: PageLink[]; model: string; effort: AskEffort; history: Msg[] };

/** Worker → UI: reasoning steps as they happen, then the answer or an error. */
export type AskPortOut =
  | { type: 'step'; step: AskStep }
  | { type: 'answer'; answer: AskAnswer; history: Msg[]; usage: Usage }
  | { type: 'error'; error: AppError };

/** Message sent from the background worker to the page. */
export type ContentMessage = { type: 'toggle' } | { type: 'ping' } | { type: 'signedOut' } | { type: 'ask'; selected: string };

/** Async, so that a lost connection to the extension is always a rejection: Chrome itself throws at once. */
export async function send<T extends Request>(msg: T): Promise<ResponseMap[T['type']]> {
  return chrome.runtime.sendMessage(msg) as Promise<ResponseMap[T['type']]>;
}
