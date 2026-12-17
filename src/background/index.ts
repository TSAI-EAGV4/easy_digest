// Background service worker: toolbar toggle, digest stream and message router.
// All OpenAI calls happen here, so the key never reaches the page.

import {
  DIGEST_PORT,
  type DigestPortIn,
  type DigestPortOut,
  type Request,
  type ResponseMap,
} from '../shared/messages';
import type { Digest, PageInput, Settings } from '../shared/types';
import { clearCache, getCached, putDeep, putDigest, putLevels } from './cache';
import { runCore, runDeepen, runLevels } from './digest';
import { listModels, stats } from './openai';
import { apiKeyFor, getSettings, saveSettings } from './settings';
import { toggleOverlay } from './toggle';

chrome.action.onClicked.addListener((tab) => {
  toggleOverlay(tab);
});

// ---------- Digest stream (port) ----------

/** Fill in levels -3..-1 and +1 after the first view is on screen, and cache them. */
async function fillLevels(page: PageInput, digest: Digest, settings: Settings, post: (m: DigestPortOut) => void) {
  const r = await runLevels(page, digest, settings);
  if (r.ok) {
    await putLevels(page, settings.model, r.data);
    post({ type: 'levels', digest: r.data });
  } else {
    post({ type: 'levelsError', error: r.error });
  }
}

async function streamDigest(msg: DigestPortIn, post: (m: DigestPortOut) => void) {
  const { page, force } = msg;
  const settings = await getSettings();

  if (!force) {
    const hit = await getCached(page, settings.model);
    if (hit) {
      post({
        type: 'core',
        data: { digest: hit.digest, deep: hit.deep, cached: true, model: hit.model, levelsReady: hit.levelsReady ?? true },
      });
      if (hit.levelsReady === false) await fillLevels(page, hit.digest, settings, post);
      return;
    }
  }

  const core = await runCore(page, settings, (digest) => post({ type: 'partial', digest }));
  if (!core.ok) {
    post({ type: 'error', error: core.error });
    return;
  }
  await putDigest(page, settings.model, core.data, false);
  post({
    type: 'core',
    data: { digest: core.data, deep: {}, cached: false, model: settings.model, levelsReady: false },
  });
  await fillLevels(page, core.data, settings, post);
}

chrome.runtime.onConnect.addListener((port) => {
  if (port.name !== DIGEST_PORT) return;
  let open = true;
  port.onDisconnect.addListener(() => (open = false));
  // If the overlay closes mid-way the work still finishes and is cached.
  const post = (m: DigestPortOut) => {
    if (!open) return;
    try {
      port.postMessage(m);
    } catch {
      open = false;
    }
  };
  port.onMessage.addListener((msg: DigestPortIn) => {
    if (msg.type === 'start') {
      streamDigest(msg, post).catch((e) =>
        post({ type: 'error', error: { code: 'unknown', message: String(e?.message ?? e) } }),
      );
    }
  });
});

// ---------- One-shot messages ----------

async function handle(msg: Request): Promise<ResponseMap[Request['type']]> {
  switch (msg.type) {
    case 'levels': {
      const settings = await getSettings();
      const r = await runLevels(msg.page, msg.digest, settings);
      if (r.ok) await putLevels(msg.page, settings.model, r.data);
      return r;
    }
    case 'deepen': {
      const settings = await getSettings();
      const r = await runDeepen(msg.page, msg.digest, msg.level, msg.ids, settings);
      if (r.ok) await putDeep(msg.page, settings.model, r.data);
      return r;
    }
    case 'getSettings':
      return { settings: await getSettings(), hasEnvKey: !!__OPENAI_API_KEY__ };
    case 'saveSettings':
      await saveSettings(msg.settings);
      return { ok: true };
    case 'listModels':
      return listModels(apiKeyFor(await getSettings()));
    case 'clearCache':
      return { ok: true, removed: await clearCache() };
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
