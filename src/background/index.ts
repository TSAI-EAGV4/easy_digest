// Background service worker: toolbar toggle, digest stream and message router.
// All model and MCP server calls happen here, so the keys and tokens never reach the page.

import {
  ASK_PORT,
  DIGEST_PORT,
  type AnalyticsRequest,
  type ContentMessage,
  type AskPortIn,
  type AskPortOut,
  type DigestPortIn,
  type DigestPortOut,
  type Request,
  type ResearchUsage,
  type ResponseMap,
} from '../shared/messages';
import type { DebateDetail } from '../shared/debateView';
import type { AppError, Digest, Settings } from '../shared/types';
import { isAccountRequest, type AccountRequest } from '../shared/account';
import { isModelKeyRequest, type ModelKeyRequest } from '../shared/modelKeys';
import { canUseAccountFeatures, handleAccount, hostedTokenProvider, sessionAccountId } from './account';
import { cacheKey, clearCache, deleteSavedDigest, getCached, getLatestDigestForUrl, getSavedDigest, getTopics, listSavedDigests, putDeep, putDigest, putLevels, putTopics } from './cache';
import {
  mergeOverviewLevels,
  mergePointDetails,
  runCore,
  runDeepen,
  runLevels,
  runOverviewLevels,
  runPointDetails,
} from './digest';
import { runAgent, type AgentContext } from './agent';
import { clearChats, deleteAskChat, deleteDebateChats, findAskChat, forgetTab, listChats, loadPage, openChat, saveChat, saveView } from './chats';
import { createMenu, onMenuClick } from './menu';
import { fail, missingKey, stats } from './llm/harness';
import { localDebateLibrary } from './debateLibrary';
import { hostedAnalyticsPreference, researchClient, type NoServer, type ResearchClient } from './mcp';
import { cachedResearch } from './research';
import { handleModelKey } from './modelKeySettings';
import { reviewerAccess } from './reviewer';
import { envKeyFor, getSettings, modelAccessFor, saveSettings } from './settings';
import { toggleOverlay } from './toggle';
import { runTopics } from './topics';
import { usageReporter } from './usage';

chrome.action.onClicked.addListener((tab) => {
  void toggleOverlay(tab).catch(() => {});
});
chrome.runtime.onInstalled.addListener(({ reason }) => {
  createMenu();
  if (reason === 'install' && __FIREBASE_WEB_CONFIG__) {
    chrome.windows.create({ url: chrome.runtime.getURL('options.html?welcome=1'), type: 'popup', width: 660, height: 720 })
      .catch(() => {});
  }
});
chrome.contextMenus.onClicked.addListener((info, tab) => {
  void onMenuClick(info, tab).catch(() => {});
});
chrome.tabs.onRemoved.addListener(forgetTab);
const signInRequired = () => fail('sign_in', 'Sign in to your EasyDigest account to continue.');
const hostedUrl = typeof __HOSTED_MCP_URL__ === 'string' ? __HOSTED_MCP_URL__ : '';
const frameGrants = new Map<string, { tabId: number; until: number; account: string | undefined }>();
const grantFailure = () => fail('server', 'Reopen the debate from the EasyDigest panel.');

async function grantDebateFrame(sender: chrome.runtime.MessageSender): Promise<ResponseMap['debateFrameGrant']> {
  if (sender.id !== chrome.runtime.id || sender.frameId !== 0 || sender.tab?.id == null) return grantFailure();
  const account = await sessionAccountId();
  if (account === null) return signInRequired();
  const now = Date.now();
  for (const [grant, record] of frameGrants) {
    if (record.until <= now) frameGrants.delete(grant);
  }
  const grant = crypto.randomUUID();
  frameGrants.set(grant, { tabId: sender.tab.id, until: now + 90_000, account });
  return { ok: true, data: { grant } };
}

