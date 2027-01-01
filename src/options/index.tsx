// Extension-owned settings for the side panel, onboarding, and Chrome's options entry.

import { render } from 'preact';
import { useState } from 'preact/hooks';
import css from '../ui/styles.css';
import { Account } from '../ui/Account';
import { useAnalyticsConsent } from '../ui/AnalyticsConsent';
import { Mark } from '../ui/icons';
import { PrivacyPolicyLink, Settings } from '../ui/Settings';
import { send, type ContentMessage } from '../shared/messages';
import { resolveTheme, type PageTheme, type ThemeChoice } from '../shared/types';

const systemDark = matchMedia('(prefers-color-scheme: dark)');
const sidePanelPath = chrome.runtime.getManifest().side_panel?.default_path;
const isSidePanel = location.pathname === `/${sidePanelPath}`;
let themeChoice: ThemeChoice = 'auto';
let pageTheme: PageTheme | null = null;
let themeRequest = 0;

function applyTheme(choice = themeChoice) {
  themeChoice = choice;
  const automatic = pageTheme ?? (systemDark.matches ? 'dark' : 'light');
  document.body.classList.toggle('is-dark', resolveTheme(choice, automatic) === 'dark');
}

async function refreshPageTheme() {
  const request = ++themeRequest;
  const theme = await sendToActivePage({ type: 'getPageTheme' }).catch(() => null);
  if (request !== themeRequest) return;
  pageTheme = theme === 'light' || theme === 'dark' ? theme : null;
  applyTheme();
}

async function sendToActivePage(message: ContentMessage): Promise<unknown> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const tabId = tab?.id ?? (await chrome.tabs.query({ active: true, lastFocusedWindow: true }))[0]?.id;
  if (tabId == null) return null;
  return chrome.tabs.sendMessage(tabId, message, { frameId: 0 });
}

void send({ type: 'getSettings' }).then((view) => applyTheme(view.settings.theme)).catch(() => applyTheme());
if (isSidePanel) {
  document.body.classList.add('is-side-panel');
  void refreshPageTheme();
  chrome.tabs.onActivated.addListener(() => void refreshPageTheme());
  window.addEventListener('focus', () => void refreshPageTheme());
}
systemDark.addEventListener('change', () => applyTheme());

const style = document.createElement('style');
style.textContent =
  css.replace(':host', 'html') +
  `
  html, body { margin: 0; }
  body { background: var(--bg); }
  body { min-height: 100vh; }
  .ed-options { max-width: 640px; margin: 0 auto; padding: 48px 28px; }
  .ed-options .ed-brand { display: flex; justify-content: space-between; margin: 0 0 28px; font-size: 15px; }
  .ed-options-wordmark { display: inline-flex; align-items: center; gap: 8px; }
  .ed-account { margin-bottom: 36px; }
  .ed-account .ed-settings-actions { flex-wrap: wrap; }
  .ed-key-actions { flex-wrap: wrap; margin-top: 10px; padding-top: 0; border-top: 0; }
  .is-side-panel .ed-options { padding: 22px 16px 30px; }
  .is-side-panel .ed-options .ed-brand {
    justify-content: flex-end;
    margin-bottom: 20px;
    padding-bottom: 14px;
    border-bottom: 1px solid var(--line);
  }
  .is-side-panel .ed-options-wordmark { display: none; }
  .is-side-panel .ed-account { margin-bottom: 24px; }
  .is-side-panel .ed-account + .ed-settings {
    padding-top: 22px;
    border-top: 1px solid var(--line);
  }
  @media (max-width: 480px) {
    .ed-options { padding: 24px 16px; }
    .ed-options .ed-settings-actions { flex-wrap: wrap; }
  }
  `;
document.head.appendChild(style);
document.body.classList.add('ed');

function Options() {
  const analytics = useAnalyticsConsent();
  const [stage, setStage] = useState<'model' | 'sign-in' | 'research' | 'settings'>(() => {
    const welcome = new URLSearchParams(location.search).get('welcome');
    if (welcome === 'research' || welcome === 'sign-in') return welcome;
    return welcome === null ? 'settings' : 'model';
  });

  const showStage = (next: typeof stage) => {
    const url = new URL(location.href);
    if (next === 'settings') url.searchParams.delete('welcome');
    else url.searchParams.set('welcome', next === 'model' ? '' : next);
    history.replaceState(null, '', url);
    setStage(next);
  };
  const finishWelcome = () => showStage('settings');

  return (
    <div class="ed-options">
      <div class="ed-brand">
        <span class="ed-options-wordmark"><Mark /> EasyDigest</span>
        <PrivacyPolicyLink />
      </div>
      {analytics.prompt ?? <>
        {stage !== 'model' && (
          <Account
            onSignedIn={() => void analytics.offer(() => {}, true)}
            onFinish={stage === 'research' ? finishWelcome : undefined}
            onReviewerEnabled={stage !== 'settings' ? finishWelcome : undefined}
            onBack={stage === 'sign-in' ? () => showStage('model') : undefined}
          />
        )}
        {(stage === 'model' || stage === 'sign-in') && (
          <div hidden={stage === 'sign-in'}>
            <Settings
              key="setup"
              onSaved={(_, savedKey) => savedKey ? analytics.offer(() => {}) : undefined}
              onConfigured={() => showStage(__FIREBASE_WEB_CONFIG__ ? 'research' : 'settings')}
              onSignIn={__HOSTED_MCP_URL__ ? () => showStage('sign-in') : undefined}
            />
          </div>
        )}
        {stage === 'settings' && (
          <Settings key="settings" onThemePreview={applyTheme} onSaved={(s, savedKey) => {
            applyTheme(s.theme);
            const notifyReader = () => {
              if (isSidePanel) void sendToActivePage({ type: 'modelSettingsSaved' }).catch(() => {});
            };
            return savedKey ? analytics.offer(notifyReader) : notifyReader();
          }} />
        )}
      </>}
    </div>
  );
}

render(<Options />, document.getElementById('app')!);
