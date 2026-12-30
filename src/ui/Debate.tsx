// The debate inside an answer. The server draws it with Prefab; the panel shows that screen in a
// sandboxed extension page (public/debate.html), so it works on every site and can't touch the page.

import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { send } from '../shared/messages';

export function Debate({ id, theme }: { id: string | null; theme: 'light' | 'dark' }) {
  const frame = useRef<HTMLIFrameElement>(null);
  /** The debate on screen; links in the screen change it. */
  const [shown, setShown] = useState(id);
  const [height, setHeight] = useState(0);
  const [error, setError] = useState('');

  // Before the frame can load, so its first message is never missed.
  useLayoutEffect(() => {
    let gone = false;
    setHeight(0);
    setError('');
    const screen = send({ type: 'debateScreen', id: shown, theme }).catch(() => null);
    const failed = (message: string) => !gone && setError(message);
    screen.then((r) => !r?.ok && failed(r?.error.message ?? 'EasyDigest was updated or reloaded. Refresh this page and try again.'));
    async function onMessage(e: MessageEvent) {
      const target = frame.current?.contentWindow;
      if (!target || e.source !== target) return;
      const m = e.data?.easydigest;
      if (m?.ready) {
        const r = await screen;
        if (r?.ok && !gone) target.postMessage({ html: r.data }, '*');
      }
      // Hidden (another tab is open), it has no size: keep the last one.
      if (m?.height > 0 && frame.current!.offsetWidth) setHeight(Math.min(m.height, 20_000));
      if (m && 'show' in m) setShown(typeof m.show === 'string' ? m.show : null);
    }
    window.addEventListener('message', onMessage);
    return () => {
      gone = true;
      window.removeEventListener('message', onMessage);
    };
  }, [shown, theme]);

  return (
    <div class="ed-screen" data-testid="debate">
      {shown !== id && (
        <button class="ed-btn is-small" data-testid="debate-back" onClick={() => setShown(id)}>
          Back
        </button>
      )}
      {error ? (
        <p class="ed-screen-note" role="alert">{error}</p>
      ) : (
        <>
          {!height && <p class="ed-screen-note">Opening the debate…</p>}
          <iframe
            key={`${shown} ${theme}`}
            ref={frame}
            title="Debate"
            scrolling="no"
            data-testid="debate-frame"
            src={chrome.runtime.getURL('debate.html')}
            style={{ height: `${height}px` }}
          />
        </>
      )}
    </div>
  );
}
