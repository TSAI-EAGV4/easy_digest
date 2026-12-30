// One page's Ask chat. It lives in the page's content script, outside the panel, so
// closing the panel neither loses the chat nor stops a running question. A copy goes to
// the worker's per-tab store (background/chats.ts), so it also survives a reload.

import type { Msg } from '../background/llm/types';
import { ASK_EFFORT, DEFAULT_SETTINGS, type AppError, type AskEffort, type AskAnswer, type AskStep, type PageInput, type PageLink } from '../shared/types';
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
  /** When the chat began; tells chats apart. */
  startedAt: number;
  model: string;
  effort: AskEffort;
  turns: Turn[];
  history: Msg[];
}

/** What is saved for a page in a tab. */
export interface SavedChat {
  state: AskState;
  /** Earlier chats on this page, last used first. */
  older?: AskState[];
  /** The tab the user was on, so the panel reopens there. */
  view: 'digest' | 'ask';
}

export interface ChatDeps {
  api: Api;
  save: (chat: SavedChat) => void;
}

const interrupted = (why: string): AppError => ({ code: 'unknown', message: `${why} before the answer was ready. Ask again.` });

const newChat = (model: string, effort = ASK_EFFORT): AskState => ({ startedAt: Date.now(), model, effort, turns: [], history: [] });

/** The chat with a question that was still running marked as cut off. */
const cutOff = (s: AskState, why: string): AskState => ({
  ...s,
  turns: s.turns.map((t) => (t.running ? { ...t, running: false, error: interrupted(why) } : t)),
});

export class Chat {
  state = newChat(DEFAULT_SETTINGS.askModel);
  older: AskState[] = [];
  view: SavedChat['view'] = 'digest';
  private run: AskRun | null = null;
  private listeners = new Set<(s: AskState) => void>();

  constructor(
    private deps: ChatDeps,
    saved?: SavedChat | null,
  ) {
    if (!saved) return;
    this.view = saved.view;
    this.older = saved.older ?? [];
    this.state = cutOff({ ...newChat(saved.state.model), ...saved.state }, 'The page was reloaded');
  }

  get running() {
    return this.state.turns.some((t) => t.running);
  }

  /** Calls `fn` on every change; returns a function that stops it. */
  subscribe(fn: (s: AskState) => void): () => void {
    this.listeners.add(fn);
    return () => void this.listeners.delete(fn);
  }

  private set(state: AskState, save = true) {
    this.state = state;
    this.listeners.forEach((fn) => fn(state));
    if (save) this.save();
  }

  private save() {
    this.deps.save({ state: this.state, older: this.older, view: this.view });
  }

  setView(view: SavedChat['view']) {
    if (view === this.view) return;
    this.view = view;
    if (this.state.turns.length || this.older.length) this.save();
  }

  /** The model from settings; a chat that has started keeps its own. */
  setDefaultModel(model: string) {
    if (!this.state.turns.length) this.set({ ...this.state, model }, false);
  }

  /** The Stop button. The question stays, marked as stopped. */
  cancel() {
    this.run?.stop();
    this.set(cutOff(this.state, 'Stopped'));
  }

  /** The user's answer to a tool call that waits for approval. */
  decide(id: string, approved: boolean) {
    const turns = this.state.turns.map((t) => ({
      ...t,
      steps: t.steps.map((s) => (s.type === 'approval' && s.id === id && s.approved === undefined ? { ...s, approved } : s)),
    }));
    this.set({ ...this.state, turns }, false);
    this.run?.decide(id, approved);
  }

  /** Reasoning for the next questions. */
  setEffort(effort: AskEffort) {
    this.set({ ...this.state, effort }, this.state.turns.length > 0);
  }

  /** "New chat". The current one moves to the earlier chats. */
  reset() {
    this.leave();
    this.set(newChat(this.state.model));
  }

  /** A new chat on another model: replies only replay on the provider that wrote them. */
  switchModel(model: string) {
    this.leave();
    this.set(newChat(model, this.state.effort));
  }

  /** Back to an earlier chat, to read or continue it. */
  open(startedAt: number) {
    const chat = this.older.find((c) => c.startedAt === startedAt);
    if (!chat) return;
    this.leave();
    this.older = this.older.filter((c) => c !== chat);
    this.set(chat);
  }

  /** Stops a running question and puts the current chat, if it has begun, with the earlier ones. */
  private leave() {
    this.run?.stop();
    if (this.state.turns.length) this.older = [cutOff(this.state, 'You left this chat'), ...this.older];
  }

  ask(question: string, selected: string, page: PageInput, links: PageLink[]) {
    if (this.running) return;
    const started = Date.now();
    const update = (change: (t: Turn) => Partial<Turn>, more: Partial<AskState> = {}, save = true) => {
      const turns = this.state.turns.map((t, i, all) => (i === all.length - 1 ? { ...t, ...change(t) } : t));
      this.set({ ...this.state, ...more, turns }, save);
    };
    const finished = () => ({ running: false, seconds: (Date.now() - started) / 1000 });
    const { model, effort, history } = this.state;
    this.set({ ...this.state, turns: [...this.state.turns, { question, selected, steps: [], running: true }] });
    this.run = this.deps.api.ask(
      { question, selected, page, links, model, effort, history },
      {
        // Steps are only saved with the answer: each carries a full request.
        onStep: (step) => step.type !== 'thinking' && update((t) => ({ steps: [...t.steps, step] }), {}, false),
        onAnswer: (answer, history) => update(() => ({ answer, ...finished() }), { history }),
        onError: (error) => update(() => ({ error, ...finished() })),
      },
    );
  }
}
