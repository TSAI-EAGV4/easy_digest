import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import {
  isReviewerModelError,
  resolveTheme,
  MAX_LEVEL,
  MIN_LEVEL,
  POINT_MIN_LEVEL,
  type AppError,
  type ChatKind,
  type DeepCache,
  type Digest,
  type DigestRef,
  type DigestResponse,
  type DigestZoom,
  type HistoryTab,
  type SavedDigest,
  type SavedDigestData,
  type Level,
  type PageInput,
  type PageTheme,
  type PageLink,
  type ThemeChoice,
} from '../shared/types';
import {
  deepFor,
  effectiveLevel,
  mergeDigestLevel,
  missingDeep,
  savedDigestLevel,
  showsPoints,
  toMarkdown,
  viewReadingTime,
  type PointLevels,
} from '../shared/view';
import { clampLevel, locatePart } from '../shared/util';
import { send, type ContentMessage } from '../shared/messages';
import type { Api } from './api';
import { Ask, type Incoming } from './Ask';
import type { PageChats } from './chat';
import type { ChatProps } from './ChatView';
import { DebateTab } from './DebateTab';
import { IconAlert, IconAsk, IconBack, IconClose, IconCopy, IconDebate, IconDigest, IconFeedback, IconGear, IconLeaf, IconRefresh, IconZoom, Mark } from './icons';
import { Point } from './Point';
import { canScroll } from './scroll';
import { SetupFrame } from './SetupFrame';
import type { SetupMode } from '../shared/setup';
import { SavedDigests } from './SavedDigests';
import { levelLabel, ZoomControl } from './Zoom';

/** What the overlay needs from the page it is shown on. */
export interface PageHost {
  /** Reads the open page, PDF or video. */
  read(): Promise<PageInput>;
  /** The page's links, for the Ask agent. */
  links(): PageLink[];
  canLocate(quote: string): boolean;
  jump(quote: string): boolean;
  clearHighlight(): void;
  /** Leaves this many px on the right of the page for the panel; 0 = none. */
  squeezePage(px: number): void;
  copy(text: string): Promise<boolean>;
  /** The page's own look, measured when the overlay opened. */
  pageTheme: PageTheme;
  /** Panel width the user dragged to, in px; 0 = default. */
  panelWidth: number;
  savePanelWidth(w: number): void;
  isMac: boolean;
}

/** idle = opened on Ask; the digest starts when its tab is first shown. */
type Status = 'idle' | 'loading' | 'streaming' | 'ready' | 'error' | 'short' | 'empty' | 'deleted';
type ZoomJobs = Partial<Record<DigestZoom, true | AppError>>;
const ZOOM_LEVELS: DigestZoom[] = [-2, -1, 1];

function usedZoomLevels(digest: Digest, global: Level, pointLevels: PointLevels): DigestZoom[] {
  if (global === -2) return [-2];
  const visible = digest.points.map(({ id }) => effectiveLevel(id, global, pointLevels));
  return ZOOM_LEVELS.filter((level) => level === global || visible.includes(level));
}
/** What a zoom gesture would change right now: a point id, the whole article, or nothing. */
type Target = string | 'article' | null;

const MIN_WORDS = 150;
const MIN_WIDTH = 360;
/** The page is never squeezed below this; a wider panel covers part of it. */
const MIN_PAGE = 320;
/** Always leave this much of the page visible to the left of the panel. */
const PAGE_GAP = 48;

const STAGES = [
  { at: 0, text: 'Reading the page…' },
  { at: 2500, text: 'Finding the key points…' },
  { at: 12000, text: 'Still thinking — long pages take a little longer…' },
];

interface Loaded extends DigestRef {
  digest: Digest;
  model: string;
  cached: boolean;
}

export interface AppProps {
  api: Api;
  host: PageHost;
  /** This page's Ask and Debate chats; they outlive the panel. */
  chats: PageChats;
  hostEl: HTMLElement;
  onClose: () => void;
  registerClose: (fn: () => void) => void;
  /** Text selected on the page (right-click menu): opens on Ask, without starting a digest. */
  initialSelection?: string;
  /** Receives later selections while the overlay is open. */
  registerAsk?: (fn: (text: string) => void) => void;
  initialHistory?: HistoryTab;
  registerHistory?: (fn: (tab: HistoryTab) => void) => void;
}

