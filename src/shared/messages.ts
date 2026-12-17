// Typed messages between the content script / options page and the background worker.

import type {
  DeepLevel,
  DeepResult,
  Digest,
  DigestResponse,
  PageInput,
  Result,
  Settings,
} from './types';

export type Request =
  | { type: 'digest'; page: PageInput; force: boolean }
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
  digest: Result<DigestResponse>;
  deepen: Result<DeepResult>;
  getSettings: SettingsView;
  saveSettings: { ok: true };
  listModels: Result<string[]>;
  clearCache: { ok: true; removed: number };
  openOptions: { ok: true };
}

/** Message sent from the background worker to the page. */
export type ContentMessage = { type: 'toggle' } | { type: 'ping' };

export function send<T extends Request>(msg: T): Promise<ResponseMap[T['type']]> {
  return chrome.runtime.sendMessage(msg) as Promise<ResponseMap[T['type']]>;
}
