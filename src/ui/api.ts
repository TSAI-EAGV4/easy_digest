// The data source behind the overlay. The real implementation talks to the
// background worker; the sample implementation serves a hand-written digest.

import type {
  AppError,
  DeepLevel,
  DeepResult,
  Digest,
  DigestResponse,
  PageInput,
  Result,
} from '../shared/types';
import { DIGEST_PORT, send, type DigestPortIn, type DigestPortOut } from '../shared/messages';
import { SAMPLE_DEEP, SAMPLE_DIGEST } from '../shared/sample';

export interface DigestStream {
  /** The digest so far, while the model is still writing level 0. */
  onPartial(digest: Digest): void;
  /** Level 0 is complete (or served from cache). */
  onCore(res: DigestResponse): void;
  /** More of levels -3..-1 and +1 arrived; `done` once all of them are in. */
  onLevels(digest: Digest, done: boolean): void;
  onLevelsError(error: AppError): void;
  onError(error: AppError): void;
}

export interface Api {
  /** Starts a digest; returns a function that stops listening. */
  digest(page: PageInput, force: boolean, stream: DigestStream): () => void;
  levels(page: PageInput, digest: Digest): Promise<Result<Digest>>;
  deepen(page: PageInput, digest: Digest, level: DeepLevel, ids: string[]): Promise<Result<DeepResult>>;
}

function lostConnection(e: unknown): AppError {
  const msg = String((e as Error)?.message ?? e ?? '');
  return {
    code: 'unknown',
    message: /context invalidated|Receiving end|disconnected/i.test(msg) || !msg
      ? 'EasyDigest was updated or reloaded. Refresh this page and try again.'
      : msg,
  };
}

export const backgroundApi: Api = {
  digest(page, force, s) {
    let stage: 'core' | 'levels' | 'done' = 'core';
    let port: chrome.runtime.Port;
    try {
      port = chrome.runtime.connect({ name: DIGEST_PORT });
    } catch (e) {
      s.onError(lostConnection(e));
      return () => {};
    }
    port.onMessage.addListener((m: DigestPortOut) => {
      switch (m.type) {
        case 'partial':
          if (stage === 'core') s.onPartial(m.digest);
          break;
        case 'core':
          stage = m.data.levelsReady ? 'done' : 'levels';
          s.onCore(m.data);
          if (stage === 'done') port.disconnect();
          break;
        case 'levels':
          if (stage !== 'levels') break;
          s.onLevels(m.digest, m.done);
          if (m.done) {
            stage = 'done';
            port.disconnect();
          }
          break;
        case 'levelsError':
          stage = 'done';
          s.onLevelsError(m.error);
          port.disconnect();
          break;
        case 'error':
          stage = 'done';
          s.onError(m.error);
          port.disconnect();
          break;
      }
    });
    port.onDisconnect.addListener(() => {
      const err = lostConnection(chrome.runtime.lastError?.message);
      if (stage === 'core') s.onError(err);
      else if (stage === 'levels') s.onLevelsError(err);
      stage = 'done';
    });
    port.postMessage({ type: 'start', page, force } satisfies DigestPortIn);
    return () => {
      if (stage !== 'done') {
        stage = 'done';
        port.disconnect();
      }
    };
  },
  async levels(page, digest) {
    try {
      return await send({ type: 'levels', page, digest });
    } catch (e) {
      return { ok: false, error: lostConnection(e) };
    }
  },
  async deepen(page, digest, level, ids) {
    try {
      return await send({ type: 'deepen', page, digest, level, ids });
    } catch (e) {
      return { ok: false, error: lostConnection(e) };
    }
  },
};

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Offline preview: sample digest streamed in, fake latency, generated deep levels. */
export const sampleApi: Api = {
  digest(_page, _force, s) {
    let stopped = false;
    (async () => {
      const blank = { ...SAMPLE_DIGEST, takeaway: '', three_bullets: [], overview_short: '', points: [] };
      for (let i = 0; i <= SAMPLE_DIGEST.points.length && !stopped; i++) {
        await wait(250);
        s.onPartial({ ...blank, points: SAMPLE_DIGEST.points.slice(0, i).map((p) => ({ ...p, gist: '', detail: '' })) });
      }
      if (stopped) return;
      const core = { ...blank, points: SAMPLE_DIGEST.points.map((p) => ({ ...p, gist: '', detail: '' })) };
      s.onCore({ digest: core, deep: SAMPLE_DEEP, cached: false, model: 'sample data', levelsReady: false });
      await wait(1200);
      if (!stopped) s.onLevels(SAMPLE_DIGEST, true);
    })();
    return () => (stopped = true);
  },
  async levels() {
    await wait(600);
    return { ok: true, data: SAMPLE_DIGEST };
  },
  async deepen(_page, digest, level, ids) {
    await wait(700);
    return {
      ok: true,
      data: {
        level,
        points: ids.map((id) => {
          const p = digest.points.find((x) => x.id === id)!;
          const n = level === 2 ? 3 : 5;
          return {
            id,
            blocks: Array.from({ length: n }, (_, i) => ({ heading: `${p.heading} — part ${i + 1}`, text: p.detail })),
            figures: level === 3 ? ['Sample figure from the page.'] : [],
            quotes: [p.source_quote],
          };
        }),
      },
    };
  },
};
