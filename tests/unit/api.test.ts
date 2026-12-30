import { afterEach, expect, it, vi } from 'vitest';
import { backgroundApi } from '../../src/ui/api';
import { Chat } from '../../src/ui/chat';
import { send } from '../../src/shared/messages';

afterEach(() => vi.unstubAllGlobals());

it('a message from an older worker ends the question with a reason, not silently', () => {
  let receive = (_m: unknown) => {};
  const port = {
    onMessage: { addListener: (fn: typeof receive) => (receive = fn) },
    onDisconnect: { addListener: () => {} },
    postMessage: () => {},
    disconnect: () => {},
  };
  vi.stubGlobal('chrome', { runtime: { connect: () => port } });
  const onError = vi.fn();
  backgroundApi.ask({} as any, { onStep: () => {}, onAnswer: () => {}, onError });
  receive({ type: 'highlight', id: 1, quote: 'q' });
  expect(onError).toHaveBeenCalledOnce();
  expect(onError.mock.calls[0][0].message).toContain('chrome://extensions');
});

const newChat = () => new Chat('ask', { api: backgroundApi, save: (chat, shown) => void send({ type: 'saveChat', url: 'u', chat, shown }).catch(() => {}), load: async () => null });
const invalidated = () => {
  throw new Error('Extension context invalidated.');
};

// What Chrome leaves in a panel that was open while the extension was reloaded: either of these.
it.each([
  ['calls throw', { runtime: { connect: invalidated, sendMessage: invalidated } }],
  ['chrome.runtime is gone', {}],
])('a question asked after the extension was reloaded ends with a reason, not stuck (%s)', (_name, chrome) => {
  vi.stubGlobal('chrome', chrome);
  const chat = newChat();
  chat.ask('meaning?', 'text', {} as any, []);
  expect(chat.running).toBe(false);
  expect(chat.state.turns[0].error?.message).toMatch(/Refresh this page/);
});

it('a question that is running when the extension is reloaded ends with a reason too', () => {
  let disconnect = () => {};
  const port = { onMessage: { addListener: () => {} }, onDisconnect: { addListener: (fn: () => void) => (disconnect = fn) }, postMessage: () => {}, disconnect: () => {} };
  vi.stubGlobal('chrome', { runtime: { id: 'x', connect: () => port, sendMessage: async () => {} } });
  const chat = newChat();
  chat.ask('meaning?', 'text', {} as any, []);
  expect(chat.running).toBe(true);
  vi.stubGlobal('chrome', {});
  disconnect();
  expect(chat.running).toBe(false);
  expect(chat.state.turns[0].error?.message).toMatch(/Refresh this page/);
});
