import { beforeEach, describe, expect, it, vi } from 'vitest';
import { clearChats, deleteAskChat, forgetTab, KEEP, listChats, loadPage, openChat, saveChat, saveView } from '../../src/background/chats';
import type { AskStep } from '../../src/shared/types';
import type { AskStream } from '../../src/ui/api';
import { Chat, type AskState } from '../../src/ui/chat';

const old = (over: Partial<AskState> = {}): AskState => ({ id: 'old', kind: 'ask', usedAt: 1, effort: 'medium', model: 'gpt-6-luna', page: { title: 'T', url: 'https://x.org/a' }, history: [], turns: [{ question: 'q', selected: '', steps: [], running: false }], ...over });
const page: any = { url: 'https://x.org/a', title: 'T', text: 'text', wordCount: 1 };
const answer: any = { title: 'A', sections: [], sources: [], follow_ups: [], from_page: true };
const model: any = { type: 'model', step: 1 };

function setup(saved?: AskState, kept: AskState[] = []) {
  let stream!: AskStream;
  const streams: AskStream[] = [];
  const stop = vi.fn();
  const save = vi.fn();
  const api: any = { ask: vi.fn((_req, s) => ((stream = s), streams.push(s), { stop })) };
  const chat = new Chat(saved?.kind ?? 'ask', { api, save, load: async (id) => kept.find((c) => c.id === id) ?? null }, saved);
  return { chat, api, save, stop, stream: () => stream, streams };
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
    expect(save.mock.lastCall![0]).toBe(chat.state);
    chat.ask('next', '', page, []);
    expect(api.ask.mock.lastCall[0].history).toHaveLength(1);
  });

  it('marks a question cut off by a reload, and keeps the model of a started chat', () => {
    const { chat } = setup(old({ model: 'claude-haiku-5-5', turns: [{ question: 'q', selected: '', steps: [], running: true }] }));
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

  it('stores the extension-created debate with its answer and keeps it for follow-ups', () => {
    const { chat, api, save, stream } = setup(old({ kind: 'debate', turns: [] }));
    const debate = { id: 'D-1', question: 'Q?', page_title: 'T', page_url: page.url };
    const usage = { input: 1, cached: 0, written: 0, output: 1 };
    chat.ask('Debate this question: "Q?" Find 3 other sources.', '', page, [], debate.question);
    stream().onAnswer(answer, [], usage, debate);
    expect(save.mock.lastCall).toMatchObject([{ debate, turns: [{ createdDebate: debate, answer, running: false }] }, true]);

    chat.ask('What about the second source?', '', page, []);
    expect(api.ask.mock.lastCall[0]).toMatchObject({ debate });
    expect(api.ask.mock.lastCall[0].newDebateQuestion).toBeUndefined();
    stream().onAnswer(answer, [], usage);
    expect(chat.state.debate).toEqual(debate);
    expect(chat.state.turns[1].createdDebate).toBeUndefined();
  });

  it('New chat starts empty; a past one can be opened and continued', async () => {
    const first = old({ id: 'first', effort: 'high', history: [{ role: 'user', content: 'first' }] });
    const { chat, api, stop } = setup(undefined, [first]);
    chat.ask('second', '', page, []);
    expect(await chat.open('gone')).toBe(false);
    expect(await chat.open('first')).toBe(true); // leaves the second chat mid-answer
    expect(stop).not.toHaveBeenCalled();
    chat.ask('more', '', page, []);
    expect(api.ask.mock.lastCall[0]).toMatchObject({ effort: 'high', history: [{ content: 'first' }] });
    chat.cancel();
    chat.reset();
    expect(chat.state).toMatchObject({ effort: 'medium', turns: [], history: [] });
    expect(chat.state.id).not.toBe('first');
  });

  it('a question goes on while other chats are open, and can be gone back to', async () => {
    const { chat, save, streams } = setup(undefined, [old({ id: 'first' })]);
    chat.ask('one', '', page, []);
    const one = chat.state.id;
    await chat.open('first');
    const seen = vi.fn();
    chat.subscribe(seen);
    streams[0].onStep(model);
    expect(seen).toHaveBeenCalled(); // the panel can display background progress
    expect(chat.state).toMatchObject({ id: 'first', turns: [{ question: 'q', steps: [] }] });
    expect(chat.others.map((c) => [c.id, c.turns[0].steps.length])).toEqual([[one, 1]]);
    // Two at once: each reply goes to its own chat.
    chat.reset();
    chat.ask('two', '', page, []);
    const two = chat.state.id;
    expect(await chat.open(one)).toBe(true);
    streams[1].onAnswer({ ...answer, title: 'Two' }, [], { input: 1, cached: 0, written: 0, output: 1 });
    expect(save.mock.lastCall).toMatchObject([{ id: two, turns: [{ running: false }] }, false]); // kept, but not on screen
    streams[0].onAnswer({ ...answer, title: 'One' }, [], { input: 1, cached: 0, written: 0, output: 1 });
    expect(chat.state.turns[0]).toMatchObject({ answer: { title: 'One' }, running: false });
    expect(save.mock.lastCall).toMatchObject([{ id: one }, true]);
    await chat.open(two);
    expect(chat.state.turns[0].answer?.title).toBe('Two');
    expect(chat.others).toEqual([]); // the first was finished when it was left
  });

  it('discards an active or background chat without writing it back or processing late replies', async () => {
    const active = old({ id: 'active' });
    const { chat, api, save, stop, stream } = setup(undefined, [active]);
    chat.ask('background', '', page, []);
    const background = chat.state.id;
    expect(await chat.open(active.id)).toBe(true);
    expect(api.ask).toHaveBeenCalledTimes(1);
    save.mockClear();

    chat.discard(background);
    expect(stop).toHaveBeenCalledOnce();
    stream().onStep(model);
    stream().onAnswer(answer, [], { input: 1, cached: 0, written: 0, output: 1 });
    expect(chat.others).toEqual([]);
    expect(await chat.open(background)).toBe(false);

    chat.discard(active.id);
    expect(chat.empty).toBe(true);
    expect(await chat.open(active.id)).toBe(false);
    expect(save).not.toHaveBeenCalled();
  });

  it('switching the model starts a new chat, on the same debate', () => {
    const debate = { id: 'D-1', question: 'Q?', page_title: 'T', page_url: 'https://x.org/a' };
    const { chat } = setup(old({ kind: 'debate', debate }));
    chat.switchModel('claude-haiku-5-5');
    expect(chat.state).toMatchObject({ model: 'claude-haiku-5-5', turns: [], debate });
    expect(chat.empty).toBe(false);
    chat.reset();
    expect(chat.empty).toBe(true);
  });

  it('preserves older debate transcripts with their original tool steps', async () => {
    const debate = { id: 'D-1', question: 'Q?', page_title: 'T', page_url: page.url };
    const args = { debate_id: debate.id };
    const steps: AskStep[] = [
      { type: 'tool', step: 1, id: 'saved', name: 'save_debate', args: {}, result: { ok: true, data: { saved: debate } }, ms: 1, via: 'extension' },
      { type: 'tool', step: 1, id: 'shown', name: 'show_debate', args, result: { ok: true, data: {} }, ms: 1, via: 'extension' },
    ];
    const archived = old({ kind: 'debate', debate, turns: [{ question: debate.question, selected: '', running: false, steps, answer }] });
    const { chat } = setup(old({ id: 'new', kind: 'debate', turns: [] }), [archived]);
    expect(await chat.open(archived.id)).toBe(true);
    expect(chat.state).toEqual(archived);
  });
});

