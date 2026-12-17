// Typed messages between the content script / options page and the background worker.

import type {
  AppError,
  DeepLevel,
  DeepResult,
  Digest,
  DigestResponse,
  PageInput,
  Result,
  Settings,
} from './types';

export type Request =
  | { type: 'levels'; page: PageInput; digest: Digest }
  | { type: 'deepen'; page: PageInput; digest: Digest; level: DeepLevel; ids: string[] }
  | { type: 'getSettings' }
  | { type: 'saveSettings'; settings: Settings }
  | { type: 'listModels' }
  | { type: 'clearCache' }
  | { type: 'openOptions' };

export interface SettingsView {
  settings: Settings;
  hasEnvKey: boolean;
}

export interface ResponseMap {
  levels: Result<Digest>;
  deepen: Result<DeepResult>;
  getSettings: SettingsView;
  saveSettings: { ok: true };
  listModels: Result<string[]>;
  clearCache: { ok: true; removed: number };
  openOptions: { ok: true };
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

/** Message sent from the background worker to the page. */
export type ContentMessage = { type: 'toggle' } | { type: 'ping' };

export function send<T extends Request>(msg: T): Promise<ResponseMap[T['type']]> {
  return chrome.runtime.sendMessage(msg) as Promise<ResponseMap[T['type']]>;
}
