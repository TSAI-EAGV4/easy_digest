import { useEffect, useState } from 'preact/hooks';
import { send } from '../shared/messages';
import { DEFAULT_SETTINGS, MODELS, type Effort, type LibraryAccess, type Settings as SettingsT, type ThemeChoice } from '../shared/types';

const EFFORTS: Effort[] = ['low', 'medium', 'high'];
const THEMES: Array<{ value: ThemeChoice; label: string }> = [
  { value: 'auto', label: 'Match page' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

const ACCESS: Array<{ value: LibraryAccess; label: string }> = [
  { value: 'full', label: 'Full' },
  { value: 'read', label: 'Read only' },
  { value: 'off', label: 'Off' },
];

const LOST = 'EasyDigest was updated or reloaded. Refresh this page and try again.';

export function Settings(props: {
  onDone?: () => void;
  /** Called when the theme choice changes, before saving, for a live preview. */
  onThemePreview?: (t: ThemeChoice) => void;
  onSaved?: (s: SettingsT) => void;
}) {
  const [settings, setSettings] = useState<SettingsT | null>(null);
  const [hasEnvKey, setHasEnvKey] = useState(false);
  const [status, setStatus] = useState('');

  useEffect(() => {
    send({ type: 'getSettings' }).then((v) => {
      setSettings({ ...DEFAULT_SETTINGS, ...v.settings });
      setHasEnvKey(v.hasEnvKey);
    }, () => setStatus(LOST));
  }, []);

  if (!settings) return <div class="ed-settings">{status || 'Loading…'}</div>;

  const update = (patch: Partial<SettingsT>) => {
    setSettings({ ...settings, ...patch });
    setStatus('');
  };

  const save = async () => {
    const next = { ...settings };
    try {
      await send({ type: 'saveSettings', settings: next });
      setStatus('Saved');
      props.onSaved?.(next);
    } catch {
      setStatus(LOST);
    }
  };

  const clear = async () => {
    try {
      const r = await send({ type: 'clearCache' });
      setStatus(`Cleared ${r.removed} cached digest${r.removed === 1 ? '' : 's'}`);
    } catch {
      setStatus(LOST);
    }
  };

  const clearChats = async () => {
    try {
      const r = await send({ type: 'clearChats' });
      setStatus(`Deleted ${r.removed} past chat${r.removed === 1 ? '' : 's'}. Saved debates stay in your library.`);
    } catch {
      setStatus(LOST);
    }
  };

  return (
    <div class="ed-settings ed-anim" data-testid="settings">
      <h2>Settings</h2>
      <p class="ed-settings-sub">Choose the model that writes your digests. Changes apply to the next digest.</p>

      <div class="ed-field">
        <label for="ed-model">Model</label>
        <select
          id="ed-model"
          class="ed-select"
          data-testid="model-select"
          value={settings.model}
          onChange={(e) => update({ model: (e.target as HTMLSelectElement).value })}
        >
          {MODELS.map((m) => (
            <option key={m.id} value={m.id}>
              {m.label}
              {m.id === DEFAULT_SETTINGS.model ? '  (default)' : ''}
            </option>
          ))}
        </select>
        <p class="ed-field-help">Writes your digests. The Ask tab has its own model switch.</p>
      </div>

      <div class="ed-field">
        <label>Reasoning effort</label>
        <div class="ed-segment" role="group" aria-label="Reasoning effort">
          {EFFORTS.map((e) => (
            <button key={e} aria-pressed={settings.effort === e} data-testid={`effort-${e}`} onClick={() => update({ effort: e })}>
              {e[0].toUpperCase() + e.slice(1)}
            </button>
          ))}
        </div>
        <p class="ed-field-help">Higher effort can improve detail and takes longer. The default is {DEFAULT_SETTINGS.effort}.</p>
        <label class="ed-check">
          <input
            type="checkbox"
            data-testid="fast-first-view"
            checked={settings.fastFirstView}
            onChange={(e) => update({ fastFirstView: (e.target as HTMLInputElement).checked })}
          />
          <span>
            <b>Fast first view</b> — write the default view without reasoning so it starts appearing in about a
            second. The other levels and +2 / +3 still use the effort above.
          </span>
        </label>
        <label class="ed-check">
          <input
            type="checkbox"
            data-testid="priority"
            checked={settings.priority}
            onChange={(e) => update({ priority: (e.target as HTMLInputElement).checked })}
          />
          <span>
            <b>Priority processing</b> — OpenAI models only: replies about 40% faster, but these requests are billed at a higher
            rate. Off by default.
          </span>
        </label>
      </div>

      <div class="ed-field">
        <label>Theme</label>
        <div class="ed-segment" role="group" aria-label="Theme">
          {THEMES.map((t) => (
            <button
              key={t.value}
              aria-pressed={settings.theme === t.value}
              data-testid={`theme-${t.value}`}
              onClick={() => {
                update({ theme: t.value });
                props.onThemePreview?.(t.value);
              }}
            >
              {t.label}
            </button>
          ))}
        </div>
        <p class="ed-field-help">"Match page" picks light or dark from the page you're reading.</p>
      </div>

      <div class="ed-field">
        <label>Library access</label>
        <div class="ed-segment" role="group" aria-label="Library access">
          {ACCESS.map((a) => (
            <button key={a.value} aria-pressed={settings.library === a.value} data-testid={`library-${a.value}`} onClick={() => update({ library: a.value })}>
              {a.label}
            </button>
          ))}
        </div>
        <p class="ed-field-help">
          What the Debate tab may do on the EasyDigest server, which keeps your saved debates. Full asks you before every
          change. With Read only the server refuses changes. Off turns Debate off. Digest and Ask never use the server.
        </p>
      </div>

      <div class="ed-field">
        <label for="ed-key">API key (optional, for the selected model's provider)</label>
        <input
          id="ed-key"
          class="ed-input"
          type="password"
          autocomplete="off"
          data-testid="key-input"
          placeholder={hasEnvKey ? 'Using the key from .env' : 'Paste a key'}
          value={settings.apiKeyOverride}
          onInput={(e) => update({ apiKeyOverride: (e.target as HTMLInputElement).value.trim() })}
        />
        <p class="ed-field-help">
          {hasEnvKey
            ? 'A key from .env is built in. Fill this only to use a different key.'
            : 'No key was built in from .env. Paste your key here.'}{' '}
          Stored only in this browser.
        </p>
      </div>

      <div class="ed-settings-actions">
        <button class="ed-btn is-primary" data-testid="save-settings" onClick={save}>
          Save
        </button>
        {props.onDone && (
          <button class="ed-btn" data-testid="settings-done" onClick={props.onDone}>
            Back
          </button>
        )}
        <button class="ed-btn" style={{ marginLeft: 'auto' }} data-testid="clear-chats" onClick={clearChats}>
          Delete past chats
        </button>
        <button class="ed-btn" onClick={clear}>
          Clear cached digests
        </button>
      </div>
      {status && (
        <p class="ed-saved" role="status" style={{ marginTop: '12px' }}>
          {status}
        </p>
      )}
    </div>
  );
}
