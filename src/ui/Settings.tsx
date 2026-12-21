import { useEffect, useState } from 'preact/hooks';
import { send } from '../shared/messages';
import { DEFAULT_SETTINGS, type Effort, type Settings as SettingsT, type ThemeChoice } from '../shared/types';

const CUSTOM = '__custom__';
const EFFORTS: Effort[] = ['low', 'medium', 'high'];
const THEMES: Array<{ value: ThemeChoice; label: string }> = [
  { value: 'auto', label: 'Match page' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

export function Settings(props: {
  onDone?: () => void;
  /** Called when the theme choice changes, before saving, for a live preview. */
  onThemePreview?: (t: ThemeChoice) => void;
  onSaved?: (s: SettingsT) => void;
}) {
  const [settings, setSettings] = useState<SettingsT | null>(null);
  const [hasEnvKey, setHasEnvKey] = useState(false);
  const [models, setModels] = useState<string[]>([]);
  const [modelsNote, setModelsNote] = useState('Loading models…');
  const [custom, setCustom] = useState(false);
  const [status, setStatus] = useState('');

  useEffect(() => {
    send({ type: 'getSettings' }).then((v) => {
      setSettings({ ...DEFAULT_SETTINGS, ...v.settings });
      setHasEnvKey(v.hasEnvKey);
      loadModels(v.settings.model);
    });
  }, []);

  function loadModels(current: string) {
    setModelsNote('Loading models…');
    send({ type: 'listModels' }).then((r) => {
      if (r.ok) {
        const list = r.data.includes(current) ? r.data : [current, ...r.data];
        setModels(list);
        setModelsNote(`${r.data.length} models available for your key.`);
      } else {
        setModels([current]);
        setModelsNote(`Couldn't load the model list: ${r.error.message}`);
      }
    });
  }

  if (!settings) return <div class="ed-settings">Loading…</div>;

  const update = (patch: Partial<SettingsT>) => {
    setSettings({ ...settings, ...patch });
    setStatus('');
  };

  const save = async () => {
    const next = { ...settings, model: settings.model.trim() || DEFAULT_SETTINGS.model };
    await send({ type: 'saveSettings', settings: next });
    setSettings(next);
    setStatus('Saved');
    props.onSaved?.(next);
    if (!models.includes(next.model)) setModels([next.model, ...models]);
    setCustom(false);
  };

  const clear = async () => {
    const r = await send({ type: 'clearCache' });
    setStatus(`Cleared ${r.removed} cached digest${r.removed === 1 ? '' : 's'}`);
  };

  return (
    <div class="ed-settings ed-anim" data-testid="settings">
      <h2>Settings</h2>
      <p class="ed-settings-sub">Choose the model that writes your digests. Changes apply to the next digest.</p>

      <div class="ed-field">
        <label for="ed-model">Model</label>
        {custom ? (
          <input
            id="ed-model"
            class="ed-input"
            data-testid="model-input"
            value={settings.model}
            placeholder="e.g. gpt-6-luna"
            onInput={(e) => update({ model: (e.target as HTMLInputElement).value })}
          />
        ) : (
          <select
            id="ed-model"
            class="ed-select"
            data-testid="model-select"
            value={settings.model}
            onChange={(e) => {
              const v = (e.target as HTMLSelectElement).value;
              if (v === CUSTOM) setCustom(true);
              else update({ model: v });
            }}
          >
            {models.map((m) => (
              <option key={m} value={m}>
                {m}
                {m === DEFAULT_SETTINGS.model ? '  (default)' : ''}
              </option>
            ))}
            <option value={CUSTOM}>Custom…</option>
          </select>
        )}
        <p class="ed-field-help">{modelsNote}</p>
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
          <button class="ed-btn" onClick={props.onDone}>
            Back to digest
          </button>
        )}
        <button class="ed-btn" style={{ marginLeft: 'auto' }} onClick={clear}>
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
