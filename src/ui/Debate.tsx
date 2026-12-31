// Show a debate inside the panel without giving the active website its contents.

import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { send } from '../shared/messages';

type DebateProps = { id: string | null; theme: 'light' | 'dark'; onShow?: (id: string | null) => void };

/** `onShow`: a link in the screen to another debate, or null for all of them. */
export function Debate(props: DebateProps) {
  return <DebateFrame key={`${props.id ?? 'all'}:${props.theme}`} {...props} />;
}

function DebateFrame({ id, theme, onShow }: DebateProps) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [src, setSrc] = useState('');
  const [height, setHeight] = useState(0);
  const [error, setError] = useState('');

  useLayoutEffect(() => {
    let disposed = false;
    const frameUrl = chrome.runtime.getURL('debate.html');
    send({ type: 'debateFrameGrant' }).then((result) => {
      if (disposed) return;
      if (!result.ok) {
        setError(result.error.message);
        return;
      }
      const fragment = new URLSearchParams({ grant: result.data.grant, id: id ?? '', theme });
      setSrc(`${frameUrl}#${fragment}`);
    }).catch(() => {
      if (!disposed) setError('Couldn’t open the debate. Refresh the page and try again.');
    });
    return () => { disposed = true; };
  }, [id, theme]);

  useLayoutEffect(() => {
    const origin = chrome.runtime.getURL('').replace(/\/$/, '');
    function onMessage(event: MessageEvent) {
      if (event.origin !== origin || event.source !== frame.current?.contentWindow) return;
      const message = event.data?.easydigest;
      if (Number.isFinite(message?.height) && message.height > 0) setHeight(message.height);
      const show = message?.show;
      if (show === null || (typeof show === 'string' && /^D-\d{1,9}$/.test(show))) onShow?.(show);
    }
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [onShow]);

  return (
    <div class="ed-screen" data-testid="debate">
      {error ? (
        <p class="ed-screen-note" role="alert">{error}</p>
      ) : (
        <>
          {!height && <p class="ed-screen-note" role="status">Opening the debate…</p>}
          {src && <iframe
            ref={frame}
            title="EasyDigest Debate"
            data-testid="debate-frame"
            src={src}
            style={{ height: `${Math.min(height, 20_000)}px` }}
          />}
        </>
      )}
    </div>
  );
}
