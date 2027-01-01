import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { send } from '../shared/messages';
import { SETUP_CHANNEL, type SetupFrameInit, type SetupMode } from '../shared/setup';
import type { HistoryTab, PageTheme, ThemeChoice } from '../shared/types';

export function SetupFrame({ mode, returnTo, pageTheme, onDone, onCancel, onTheme }: {
  mode: SetupMode;
  returnTo: HistoryTab;
  pageTheme: PageTheme;
  onDone: () => void;
  onCancel: () => void;
  onTheme: (theme: ThemeChoice) => void;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  const feedback = mode === 'feedback';
  const url = chrome.runtime.getURL('setup.html');
  const origin = chrome.runtime.getURL('').replace(/\/$/, '');
  const [state, setState] = useState<'loading' | 'ready' | 'unavailable'>(location.origin === 'null' ? 'unavailable' : 'loading');

  useEffect(() => {
    const timeout = window.setTimeout(() => setState((current) => current === 'loading' ? 'unavailable' : current), 6000);
    return () => window.clearTimeout(timeout);
  }, []);

  useLayoutEffect(() => {
    const receive = (event: MessageEvent) => {
      if (!event.isTrusted || event.source !== frame.current?.contentWindow || event.origin !== origin ||
        event.data?.channel !== SETUP_CHANNEL) return;
      switch (event.data.type) {
        case 'ready': setState('ready'); break;
        case 'unavailable': setState('unavailable'); break;
        case 'done': onDone(); break;
        case 'cancel': onCancel(); break;
        case 'theme': {
          const theme = event.data.theme;
          if (theme === 'auto' || theme === 'light' || theme === 'dark') onTheme(theme);
          break;
        }
      }
    };
    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  }, [onDone, onCancel, onTheme]);

  async function initialize() {
    const target = frame.current?.contentWindow;
    const result = await send({ type: 'setupFrameGrant' }).catch(() => null);
    if (!target || frame.current?.contentWindow !== target) return;
    if (!result?.grant) return setState('unavailable');
    target.postMessage({
      channel: SETUP_CHANNEL, type: 'init', grant: result.grant, mode, returnTo, pageTheme,
    } satisfies SetupFrameInit, origin);
  }

  if (state === 'unavailable') {
    return (
      <div class="ed-content">
        <p>{feedback ? 'Feedback could not open inside this page.' : 'EasyDigest setup could not open inside this page.'}</p>
        <div class="ed-settings-actions">
          {!feedback && <button class="ed-btn is-primary" onClick={() => {
            void send({ type: 'openAccountSettings' }).then((result) => {
              if (result.ok) onCancel();
            }).catch(() => {});
          }}>Open Chrome side panel</button>}
          <button class="ed-btn" onClick={onCancel}>Back</button>
        </div>
      </div>
    );
  }
  return (
    <>
      {state === 'loading' && <div class="ed-content" role="status">{feedback ? 'Opening Feedback…' : 'Opening EasyDigest settings…'}</div>}
      <iframe class="ed-setup-frame" title={feedback ? 'EasyDigest feedback' : 'EasyDigest settings'} data-testid="setup-frame"
        style={{ visibility: state === 'ready' ? 'visible' : 'hidden' }}
        ref={frame} src={url} onLoad={() => void initialize()} onError={() => setState('unavailable')} />
    </>
  );
}
