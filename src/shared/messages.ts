import type { PerformancePreference, PerformanceRequest, PerformanceView } from './performance';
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
  DeepResult,
  Digest,
  DigestLevelOutput,
  DigestRef,
  DigestResponse,
  DigestZoom,
  HistoryTab,
  SavedDigest,
  SavedDigestData,
  PageInput,
  PageLink,
  Result,
  SavedDebate,
  Settings,
  SettingsPatch,
  Topics,
} from './types';

export type AnalyticsRequest = { type: 'analyticsStatus' } | { type: 'setAnalytics'; enabled: boolean };

export const FEEDBACK_CATEGORIES = ['bug', 'suggestion', 'praise', 'other'] as const;
export type FeedbackCategory = typeof FEEDBACK_CATEGORIES[number];


export interface ReviewerAccess {
  enabled: boolean;
  active?: boolean;
  remaining: number;
}

export interface AnalyticsPreference {
  enabled: boolean;
  available: boolean;
  consentRequired?: boolean;
}

export type Request =
  | AnalyticsRequest
  | PerformanceRequest
  | PerformanceView
  | AccountRequest
  | ModelKeyRequest
  | { type: 'reviewerAccess' }
  | { type: 'enableReviewerAccess' }
  | { type: 'debateFrameGrant' }
  | { type: 'debateData'; id: string | null; grant: string }
  | { type: 'setupFrameGrant' }
  | { type: 'setupFrameClaim'; grant: string }
  | { type: 'submitFeedback'; accountId: string; submissionId: string; message: string; category?: FeedbackCategory }
  | { type: 'researchUsage' }
  | { type: 'accountFeatures' }
  | { type: 'digestModelReady' }
  | { type: 'levels'; page: PageInput; ref: DigestRef; level: DigestZoom }
  | { type: 'deepen'; page: PageInput; ref: DigestRef; ids: string[] }
  | { type: 'getSettings' }
  | { type: 'saveSettings'; settings: SettingsPatch }
  | { type: 'clearCache' }
  | { type: 'listSavedDigests' }
  | { type: 'openSavedDigest'; key: string }
  | { type: 'findSavedDigest'; url: string }
  | { type: 'deleteSavedDigest'; key: string }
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
  | { type: 'findAskChat'; url: string; question: string; selected: string }
  | { type: 'deleteAskChat'; id: string }
  | { type: 'clearChats' }
  /** Questions the page takes a side on. */
  /** `besides`: find new questions, other than the ones suggested before and these. */
  | { type: 'topics'; page: PageInput; besides?: string[] }
  /** Every saved debate from the Chrome profile's local library. */
  | { type: 'listDebates' }
  | { type: 'deleteDebate'; id: string };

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
  setupFrameGrant: { grant: string | null };
  setupFrameClaim: { allowed: boolean };
  submitFeedback: Result<{ saved: true }>;
  researchUsage: Result<ResearchUsage>;
  reviewerAccess: Result<ReviewerAccess>;
  enableReviewerAccess: Result<ReviewerAccess>;
  analyticsStatus: Result<AnalyticsPreference>;
  setAnalytics: Result<AnalyticsPreference>;
  performanceStatus: Result<PerformancePreference>;
  setPerformance: Result<PerformancePreference>;
  performanceView: { ok: true };
  levels: Result<DigestLevelOutput>;
  deepen: Result<DeepResult>;
  getSettings: SettingsView;
  saveSettings: { ok: true };
  clearCache: { ok: true; removed: number };
  listSavedDigests: SavedDigest[];
  openSavedDigest: SavedDigestData | null;
  findSavedDigest: SavedDigestData | null;
  deleteSavedDigest: { removed: boolean };
  openAccountSettings: { ok: true };
  loadPdfReader: { ok: true };
  readLocalPdf: Result<string>;
  loadPage: SavedPage;
  saveView: { ok: true };
  saveChat: { ok: true };
  listChats: ChatInfo[];
  openChat: AskState | null;
  findAskChat: { id: string } | null;
  deleteAskChat: { ok: true; removed: boolean } | { ok: false; error: AppError };
  clearChats: { ok: true; removed: number };
  topics: Result<Topics>;
  listDebates: Result<SavedDebate[]>;
  deleteDebate: Result<{ id: string }>;
  accountFeatures: { allowed: boolean };
  digestModelReady: { ready: boolean };
}

/**
 * The digest itself streams over a long-lived port (name "digest"):
 * the page sends `start`, the worker answers with partial digests while the
 * model writes, then `core` (level 0 done). Other levels are requested separately.
 */
export const DIGEST_PORT = 'digest';

export type DigestPortIn = { type: 'start'; page: PageInput; force: boolean };

export type DigestPortOut =
  | { type: 'partial'; digest: Digest }
  | { type: 'core'; data: DigestResponse }
  | { type: 'error'; error: AppError };

export const ASK_PORT = 'ask';

/** UI → worker: a question with the chat so far. */
export type AskPortIn = AskQuestion;

export type AskQuestion = { type: 'ask'; kind: ChatKind; /** The saved debate that is open. */ debate?: DebateRef; newDebateQuestion?: string; question: string; selected: string; page: PageInput; links: PageLink[]; model: string; effort: AskEffort; history: Msg[] };

/** Worker → UI: reasoning steps as they happen, then the answer or an error. */
export type AskPortOut =
  | { type: 'step'; step: AskStep }
  | { type: 'answer'; answer: AskAnswer; history: Msg[]; usage: Usage; debate?: DebateRef }
  | { type: 'error'; error: AppError };

/** Message sent from an extension context to the content script. */
export type ContentMessage = { type: 'getPageTheme' } | { type: 'modelSettingsSaved' } | { type: 'toggle' } | { type: 'ping' } | { type: 'signedOut' } | { type: 'openHistory'; tab: HistoryTab } | { type: 'askChatDeleted'; id: string } | { type: 'debateDeleted'; id: string } | { type: 'ask'; selected: string };

/** Async, so that a lost connection to the extension is always a rejection: Chrome itself throws at once. */
export async function send<T extends Request>(msg: T): Promise<ResponseMap[T['type']]> {
  return chrome.runtime.sendMessage(msg) as Promise<ResponseMap[T['type']]>;
}
