import { useEffect, useRef, useState } from 'preact/hooks';
import {
  MAX_LEVEL,
  MIN_LEVEL,
  POINT_MIN_LEVEL,
  type AppError,
  type DeepCache,
  type DeepLevel,
  type Digest,
  type Level,
  type PageInput,
} from '../shared/types';
import {
  deepFor,
  effectiveLevel,
  missingDeep,
  showsPoints,
  toMarkdown,
  viewReadingTime,
  type PointLevels,
} from '../shared/view';
import { clampLevel } from '../shared/util';
import type { Api } from './api';
import { IconAlert, IconBack, IconClose, IconCopy, IconGear, IconLeaf, IconRefresh, Mark } from './icons';
import { Point } from './Point';
import { Settings } from './Settings';
import { levelLabel, ZoomControl } from './Zoom';

/** What the overlay needs from the page it is shown on. */
export interface PageHost {
  extract(): PageInput;
  canLocate(quote: string): boolean;
  jump(quote: string): boolean;
  clearHighlight(): void;
  copy(text: string): Promise<boolean>;
  isMac: boolean;
}

type Status = 'loading' | 'ready' | 'error' | 'short' | 'empty';

const MIN_WORDS = 150;
const HINT_KEY = 'easydigest:hintSeen';

const STAGES = [
  { at: 0, text: 'Reading the page…' },
  { at: 3000, text: 'Finding the key points…' },
  { at: 12000, text: 'Writing your digest…' },
  { at: 35000, text: 'Still thinking — long pages take a little longer…' },
];

interface Loaded {
  digest: Digest;
  model: string;
  cached: boolean;
}

export interface AppProps {
  api: Api;
  host: PageHost;
  hostEl: HTMLElement;
  onClose: () => void;
  registerClose: (fn: () => void) => void;
}

