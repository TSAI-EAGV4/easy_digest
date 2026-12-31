// Background service worker: toolbar toggle, digest stream and message router.
// All model and MCP server calls happen here, so the keys and tokens never reach the page.

import {
  ASK_PORT,
  DIGEST_PORT,
  type AnalyticsRequest,
  type AskPortIn,
  type AskPortOut,
  type DigestPortIn,
  type DigestPortOut,
  type Request,
  type ResearchUsage,
  type ResponseMap,
} from '../shared/messages';
import type { DebateViewData } from '../shared/debateView';
import type { AppError, Digest, PageInput, SavedDebate, Settings } from '../shared/types';
import { isAccountRequest, type AccountRequest } from '../shared/account';
import { isModelKeyRequest, type ModelKeyRequest } from '../shared/modelKeys';
import { canUseAccountFeatures, handleAccount, hostedTokenProvider, sessionAccountId } from './account';
import { clearCache, getCached, getTopics, putDeep, putDigest, putLevels, putTopics } from './cache';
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
import { clearChats, forgetTab, listChats, loadPage, openChat, saveChat, saveView } from './chats';
import { createMenu, onMenuClick } from './menu';
import { fail, missingKey, stats } from './llm/harness';
import { importDebateLibrary, localDebateLibrary } from './debateLibrary';
import { hostedAnalyticsPreference, researchClient, type NoServer, type ResearchClient } from './mcp';
import { cachedResearch } from './research';
import { handleModelKey } from './modelKeySettings';
import { apiKeyFor, envKeyFor, getSettings, saveSettings } from './settings';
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
  const access = (await getSettings()).library;
  if (await sessionAccountId() !== entry.account) return signInRequired();
  const library = localDebateLibrary(access, undefined, entry.account);
  const out = request.id === null
    ? await library.call('list_debates', { limit: 200 })
    : await library.call('get_debate', { debate_id: request.id });
  return out.ok ? { ok: true, data: out.data as DebateViewData }
    : fail('server', request.id && /no debate/i.test(out.error) ? 'This debate was deleted.' : out.error);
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

async function closeSignedOutPanels() {
  frameGrants.clear();
  const tabs = await chrome.tabs.query({});
  await Promise.allSettled(tabs.flatMap(({ id }) => id === undefined ? [] : [chrome.tabs.sendMessage(id, { type: 'signedOut' })]));
}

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

async function streamDigest(msg: DigestPortIn, post: (m: DigestPortOut) => boolean) {
  const report = await usageReporter();
  const { page, force } = msg;
  const settings = await getSettings();
  if (__FIREBASE_WEB_CONFIG__ && !(await apiKeyFor(settings))) {
    post({ type: 'error', error: missingKey(settings.model).error });
    return;
  }

  if (!force) {
    const hit = await getCached(page, settings.model);
    if (hit) {
      const shown = post({
        type: 'core',
        data: { digest: hit.digest, deep: hit.deep, cached: true, model: hit.model, levelsReady: hit.levelsReady ?? true },
      });
      if (shown) report?.('digest');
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
  const shown = post({
    type: 'core',
    data: { digest: core.data, deep: {}, cached: false, model: settings.model, levelsReady: false },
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

// ---------- The agent (port) ----------

/** One question: run the agent loop, streaming each step. When the page lets go of the port, the loop stops. */
function answerOnPort(port: chrome.runtime.Port) {
  const stopped = new AbortController();
  const waiting = new Map<string, (approved: boolean) => void>();
  port.onDisconnect.addListener(() => {
    stopped.abort();
    waiting.forEach((decide) => decide(false));
  });
  const post = (m: AskPortOut) => {
    if (stopped.signal.aborted) return;
    try {
      port.postMessage(m);
    } catch {
      stopped.abort();
    }
  };
  const approve = async (id: string) => {
    if (stopped.signal.aborted) return false;
    // Chrome stops a worker that does nothing for 30 s; the user may take longer to decide.
    const keepAlive = setInterval(() => chrome.runtime.getPlatformInfo().catch(() => {}), 20_000);
    const approved = await new Promise<boolean>((decide) => waiting.set(id, decide));
    clearInterval(keepAlive);
    waiting.delete(id);
    return approved;
  };
  port.onMessage.addListener(async (msg: AskPortIn) => {
    if (msg.type === 'decide') return waiting.get(msg.id)?.(msg.approved === true);
    try {
      const account = await sessionAccountId();
      if (account === null) {
        post({ type: 'error', error: signInRequired().error });
        return;
      }
      const report = await usageReporter();
      const settings = await getSettings();
      const apiKey = await apiKeyFor(settings, msg.model);
      if (!apiKey) {
        post({ type: 'error', error: missingKey(msg.model).error });
        return;
      }
      const research = cachedResearch(await connectResearch());
      const ctx: AgentContext = {
        page: msg.page,
        links: msg.links,
        library: msg.kind === 'debate' ? localDebateLibrary(settings.library, research.readSource, account) : undefined,
        webResearch: research.client,
        askFirst: settings.library === 'full',
        approve: async (id) => (await approve(id)) && (await sessionAccountId()) === account,
        signal: stopped.signal,
      };
      const r = await runAgent(
        { kind: msg.kind, debate: msg.debate, question: msg.question, selected: msg.selected, page: msg.page, model: msg.model, effort: msg.effort, apiKey, history: msg.history },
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

async function handle(msg: Exclude<Request, AccountRequest | ModelKeyRequest | AnalyticsRequest | { type: 'debateData' | 'debateFrameGrant' | 'importDebates' }>, tab?: chrome.tabs.Tab): Promise<ResponseMap[Request['type']]> {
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
      const library = localDebateLibrary((await getSettings()).library, undefined, account);
      const out = await library.call('list_debates', { limit: 200 });
      return out.ok ? { ok: true, data: (out.data as { debates: SavedDebate[] }).debates } : fail('server', out.error);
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

chrome.runtime.onMessage.addListener((msg: Request, sender, sendResponse) => {
  if (msg.type === 'debateFrameGrant' || msg.type === 'debateData') {
    const result = msg.type === 'debateFrameGrant' ? grantDebateFrame(sender) : loadDebateData(msg, sender);
    result.then(sendResponse, () => sendResponse(grantFailure()));
    return true;
  }
  if (msg.type === 'importDebates') {
    if (sender.id !== chrome.runtime.id || sender.url?.split(/[?#]/, 1)[0] !== chrome.runtime.getURL('options.html')) {
      sendResponse(fail('unknown', 'Import a library from EasyDigest Settings.'));
      return;
    }
    const json = msg.json;
    sessionAccountId().then(async (account) => {
      if (account === null) return signInRequired();
      if ((await getSettings()).library !== 'full') return fail('unknown', 'Set Library access to Full before importing debates.');
      return importDebateLibrary(json, account);
    }).then(sendResponse, () => sendResponse(fail('unknown', 'Could not import the local library.')));
    return true;
  }
  if (isAccountRequest(msg) || isModelKeyRequest(msg) || isAnalyticsRequest(msg)) {
    if (sender.id !== chrome.runtime.id || sender.url?.split(/[?#]/, 1)[0] !== chrome.runtime.getURL('options.html')) {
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
