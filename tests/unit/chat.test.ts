import { beforeEach, describe, expect, it, vi } from 'vitest';
import { forgetTab, loadChat, saveChat } from '../../src/background/chats';
import type { AskStream } from '../../src/ui/api';
import { Chat, type SavedChat } from '../../src/ui/chat';

const page: any = { url: 'https://x.org/a', title: 'T', text: 'text', wordCount: 1 };
const answer: any = { title: 'A', sections: [], sources: [], follow_ups: [], from_page: true };
const model: any = { type: 'model', step: 1 };

function setup(saved?: SavedChat) {
  let stream!: AskStream;
  const stop = vi.fn();
  const save = vi.fn();
  const api: any = { ask: vi.fn((_req, s) => ((stream = s), stop)) };
  const chat = new Chat({ api, save, highlight: () => true }, saved);
  return { chat, api, save, stop, stream: () => stream };
}

describe('Chat', () => {
  it('keeps going without a panel, and saves the question and the answer', () => {
    const { chat, save, stream, api } = setup();
    const seen = vi.fn();
    const close = chat.subscribe(seen);
    chat.ask('q', 'sel', page, []);
    expect(save).toHaveBeenCalledTimes(1);
    close(); // the panel closes
    seen.mockClear();
    stream().onStep(model);
    stream().onAnswer(answer, [{ role: 'user', content: 'q' }], { input: 1, cached: 0, output: 1 });
    expect(seen).not.toHaveBeenCalled();
    expect(chat.state.turns[0]).toMatchObject({ question: 'q', selected: 'sel', steps: [model], answer, running: false });
    expect(save.mock.lastCall![0].state).toBe(chat.state);
    chat.ask('next', '', page, []);
    expect(api.ask.mock.lastCall[0].history).toHaveLength(1);
  });

  it('marks a question cut off by a reload, and keeps the model of a started chat', () => {
    const { chat } = setup({ view: 'ask', state: { model: 'claude-haiku-5-5', history: [], turns: [{ question: 'q', selected: '', steps: [], running: true }] } });
    expect(chat.running).toBe(false);
    expect(chat.state.turns[0].error?.message).toMatch(/reloaded/);
    chat.setDefaultModel('gpt-6-luna');
    expect(chat.state.model).toBe('claude-haiku-5-5');
  });

  it('reset stops the run and empties the chat', () => {
    const { chat, stop } = setup();
    chat.ask('q', '', page, []);
    chat.reset('claude-haiku-5-5');
    expect(stop).toHaveBeenCalled();
    expect(chat.state).toEqual({ model: 'claude-haiku-5-5', turns: [], history: [] });
  });
});

describe('chats per tab', () => {
  let store: Record<string, any>;
  let limit: number;
  beforeEach(() => {
    store = {};
    limit = Infinity;
    (globalThis as any).chrome = {
      storage: {
        session: {
          get: async (k: string | null) => (k === null ? { ...store } : { [k]: store[k] }),
          set: async (v: object) => {
            if (Object.keys({ ...store, ...v }).length > limit) throw new Error('quota');
            Object.assign(store, v);
          },
          remove: async (k: string | string[]) => [k].flat().forEach((x) => delete store[x]),
        },
      },
    };
  });
  const chat = (question: string): SavedChat => ({ view: 'ask', state: { model: 'm', history: [], turns: [{ question, selected: '', steps: [], running: false }] } });

  it('separates tabs and pages, ignores the hash, and forgets a closed tab', async () => {
    await saveChat(1, 'https://x.org/a#top', chat('one'));
    await saveChat(12, 'https://x.org/a', chat('twelve'));
    expect((await loadChat(1, 'https://x.org/a'))?.state.turns[0].question).toBe('one');
    expect(await loadChat(1, 'https://x.org/b')).toBeNull();
    await forgetTab(1);
    expect(await loadChat(1, 'https://x.org/a')).toBeNull();
    expect(await loadChat(12, 'https://x.org/a')).not.toBeNull();
  });

  it('drops the oldest chat when storage is full; an emptied chat is removed', async () => {
    limit = 2;
    vi.useFakeTimers();
    for (const [i, u] of ['a', 'b', 'c'].entries()) {
      vi.setSystemTime(1000 + i);
      await saveChat(1, `https://x.org/${u}`, chat(u));
    }
    vi.useRealTimers();
    expect(await loadChat(1, 'https://x.org/a')).toBeNull();
    expect(await loadChat(1, 'https://x.org/c')).not.toBeNull();
    await saveChat(1, 'https://x.org/c', { view: 'ask', state: { model: 'm', history: [], turns: [] } });
    expect(Object.keys(store)).toHaveLength(1);
  });
});