export function App({ api, host, hostEl, onClose, registerClose }: AppProps) {
  const [status, setStatus] = useState<Status>('loading');
  const [stage, setStage] = useState(0);
  const [page, setPage] = useState<PageInput | null>(null);
  const [data, setData] = useState<Loaded | null>(null);
  const [deep, setDeep] = useState<DeepCache>({});
  const [global, setGlobalLevel] = useState<Level>(0);
  const [pointLevels, setPointLevels] = useState<PointLevels>({});
  const [pending, setPending] = useState<Record<string, true>>({});
  const [deepErrors, setDeepErrors] = useState<Record<string, AppError>>({});
  const [error, setError] = useState<AppError | null>(null);
  const [view, setView] = useState<'digest' | 'settings'>('digest');
  const [peek, setPeek] = useState(false);
  const [closing, setClosing] = useState(false);
  const [found, setFound] = useState<Record<string, boolean>>({});
  const [hint, setHint] = useState(false);
  const [toast, setToast] = useState('');

  const rootRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const runId = useRef(0);
  const toastTimer = useRef<number>(0);

  // ---------- Loading the digest ----------

  async function run(force: boolean, allowShort = false) {
    const id = ++runId.current;
    setView('digest');
    setError(null);
    setStatus('loading');
    setStage(0);
    let p: PageInput;
    try {
      p = host.extract();
    } catch (e) {
      setError({ code: 'unknown', message: `Couldn't read this page: ${(e as Error).message}` });
      setStatus('error');
      return;
    }
    setPage(p);
    if (p.wordCount === 0) return setStatus('empty');
    if (p.wordCount < MIN_WORDS && !allowShort) return setStatus('short');

    const r = await api.digest(p, force);
    if (id !== runId.current) return; // a newer run started
    if (!r.ok) {
      setError(r.error);
      setStatus('error');
      return;
    }
    setData({ digest: r.data.digest, model: r.data.model, cached: r.data.cached });
    setDeep(r.data.deep ?? {});
    setGlobalLevel(0);
    setPointLevels({});
    setPending({});
    setDeepErrors({});
    setStatus('ready');

    // Which points can jump to their source? Checked after paint.
    setTimeout(() => {
      const f: Record<string, boolean> = {};
      for (const pt of r.data.digest.points) f[pt.id] = host.canLocate(pt.source_quote);
      setFound(f);
    }, 0);

    chrome.storage?.local.get(HINT_KEY).then((v) => {
      if (!v[HINT_KEY]) setHint(true);
    });
  }

  useEffect(() => {
    run(false);
    rootRef.current?.focus();
  }, []);

  // Staged loading messages.
  useEffect(() => {
    if (status !== 'loading') return;
    const timers = STAGES.slice(1).map((s, i) => window.setTimeout(() => setStage(i + 1), s.at));
    return () => timers.forEach(clearTimeout);
  }, [status]);

  // ---------- Deepening (+2 / +3) ----------

  async function requestDeep(level: DeepLevel, ids: string[]) {
    if (!data || !page) return;
    const keys = ids.map((id) => `${level}:${id}`);
    setPending((p) => ({ ...p, ...Object.fromEntries(keys.map((k) => [k, true as const])) }));
    const runAtRequest = runId.current;
    const r = await api.deepen(page, data.digest, level, ids);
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
    if (status !== 'ready' || !data) return;
    const missing = missingDeep(data.digest, global, pointLevels, deep).filter(
      (m) => !pending[`${m.level}:${m.id}`] && !deepErrors[`${m.level}:${m.id}`],
    );
    for (const level of [2, 3] as const) {
      const ids = missing.filter((m) => m.level === level).map((m) => m.id);
      if (ids.length) requestDeep(level, ids);
    }
  }, [status, data, global, pointLevels, deep, pending, deepErrors]);

  // ---------- Zoom ----------

  function setGlobal(l: number) {
    const next = clampLevel(l, MIN_LEVEL, MAX_LEVEL) as Level;
    setGlobalLevel(next);
    setPointLevels({});
  }

  function zoomPoint(id: string, dir: 1 | -1) {
    setPointLevels((prev) => {
      const cur = prev[id] ?? global;
      const next = clampLevel(cur + dir, POINT_MIN_LEVEL, MAX_LEVEL) as Level;
      if (next === cur) return prev;
      const copy = { ...prev };
      if (next === global) delete copy[id];
      else copy[id] = next;
      return copy;
    });
  }

  function resetPoint(id: string) {
    setPointLevels((prev) => {
      const copy = { ...prev };
      delete copy[id];
      return copy;
    });
  }

  function dismissHint() {
    setHint(false);
    chrome.storage?.local.set({ [HINT_KEY]: true });
  }

  // ---------- Closing / peek ----------

  function close() {
    if (closing) return;
    host.clearHighlight();
    setClosing(true);
    window.setTimeout(onClose, 220);
  }

  function unpeek() {
    host.clearHighlight();
    setPeek(false);
    rootRef.current?.focus();
  }

  function jump(id: string, quote: string) {
    if (host.jump(quote)) {
      setPeek(true);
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
  const latest = useRef({ global, status, view, peek, zoomPoint, setGlobal, close, unpeek, dismissHint, hint });
  latest.current = { global, status, view, peek, zoomPoint, setGlobal, close, unpeek, dismissHint, hint };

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
        // Scroll the digest, never the page underneath.
        const body = bodyRef.current;
        if (body && path.includes(body)) {
          const down = e.deltaY > 0;
          const canScroll = down
            ? body.scrollTop + body.clientHeight < body.scrollHeight - 1
            : body.scrollTop > 0;
          if (!canScroll && e.deltaX === 0) e.preventDefault();
        } else {
          e.preventDefault();
        }
        return;
      }

      e.preventDefault(); // stop the browser's own page zoom
      if (L.view !== 'digest' || L.status !== 'ready') return;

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
      if (L.hint) L.dismissHint();
    }

    root.addEventListener('wheel', onWheel, { passive: false });
    return () => root.removeEventListener('wheel', onWheel);
  }, []);

  // ---------- Keyboard: Esc closes, + / − zoom ----------

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const L = latest.current;
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (L.peek) L.unpeek();
        else L.close();
        return;
      }
      if (L.peek || L.view !== 'digest' || L.status !== 'ready') return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.composedPath()[0] as HTMLElement | undefined;
      if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      if (document.activeElement !== hostEl) return;
      if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        L.setGlobal(L.global + 1);
      } else if (e.key === '-' || e.key === '_') {
        e.preventDefault();
        L.setGlobal(L.global - 1);
      }
    }
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, []);

  // ---------- Render ----------

  const zoomedCount = Object.keys(pointLevels).length;
  const title = data?.digest.title || page?.title || document.title || 'This page';
  const kbd = host.isMac ? '⌘' : 'Ctrl';

  return (
    <div
      ref={rootRef}
      tabIndex={-1}
      style={{ outline: 'none' }}
      class={`ed ed-root${peek ? ' is-peek' : ''}${closing ? ' is-closing' : ''}`}
      data-testid="overlay"
      data-status={status}
      data-level={global}
    >
      <div class="ed-backdrop" />

      <div class="ed-panel" role="dialog" aria-modal="true" aria-label="EasyDigest">
        <header class="ed-header">
          <div class="ed-toolbar">
            <span class="ed-brand">
              <Mark />
              EasyDigest
            </span>
            <ZoomControl level={global} onChange={setGlobal} disabled={status !== 'ready' || view !== 'digest'} />
            <span class="ed-sep" />
            <button
              class="ed-icon-btn"
              data-testid="settings-btn"
              aria-label="Settings"
              title="Settings"
              aria-pressed={view === 'settings'}
              onClick={() => setView(view === 'settings' ? 'digest' : 'settings')}
            >
              <IconGear />
            </button>
            <button class="ed-icon-btn" data-testid="close" aria-label="Close" title="Close (Esc)" onClick={close}>
              <IconClose />
            </button>
          </div>
          <h1 class="ed-title" title={title}>
            {title}
          </h1>
          <div class="ed-meta">
            {page?.siteName && <span>{page.siteName}</span>}
            {status === 'ready' && data && (
              <>
                {page?.siteName && <span class="ed-meta-dot" />}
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

        <div class={`ed-body${hint ? ' has-hint' : ''}`} ref={bodyRef} data-testid="body">
          <div class="ed-content">
            {view === 'settings' ? (
              <Settings onDone={() => setView('digest')} />
            ) : status === 'loading' ? (
              <Skeleton text={STAGES[stage].text} />
            ) : status === 'error' && error ? (
              <ErrorNotice error={error} onRetry={() => run(false)} onSettings={() => setView('settings')} />
            ) : status === 'short' ? (
              <Notice
                icon={<IconLeaf />}
                title="This page is already short"
                text={`It has about ${page?.wordCount ?? 0} words — quick to read as it is.`}
                actions={
                  <button class="ed-btn is-primary" data-testid="digest-anyway" onClick={() => run(false, true)}>
                    Digest anyway
                  </button>
                }
              />
            ) : status === 'empty' ? (
              <Notice
                icon={<IconAlert />}
                title="Couldn't find readable text"
                text="This page doesn't seem to have text EasyDigest can read."
                actions={
                  <button class="ed-btn" onClick={() => run(false)}>
                    Try again
                  </button>
                }
              />
            ) : data ? (
              <DigestBody
                digest={data.digest}
                global={global}
                pointLevels={pointLevels}
                deep={deep}
                pending={pending}
                deepErrors={deepErrors}
                found={found}
                onJump={jump}
                onReset={resetPoint}
                onRetry={(level, id) =>
                  setDeepErrors((e) => {
                    const n = { ...e };
                    delete n[`${level}:${id}`];
                    return n;
                  })
                }
              />
            ) : null}
          </div>
        </div>

        {view === 'digest' && status === 'ready' && data && (
          <footer class="ed-footer">
            <button class="ed-btn is-small" data-testid="copy" onClick={copyMarkdown}>
              <IconCopy /> Copy as Markdown
            </button>
            <button class="ed-btn is-small" data-testid="regenerate" onClick={() => run(true)}>
              <IconRefresh /> Regenerate
            </button>
            <span class="ed-footer-meta" data-testid="model-meta">
              {data.model}
              {data.cached ? ' · from cache' : ''}
            </span>
          </footer>
        )}

        {hint && status === 'ready' && view === 'digest' && !toast && (
          <div class="ed-hint" role="note" data-testid="hint">
            <span>
              Tip: pinch or <kbd>{kbd}</kbd> + scroll on any point to go deeper
            </span>
            <button aria-label="Dismiss tip" onClick={dismissHint}>
              <IconClose />
            </button>
          </div>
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

function DigestBody(props: {
  digest: Digest;
  global: Level;
  pointLevels: PointLevels;
  deep: DeepCache;
  pending: Record<string, true>;
  deepErrors: Record<string, AppError>;
  found: Record<string, boolean>;
  onJump: (id: string, quote: string) => void;
  onReset: (id: string) => void;
  onRetry: (level: Level, id: string) => void;
}) {
  const { digest, global, pointLevels, deep, pending, deepErrors, found } = props;

  if (global === -3) {
    return (
      <div class="ed-anim" key="l-3" data-testid="takeaway">
        <p class="ed-takeaway">{digest.takeaway}</p>
        <Coverage note={digest.coverage_note} />
      </div>
    );
  }
  if (global === -2) {
    return (
      <div class="ed-anim" key="l-2">
        <ul class="ed-bullets" data-testid="bullets">
          {digest.three_bullets.map((b, i) => (
            <li key={i}>{b}</li>
          ))}
        </ul>
        <Coverage note={digest.coverage_note} />
      </div>
    );
  }

  return (
    <div class="ed-anim" key={`l${global}`}>
      <p class="ed-overview" data-testid="overview">
        {global === -1 ? digest.overview_short : digest.overview}
      </p>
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
              overridden={pointLevels[p.id] !== undefined}
              sourceFound={found[p.id] !== false}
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

function Skeleton({ text }: { text: string }) {
  return (
    <div class="ed-skeleton" data-testid="skeleton" aria-busy="true">
      <div class="ed-status" role="status">
        <span class="ed-spinner" />
        {text}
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

function Notice(props: { icon: preact.ComponentChildren; title: string; text: string; actions?: preact.ComponentChildren; error?: boolean }) {
  return (
    <div class={`ed-notice ed-anim${props.error ? ' is-error' : ''}`} data-testid="notice">
      <div class="ed-notice-icon">{props.icon}</div>
      <h3>{props.title}</h3>
      <p>{props.text}</p>
      {props.actions && <div class="ed-notice-actions">{props.actions}</div>}
    </div>
  );
}

const ERROR_TITLES: Record<AppError['code'], string> = {
  no_key: 'Add your OpenAI key',
  bad_key: 'Your OpenAI key was rejected',
  bad_model: "That model isn't available",
  rate_limit: 'OpenAI is busy right now',
  quota: 'Your OpenAI account is out of credit',
  timeout: 'OpenAI took too long to reply',
  network: "Couldn't reach OpenAI",
  server: 'OpenAI had a problem',
  bad_json: 'Something went wrong generating the digest',
  unknown: 'Something went wrong',
};

function ErrorNotice({ error, onRetry, onSettings }: { error: AppError; onRetry: () => void; onSettings: () => void }) {
  const needsSettings = ['no_key', 'bad_key', 'bad_model', 'quota'].includes(error.code);
  const canRetry = error.code !== 'no_key';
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
              Open settings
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
