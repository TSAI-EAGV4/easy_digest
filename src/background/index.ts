// Background service worker: toolbar toggle and message router.

import type { Request, ResponseMap } from '../shared/messages';
import { DEFAULT_SETTINGS } from '../shared/types';
import { sampleApi } from '../ui/api';
import { toggleOverlay } from './toggle';

chrome.action.onClicked.addListener((tab) => {
  toggleOverlay(tab);
});

async function handle(msg: Request): Promise<ResponseMap[Request['type']]> {
  switch (msg.type) {
    case 'digest':
      return sampleApi.digest(msg.page, msg.force);
    case 'deepen':
      return sampleApi.deepen(msg.page, msg.digest, msg.level, msg.ids);
    case 'getSettings':
      return { settings: DEFAULT_SETTINGS, hasEnvKey: !!__OPENAI_API_KEY__ };
    case 'saveSettings':
      return { ok: true };
    case 'listModels':
      return { ok: true, data: [DEFAULT_SETTINGS.model] };
    case 'clearCache':
      return { ok: true, removed: 0 };
    case 'openOptions':
      await chrome.runtime.openOptionsPage();
      return { ok: true };
  }
}

chrome.runtime.onMessage.addListener((msg: Request, _sender, sendResponse) => {
  handle(msg).then(sendResponse, (e) =>
    sendResponse({ ok: false, error: { code: 'unknown', message: String(e?.message ?? e) } }),
  );
  return true; // async response
});

if (__TEST_BUILD__) {
  // Lets Playwright open the overlay without a real toolbar click.
  (globalThis as any).easyDigestToggle = toggleOverlay;
}
