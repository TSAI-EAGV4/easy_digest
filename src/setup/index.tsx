import { render } from 'preact';
import { send } from '../shared/messages';
import { SETUP_CHANNEL, type SetupFrameInit } from '../shared/setup';
import { resolveTheme, type PageTheme, type ThemeChoice } from '../shared/types';
import { Account } from '../ui/Account';
import { useAnalyticsConsent } from '../ui/AnalyticsConsent';
import { Feedback } from '../ui/Feedback';
import { PrivacyPolicyLink, Settings } from '../ui/Settings';
import css from '../ui/styles.css';

const LABELS = { digest: 'Digest', ask: 'Ask', debate: 'Debate' };
const root = document.getElementById('app')!;
const parentOrigin = location.ancestorOrigins[0];

function isInit(message: unknown): message is SetupFrameInit {
  if (!message || typeof message !== 'object') return false;
  const value = message as Partial<SetupFrameInit>;
  return value.channel === SETUP_CHANNEL && value.type === 'init' &&
    typeof value.grant === 'string' && value.grant.length > 0 && value.grant.length <= 128 &&
    (value.mode === 'model' || value.mode === 'sign-in' || value.mode === 'settings' || value.mode === 'feedback') &&
    (value.returnTo === 'digest' || value.returnTo === 'ask' || value.returnTo === 'debate') &&
    (value.pageTheme === 'light' || value.pageTheme === 'dark');
}

function notifyParent(type: 'ready' | 'done' | 'cancel' | 'unavailable' | 'theme', theme?: ThemeChoice) {
  window.parent.postMessage({ channel: SETUP_CHANNEL, type, ...(theme ? { theme } : {}) }, parentOrigin);
}

function setTheme(choice: ThemeChoice, pageTheme: PageTheme) {
  document.body.classList.toggle('is-dark', resolveTheme(choice, pageTheme) === 'dark');
}

function Setup({ mode, returnTo, pageTheme }: SetupFrameInit) {
  const label = LABELS[returnTo];
  const done = () => notifyParent('done');
  const model = mode === 'model';
  const analytics = useAnalyticsConsent();
  return (
    <div class="ed-setup">
      <div class="ed-setup-tools">
        <PrivacyPolicyLink />
      </div>
      {mode === 'feedback' ? <Feedback /> : analytics.prompt ?? (mode === 'sign-in' ? (
        <Account signInFor={label} onSignedIn={() => void analytics.offer(done, true)} />
      ) : (
        <>
          {!model && <Account onSignedIn={() => void analytics.offer(() => {}, true)} />}
          <Settings
            embedded
            requireKey={model}
            onThemePreview={(choice) => {
              setTheme(choice, pageTheme);
              notifyParent('theme', choice);
            }}
            onKeySaved={() => analytics.offer(model ? done : () => {})}
          />
        </>
      ))}
    </div>
  );
}

const style = document.createElement('style');
style.textContent = css.replace(':host', 'html') + `
  html, body { margin: 0; min-height: 100%; }
  body { background: var(--bg); }
  .ed-setup { max-width: 570px; margin: 0 auto; padding: 18px 22px 28px; }
  .ed-setup-tools { display: flex; align-items: center; gap: 10px; margin-bottom: 14px; }
  .ed-setup-tools .ed-link-btn { margin-left: auto; }
  .ed-setup .ed-account + .ed-settings { margin-top: 24px; padding-top: 20px; border-top: 1px solid var(--line); }
  .ed-setup .ed-settings-actions { flex-wrap: wrap; }
  .ed-setup .ed-key-actions { margin-top: 10px; padding-top: 0; border-top: 0; }
  @media (max-width: 380px) { .ed-setup { padding-inline: 14px; } }
`;
document.head.appendChild(style);
document.body.classList.add('ed');

if (window.parent === window || !parentOrigin || parentOrigin === 'null') {
  render(<p class="ed-setup">Open setup from the EasyDigest panel.</p>, root);
} else {
  let claiming = false;
  async function initialize(event: MessageEvent<unknown>) {
    if (claiming || !event.isTrusted || event.source !== window.parent || event.origin !== parentOrigin || !isInit(event.data)) return;
    const request = event.data;
    claiming = true;
    const claim = await send({ type: 'setupFrameClaim', grant: request.grant }).catch(() => null);
    if (!claim?.allowed) {
      claiming = false;
      return;
    }
    window.removeEventListener('message', initialize);
    const settings = await send({ type: 'getSettings' }).catch(() => null);
    setTheme(settings?.settings?.theme ?? 'auto', request.pageTheme);
    render(<Setup {...request} />, root);
    window.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') notifyParent('cancel');
    });
    notifyParent('ready');
  }
  window.addEventListener('message', initialize);
}