export function App({ api, host, chats, hostEl, onClose, registerClose, initialSelection = '', registerAsk, initialHistory, registerHistory }: AppProps) {
  // Reopen where the user left: on Ask or Debate if something is open there.
  const openOn = initialHistory ?? (initialSelection ? 'ask' : chats.view !== 'digest' && !chats[chats.view].empty ? chats.view : 'digest');
  const [status, setStatus] = useState<Status>(openOn === 'digest' && !initialHistory ? 'loading' : 'idle');
  const [stage, setStage] = useState(0);
  const [page, setPage] = useState<PageInput | null>(null);
  const [partial, setPartial] = useState<Digest | null>(null);
  const [data, setData] = useState<Loaded | null>(null);
  const [zoomJobs, setZoomJobs] = useState<ZoomJobs>({});
  const [deep, setDeep] = useState<DeepCache>({});
  const [global, setGlobalLevel] = useState<Level>(0);
  const [pointLevels, setPointLevels] = useState<PointLevels>({});
  const [pending, setPending] = useState<Record<string, true>>({});
  const [deepErrors, setDeepErrors] = useState<Record<string, AppError>>({});
  const [error, setError] = useState<AppError | null>(null);
  const [digestHistory, setDigestHistory] = useState(initialHistory === 'digest');
  const [savedDigest, setSavedDigest] = useState<{ item: SavedDigest; data: SavedDigestData } | null>(null);
  const [savedLevel, setSavedLevel] = useState<Level>(0);
  const [historyRequest, setHistoryRequest] = useState({ tab: initialHistory, count: initialHistory ? 1 : 0 });
  const savedLoad = useRef(0);
  const [tab, setTab] = useState<'digest' | ChatKind>(openOn);
  /** Setup views cover the open tab and preserve its place. */
  const [setup, setSetup] = useState<SetupMode | null>(null);
  const settingsOpen = setup !== null;
  const view = setup === 'feedback' ? 'feedback' : settingsOpen ? 'settings' : tab;
  const setupSequence = useRef(0);
  const digestScroll = useRef(0);
  const setView = (next: 'digest' | ChatKind) => {
    setupSequence.current++;
    setTab(next);
    setSetup(null);
  };
  const openSetup = (mode: SetupMode | null) => {
    setupSequence.current++;
    // The settings use the digest's scroll box, so its place is kept here.
    if (view === 'digest') digestScroll.current = bodyRef.current?.scrollTop ?? 0;
    setThemePreview(null);
    setPopover(null);
    setSetup(mode);
  };
  const [askState, setAskState] = useState(chats.ask.state);
  const [debateState, setDebateState] = useState(chats.debate.state);
  const inChat = view === 'ask' || view === 'debate';
  const [accountFeatures, setAccountFeatures] = useState<'checking' | 'allowed' | 'signIn' | 'error'>('checking');
  /** Drawn from their first use on, and only hidden after that: a debate would have to load again. */
  const drawn = useRef({ ask: false, debate: false });
  if (inChat) drawn.current[view] = true;
  const [incoming, setIncoming] = useState<Incoming | null>(null);
  /** Text from the page, waiting in the Ask tab for a question. */
  const [selection, setSelection] = useState(initialSelection);
  /** The selection popover: the selected text and where to show it (panel coordinates). */
  const [popover, setPopover] = useState<{ text: string; x: number; y: number } | null>(null);
  const [popoverDraft, setPopoverDraft] = useState('');
  const selectTimer = useRef(0);
  const [peek, setPeek] = useState(false);
  const [closing, setClosing] = useState(false);
  const [found, setFound] = useState<Record<string, boolean>>({});
  const [toast, setToast] = useState('');
  const [target, setTarget] = useState<Target>(null);
  const [zoomKey, setZoomKey] = useState(false);
  const [flash, setFlash] = useState<Target>(null);
  const [themeChoice, setThemeChoice] = useState<ThemeChoice>('auto');
  const [themePreview, setThemePreview] = useState<ThemeChoice | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [panelWidth, setPanelWidth] = useState(host.panelWidth);
  const [resizing, setResizing] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const widthLabelRef = useRef<HTMLSpanElement>(null);
  const runId = useRef(0);
  const stopStream = useRef<() => void>(() => {});
  const toastTimer = useRef<number>(0);
  const flashTimer = useRef<number>(0);

  const theme = resolveTheme(themePreview ?? themeChoice, host.pageTheme);

  useEffect(() => {
    const syncTheme = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
      if (area !== 'local' || !changes.settings) return;
      const choice = (changes.settings.newValue as { theme?: ThemeChoice } | undefined)?.theme;
      if (choice === 'light' || choice === 'dark' || choice === 'auto') setThemeChoice(choice);
    };
    chrome.storage.onChanged.addListener(syncTheme);
    return () => chrome.storage.onChanged.removeListener(syncTheme);
  }, []);

  async function finishSetup() {
    const sequence = setupSequence.current;
    if (setup === 'sign-in') {
      const account = await send({ type: 'accountFeatures' }).catch(() => null);
      if (sequence !== setupSequence.current || !account?.allowed) return;
      setAccountFeatures('allowed');
    } else {
      const updated = await send({ type: 'getSettings' }).catch(() => null);
      if (sequence !== setupSequence.current) return;
      if (updated?.settings) {
        setThemeChoice(updated.settings.theme);
        chats.ask.setDefaultModel(updated.settings.askModel);
        chats.debate.setDefaultModel(updated.settings.askModel);
      }
    }
    openSetup(null);
  }

  // ---------- Loading the digest ----------

  /** Reads the page for the digest and Ask; null if it failed or a newer run took over. */
  async function loadPage(id: number): Promise<PageInput | null> {
    try {
      const p = await host.read();
      if (id !== runId.current) return null; // closed or restarted meanwhile
      setPage(p);
      return p;
    } catch (e) {
      if (id !== runId.current) return null;
      setError({ code: 'unknown', message: `Couldn't read this page: ${(e as Error).message}` });
      setStatus('error');
      setView('digest');
      return null;
    }
  }

  function openHistory(next: HistoryTab) {
    setView(next);
    setPeek(false);
    setPopover(null);
    setHistoryRequest((previous) => ({ tab: next, count: previous.count + 1 }));
    if (next === 'digest') {
      savedLoad.current++;
      setSavedDigest(null);
      setDigestHistory(true);
      if (bodyRef.current) bodyRef.current.scrollTop = 0;
    }
  }

  async function openSavedDigest(item: SavedDigest) {
    const id = ++savedLoad.current;
    const entry = await send({ type: 'openSavedDigest', key: item.key }).catch(() => null);
    if (id !== savedLoad.current) return;
    if (!entry) return showToast('This digest is no longer available.');
    setSavedDigest({ item, data: entry });
    setSavedLevel(0);
    if (bodyRef.current) bodyRef.current.scrollTop = 0;
  }

  function showCurrentDigest() {
    savedLoad.current++;
    setSavedDigest(null);
    setDigestHistory(false);
    if (bodyRef.current) bodyRef.current.scrollTop = 0;
  }

  function deletedSavedDigest(key: string) {
    if (data?.cacheKey !== key) return;
    runId.current++;
    stopStream.current();
    setData(null);
    setPartial(null);
    setStatus('deleted');
  }

  function showDigest(r: DigestResponse) {
    const { deep: savedDeep, ...loaded } = r;
    setData(loaded);
    setPartial(null);
    setDeep(savedDeep);
    setZoomJobs({});
    setGlobalLevel(0);
    setPointLevels({});
    setPending({});
    setDeepErrors({});
    setStatus('ready');
    requestAnimationFrame(() => {
      const f: Record<string, boolean> = {};
      for (const pt of r.digest.points) f[pt.id] = host.canLocate(pt.source_quote);
      setFound(f);
    });
  }

  async function run(force: boolean, allowShort = false) {
    const id = ++runId.current;
    stopStream.current();
    setView('digest');
    setError(null);
    setPartial(null);
    setStatus('loading');
    setStage(0);
    const p = await loadPage(id);
    if (!p) return;
    if (p.wordCount === 0 || (p.wordCount < MIN_WORDS && !allowShort)) {
      const saved = !force && await send({ type: 'findSavedDigest', url: p.url }).catch(() => null);
      if (id !== runId.current) return;
      if (saved) {
        showDigest({ ...saved, cached: true });
        void send({ type: 'performanceView', feature: 'digest', model: saved.model, level: 0, reused: true }).catch(() => {});
        return;
      }
      return setStatus(p.wordCount === 0 ? 'empty' : 'short');
    }

    const live = () => id === runId.current;
    stopStream.current = api.digest(p, force, {
      onPartial(d) {
        if (!live()) return;
        setPartial(d);
        if (d.overview || d.points.length) setStatus('streaming');
      },
      onCore(r) {
        if (!live()) return;
        showDigest(r);
      },
      onError(e) {
        if (!live()) return;
        setError(e);
        setStatus('error');
      },
    });
  }

  async function requestZoom(level: DigestZoom) {
    if (!data || !page) return;
    const id = runId.current;
    setZoomJobs((jobs) => ({ ...jobs, [level]: true }));
    const { cacheKey, generation } = data;
    const r = await api.levels(page, { cacheKey, generation }, level);
    if (id !== runId.current) return;
    if (r.ok) {
      setData((cur) => (cur ? { ...cur, digest: mergeDigestLevel(cur.digest, r.data) } : cur));
    }
    setZoomJobs((jobs) => ({ ...jobs, [level]: r.ok ? undefined : r.error }));
  }

  useEffect(() => {
    if (status !== 'ready' || !data || digestHistory || view !== 'digest') return;
    for (const level of usedZoomLevels(data.digest, global, pointLevels)) {
      if (!zoomJobs[level] && !savedDigestLevel(data.digest, level)) void requestZoom(level);
    }
  }, [status, data, global, pointLevels, zoomJobs, digestHistory, view]);

  useEffect(() => {
    const removed = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
      if (area !== 'local') return;
      const wasRemoved = (key: string) => changes[key]?.oldValue && !changes[key]?.newValue;
      if (data?.cacheKey && wasRemoved(data.cacheKey)) deletedSavedDigest(data.cacheKey);
      if (savedDigest && wasRemoved(savedDigest.item.key)) setSavedDigest(null);
    };
    chrome.storage?.onChanged.addListener(removed);
    return () => chrome.storage?.onChanged.removeListener(removed);
  }, [data?.cacheKey, savedDigest]);

  useEffect(() => {
    const stops = [chats.ask.subscribe(setAskState), chats.debate.subscribe(setDebateState)];
    return () => stops.forEach((stop) => stop());
  }, []);
  useEffect(() => {
    chats.setView(tab);
  }, [tab]);

  useEffect(() => {
    if (!inChat) return;
    let generation = 0;
    const check = async () => {
      const started = ++generation;
      const result = await send({ type: 'accountFeatures' }).catch(() => null);
      if (started !== generation) return;
      setAccountFeatures(!result ? 'error' : result.allowed ? 'allowed' : 'signIn');
    };
    void check();
    window.addEventListener('focus', check);
    return () => {
      generation++;
      window.removeEventListener('focus', check);
    };
  }, [inChat, view]);

  useLayoutEffect(() => {
    if (tab === 'digest' && bodyRef.current) bodyRef.current.scrollTop = settingsOpen ? 0 : digestScroll.current;
  }, [settingsOpen]);

  // Opened on another tab: the digest waits until its tab is shown.
  useEffect(() => {
    if (status === 'idle' && view === 'digest' && !digestHistory) run(false);
  }, [status, view, digestHistory]);

  useEffect(() => {
    if (view !== 'digest' || digestHistory || status !== 'error' || error?.code !== 'no_key') return;
    let disposed = false;
    const resume = async () => {
      if (document.hidden) return;
      const id = runId.current;
      const access = await send({ type: 'digestModelReady' }).catch(() => null);
      if (disposed || document.hidden || id !== runId.current) return;
      if (access?.ready) void run(false, (page?.wordCount ?? MIN_WORDS) < MIN_WORDS);
    };
    const onMessage = (message: ContentMessage) => {
      if (message.type === 'modelSettingsSaved') void resume();
    };
    const onFocus = () => { void resume(); };
    void resume();
    chrome.runtime.onMessage.addListener(onMessage);
    window.addEventListener('focus', onFocus);
    return () => {
      disposed = true;
      chrome.runtime.onMessage.removeListener(onMessage);
      window.removeEventListener('focus', onFocus);
    };
  }, [view, digestHistory, status, error?.code, page?.wordCount]);

  useEffect(() => {
    if (openOn !== 'digest' || initialHistory) loadPage(++runId.current);
    else run(false);
    registerHistory?.(openHistory);
    registerAsk?.((text) => {
      setSelection(text);
      setPopover(null);
      setPeek(false);
      setView('ask');
    });
    rootRef.current?.focus();
    send({ type: 'getSettings' })
      .then((v) => {
        setThemeChoice(v.settings.theme ?? 'auto');
        chats.ask.setDefaultModel(v.settings.askModel);
        chats.debate.setDefaultModel(v.settings.askModel);
      })
      .catch(() => {});
    return () => {
      runId.current++;
      stopStream.current();
    };
  }, []);

  // Staged loading messages + elapsed seconds.
  const busy = status === 'loading' || status === 'streaming';
  useEffect(() => {
    if (!busy) return;
    const started = Date.now();
    setElapsed(0);
    const tick = window.setInterval(() => setElapsed(Math.round((Date.now() - started) / 1000)), 1000);
    const timers = STAGES.slice(1).map((s, i) => window.setTimeout(() => setStage(i + 1), s.at));
    return () => {
      clearInterval(tick);
      timers.forEach(clearTimeout);
    };
  }, [busy]);

  // ---------- Deepening (+2) ----------

  async function requestDeep(ids: string[]) {
    if (!data || !page) return;
    const level = 2;
    const keys = ids.map((id) => `${level}:${id}`);
    setPending((p) => ({ ...p, ...Object.fromEntries(keys.map((k) => [k, true as const])) }));
    const runAtRequest = runId.current;
    const { cacheKey, generation } = data;
    const r = await api.deepen(page, { cacheKey, generation }, ids);
    if (runId.current !== runAtRequest) return; // digest was regenerated meanwhile
    setPending((p) => {
      const n = { ...p };
      keys.forEach((k) => delete n[k]);
      return n;
    });
    if (r.ok) {
      setDeep((d) => {
        const lvl = { ...(d[level] ?? {}) };
        for (const pt of r.data.points) lvl[pt.id] = pt;
        return { ...d, [level]: lvl };
      });
    } else {
      setDeepErrors((e) => ({ ...e, ...Object.fromEntries(keys.map((k) => [k, r.error])) }));
    }
  }

  useEffect(() => {
    if (status !== 'ready' || !data || digestHistory || view !== 'digest') return;
    const missing = missingDeep(data.digest, global, pointLevels, deep).filter(
      (m) => !pending[`${m.level}:${m.id}`] && !deepErrors[`${m.level}:${m.id}`],
    );
    if (missing.length) requestDeep(missing.map(({ id }) => id));
  }, [status, data, global, pointLevels, deep, pending, deepErrors, digestHistory, view]);

  // ---------- Zoom ----------

  function pulse(t: Target) {
    setFlash(t);
    window.clearTimeout(flashTimer.current);
    flashTimer.current = window.setTimeout(() => setFlash(null), 650);
  }

  function recordZoomView(level: Level, pointId?: string) {
    if (!data || status !== 'ready' || view !== 'digest' || digestHistory) return;
    const reused = level === 0 || (level === 2
      ? pointId ? !!deepFor(deep, level, pointId) : data.digest.points.every(({ id }) => deepFor(deep, level, id))
      : !!savedDigestLevel(data.digest, level));
    void send({ type: 'performanceView', feature: 'digest', model: data.model, level, reused }).catch(() => {});
  }

  function setGlobal(l: number) {
    const next = clampLevel(l, MIN_LEVEL, MAX_LEVEL) as Level;
    if (l !== next && next === global) return;
    if (next !== global || Object.keys(pointLevels).length) recordZoomView(next);
    setGlobalLevel(next);
    setPointLevels({});
    pulse('article');
  }

  function zoomPoint(id: string, dir: 1 | -1) {
    const current = effectiveLevel(id, global, pointLevels);
    const targetLevel = clampLevel(current + dir, POINT_MIN_LEVEL, MAX_LEVEL) as Level;
    if (targetLevel !== current) recordZoomView(targetLevel, id);
    setPointLevels((prev) => {
      const cur = prev[id] ?? global;
      const next = clampLevel(cur + dir, POINT_MIN_LEVEL, MAX_LEVEL) as Level;
      if (next === cur) return prev;
      const copy = { ...prev };
      if (next === global) delete copy[id];
      else copy[id] = next;
      return copy;
    });
    pulse(id);
  }

  function resetPoint(id: string) {
    if (pointLevels[id] !== undefined) recordZoomView(global, id);
    setPointLevels((prev) => {
      const copy = { ...prev };
      delete copy[id];
      return copy;
    });
    pulse(id);
  }

  // ---------- Closing / peek ----------

  function close() {
    if (closing) return;
    host.clearHighlight();
    host.squeezePage(0);
    setClosing(true);
    window.setTimeout(onClose, 220);
  }

  function unpeek() {
    host.clearHighlight();
    setPeek(false);
    rootRef.current?.focus();
  }

  // ---------- Ask and Debate ----------

  /** Switching model starts a new chat: each provider's replies only replay on that provider. */
  async function changeAskModel(kind: ChatKind, model: string) {
    chats[kind].switchModel(model);
    chats[kind === 'ask' ? 'debate' : 'ask'].setDefaultModel(model);
    try {
      await send({ type: 'saveSettings', settings: { askModel: model } });
    } catch {
      // Not saved; the choice still applies until the overlay closes.
    }
  }

  /** Text selected in the digest opens a small "ask about this" popover next to it. */
  function onSelectText() {
    window.clearTimeout(selectTimer.current);
    selectTimer.current = window.setTimeout(() => {
      const root = rootRef.current?.getRootNode() as (ShadowRoot & { getSelection?: () => Selection | null }) | undefined;
      const sel = root?.getSelection?.() ?? document.getSelection();
      const text = sel?.toString().replace(/\s+/g, ' ').trim() ?? '';
      if (!sel || !sel.rangeCount || text.length < 2) {
        setPopover(null);
        return;
      }
      const r = sel.getRangeAt(0).getBoundingClientRect();
      const panel = panelRef.current!.getBoundingClientRect();
      const x = Math.min(Math.max(r.left - panel.left, 12), panel.width - 332);
      setPopover({ text: text.slice(0, 1500), x, y: r.bottom - panel.top + 8 });
      setPopoverDraft('');
    }, 0);
  }

  function askFromPopover() {
    if (!popover || !popoverDraft.trim()) return;
    if (chats.ask.running) setSelection(popover.text);
    setIncoming({ id: Date.now(), question: popoverDraft.trim(), selected: popover.text });
    setPopover(null);
    setView('ask');
  }

  function jump(id: string, quote: string) {
    if (host.jump(quote)) {
      // Normally the passage shows next to the panel. In a small window the panel steps aside.
      if (window.innerWidth - panelRef.current!.offsetWidth < MIN_PAGE) setPeek(true);
    } else {
      setFound((f) => ({ ...f, [id]: false }));
      showToast("Couldn't locate that on the page");
    }
  }

  function showToast(text: string) {
    setToast(text);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(''), 2200);
  }

  async function copyMarkdown() {
    if (!data || !page) return;
    const md = `${toMarkdown(data.digest, global, pointLevels, deep)}\nSource: ${page.url}\n`;
    showToast((await host.copy(md)) ? 'Copied as Markdown' : "Couldn't copy to the clipboard");
  }

  // Latest state for the native listeners below (registered once).
  const latest = useRef({ closing, global, status, view, digestHistory, peek, zoomPoint, setGlobal, close, unpeek, target, popover });
  latest.current = { closing, global, status, view, digestHistory, peek, zoomPoint, setGlobal, close, unpeek, target, popover };

  useEffect(() => registerClose(() => latest.current.close()), []);

  // ---------- Wheel: plain = read, Ctrl/⌘ or pinch = zoom (SPEC §5) ----------

  useEffect(() => {
    const root = rootRef.current!;
    const s = { sum: 0, target: '', last: 0, lockedAt: 0, locked: false };

    function onWheel(e: WheelEvent) {
      const L = latest.current;
      if (L.peek) return;
      const path = e.composedPath();
      const zoomGesture = e.ctrlKey || e.metaKey;

      if (!zoomGesture) {
        // Scroll whatever is under the pointer, never the page underneath.
        if (!canScroll(path, root, e.deltaX, e.deltaY)) e.preventDefault();
        return;
      }

      e.preventDefault(); // stop the browser's own page zoom
      if (L.view !== 'digest' || L.digestHistory || L.status !== 'ready') return;

      const now = performance.now();
      const gap = now - s.last;
      s.last = now;
      if (s.locked) {
        // One level per gesture: wait for a pause, or a long continuous scroll.
        if (gap > 200 || now - s.lockedAt > 650) s.locked = false;
        else return;
      }
      if (gap > 300) s.sum = 0;

      const pointEl = path.find(
        (el): el is HTMLElement => el instanceof HTMLElement && !!el.dataset?.pointId,
      );
      const target = pointEl?.dataset.pointId ?? '';
      if (target !== s.target) {
        s.target = target;
        s.sum = 0;
      }
      const unit = e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1;
      s.sum += e.deltaY * unit;
      const pinchLike = e.ctrlKey && e.deltaMode === 0 && Math.abs(e.deltaY) < 12;
      if (Math.abs(s.sum) < (pinchLike ? 24 : 50)) return;

      const dir: 1 | -1 = s.sum < 0 ? 1 : -1;
      s.sum = 0;
      s.locked = true;
      s.lockedAt = now;
      if (target && showsPoints(L.global)) L.zoomPoint(target, dir);
      else L.setGlobal(L.global + dir);
    }

    root.addEventListener('wheel', onWheel, { passive: false });
    return () => root.removeEventListener('wheel', onWheel);
  }, []);

  // ---------- Hover target: which box a zoom would act on ----------

  function onPointerMove(e: PointerEvent) {
    const path = e.composedPath();
    const pointEl = path.find((el): el is HTMLElement => el instanceof HTMLElement && !!el.dataset?.pointId);
    const next: Target = pointEl?.dataset.pointId ?? 'article';
    if (next !== latest.current.target) setTarget(next);
  }

  // ---------- Keyboard: Esc closes, + / − zoom, Ctrl/⌘ highlights the target ----------

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const L = latest.current;
      if (e.key === 'Control' || e.key === 'Meta') {
        setZoomKey(e.type === 'keydown');
        return;
      }
      if (e.type !== 'keydown') return;
      const inPanel = document.activeElement === hostEl;
      if (e.key === 'Escape') {
        if (!inPanel && !L.peek) return; // the user is in the page: Esc is the page's
        e.preventDefault();
        e.stopImmediatePropagation();
        if (L.peek) L.unpeek();
        else if (L.popover) setPopover(null);
        else L.close();
        return;
      }
      if (L.peek || L.view !== 'digest' || L.digestHistory || L.status !== 'ready') return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.composedPath()[0] as HTMLElement | undefined;
      if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      if (!inPanel) return;
      if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        L.setGlobal(L.global + 1);
      } else if (e.key === '-' || e.key === '_') {
        e.preventDefault();
        L.setGlobal(L.global - 1);
      }
    }
    const blur = () => setZoomKey(false);
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('keyup', onKey, true);
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('keyup', onKey, true);
      window.removeEventListener('blur', blur);
    };
  }, []);

  // ---------- Both usable: the page takes the space left of the panel ----------

  useEffect(() => {
    const panel = panelRef.current!;
    const fit = () => {
      if (panel.isConnected && !latest.current.closing) host.squeezePage(Math.max(0, Math.min(panel.offsetWidth, window.innerWidth - MIN_PAGE)));
    };
    const observer = new ResizeObserver(fit); // opening, dragging, a new width
    observer.observe(panel);
    window.addEventListener('resize', fit);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', fit);
    };
  }, []);

  // ---------- Resize: drag the panel's left edge ----------

  const clampWidth = (w: number) => Math.round(Math.max(MIN_WIDTH, Math.min(window.innerWidth - PAGE_GAP, w)));
  const drag = useRef({ startX: 0, startW: 0, w: 0 });

  function applyWidth(w: number) {
    // Set the style directly while dragging: no re-render on every pointer move.
    const panel = panelRef.current;
    if (panel) panel.style.width = `${w}px`;
    if (widthLabelRef.current) widthLabelRef.current.textContent = `${Math.round((w / window.innerWidth) * 100)}% of window`;
  }

  function onResizeStart(e: PointerEvent) {
    if (e.button !== 0 || e.detail > 1) return; // the 2nd press of a double-click resets instead
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const w = panelRef.current!.getBoundingClientRect().width;
    drag.current = { startX: e.clientX, startW: w, w };
    applyWidth(w);
    setResizing(true);
  }

  function onResizeMove(e: PointerEvent) {
    if (!resizing) return;
    const w = clampWidth(drag.current.startW + (drag.current.startX - e.clientX));
    drag.current.w = w;
    applyWidth(w);
  }

  function onResizeEnd() {
    if (!resizing) return;
    setResizing(false);
    commitWidth(drag.current.w);
  }

  function commitWidth(w: number) {
    setWidthBefore(null);
    setPanelWidth(w);
    host.savePanelWidth(w);
  }

  function resetWidth() {
    if (panelRef.current) panelRef.current.style.width = '';
    commitWidth(0);
  }

  /** A wide panel for a debate, and back. Not remembered as the user's own width. */
  const [widthBefore, setWidthBefore] = useState<number | null>(null);
  function toggleWide() {
    setWidthBefore(widthBefore === null ? panelWidth : null);
    setPanelWidth(widthBefore ?? clampWidth(window.innerWidth * 0.6));
  }

  function onResizeKey(e: KeyboardEvent) {
    const step = e.shiftKey ? 120 : 40;
    const cur = panelRef.current!.getBoundingClientRect().width;
    if (e.key === 'ArrowLeft') commitWidth(clampWidth(cur + step));
    else if (e.key === 'ArrowRight') commitWidth(clampWidth(cur - step));
    else if (e.key === 'Enter') resetWidth();
    else return;
    e.preventDefault();
  }

  // ---------- Render ----------

  const chatProps = (kind: ChatKind): ChatProps => ({
    chat: chats[kind],
    state: kind === 'ask' ? askState : debateState,
    page,
    links: () => host.links(),
    visible: view === kind && !peek,
    historyRequest: historyRequest.tab === kind ? historyRequest.count : undefined,
    onModelChange: (model) => changeAskModel(kind, model),
    theme,
    wide: widthBefore !== null,
    onWide: toggleWide,
    copy: async (text) => showToast((await host.copy(text)) ? 'Copied' : "Couldn't copy to the clipboard"),
  });

  const zoomedCount = Object.keys(pointLevels).length;
  const shown = data?.digest ?? partial;
  const title = view === 'digest' && digestHistory ? savedDigest?.item.title || 'Previous Digests' : shown?.title || page?.title || document.title || 'This page';
  const tabLabel = tab === 'digest' ? 'Digest' : tab === 'ask' ? 'Ask' : 'Debate';
  const setupTitle = setup === 'feedback' ? 'Feedback'
    : setup === 'model' ? 'EasyDigest setup' : setup === 'sign-in' ? `Sign in to use ${tabLabel}` : 'Settings';
  const returnFromSetup = () => setup === 'sign-in' || setup === 'feedback' ? openSetup(null) : void finishSetup();
  const kbd = host.isMac ? '⌘' : 'Ctrl';
  const ready = status === 'ready' && view === 'digest' && !digestHistory && !!data;
  const targetIndex =
    data && target && target !== 'article' ? data.digest.points.findIndex((p) => p.id === target) : -1;

  return (
    <div
      ref={rootRef}
      tabIndex={-1}
      style={{ outline: 'none' }}
      class={`ed ed-root${theme === 'dark' ? ' is-dark' : ''}${peek ? ' is-peek' : ''}${closing ? ' is-closing' : ''}${resizing ? ' is-resizing' : ''}`}
      data-testid="overlay"
      data-status={status}
      data-view={view}
      data-level={global}
      data-theme={theme}
    >
      <div
        class="ed-panel"
        ref={panelRef}
        role="dialog"
        aria-label="EasyDigest"
        data-testid="panel"
        style={panelWidth ? { width: `${clampWidth(panelWidth)}px` } : undefined}
      >
        <div
          class="ed-resize"
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize panel"
          title="Drag to resize · double-click to reset"
          tabIndex={0}
          data-testid="resize"
          onPointerDown={onResizeStart}
          onPointerMove={onResizeMove}
          onPointerUp={onResizeEnd}
          onPointerCancel={onResizeEnd}
          onLostPointerCapture={onResizeEnd}
          onDblClick={resetWidth}
          onKeyDown={onResizeKey}
        >
          <span class="ed-resize-grip" />
          <span class="ed-resize-label" ref={widthLabelRef} data-testid={resizing ? 'resize-label' : undefined} />
        </div>
        <header class="ed-header">
          <div class="ed-toolbar">
            <span class="ed-brand">
              <Mark />
              EasyDigest
            </span>
            <div class="ed-tabs" role="tablist" aria-label="View">
              <button
                role="tab"
                class="ed-feature-tab"
                data-testid="tab-digest"
                aria-selected={view === 'digest'}
                onClick={() => {
                  setThemePreview(null);
                  setView('digest');
                }}
              >
                <IconDigest /> Digest
              </button>
              {([['ask', 'Ask', IconAsk], ['debate', 'Debate', IconDebate]] as const).map(([kind, name, Icon]) => (
                <button
                  key={kind}
                  role="tab"
                  class="ed-feature-tab"
                  data-testid={`tab-${kind}`}
                  aria-selected={view === kind}
                  onClick={() => {
                    setThemePreview(null);
                    setPopover(null);
                    setView(kind);
                  }}
                >
                  <Icon /> {name}
                </button>
              ))}
              <button role="tab" class="ed-feature-tab" data-testid="settings-btn" aria-selected={view === 'settings'}
                onClick={() => openSetup('settings')}>
                <IconGear /> Settings
              </button>
              <button role="tab" class="ed-feature-tab" data-testid="tab-feedback" aria-selected={view === 'feedback'}
                onClick={() => openSetup('feedback')}>
                <IconFeedback /> Feedback
              </button>
            </div>
            <span class="ed-spacer" />
            {view === 'digest' && !digestHistory && (
              <>
                <span class={`ed-zoom-label${flash === 'article' ? ' is-flash' : ''}`}>Whole article</span>
                <ZoomControl level={global} onChange={setGlobal} disabled={!ready} />
              </>
            )}
            <span class="ed-sep" />
            <button class="ed-icon-btn" data-testid="close" aria-label="Close" title="Close (Esc)" onClick={close}>
              <IconClose />
            </button>
          </div>
          {setup ? (
            <div class="ed-setup-heading">
              <h1 class="ed-title">{setupTitle}</h1>
              <button class="ed-btn is-small" data-testid="settings-done" onClick={returnFromSetup}>
                Return to {tabLabel}
              </button>
            </div>
          ) : <h1 class="ed-title" title={title}>{title}</h1>}
          <div class="ed-meta" hidden={settingsOpen || tab !== 'digest' || digestHistory}>
            {page?.siteName && <span>{page.siteName}</span>}
            {page?.source && !page.source.problem && (
              <>
                {page.siteName && <span class="ed-meta-dot" />}
                <span data-testid="source-kind">{page.source.label}</span>
              </>
            )}
            {status === 'ready' && data && (
              <>
                {(page?.siteName || page?.source) && <span class="ed-meta-dot" />}
                <span data-testid="reading-time">{viewReadingTime(data.digest, global, pointLevels, deep)}</span>
                <span class="ed-meta-dot" />
                <span class="ed-level-label" data-testid="level-label">
                  {levelLabel(global)}
                </span>
                {zoomedCount > 0 && (
                  <>
                    <span class="ed-meta-dot" />
                    <span>
                      {zoomedCount} point{zoomedCount > 1 ? 's' : ''} zoomed
                    </span>
                  </>
                )}
              </>
            )}
          </div>
        </header>

        {view === 'digest' && (
          <div class="ed-history-bar">
            <button class="ed-btn is-small" data-testid="digest-previous" aria-expanded={digestHistory}
              onClick={() => digestHistory ? showCurrentDigest() : openHistory('digest')}>
              {digestHistory ? 'Current page' : 'Previous Digests'}
            </button>
            {savedDigest && digestHistory && (
              <button class="ed-btn is-small" data-testid="back-to-digest-history" onClick={() => openHistory('digest')}>Back to Previous Digests</button>
            )}
          </div>
        )}
        <div
          class={setup ? 'ed-body is-setup' : 'ed-body'}
          ref={bodyRef}
          data-testid="body"
          onPointerMove={ready ? onPointerMove : undefined}
          onPointerLeave={() => setTarget(null)}
          onMouseUp={view === 'digest' && !digestHistory && (status === 'ready' || status === 'streaming') ? onSelectText : undefined}
          onScroll={popover ? () => setPopover(null) : undefined}
          hidden={inChat}
        >
          {setup ? (
            <SetupFrame key={`${setup}:${tab}`} mode={setup} returnTo={tab} pageTheme={host.pageTheme}
              onDone={() => void finishSetup()}
              onCancel={returnFromSetup} onTheme={setThemePreview} />
          ) : digestHistory ? (
            <div class="ed-content">
              {savedDigest ? (
                <SavedDigestBody key={savedDigest.item.key} entry={savedDigest} level={savedLevel} onLevel={setSavedLevel} />
              ) : (
                <SavedDigests onOpen={openSavedDigest} />
              )}
            </div>
          ) : status === 'deleted' ? (
            <div class="ed-content">
              <Notice icon={<IconLeaf />} title="Digest removed" text="You can generate a new summary for this page."
                actions={<button class="ed-btn is-primary" onClick={() => run(false, true)}>Digest this page</button>} />
            </div>
          ) : status === 'loading' ? (
            <div class="ed-content">
              <Skeleton text={STAGES[stage].text} elapsed={elapsed} />
            </div>
          ) : status === 'error' && error ? (
            <div class="ed-content">
              <ErrorNotice error={error} onRetry={() => run(false)}
                onSettings={() => openSetup(error.code === 'sign_in' ? 'sign-in' : 'model')} />
            </div>
          ) : status === 'short' ? (
            <div class="ed-content">
              <Notice
                icon={<IconLeaf />}
                title={page?.source ? 'There isn’t much to digest here' : 'This page is already short'}
                text={
                  page?.source
                    ? `${page.source.label}: about ${page.wordCount} words.`
                    : `It has about ${page?.wordCount ?? 0} words — quick to read as it is.`
                }
                actions={
                  <button class="ed-btn is-primary" data-testid="digest-anyway" onClick={() => run(false, true)}>
                    Digest anyway
                  </button>
                }
              />
            </div>
          ) : status === 'empty' ? (
            <div class="ed-content">
              <Notice
                icon={<IconAlert />}
                title="Couldn't find readable text"
                text={
                  page?.source?.problem ??
                  "This page doesn't seem to have text EasyDigest can read. It may show its content as images, or inside an embedded frame. You can still use the Ask tab to search the web."
                }
                actions={
                  <button class="ed-btn" onClick={() => run(false)}>
                    Try again
                  </button>
                }
              />
            </div>
          ) : shown ? (
            <div
              class={[
                'ed-content',
                'ed-article',
                ready && target === 'article' && 'is-target',
                ready && target === 'article' && zoomKey && 'is-zoomkey',
                flash === 'article' && 'is-flash',
              ]
                .filter(Boolean)
                .join(' ')}
              data-testid="article"
            >
              {ready && (
                <span class="ed-article-tag" aria-hidden="true">
                  Whole article · {levelLabel(global)}
                </span>
              )}
              <DigestBody
                digest={shown}
                streaming={status === 'streaming'}
                global={status === 'ready' ? global : 0}
                pointLevels={pointLevels}
                deep={deep}
                pending={pending}
                deepErrors={deepErrors}
                found={found}
                page={page}
                zoomJobs={zoomJobs}
                target={ready ? target : null}
                zoomKey={zoomKey}
                flash={flash}
                interactive={ready}
                zoomHint={`Zoom this point: pinch or ${kbd} + scroll, or use − / +`}
                onZoom={zoomPoint}
                onJump={jump}
                onReset={resetPoint}
                onRetryZoom={requestZoom}
                onRetry={(level, id) =>
                  setDeepErrors((e) => {
                    const n = { ...e };
                    delete n[`${level}:${id}`];
                    return n;
                  })
                }
              />
              {status === 'streaming' && (
                <div class="ed-status is-inline" role="status" data-testid="writing">
                  <span class="ed-spinner" />
                  Writing…{' '}
                  {shown.points.length > 0 &&
                    `${shown.points.length} point${shown.points.length > 1 ? 's' : ''} so far`}
                </div>
              )}
            </div>
          ) : null}
        </div>

        {drawn.current.ask && accountFeatures === 'allowed' && (
          <div class="ed-ask-wrap" hidden={view !== 'ask'}>
            <Ask
              {...chatProps('ask')}
              incoming={incoming}
              onIncomingDone={() => setIncoming(null)}
              selection={selection}
              onSelectionDone={() => setSelection('')}
            />
          </div>
        )}
        {drawn.current.debate && accountFeatures === 'allowed' && (
          <div class="ed-ask-wrap" hidden={view !== 'debate'}>
            <DebateTab {...chatProps('debate')} />
          </div>
        )}
        {inChat && accountFeatures !== 'allowed' && (
          <div class="ed-ask-wrap">
            <Notice
              icon={<IconGear />}
              title={accountFeatures === 'signIn' ? 'Sign in to use Ask and Debate' : accountFeatures === 'error' ? 'Couldn’t check sign-in' : 'Checking sign-in…'}
              text="Use Google or email and password. Digest remains available without an account."
              actions={accountFeatures !== 'checking' && (
                <button class="ed-btn is-primary" onClick={() => openSetup('sign-in')}>Sign in</button>
              )}
            />
          </div>
        )}
        {popover && view === 'digest' && (
          <form
            class="ed-popover"
            data-testid="ask-popover"
            style={{ left: `${popover.x}px`, top: `${popover.y}px` }}
            onMouseDown={(e) => e.stopPropagation()}
            onSubmit={(e) => {
              e.preventDefault();
              askFromPopover();
            }}
          >
            <div class="ed-popover-quote" title={popover.text}>
              About “{popover.text}”
            </div>
            <input
              class="ed-input"
              data-testid="ask-popover-input"
              placeholder="Ask about the selected text…"
              value={popoverDraft}
              ref={(el) => el?.focus({ preventScroll: true })}
              onInput={(e) => setPopoverDraft((e.target as HTMLInputElement).value)}
            />
            <button class="ed-btn is-primary is-small" type="submit" data-testid="ask-popover-send" disabled={!popoverDraft.trim()}>
              Ask
            </button>
          </form>
        )}

        {ready && (
          <div class={`ed-guide${zoomKey ? ' is-active' : ''}`} data-testid="zoom-guide" aria-live="polite">
            <IconZoom />
            {targetIndex >= 0 ? (
              <span>
                <b>Point {targetIndex + 1}</b> · pinch or <kbd>{kbd}</kbd> + scroll to zoom only this point, or use
                its − / +
              </span>
            ) : (
              <span>
                <b>Whole article</b> · pinch or <kbd>{kbd}</kbd> + scroll, or − / + at the top. Hover a point to zoom
                just that point.
              </span>
            )}
          </div>
        )}

        {ready && (
          <footer class="ed-footer">
            <button class="ed-btn is-small" data-testid="copy" onClick={copyMarkdown}>
              <IconCopy /> Copy as Markdown
            </button>
            <button class="ed-btn is-small" data-testid="regenerate" onClick={() => run(true)}>
              <IconRefresh /> Regenerate
            </button>
            <span class="ed-footer-meta" data-testid="model-meta">
              {data!.model}
              {data!.cached ? ' · from cache' : ''}
            </span>
          </footer>
        )}

        {toast && (
          <div class="ed-toast" role="status" data-testid="toast">
            {toast}
          </div>
        )}
      </div>

      {peek && (
        <button class="ed-peek-pill" data-testid="back-to-digest" onClick={unpeek}>
          <IconBack /> Back to digest
        </button>
      )}
    </div>
  );
}

