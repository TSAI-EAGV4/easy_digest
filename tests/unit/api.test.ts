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

it('a question asked after the extension was reloaded ends with a reason, not stuck', () => {
  const gone = () => {
    throw new Error('Extension context invalidated.');
  };
  vi.stubGlobal('chrome', { runtime: { connect: gone, sendMessage: gone } });
  const chat = new Chat({ api: backgroundApi, save: (c) => void send({ type: 'saveChat', url: 'u', chat: c }).catch(() => {}) });
  chat.ask('meaning?', 'text', {} as any, []);
  expect(chat.running).toBe(false);
  expect(chat.state.turns[0].error?.message).toMatch(/Refresh this page/);
});
