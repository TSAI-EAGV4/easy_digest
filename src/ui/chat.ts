// One page's Ask chat. It lives in the page's content script, outside the panel, so
// closing the panel neither loses the chat nor stops a running question. A copy goes to
// the worker's per-tab store (background/chats.ts), so it also survives a reload.

import type { Msg } from '../background/llm/types';
import { DEFAULT_SETTINGS, type AppError, type AskAnswer, type AskStep, type PageInput, type PageLink } from '../shared/types';
import type { Api } from './api';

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
  model: string;
  turns: Turn[];
  history: Msg[];
}

/** What is saved for a page in a tab. */
export interface SavedChat {
  state: AskState;
  /** The tab the user was on, so the panel reopens there. */
  view: 'digest' | 'ask';
}

export interface ChatDeps {
  api: Api;
  save: (chat: SavedChat) => void;
  /** The agent wants a passage highlighted; returns whether it is on the page. */
  highlight: (quote: string) => boolean;
}

const INTERRUPTED: AppError = { code: 'unknown', message: 'The page was reloaded before the answer was ready. Ask again.' };

export class Chat {
  state: AskState = { model: DEFAULT_SETTINGS.askModel, turns: [], history: [] };
  view: SavedChat['view'] = 'digest';
  private stop = () => {};
  private listeners = new Set<(s: AskState) => void>();

  constructor(
    private deps: ChatDeps,
    saved?: SavedChat | null,
  ) {
    if (!saved) return;
    this.view = saved.view;
    this.state = {
      ...saved.state,
      turns: saved.state.turns.map((t) => (t.running ? { ...t, running: false, error: INTERRUPTED } : t)),
    };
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
    this.deps.save({ state: this.state, view: this.view });
  }

  setView(view: SavedChat['view']) {
    if (view === this.view) return;
    this.view = view;
    if (this.state.turns.length) this.save();
  }

  /** The model from settings; a chat that has started keeps its own. */
  setDefaultModel(model: string) {
    if (!this.state.turns.length) this.set({ ...this.state, model }, false);
  }

  /** Starts over: "New chat", or a model switch (replies only replay on the same provider). */
  reset(model = this.state.model) {
    this.stop();
    this.set({ model, turns: [], history: [] });
  }

  ask(question: string, selected: string, page: PageInput, links: PageLink[]) {
    if (this.running) return;
    const started = Date.now();
    const update = (change: (t: Turn) => Partial<Turn>, more: Partial<AskState> = {}, save = true) => {
      const turns = this.state.turns.map((t, i, all) => (i === all.length - 1 ? { ...t, ...change(t) } : t));
      this.set({ ...this.state, ...more, turns }, save);
    };
    const finished = () => ({ running: false, seconds: (Date.now() - started) / 1000 });
    const { model, history } = this.state;
    this.set({ ...this.state, turns: [...this.state.turns, { question, selected, steps: [], running: true }] });
    this.stop = this.deps.api.ask(
      { question, selected, page, links, model, history },
      {
        // Steps are only saved with the answer: each carries a full request.
        onStep: (step) => step.type !== 'thinking' && update((t) => ({ steps: [...t.steps, step] }), {}, false),
        onHighlight: this.deps.highlight,
        onAnswer: (answer, history) => update(() => ({ answer, ...finished() }), { history }),
        onError: (error) => update(() => ({ error, ...finished() })),
      },
    );
  }
}
