import { beforeEach, describe, expect, it, vi } from 'vitest';
import { forgetTab, loadChat, saveChat } from '../../src/background/chats';
import type { AskStream } from '../../src/ui/api';
import { Chat, type SavedChat } from '../../src/ui/chat';

const started = { startedAt: 1, effort: 'medium' as const };
const page: any = { url: 'https://x.org/a', title: 'T', text: 'text', wordCount: 1 };
const answer: any = { title: 'A', sections: [], sources: [], follow_ups: [], from_page: true };
const model: any = { type: 'model', step: 1 };

function setup(saved?: SavedChat) {
  let stream!: AskStream;
  const stop = vi.fn();
  const save = vi.fn();
  const decide = vi.fn();
  const api: any = { ask: vi.fn((_req, s) => ((stream = s), { stop, decide })) };
  const chat = new Chat({ api, save }, saved);
  return { chat, api, save, stop, decide, stream: () => stream };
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
    stream().onAnswer(answer, [{ role: 'user', content: 'q' }], { input: 1, cached: 0, written: 0, output: 1 });
    expect(seen).not.toHaveBeenCalled();
    expect(chat.state.turns[0]).toMatchObject({ question: 'q', selected: 'sel', steps: [model], answer, running: false });
    expect(save.mock.lastCall![0].state).toBe(chat.state);
    chat.ask('next', '', page, []);
    expect(api.ask.mock.lastCall[0].history).toHaveLength(1);
  });

  it('marks a question cut off by a reload, and keeps the model of a started chat', () => {
    const { chat } = setup({ view: 'ask', state: { ...started, model: 'claude-haiku-5-5', history: [], turns: [{ question: 'q', selected: '', steps: [], running: true }] } });
    expect(chat.running).toBe(false);
    expect(chat.state.turns[0].error?.message).toMatch(/reloaded/);
    chat.setDefaultModel('gpt-6-luna');
    expect(chat.state.model).toBe('claude-haiku-5-5');
  });

  it('Stop ends a question that is running, and the next one can be asked', () => {
    const { chat, stop, api } = setup();
    chat.ask('q', '', page, []);
    chat.cancel();
    expect(stop).toHaveBeenCalled();
    expect(chat.running).toBe(false);
    expect(chat.state.turns[0].error?.message).toMatch(/^Stopped/);
    chat.ask('next', '', page, []);
    expect(api.ask).toHaveBeenCalledTimes(2);
  });

  it('passes on a decision once and remembers it', () => {
    const { chat, decide, stream } = setup();
    chat.ask('q', '', page, []);
    stream().onStep({ type: 'approval', step: 1, id: 'c1', name: 'delete_finding', args: {} });
    chat.decide('c1', false);
    expect(decide).toHaveBeenCalledWith('c1', false);
    expect(chat.state.turns[0].steps[0]).toMatchObject({ approved: false });
  });

  it('New chat keeps the old one, which can be opened and continued', () => {
    const { chat, api, save, stop, stream } = setup();
    chat.ask('first', '', page, []);
    stream().onAnswer(answer, [{ role: 'user', content: 'first' }], { input: 1, cached: 0, written: 0, output: 1 });
    const first = chat.state;
    chat.setEffort('high');
    chat.reset();
    expect(chat.state).toMatchObject({ effort: 'medium', turns: [], history: [] });
    chat.reset(); // an empty chat is not kept
    expect(chat.older).toHaveLength(1);
    expect(save.mock.lastCall![0].older).toHaveLength(1);

    chat.ask('second', '', page, []);
    chat.open(first.startedAt); // leaves the second chat mid-answer
    expect(stop).toHaveBeenCalled();
    expect(chat.state.turns[0].question).toBe('first');
    expect(chat.older.map((c) => c.turns[0].error?.message)).toEqual([expect.stringMatching(/left this chat/)]);
    chat.ask('more', '', page, []);
    expect(api.ask.mock.lastCall[0]).toMatchObject({ effort: 'high', history: [{ content: 'first' }] });
  });

  it('switching the model starts a new chat and keeps the old one', () => {
    const { chat } = setup();
    chat.ask('q', '', page, []);
    chat.switchModel('claude-haiku-5-5');
    expect(chat.state).toMatchObject({ model: 'claude-haiku-5-5', turns: [] });
    expect(chat.older[0].model).toBe('gpt-6-luna');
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
  const chat = (question: string): SavedChat => ({ view: 'ask', state: { ...started, model: 'm', history: [], turns: [{ question, selected: '', steps: [], running: false }] } });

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
    await saveChat(1, 'https://x.org/c', { view: 'ask', state: { ...started, model: 'm', history: [], turns: [] } });
    expect(Object.keys(store)).toHaveLength(1);
  });
});
