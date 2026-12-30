// The data source behind the overlay. The real implementation talks to the
// background worker; the sample implementation serves a hand-written digest.

import type { Msg, Usage } from '../background/llm/types';
import type {
  AppError,
  AskAnswer,
  AskEffort,
  AskStep,
  ChatKind,
  DebateRef,
  DeepLevel,
  DeepResult,
  Digest,
  DigestResponse,
  PageInput,
  PageLink,
  Result,
} from '../shared/types';
import { ASK_PORT, DIGEST_PORT, send, type AskPortIn, type AskPortOut, type DigestPortIn, type DigestPortOut } from '../shared/messages';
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

export interface AskRequest {
  kind: ChatKind;
  /** The saved debate that is open. */
  debate?: DebateRef;
  question: string;
  selected: string;
  page: PageInput;
  links: PageLink[];
  model: string;
  effort: AskEffort;
  /** The chat so far, as returned with the last answer. */
  history: Msg[];
}

export interface AskStream {
  onStep(step: AskStep): void;
  onAnswer(answer: AskAnswer, history: Msg[], usage: Usage): void;
  onError(error: AppError): void;
}

export interface AskRun {
  stop(): void;
  /** Approve or decline a tool call that waits for the user. */
  decide(id: string, approved: boolean): void;
}

const NO_RUN: AskRun = { stop() {}, decide() {} };

export interface Api {
  /** Asks the agent a question. */
  ask(req: AskRequest, stream: AskStream): AskRun;
  /** Starts a digest; returns a function that stops listening. */
  digest(page: PageInput, force: boolean, stream: DigestStream): () => void;
  levels(page: PageInput, digest: Digest): Promise<Result<Digest>>;
  deepen(page: PageInput, digest: Digest, level: DeepLevel, ids: string[]): Promise<Result<DeepResult>>;
}

function lostConnection(e: unknown): AppError {
  const msg = String((e as Error)?.message ?? e ?? '');
  return {
    code: 'unknown',
    // In a panel left over from before a reload, Chrome removes chrome.runtime or its id.
    message: !chrome.runtime?.id || /context invalidated|Receiving end|disconnected/i.test(msg) || !msg
      ? 'EasyDigest was updated or reloaded. Refresh this page and try again.'
      : msg,
  };
}

const OUTDATED: AppError = {
  code: 'unknown',
  message: 'EasyDigest was updated but is still partly running the old version. Reload it on chrome://extensions, reload this page and ask again.',
};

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
      const err = lostConnection(chrome.runtime?.lastError?.message);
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
  ask(req, s) {
    let done = false;
    let port: chrome.runtime.Port;
    try {
      port = chrome.runtime.connect({ name: ASK_PORT });
    } catch (e) {
      s.onError(lostConnection(e));
      return NO_RUN;
    }
    const finish = () => {
      done = true;
      port.disconnect();
    };
    port.onMessage.addListener((m: AskPortOut) => {
      if (done) return;
      if (m.type === 'step') s.onStep(m.step);
      else if (m.type === 'answer') {
        finish();
        s.onAnswer(m.answer, m.history, m.usage);
      } else {
        finish();
        // After an update, Chrome runs the old worker with this new panel until the extension is
        // reloaded, so a message may be one this panel doesn't know. Never end without a reason.
        s.onError((m.type === 'error' && m.error) || OUTDATED);
      }
    });
    port.onDisconnect.addListener(() => {
      if (!done) s.onError(lostConnection(chrome.runtime?.lastError?.message));
      done = true;
    });
    try {
      port.postMessage({ type: 'ask', ...req } satisfies AskPortIn);
    } catch (e) {
      done = true;
      s.onError(lostConnection(e));
    }
    return {
      stop: () => {
        if (!done) finish();
      },
      decide: (id, approved) => {
        if (!done) port.postMessage({ type: 'decide', id, approved } satisfies AskPortIn);
      },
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
  ask(req, s) {
    let stopped = false;
    (async () => {
      const args = { query: req.selected || req.question, max_results: 3 };
      s.onStep({ type: 'thinking', step: 1 });
      await wait(500);
      if (stopped) return;
      s.onStep({ type: 'model', step: 1, text: '', calls: [{ id: 'c1', name: 'search_page', args }], ms: 500, usage: { input: 0, cached: 0, written: 0, output: 0 }, exchange: { endpoint: 'sample', request: { messages: [{ role: 'user', content: req.question }] }, response: null } });
      s.onStep({ type: 'tool', step: 1, id: 'c1', name: 'search_page', args, result: { ok: true, data: { matches: [] } }, ms: 3, via: 'extension' });
      await wait(500);
      if (stopped) return;
      s.onAnswer(
        {
          title: 'Sample answer',
          sections: [{ heading: 'Offline preview', body: 'This is sample data.\n- Ask works with the real extension.' }],
          sources: [],
          from_page: true,
          follow_ups: ['What else does the page say?'],
        },
        req.history,
        { input: 0, cached: 0, written: 0, output: 0 },
      );
    })();
    return { ...NO_RUN, stop: () => void (stopped = true) };
  },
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
