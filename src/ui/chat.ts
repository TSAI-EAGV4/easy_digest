// The chat of one tab (Ask or Debate) on one page. It lives in the page's content script, outside
// the panel, so closing the panel neither loses it nor stops a running question; opening another
// chat doesn't either: it goes on in `others`. Every chat is
// also stored by the worker (background/chats.ts): it survives a reload and can be opened from
// any other page.

import type { Msg } from '../background/llm/types';
import {
  ASK_EFFORT,
  DEFAULT_SETTINGS,
  type AppError,
  type AskAnswer,
  type AskEffort,
  type AskStep,
  type ChatKind,
  type DebateRef,
  type PageInput,
  type PageLink,
} from '../shared/types';
import type { Api, AskRun } from './api';

export interface Turn {
  question: string;
  selected: string;
  steps: AskStep[];
  answer?: AskAnswer;
  error?: AppError;
  running: boolean;
  /** Seconds the whole run took. */
  seconds?: number;
}

export interface AskState {
  id: string;
  kind: ChatKind;
  /** When the last question was asked. */
  usedAt: number;
  /** The page it was asked on. Set by the first question. */
  page?: { title: string; url: string };
  /** Debate: the saved debate this chat is about. */
  debate?: DebateRef;
  model: string;
  effort: AskEffort;
  turns: Turn[];
  history: Msg[];
}

/** What a page in a tab was showing. */
export interface SavedPage {
  /** The tab the user was on, so the panel reopens there. */
  view: 'digest' | ChatKind;
  ask: AskState | null;
  debate: AskState | null;
}

export interface ChatDeps {
  api: Api;
  /** `shown`: it is the one on screen, to be shown again after a reload. */
  save: (chat: AskState, shown: boolean) => void;
  load: (id: string) => Promise<AskState | null>;
}

const interrupted = (why: string): AppError => ({ code: 'unknown', message: `${why} before the answer was ready. Ask again.` });

const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

/** The chat with a question that was still running marked as cut off. */
const cutOff = (s: AskState, why: string): AskState => ({
  ...s,
  turns: s.turns.map((t) => (t.running ? { ...t, running: false, error: interrupted(why) } : t)),
});

/** Which saved debate is open after the last of these steps. */
export function debateAfter(steps: AskStep[], open?: DebateRef): DebateRef | undefined {
  const s = steps[steps.length - 1];
  if (s?.type !== 'tool' || !s.result.ok) return open;
  const data = s.result.data as any;
  const ref = (d: any): DebateRef => ({ id: d.id, question: d.question, page_title: d.page_title, page_url: d.page_url });
  if (s.name === 'save_debate') return ref(data.saved);
  if (s.name === 'update_debate') return ref(data.updated);
  const id = (s.args as { debate_id?: string } | null)?.debate_id;
  if (s.name !== 'show_debate' || !id || id === open?.id) return open;
  // One that was saved before: an earlier step has looked it up.
  const seen = steps.flatMap((x) => (x.type === 'tool' && x.result.ok ? [x.result.data as any, ...((x.result.data as any)?.debates ?? [])] : []));
  const found = seen.find((d) => d?.id === id && d.page_url);
  return found ? ref(found) : open;
}

export class Chat {
  state: AskState;
  private runs = new Map<string, AskRun>();
  /** Chats that were left while a question was running, until they are opened again. */
  private away = new Map<string, AskState>();
  private discarded = new Set<string>();
  private listeners = new Set<(s: AskState) => void>();

  constructor(
    readonly kind: ChatKind,
    private deps: ChatDeps,
    saved?: AskState | null,
  ) {
    this.state = saved ? cutOff(saved, 'The page was reloaded') : this.fresh(DEFAULT_SETTINGS.askModel);
  }

  private fresh(model: string, effort = ASK_EFFORT, debate?: DebateRef): AskState {
    return { id: newId(), kind: this.kind, usedAt: Date.now(), model, effort, turns: [], history: [], ...(debate ? { debate } : {}) };
  }

  get running() {
    return this.state.turns.some((t) => t.running);
  }

  /** Nothing asked and no debate open. */
  get empty() {
    return !this.state.turns.length && !this.state.debate;
  }

  /** Chats that went on without being on screen; also finished ones, until they are opened. */
  get others(): AskState[] {
    return [...this.away.values()];
  }

  /** Calls `fn` on every change; returns a function that stops it. */
  subscribe(fn: (s: AskState) => void): () => void {
    this.listeners.add(fn);
    return () => void this.listeners.delete(fn);
  }

  private set(state: AskState, save = true) {
    this.state = state;
    this.listeners.forEach((fn) => fn(state));
    if (save) this.deps.save(state, true);
  }

  /** Changes a chat, on screen or not. */
  private put(chat: AskState, save: boolean) {
    if (chat.id === this.state.id) return this.set(chat, save);
    this.away.set(chat.id, chat);
    this.set({ ...this.state }, false); // a new object, so the panel is drawn again
    if (save) this.deps.save(chat, false);
  }

  /** The model from settings; a chat that has started keeps its own. */
  setDefaultModel(model: string) {
    if (!this.state.turns.length) this.set({ ...this.state, model }, false);
  }

