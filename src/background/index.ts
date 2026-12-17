// Background service worker: toolbar toggle and message router.
// All OpenAI calls happen here, so the key never reaches the page.

import type { Request, ResponseMap } from '../shared/messages';
import { runDeepen, runDigest } from './digest';
import { listModels, stats } from './openai';
import { apiKeyFor, getSettings, saveSettings } from './settings';
import { toggleOverlay } from './toggle';

chrome.action.onClicked.addListener((tab) => {
  toggleOverlay(tab);
});

async function handle(msg: Request): Promise<ResponseMap[Request['type']]> {
  switch (msg.type) {
    case 'digest': {
      const settings = await getSettings();
      const r = await runDigest(msg.page, settings);
      if (!r.ok) return r;
      return { ok: true, data: { digest: r.data, deep: {}, cached: false, model: settings.model } };
    }
    case 'deepen': {
      const settings = await getSettings();
      return runDeepen(msg.page, msg.digest, msg.level, msg.ids, settings);
    }
    case 'getSettings':
      return { settings: await getSettings(), hasEnvKey: !!__OPENAI_API_KEY__ };
    case 'saveSettings':
      await saveSettings(msg.settings);
      return { ok: true };
    case 'listModels':
      return listModels(apiKeyFor(await getSettings()));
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
  // Test hooks: open the overlay without a real toolbar click, and count API calls.
  (globalThis as any).easyDigestToggle = toggleOverlay;
  (globalThis as any).easyDigestStats = stats;
}
