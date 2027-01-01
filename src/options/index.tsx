// Extension-owned settings for the side panel, onboarding, and Chrome's options entry.

import { render } from 'preact';
import { useState } from 'preact/hooks';
import css from '../ui/styles.css';
import { Account } from '../ui/Account';
import { Mark } from '../ui/icons';
import { PrivacyPolicyLink, Settings } from '../ui/Settings';
import { send } from '../shared/messages';
import type { ThemeChoice } from '../shared/types';

// "Match page" has no page here, so it follows the system setting.
function applyTheme(choice: ThemeChoice) {
  const dark = choice === 'dark' || (choice === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.body.classList.toggle('is-dark', dark);
}
send({ type: 'getSettings' }).then((v) => applyTheme(v.settings.theme ?? 'auto'));

const style = document.createElement('style');
style.textContent =
  css.replace(':host', 'html') +
  `
  html, body { margin: 0; }
  body { background: var(--bg); }
  body { min-height: 100vh; }
  .ed-options { max-width: 640px; margin: 0 auto; padding: 48px 28px; }
  .ed-options .ed-brand { display: flex; margin: 0 0 28px; font-size: 15px; }
  .ed-account { margin-bottom: 36px; }
  .ed-account .ed-settings-actions { flex-wrap: wrap; }
  .ed-key-actions { flex-wrap: wrap; margin-top: 10px; padding-top: 0; border-top: 0; }
  @media (max-width: 480px) {
    .ed-options { padding: 24px 16px; }
    .ed-options .ed-settings-actions { flex-wrap: wrap; }
  }
  `;
document.head.appendChild(style);
document.body.classList.add('ed');

function Options() {
  const [stage, setStage] = useState<'model' | 'research' | 'settings'>(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('welcome') === 'research') return 'research';
    return params.has('welcome') ? 'model' : 'settings';
  });

  const finishWelcome = () => {
    const url = new URL(location.href);
    url.searchParams.delete('welcome');
    history.replaceState(null, '', url);
    setStage('settings');
  };

  const finishModelSetup = () => {
    if (!__FIREBASE_WEB_CONFIG__) {
      finishWelcome();
      return;
    }
    const url = new URL(location.href);
    url.searchParams.set('welcome', 'research');
    history.replaceState(null, '', url);
    setStage('research');
  };

  return (
    <div class="ed-options">
      <div class="ed-brand">
        <Mark /> EasyDigest
        <span class="ed-spacer" />
        <PrivacyPolicyLink />
      </div>
      {stage !== 'model' && <Account onFinish={stage === 'research' ? finishWelcome : undefined} />}
      {stage === 'model' && <Settings key="setup" onConfigured={finishModelSetup} />}
      {stage === 'settings' && (
        <Settings key="settings" onThemePreview={applyTheme} onSaved={(s) => applyTheme(s.theme)} />
      )}
    </div>
  );
}

render(<Options />, document.getElementById('app')!);