async function loadDebateData(request: Extract<Request, { type: 'debateData' }>, sender: chrome.runtime.MessageSender): Promise<ResponseMap['debateData']> {
  if (sender.id !== chrome.runtime.id || sender.url?.split(/[?#]/, 1)[0] !== chrome.runtime.getURL('debate.html')) return grantFailure();
  const entry = frameGrants.get(request.grant);
  if (!entry || entry.tabId !== sender.tab?.id || entry.until <= Date.now()) return grantFailure();
  frameGrants.delete(request.grant);
  if (await sessionAccountId() !== entry.account) return signInRequired();
  const library = localDebateLibrary(undefined, entry.account);
  if (request.id === null) {
    const items = await library.list();
    return items.ok ? { ok: true, data: { debates: items.data } } : items;
  }
  const debate = await library.get(request.id);
  return !debate.ok && debate.error.message.startsWith('There is no debate ')
    ? fail('server', 'This debate was deleted.')
    : debate;
}

async function connectResearch(): Promise<ResearchClient | NoServer> {
  if (hostedUrl) {
    const token = await hostedTokenProvider();
    return token
      ? researchClient('', { url: hostedUrl, token })
      : { problem: 'Sign in to EasyDigest for web research.' };
  }
  return __MCP_TOKEN__
    ? researchClient(__MCP_TOKEN__)
    : { problem: 'Web research is unavailable in this build.' };
}

async function notifyPanels(message: ContentMessage) {
  const tabs = await chrome.tabs.query({});
  await Promise.allSettled(tabs.flatMap(({ id }) => id === undefined ? [] : [chrome.tabs.sendMessage(id, message)]));
}

async function closeSignedOutPanels() {
  frameGrants.clear();
  await notifyPanels({ type: 'signedOut' });
}

// ---------- Digest stream (port) ----------

async function streamDigest(msg: DigestPortIn, post: (m: DigestPortOut) => boolean) {
  const report = await usageReporter();
  const { page, force } = msg;
  const settings = await getSettings();
  if (!force) {
    const exact = await getCached(page, settings.model);
    const hit = exact ? { key: cacheKey(page, settings.model), entry: exact } : await getLatestDigestForUrl(page.url);
    if (hit) {
      const { key, entry } = hit;
      const shown = post({
        type: 'core',
        data: { digest: entry.digest, deep: entry.deep, cached: true, model: entry.model, levelsReady: entry.levelsReady ?? true, cacheKey: key },
      });
      if (shown) report?.('digest');
      return;
    }
  }

  if (__FIREBASE_WEB_CONFIG__) {
    const { apiKey, reviewer } = await modelAccessFor(settings);
    if (!apiKey && !reviewer) {
      post({ type: 'error', error: missingKey(settings.model).error });
      return;
    }
  }
  // Levels -2 and the -1 overview need only the page, so they are written at
  // the same time as the first view; each point's gist / detail follows it.
  const overview = runOverviewLevels(page, settings);
  const core = await runCore(page, settings, (digest) => post({ type: 'partial', digest }));
  if (!core.ok) {
    post({ type: 'error', error: core.error });
    return;
  }
  await putDigest(page, settings.model, core.data, false);
  const shown = post({
    type: 'core',
    data: { digest: core.data, deep: {}, cached: false, model: settings.model, levelsReady: false, cacheKey: cacheKey(page, settings.model) },
  });
  if (shown) report?.('digest');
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
    await putLevels(page, settings.model, current, !failed);
    post({ type: 'levels', digest: current, done: !failed });
    if (failed) post({ type: 'levelsError', error: failed });
  };
  await Promise.all([
    overview.then((r) => settle(r.ok ? (d) => mergeOverviewLevels(d, r.data) : r.error)),
    runPointDetails(page, core.data, settings).then((r) =>
      settle(r.ok ? (d) => mergePointDetails(d, r.data) : r.error),
    ),
  ]);
}

// ---------- The agent (port) ----------

/** One question: run the agent loop, streaming each step. When the page lets go of the port, the loop stops. */
function answerOnPort(port: chrome.runtime.Port) {
  const stopped = new AbortController();
  port.onDisconnect.addListener(() => stopped.abort());
  const post = (m: AskPortOut) => {
    if (stopped.signal.aborted) return;
    try {
      port.postMessage(m);
    } catch {
      stopped.abort();
    }
  };
  port.onMessage.addListener(async (msg: AskPortIn) => {
    if (msg.type !== 'ask') return;
    try {
      const account = await sessionAccountId();
      if (account === null) {
        post({ type: 'error', error: signInRequired().error });
        return;
      }
      const report = await usageReporter();
      const settings = await getSettings();
      const access = await modelAccessFor(settings, msg.model);
      if (!access.apiKey && !access.reviewer) {
        post({ type: 'error', error: missingKey(msg.model).error });
        return;
      }
      const research = cachedResearch(await connectResearch());
      const library = localDebateLibrary(research.readSource, account);
      const question = msg.kind === 'debate' ? msg.newDebateQuestion?.trim() : undefined;
      let debateContext: DebateDetail | undefined;
      if (msg.kind === 'debate' && !question && msg.debate) {
        const saved = await library.get(msg.debate.id);
        if (!saved.ok) {
          post({ type: 'error', error: saved.error });
          return;
        }
        debateContext = saved.data;
      }
      const ctx: AgentContext = {
        page: msg.page,
        links: msg.links,
        debateContext,
        webResearch: research.client,
        signal: stopped.signal,
        ...(question && {
          saveComparison: async (comparison: unknown) => {
            if (await sessionAccountId() !== account) return signInRequired();
            return library.save({
              ...comparison as Record<string, unknown>,
              question,
              page_title: msg.page.title.trim().slice(0, 300) || 'Article',
              page_url: msg.page.url,
            }, stopped.signal);
          },
        }),
      };
      const r = await runAgent(
        { kind: msg.kind, newDebateQuestion: question, question: msg.question, selected: msg.selected, page: msg.page, model: msg.model, effort: msg.effort, ...access, history: msg.history },
        ctx,
        (step) => post({ type: 'step', step }),
      );
      post(r.ok ? { type: 'answer', ...r.data } : { type: 'error', error: r.error });
      if (r.ok && !stopped.signal.aborted) report?.(msg.kind);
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
    if (!open) return false;
    try {
      port.postMessage(m);
      return true;
    } catch {
      open = false;
      return false;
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

async function handle(msg: Exclude<Request, AccountRequest | ModelKeyRequest | AnalyticsRequest | { type: 'debateData' | 'debateFrameGrant' } | { type: 'reviewerAccess' | 'enableReviewerAccess' | 'settingsPageTheme' }>, tab?: chrome.tabs.Tab): Promise<ResponseMap[Request['type']]> {
  switch (msg.type) {
    case 'accountFeatures':
      return { allowed: await canUseAccountFeatures() };
    case 'researchUsage': {
      if (!hostedUrl) return fail('server', 'Hosted research usage is unavailable in this build.');
      const server = await connectResearch();
      if ('problem' in server) return fail('server', server.problem);
      const out = await server.call('research_usage', {});
      return out.ok ? { ok: true, data: out.data as ResearchUsage } : fail('server', out.error);
    }
    case 'levels': {
      const settings = await getSettings();
      const r = await runLevels(msg.page, msg.digest, settings);
      if (r.ok) await putLevels(msg.page, settings.model, r.data);
      return r;
    }
    case 'deepen': {
      if (msg.level !== 2) return fail('unknown', 'Digest can show detail through level +2.');
      const settings = await getSettings();
      const r = await runDeepen(msg.page, msg.digest, msg.level, msg.ids, settings);
      if (r.ok) await putDeep(msg.page, settings.model, r.data);
      return r;
    }
    case 'getSettings': {
      const settings = await getSettings();
      return { settings: { ...settings, apiKeyOverride: '' }, hasEnvKey: !!envKeyFor(settings.model) };
    }
    case 'saveSettings':
      await saveSettings(msg.settings);
      return { ok: true };
    case 'clearCache':
      return { ok: true, removed: await clearCache() };
    case 'listSavedDigests':
      return listSavedDigests();
    case 'openSavedDigest': {
      const entry = await getSavedDigest(msg.key);
      return entry ? { digest: entry.digest, deep: entry.deep, model: entry.model, levelsReady: entry.levelsReady ?? true } : null;
    }
    case 'findSavedDigest': {
      const match = await getLatestDigestForUrl(msg.url);
      if (!match) return null;
      const { key, entry } = match;
      return { digest: entry.digest, deep: entry.deep, model: entry.model, levelsReady: entry.levelsReady ?? true, cacheKey: key };
    }
    case 'deleteSavedDigest':
      return { removed: await deleteSavedDigest(msg.key) };
    case 'openAccountSettings':
      if (tab?.id == null) return fail('unknown', 'Open account settings from a browser tab.');
      // Keep the browser user gesture from the content script's button click.
      await chrome.sidePanel.open({ tabId: tab.id });
      return { ok: true };
    case 'loadPdfReader':
      await chrome.scripting.executeScript({ target: { tabId: tab!.id! }, files: ['pdf-reader.js'] });
      return { ok: true };
    case 'loadPage': {
      const account = await sessionAccountId();
      return account === null ? { view: 'digest', ask: null, debate: null } : loadPage(tab!.id!, msg.url, account);
    }
    case 'saveView': {
      const account = await sessionAccountId();
      if (account !== null) await saveView(tab!.id!, msg.url, msg.view, account);
      return { ok: true };
    }
    case 'saveChat': {
      const account = await sessionAccountId();
      if (account !== null) await saveChat(tab!.id!, msg.url, msg.chat, msg.shown, account);
      return { ok: true };
    }
    case 'listChats': {
      const account = await sessionAccountId();
      return account === null ? [] : listChats(msg.kind, account);
    }
    case 'openChat': {
      const account = await sessionAccountId();
      return account === null ? null : openChat(msg.id, account);
    }
    case 'findAskChat': {
      const account = await sessionAccountId();
      return account === null ? null : findAskChat(msg.url, msg.question, msg.selected, account);
    }
    case 'deleteAskChat': {
      const account = await sessionAccountId();
      if (account === null) return signInRequired();
      const removed = await deleteAskChat(msg.id, account);
      if (removed) await notifyPanels({ type: 'askChatDeleted', id: msg.id }).catch(() => {});
      return { ok: true, removed };
    }
    case 'clearChats': {
      const account = await sessionAccountId();
      return { ok: true, removed: account === null ? 0 : await clearChats(account) };
    }
    case 'topics': {
      if (!(await canUseAccountFeatures())) return signInRequired();
      const cached = await getTopics(msg.page);
      if (cached && !msg.besides) return { ok: true, data: cached };
      const suggested = [...(cached?.earlier ?? []), ...(cached?.topics.map((t) => t.question) ?? [])];
      const r = await runTopics(msg.page, await getSettings(), [...suggested, ...(msg.besides ?? [])]);
      if (!r.ok) return r;
      // Nothing new: the ones from before stay.
      if (cached?.topics.length && !r.data.topics.length) return { ok: true, data: { ...cached, step: r.data.step, noNew: true } };
      const data = { ...r.data, earlier: suggested };
      await putTopics(msg.page, data);
      return { ok: true, data };
    }
    case 'listDebates': {
      const account = await sessionAccountId();
      if (account === null) return signInRequired();
      return localDebateLibrary(undefined, account).list();
    }
    case 'deleteDebate': {
      const account = await sessionAccountId();
      if (account === null) return signInRequired();
      const out = await localDebateLibrary(undefined, account).remove(msg.id);
      if (!out.ok) return out;
      await deleteDebateChats(msg.id, account);
      await notifyPanels({ type: 'debateDeleted', id: msg.id }).catch(() => {});
      return { ok: true, data: { id: msg.id } };
    }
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

async function handleAnalytics(request: AnalyticsRequest): Promise<ResponseMap['analyticsStatus']> {
  if (!hostedUrl) return { ok: true, data: { enabled: false, available: false } };
  if (request.type === 'setAnalytics' && typeof request.enabled !== 'boolean') {
    return fail('unknown', 'Choose whether to share use statistics with Google Analytics.');
  }
  const token = await hostedTokenProvider();
  return token ? hostedAnalyticsPreference({ url: hostedUrl, token }, request) : signInRequired();
}

function isAnalyticsRequest(request: Request): request is AnalyticsRequest {
  return request.type === 'analyticsStatus' || request.type === 'setAnalytics';
}

function isOptionsPage(sender: chrome.runtime.MessageSender): boolean {
  return sender.id === chrome.runtime.id && sender.url?.split(/[?#]/, 1)[0] === chrome.runtime.getURL('options.html');
}

async function settingsPageTheme(sender: chrome.runtime.MessageSender): Promise<ResponseMap['settingsPageTheme']> {
  if (!isOptionsPage(sender) || !sender.documentId) return { sidePanel: false, pageTheme: null };

  const [panel] = await chrome.runtime.getContexts({
    contextTypes: ['SIDE_PANEL'],
    documentIds: [sender.documentId],
  });
  if (!panel) return { sidePanel: false, pageTheme: null };

  // A global side panel has no associated tab and follows its window's active tab.
  const tabId = panel.tabId >= 0 ? panel.tabId : (await chrome.tabs.query({
    active: true,
    ...(panel.windowId >= 0 ? { windowId: panel.windowId } : { lastFocusedWindow: true }),
  }))[0]?.id;
  const theme: unknown = tabId == null ? null : await chrome.tabs.sendMessage(
    tabId, { type: 'getPageTheme' } satisfies ContentMessage, { frameId: 0 },
  ).catch(() => null);
  return { sidePanel: true, pageTheme: theme === 'light' || theme === 'dark' ? theme : null };
}

chrome.runtime.onMessage.addListener((msg: Request, sender, sendResponse) => {
  if (msg.type === 'settingsPageTheme') {
    settingsPageTheme(sender).then(sendResponse, () => sendResponse({ sidePanel: false, pageTheme: null }));
    return true;
  }
  if (msg.type === 'debateFrameGrant' || msg.type === 'debateData') {
    const result = msg.type === 'debateFrameGrant' ? grantDebateFrame(sender) : loadDebateData(msg, sender);
    result.then(sendResponse, () => sendResponse(grantFailure()));
    return true;
  }
  if (msg.type === 'reviewerAccess' || msg.type === 'enableReviewerAccess') {
    if (!isOptionsPage(sender)) {
      sendResponse(fail('unknown', 'Open EasyDigest Settings to check reviewer access.'));
      return;
    }
    reviewerAccess(msg.type === 'enableReviewerAccess').then(sendResponse);
    return true;
  }
  if (isAccountRequest(msg) || isModelKeyRequest(msg) || isAnalyticsRequest(msg)) {
    if (!isOptionsPage(sender)) {
      sendResponse(fail('unknown', 'Open the EasyDigest settings page to manage your account, model keys, or analytics preference.'));
      return;
    }
    const result = isAccountRequest(msg) ? handleAccount(msg, sender.tab?.id).then(async (response) => {
      if (msg.type === 'accountSignOut' && response.ok) await closeSignedOutPanels().catch(() => {});
      return response;
    }) : isModelKeyRequest(msg) ? handleModelKey(msg) : handleAnalytics(msg);
    result.then(sendResponse, () => sendResponse(fail('unknown', 'Could not update EasyDigest Settings. Try again.')));
    return true;
  }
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
