// Options page: the same Settings component as the overlay, full page.

import { render } from 'preact';
import css from '../ui/styles.css';
import { Mark } from '../ui/icons';
import { Settings } from '../ui/Settings';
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
  .ed-options .ed-brand { margin-bottom: 28px; font-size: 15px; }
  `;
document.head.appendChild(style);
document.body.classList.add('ed');

render(
  <div class="ed-options">
    <div class="ed-brand">
      <Mark /> EasyDigest
    </div>
    <Settings onThemePreview={applyTheme} onSaved={(s) => applyTheme(s.theme)} />
  </div>,
  document.getElementById('app')!,
);