describe('chats of all pages', () => {
  const areas = { session: {} as Record<string, any>, local: {} as Record<string, any> };
  beforeEach(() => {
    const area = (name: 'session' | 'local') => {
      areas[name] = {};
      return {
        get: async (k: string | null) => (k === null ? { ...areas[name] } : { [k]: areas[name][k] }),
        set: async (v: object) => void Object.assign(areas[name], v),
        remove: async (k: string | string[]) => [k].flat().forEach((x) => delete areas[name][x]),
      };
    };
    (globalThis as any).chrome = { storage: { session: area('session'), local: area('local') } };
  });

  it('a page shows its own chat again; the list has the chats of every page and tab, also after the tab closes', async () => {
    await saveView(1, 'https://x.org/a#top', 'debate');
    await saveChat(1, 'https://x.org/a', old({ id: 'one', usedAt: 1 }));
    await saveChat(1, 'https://x.org/a', old({ id: 'deb', kind: 'debate', usedAt: 2 }));
    await saveChat(12, 'https://x.org/b', old({ id: 'twelve', usedAt: 3, page: { title: 'B', url: 'https://x.org/b' } }));
    expect(await loadPage(1, 'https://x.org/a#top')).toMatchObject({ view: 'debate', ask: { id: 'one' }, debate: { id: 'deb' } });
    expect(await loadPage(1, 'https://x.org/b')).toEqual({ view: 'digest', ask: null, debate: null });
    await forgetTab(1);
    expect(await loadPage(1, 'https://x.org/a')).toMatchObject({ ask: null });
    expect(await loadPage(12, 'https://x.org/b')).toMatchObject({ ask: { id: 'twelve' } });
    expect((await listChats('ask')).map((c) => [c.id, c.page.title])).toEqual([['twelve', 'B'], ['one', 'T']]);
    expect((await openChat('one'))?.turns[0].question).toBe('q');
  });

  it('a chat that ends in the background is listed, but the page keeps showing the other one', async () => {
    await saveChat(1, 'https://x.org/a', old({ id: 'front' }));
    await saveChat(1, 'https://x.org/a', old({ id: 'back' }), false);
    expect(await loadPage(1, 'https://x.org/a')).toMatchObject({ ask: { id: 'front' } });
    expect((await listChats('ask')).map((c) => c.id).sort()).toEqual(['back', 'front']);
  });

  it('deletes just the named Ask chat from one account, ignoring late saves from other tabs', async () => {
    const url = 'https://x.org/a';
    const target = old({ id: 'target' });
    await saveChat(1, url, target, true, 'first');
    await saveChat(2, url, old({ id: 'other' }), true, 'first');
    await saveChat(1, url, old({ id: 'debate', kind: 'debate' }), true, 'first');
    await saveChat(3, url, target, true, 'second');

    const removing = deleteAskChat('target', 'first');
    const lateSave = saveChat(1, url, target, true, 'first');
    expect(await removing).toBe(true);
    await lateSave;

    expect(await deleteAskChat('target', 'first')).toBe(false);
    expect(await deleteAskChat('debate', 'first')).toBe(false);
    expect(await openChat('target', 'first')).toBeNull();
    expect(await loadPage(1, url, 'first')).toMatchObject({ ask: null, debate: { id: 'debate' } });
    expect((await listChats('ask', 'first')).map((chat) => chat.id)).toEqual(['other']);
    expect(await openChat('target', 'second')).toMatchObject({ id: 'target' });
  });

  it('a new, empty chat is not listed; two saves at once lose nothing', async () => {
    await saveChat(1, 'https://x.org/a', old({ id: 'one' }));
    await saveChat(1, 'https://x.org/a', old({ id: 'new', turns: [] }));
    expect(await loadPage(1, 'https://x.org/a')).toMatchObject({ ask: null });
    await Promise.all(['two', 'three', 'four'].map((id) => saveChat(2, 'https://x.org/a', old({ id }))));
    expect(await listChats('ask')).toHaveLength(4);
  });

  it('keeps the most recent chats of each kind, and deletes them all on request', async () => {
    await saveChat(1, 'https://x.org/a', old({ id: 'a1', usedAt: 0 }));
    for (let i = 1; i <= KEEP.debate + 2; i++) await saveChat(1, 'https://x.org/a', old({ id: `d${i}`, kind: 'debate', usedAt: i }));
    const kept = await listChats('debate');
    expect(kept).toHaveLength(KEEP.debate);
    expect(kept[0].id).toBe(`d${KEEP.debate + 2}`);
    expect(await openChat('d1')).toBeNull();
    expect(await listChats('ask')).toHaveLength(1);
    expect(await clearChats()).toBe(KEEP.debate + 1);
    expect(areas.local).toEqual({});
  });
});