  closeRuns() {
    for (const run of this.runs.values()) run.stop();
    this.runs.clear();
  }

  /** The Stop button. The question stays, marked as stopped. */
  cancel() {
    this.runs.get(this.state.id)?.stop();
    this.set(cutOff(this.state, 'Stopped'));
  }

  /** The user's answer to a tool call that waits for approval. */
  decide(id: string, approved: boolean) {
    const turns = this.state.turns.map((t) => ({
      ...t,
      steps: t.steps.map((s) => (s.type === 'approval' && s.id === id && s.approved === undefined ? { ...s, approved } : s)),
    }));
    this.set({ ...this.state, turns }, false);
    this.runs.get(this.state.id)?.decide(id, approved);
  }

  /** Reasoning for the next questions. */
  setEffort(effort: AskEffort) {
    this.set({ ...this.state, effort }, this.state.turns.length > 0);
  }

  /** A new chat; the current one stays with the past ones. */
  reset() {
    this.leave();
    this.set(this.fresh(this.state.model));
  }

  /** A new chat on another model: replies only replay on the provider that wrote them. */
  switchModel(model: string) {
    this.leave();
    this.set(this.fresh(model, this.state.effort, this.state.debate));
  }

  /** Opens a past chat, from this page or another. False if it is gone. */
  async open(id: string): Promise<boolean> {
    if (this.isDiscarded(id)) return false;
    if (id === this.state.id) return true;
    const chat = this.away.has(id) ? null : await this.deps.load(id);
    const live = this.away.get(id);
    if (this.isDiscarded(id) || (!chat && !live)) return false;
    this.leave();
    if (live) {
      this.away.delete(id);
      this.set(live);
      return true;
    }
    this.set(cutOff(chat!, 'The page was closed'));
    return true;
  }

  isDiscarded(id: string): boolean {
    return this.discarded.has(id);
  }

  /** Forget a deleted chat without writing any state back to the worker. */
  discard(id: string) {
    if (this.isDiscarded(id)) return;
    this.discarded.add(id);
    this.runs.get(id)?.stop();
    this.runs.delete(id);
    this.away.delete(id);
    this.set(this.state.id === id ? this.fresh(this.state.model, this.state.effort) : { ...this.state }, false);
  }

  discardDebate(id: string) {
    for (const chat of [this.state, ...this.away.values()]) {
      if (chat.debate?.id === id) this.discard(chat.id);
    }
  }

  /** Opens a saved debate whose own chat is gone. */
  openDebate(debate: DebateRef) {
    this.leave();
    this.set(this.fresh(this.state.model, this.state.effort, debate));
  }

  /** Before another chat takes its place: a running question goes on. */
  private leave() {
    if (this.running) this.away.set(this.state.id, this.state);
  }

  ask(question: string, selected: string, page: PageInput, links: PageLink[], newDebateQuestion?: string) {
    if (this.running) return;
    const started = Date.now();
    const { id } = this.state;
    // Works on this chat, also when another one is on screen by then.
    const now = () => this.isDiscarded(id) ? undefined : (this.state.id === id ? this.state : this.away.get(id));
    const update = (change: Partial<Turn>, more: Partial<AskState> = {}, save = true) => {
      const chat = now();
      if (!chat) return;
      this.put({ ...chat, ...more, turns: [...chat.turns.slice(0, -1), { ...chat.turns[chat.turns.length - 1], ...change }] }, save);
    };
    const finished = () => ({ running: false, seconds: (Date.now() - started) / 1000 });
    const { model, effort, history, debate } = this.state;
    this.set({
      ...this.state,
      usedAt: started,
      page: this.state.page ?? { title: page.title, url: page.url },
      turns: [...this.state.turns, { question, selected, steps: [], running: true }],
    });
    const run = this.deps.api.ask(
      { kind: this.kind, debate, question, selected, page, links, model, effort, history, ...(newDebateQuestion ? { newDebateQuestion } : {}) },
      {
        // Steps are only saved with the answer: each carries a full request.
        onStep: (step) => {
          if (step.type === 'thinking') return;
          const chat = now();
          if (!chat) return;
          const steps = [...chat.turns[chat.turns.length - 1].steps, step];
          const open = debateAfter(steps, chat.debate);
          update({ steps }, open ? { debate: open } : {}, false);
        },
        onAnswer: (answer, history) => update({ answer, ...finished() }, { history }),
        onError: (error) => update({ error, ...finished() }),
      },
    );
    this.runs.set(id, run);
  }
}

/** Everything the panel shows for one page: the open tab and the two chats. */
export class PageChats {
  readonly ask: Chat;
  readonly debate: Chat;
  view: SavedPage['view'];

  constructor(
    deps: ChatDeps,
    private saveView: (view: SavedPage['view']) => void,
    saved?: SavedPage | null,
  ) {
    this.ask = new Chat('ask', deps, saved?.ask);
    this.debate = new Chat('debate', deps, saved?.debate);
    this.view = saved?.view ?? 'digest';
  }

  setView(view: SavedPage['view']) {
    if (view === this.view) return;
    this.view = view;
    this.saveView(view);
  }
}