function SavedDigestBody({ entry, level, onLevel }: {
  entry: { item: SavedDigest; data: SavedDigestData };
  level: Level;
  onLevel: (level: Level) => void;
}) {
  const { item, data: { digest, deep } } = entry;
  const savedLevels: Level[] = [];
  if (digest.three_bullets.length) savedLevels.push(-2);
  if (digest.overview_short) savedLevels.push(-1);
  savedLevels.push(0);
  if (digest.points.some((point) => point.detail)) savedLevels.push(1);
  if (digest.points.length && !missingDeep(digest, 2, {}, deep).length) savedLevels.push(2);
  const noop = () => {};
  return (
    <article class="ed-article" data-testid="saved-digest-body">
      <p class="ed-elsewhere">
        {/^(https?:|file:)/i.test(item.url) && <a href={item.url} target="_blank" rel="noopener noreferrer">Open source page</a>}
        <span> · {item.model}</span>
      </p>
      {savedLevels.length > 1 && (
        <label class="ed-history-level">
          Reading level{' '}
          <select class="ed-input" value={level} onChange={(event) => {
            const next = Number(event.currentTarget.value);
            const available = savedLevels.find((candidate) => candidate === next);
            if (available !== undefined) onLevel(available);
          }}>
            {savedLevels.map((l) => <option key={l} value={l}>{levelLabel(l)}</option>)}
          </select>
        </label>
      )}
      <DigestBody digest={digest} streaming={false} global={level} pointLevels={{}} deep={deep} pending={{}}
        deepErrors={{}} found={{}} page={null} zoomJobs={{}} target={null} zoomKey={false} flash={null}
        interactive={false} zoomHint="" onZoom={noop} onJump={noop} onReset={noop} onRetry={noop} onRetryZoom={noop} />
    </article>
  );
}

