// Typed messages between the content script / options page and the background worker.

import type { Msg } from '../background/llm/types';
import type { SavedChat } from '../ui/chat';
import type {
  AppError,
  AskAnswer,
  AskStep,
  DeepLevel,
  DeepResult,
  Digest,
  DigestResponse,
  PageInput,
  PageLink,
  Result,
  Settings,
} from './types';

export type Request =
  | { type: 'levels'; page: PageInput; digest: Digest }
  | { type: 'deepen'; page: PageInput; digest: Digest; level: DeepLevel; ids: string[] }
  | { type: 'getSettings' }
  | { type: 'saveSettings'; settings: Settings }
  | { type: 'clearCache' }
  | { type: 'openOptions' }
  /** Inject pdf-reader.js into the sender's tab. */
  | { type: 'loadPdfReader' }
  /** Read the local PDF open in the sender's tab; returns base64. */
  | { type: 'readLocalPdf' }
  /** The Ask chat of a page in the sender's tab, kept until the tab closes. */
  | { type: 'loadChat'; url: string }
  | { type: 'saveChat'; url: string; chat: SavedChat };

export interface SettingsView {
  settings: Settings;
  hasEnvKey: boolean;
}

export interface ResponseMap {
  levels: Result<Digest>;
  deepen: Result<DeepResult>;
  getSettings: SettingsView;
  saveSettings: { ok: true };
  clearCache: { ok: true; removed: number };
  openOptions: { ok: true };
  loadPdfReader: { ok: true };
  readLocalPdf: Result<string>;
  loadChat: SavedChat | null;
  saveChat: { ok: true };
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

/** UI → worker: a question (with the chat so far), or the result of a highlight request. */
export type AskPortIn =
  | { type: 'ask'; question: string; selected: string; page: PageInput; links: PageLink[]; model: string; history: Msg[] }
  | { type: 'highlighted'; id: number; ok: boolean };

/** Worker → UI: reasoning steps as they happen, highlight requests, then the answer or an error. */
export type AskPortOut =
  | { type: 'step'; step: AskStep }
  | { type: 'highlight'; id: number; quote: string }
  | { type: 'answer'; answer: AskAnswer; history: Msg[]; usage: { input: number; cached: number; output: number } }
  | { type: 'error'; error: AppError };

/** Message sent from the background worker to the page. */
export type ContentMessage = { type: 'toggle' } | { type: 'ping' } | { type: 'ask'; selected: string };

export function send<T extends Request>(msg: T): Promise<ResponseMap[T['type']]> {
  return chrome.runtime.sendMessage(msg) as Promise<ResponseMap[T['type']]>;
}
