import { afterEach, expect, it, vi } from 'vitest';
import { backgroundApi } from '../../src/ui/api';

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