function DigestBody(props: {
  digest: Digest;
  streaming: boolean;
  global: Level;
  pointLevels: PointLevels;
  deep: DeepCache;
  pending: Record<string, true>;
  deepErrors: Record<string, AppError>;
  found: Record<string, boolean>;
  page: PageInput | null;
  zoomJobs: ZoomJobs;
  target: Target;
  zoomKey: boolean;
  flash: Target;
  interactive: boolean;
  zoomHint: string;
  onZoom: (id: string, dir: 1 | -1) => void;
  onJump: (id: string, quote: string) => void;
  onReset: (id: string) => void;
  onRetry: (level: Level, id: string) => void;
  onRetryZoom: (level: DigestZoom) => void;
}) {
  const { digest, global, pointLevels, deep, pending, deepErrors, found, zoomJobs } = props;
  const zoomError = (level: DigestZoom) => {
    const job = zoomJobs[level];
    if (!job || job === true) return null;
    return (
      <div key={level} class="ed-inline-error" role="alert">
        <span>{job.message}</span>
        {!isReviewerModelError(job.code) && (
          <button class="ed-btn is-small" onClick={() => props.onRetryZoom(level)}>Retry</button>
        )}
      </div>
    );
  };

  if (global === -2) {
    return (
      <div class="ed-anim" key="l-2">
        {digest.three_bullets.length ? (
          <ul class="ed-bullets" data-testid="bullets">
            {digest.three_bullets.map((b, i) => (
              <li key={i}>{b}</li>
            ))}
          </ul>
        ) : (
          zoomError(-2) ?? (
            <div class="ed-shimmer" data-testid="levels-shimmer">
              <div class="ed-status is-inline">
                <span class="ed-spinner" /> Preparing this level…
              </div>
              {[90, 78, 66].map((width) => <div key={width} class="ed-bar" style={{ width: `${width}%` }} />)}
            </div>
          )
        )}
        <Coverage note={digest.coverage_note} />
      </div>
    );
  }

  const overview = global === -1 ? digest.overview_short || digest.overview : digest.overview;
  return (
    <div class={props.streaming ? '' : 'ed-anim'} key={`l${global}`}>
      {overview && (
        <p class="ed-overview" data-testid="overview">
          {overview}
        </p>
      )}
      {usedZoomLevels(digest, global, pointLevels).map(zoomError)}
      <ol class="ed-points" data-testid="points">
        {digest.points.map((p, i) => {
          const level = effectiveLevel(p.id, global, pointLevels);
          const key = `${level}:${p.id}`;
          return (
            <Point
              key={p.id}
              point={p}
              index={i}
              level={level}
              deep={deepFor(deep, level, p.id)}
              loading={!!pending[key]}
              error={deepErrors[key]}
              levelsPending={(level === -1 || level === 1) && zoomJobs[level] === true}
              overridden={pointLevels[p.id] !== undefined}
              sourceFound={found[p.id] !== false}
              sourceLabel={props.page?.source ? locatePart(props.page, p.source_quote) : null}
              target={props.target === p.id}
              zoomKey={props.zoomKey}
              flash={props.flash === p.id}
              interactive={props.interactive}
              zoomHint={props.zoomHint}
              onZoom={(dir) => props.onZoom(p.id, dir)}
              onJump={() => props.onJump(p.id, p.source_quote)}
              onReset={() => props.onReset(p.id)}
              onRetry={() => props.onRetry(level, p.id)}
            />
          );
        })}
      </ol>
      {global >= 0 && digest.conclusion && (
        <div class="ed-conclusion" data-testid="conclusion">
          <span class="ed-conclusion-label">In short</span>
          {digest.conclusion}
        </div>
      )}
      <Coverage note={digest.coverage_note} />
    </div>
  );
}

