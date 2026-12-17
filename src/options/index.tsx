// Options page: the same Settings component as the overlay, full page.

import { render } from 'preact';
import css from '../ui/styles.css';
import { Mark } from '../ui/icons';
import { Settings } from '../ui/Settings';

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
    <Settings />
  </div>,
  document.getElementById('app')!,
);
