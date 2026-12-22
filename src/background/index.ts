// Background service worker: toolbar toggle, digest stream and message router.
// All model and web-search calls happen here, so the keys never reach the page.

import {
  ASK_PORT,
  DIGEST_PORT,
  type AskPortIn,
  type AskPortOut,
  type DigestPortIn,
  type DigestPortOut,
  type Request,
  type ResponseMap,
} from '../shared/messages';
import type { AppError, Digest, PageInput, Settings } from '../shared/types';
import { clearCache, getCached, putDeep, putDigest, putLevels } from './cache';
import {
  mergeOverviewLevels,
  mergePointDetails,
  runCore,
  runDeepen,
  runLevels,
  runOverviewLevels,
  runPointDetails,
} from './digest';
import { runAgent } from './agent';
import { forgetTab, loadChat, saveChat } from './chats';
import { createMenu, onMenuClick } from './menu';
import { stats } from './llm/harness';
import { apiKeyFor, envKeyFor, getSettings, saveSettings } from './settings';
import { toggleOverlay } from './toggle';

chrome.action.onClicked.addListener((tab) => {
  toggleOverlay(tab);
});
chrome.runtime.onInstalled.addListener(createMenu);
chrome.contextMenus.onClicked.addListener(onMenuClick);
chrome.tabs.onRemoved.addListener(forgetTab);

// ---------- Digest stream (port) ----------

/** Fill in levels -3..-1 and +1 after the first view is on screen, and cache them. */
async function fillLevels(page: PageInput, digest: Digest, settings: Settings, post: (m: DigestPortOut) => void) {
  const r = await runLevels(page, digest, settings);
  if (r.ok) {
    await putLevels(page, settings.model, r.data);
    post({ type: 'levels', digest: r.data, done: true });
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

  // Levels -3, -2 and the -1 overview need only the page, so they are written at
  // the same time as the first view; each point's gist / detail follows it.
  const overview = runOverviewLevels(page, settings);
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

  let current = core.data;
  let failed: AppError | null = null;
  let left = 2;
  const settle = async (merge: ((d: Digest) => Digest) | AppError) => {
    if (typeof merge === 'function') current = merge(current);
    else failed ??= merge;
    if (--left > 0) {
      if (typeof merge === 'function') post({ type: 'levels', digest: current, done: false });
      return;
    }
    if (failed) {
      post({ type: 'levels', digest: current, done: false });
      post({ type: 'levelsError', error: failed });
    } else {
      await putLevels(page, settings.model, current);
      post({ type: 'levels', digest: current, done: true });
    }
  };
  await Promise.all([
    overview.then((r) => settle(r.ok ? (d) => mergeOverviewLevels(d, r.data) : r.error)),
    runPointDetails(page, core.data, settings).then((r) =>
      settle(r.ok ? (d) => mergePointDetails(d, r.data) : r.error),
    ),
  ]);
}

// ---------- Ask agent (port) ----------

/** One question: run the agent loop, streaming each step; highlights round-trip to the page. */
function answerOnPort(port: chrome.runtime.Port) {
  let open = true;
  let nextId = 1;
  const waiting = new Map<number, (ok: boolean) => void>();
  port.onDisconnect.addListener(() => {
    open = false;
    waiting.forEach((done) => done(false));
  });
  const post = (m: AskPortOut) => {
    if (!open) return;
    try {
      port.postMessage(m);
    } catch {
      open = false;
    }
  };
  port.onMessage.addListener(async (msg: AskPortIn) => {
    if (msg.type === 'highlighted') {
      waiting.get(msg.id)?.(msg.ok);
      waiting.delete(msg.id);
      return;
    }
    const settings = await getSettings();
    const ctx = {
      page: msg.page,
      links: msg.links,
      exaKey: __EXA_API_KEY__,
      highlight: (quote: string) =>
        new Promise<boolean>((resolve) => {
          if (!open) return resolve(false);
          const id = nextId++;
          waiting.set(id, resolve);
          post({ type: 'highlight', id, quote });
          // No reply from the page (e.g. it navigated away): report "not found".
          setTimeout(() => {
            if (waiting.delete(id)) resolve(false);
          }, 5000);
        }),
    };
    try {
      const r = await runAgent(
        { question: msg.question, selected: msg.selected, page: msg.page, model: msg.model, apiKey: apiKeyFor(settings, msg.model), history: msg.history },
        ctx,
        (step) => post({ type: 'step', step }),
      );
      post(r.ok ? { type: 'answer', ...r.data } : { type: 'error', error: r.error });
    } catch (e) {
      post({ type: 'error', error: { code: 'unknown', message: String((e as Error)?.message ?? e) } });
    }
  });
}

chrome.runtime.onConnect.addListener((port) => {
  if (port.name === ASK_PORT) return answerOnPort(port);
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

async function handle(msg: Request, tab?: chrome.tabs.Tab): Promise<ResponseMap[Request['type']]> {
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
    case 'getSettings': {
      const settings = await getSettings();
      return { settings, hasEnvKey: !!envKeyFor(settings.model) };
    }
    case 'saveSettings':
      await saveSettings(msg.settings);
      return { ok: true };
    case 'clearCache':
      return { ok: true, removed: await clearCache() };
    case 'openOptions':
      await chrome.runtime.openOptionsPage();
      return { ok: true };
    case 'loadPdfReader':
      await chrome.scripting.executeScript({ target: { tabId: tab!.id! }, files: ['pdf-reader.js'] });
      return { ok: true };
    case 'loadChat':
      return loadChat(tab!.id!, msg.url);
    case 'saveChat':
      await saveChat(tab!.id!, msg.url, msg.chat);
      return { ok: true };
    case 'readLocalPdf': {
      // Only the file open in the tab that asks, never a path from the message.
      if (!tab?.url?.startsWith('file:')) return { ok: false, error: { code: 'unknown', message: 'Not a local file.' } };
      const bytes = new Uint8Array(await (await fetch(tab.url)).arrayBuffer());
      let binary = '';
      for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      return { ok: true, data: btoa(binary) };
    }
  }
}

chrome.runtime.onMessage.addListener((msg: Request, sender, sendResponse) => {
  handle(msg, sender.tab).then(sendResponse, (e) =>
    sendResponse({ ok: false, error: { code: 'unknown', message: String(e?.message ?? e) } }),
  );
  return true; // async response
});

if (__TEST_BUILD__) {
  // Test hooks: open the overlay without a real toolbar click, and count API calls.
  (globalThis as any).easyDigestToggle = toggleOverlay;
  (globalThis as any).easyDigestMenuClick = onMenuClick;
  (globalThis as any).easyDigestStats = stats;
  // Change settings the way the settings page does.
  (globalThis as any).easyDigestSaveSettings = async (patch: Partial<Settings>) =>
    saveSettings({ ...(await getSettings()), ...patch });
}