function Coverage({ note }: { note: string }) {
  return note ? <p class="ed-coverage">{note}</p> : null;
}

function Skeleton({ text, elapsed }: { text: string; elapsed: number }) {
  return (
    <div class="ed-skeleton" data-testid="skeleton" aria-busy="true">
      <div class="ed-status" role="status">
        <span class="ed-spinner" />
        {text}
        {elapsed >= 3 && <span class="ed-elapsed">{elapsed}s</span>}
      </div>
      <div class="ed-bar" style={{ width: '96%' }} />
      <div class="ed-bar" style={{ width: '90%' }} />
      <div class="ed-bar is-gap" style={{ width: '62%' }} />
      {[78, 86, 70, 82, 74].map((w, i) => (
        <div key={i} style={{ display: 'flex', gap: '14px', marginBottom: '18px' }}>
          <div class="ed-bar" style={{ width: '26px', height: '26px', borderRadius: '999px', flex: 'none' }} />
          <div style={{ flex: 1 }}>
            <div class="ed-bar" style={{ width: `${w}%` }} />
            <div class="ed-bar" style={{ width: `${w - 30}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

function Notice(props: {
  icon: preact.ComponentChildren;
  title: string;
  text: string;
  actions?: preact.ComponentChildren;
  error?: boolean;
}) {
  return (
    <div class={`ed-notice ed-anim${props.error ? ' is-error' : ''}`} data-testid="notice" role={props.error ? 'alert' : undefined}>
      <div class="ed-notice-icon">{props.icon}</div>
      <h3>{props.title}</h3>
      <p>{props.text}</p>
      {props.actions && <div class="ed-notice-actions">{props.actions}</div>}
    </div>
  );
}

const ERROR_TITLES: Record<AppError['code'], string> = {
  sign_in: 'Sign in to EasyDigest',
  no_key: 'Add your API key',
  bad_key: 'Your API key was rejected',
  bad_model: "That model isn't available",
  rate_limit: 'The model is busy right now',
  reviewer_limit: 'Reviewer model allowance used up',
  reviewer_quota: 'Hosted model credit unavailable',
  quota: 'Your API account is out of credit',
  timeout: 'The model took too long to reply',
  network: "Couldn't reach the model API",
  server: 'The model API had a problem',
  bad_json: 'Something went wrong generating the digest',
  unknown: 'Something went wrong',
};

function ErrorNotice({ error, onRetry, onSettings }: { error: AppError; onRetry: () => void; onSettings: () => void }) {
  const needsSettings = ['sign_in', 'no_key', 'bad_key', 'bad_model', 'quota'].includes(error.code);
  const canRetry = error.code !== 'no_key' && error.code !== 'sign_in' && !isReviewerModelError(error.code);
  return (
    <Notice
      error
      icon={<IconAlert />}
      title={ERROR_TITLES[error.code]}
      text={error.message}
      actions={
        <>
          {needsSettings && (
            <button class="ed-btn is-primary" data-testid="open-settings" onClick={onSettings}>
              {error.code === 'sign_in' ? 'Sign in' : error.code === 'no_key' ? 'Set up EasyDigest' : 'Open settings'}
            </button>
          )}
          {canRetry && (
            <button class={`ed-btn${needsSettings ? '' : ' is-primary'}`} data-testid="retry" onClick={onRetry}>
              Try again
            </button>
          )}
        </>
      }
    />
  );
}
