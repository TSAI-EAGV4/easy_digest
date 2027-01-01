import { useEffect, useRef, useState } from 'preact/hooks';
import { send, type ResponseMap } from '../shared/messages';
import { DEFAULT_SETTINGS, isClaude, MODELS, type Effort, type Settings as SettingsT, type ThemeChoice } from '../shared/types';

const EFFORTS: Effort[] = ['low', 'medium', 'high'];
const THEMES: Array<{ value: ThemeChoice; label: string }> = [
  { value: 'auto', label: 'Match page' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

const LOST = 'EasyDigest was updated or reloaded. Refresh this page and try again.';
type KeyResponse = ResponseMap['modelKeyStatus'];
type KeyStatus = Extract<KeyResponse, { ok: true }>['data'];

export function PrivacyPolicyLink() {
  return (
    <a
      class="ed-link-btn"
      href="https://arjuntheprogrammer.github.io/easy_digest/privacy.html"
      target="_blank"
      rel="noopener noreferrer"
    >
      Privacy policy
    </a>
  );
}

export function Settings(props: {
  onDone?: () => void;
  onConfigured?: () => void;
  onSignIn?: () => void;
  /** Called when the theme choice changes, before saving, for a live preview. */
  onThemePreview?: (t: ThemeChoice) => void;
  onSaved?: (s: SettingsT) => void;
}) {
  const [settings, setSettings] = useState<SettingsT | null>(null);
  const [environmentModel, setEnvironmentModel] = useState<string | null>(null);
  const [storedKeys, setStoredKeys] = useState<KeyStatus>({ openai: false, anthropic: false });
  const [key, setKey] = useState('');
  const [busy, setBusy] = useState(false);
  const running = useRef(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [keyAction, setKeyAction] = useState(false);
  const extensionPage = !props.onDone;
  const onboarding = !!props.onConfigured;

  useEffect(() => {
    const credentials = extensionPage ? send({ type: 'modelKeyStatus' }) : Promise.resolve(null);
    Promise.all([send({ type: 'getSettings' }), credentials]).then(([view, keys]) => {
      setSettings({ ...DEFAULT_SETTINGS, ...view.settings });
      setEnvironmentModel(view.hasEnvKey ? view.settings.model : null);
      if (keys?.ok) setStoredKeys(keys.data);
      else if (keys) setError(keys.error.message);
    }).catch(() => setError(LOST));
  }, []);

  if (!settings) return <div class="ed-settings" role={error ? 'alert' : 'status'}>{error || 'Loading…'}</div>;

  const anthropic = isClaude(settings.model);
  const provider = anthropic ? 'Anthropic' : 'OpenAI';
  const hasKey = storedKeys[anthropic ? 'anthropic' : 'openai'];
  const hasEnvKey = environmentModel !== null && isClaude(environmentModel) === anthropic;

  const update = (patch: Partial<SettingsT>) => {
    setSettings({ ...settings, ...patch });
    setStatus('');
    setError('');
  };

  const run = async (action: () => Promise<void>, forKey = false) => {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setKeyAction(forKey);
    setStatus('');
    setError('');
    try {
      await action();
    } catch {
      setError(LOST);
    } finally {
      running.current = false;
      setBusy(false);
    }
  };

  const acceptKeyResponse = (response: KeyResponse) => {
    if (!response.ok) {
      setError(response.error.message);
      return false;
    }
    setStoredKeys(response.data);
    return true;
  };

  const save = (forKey = false) => run(async () => {
    if (extensionPage && key.trim()) {
      if (!acceptKeyResponse(await send({ type: 'modelKeySave', model: settings.model, key: key.trim() }))) return;
      setKey('');
    }
    const next = onboarding ? { ...settings, askModel: settings.model } : settings;
    const result = await send({ type: 'saveSettings', settings: next });
    if (result.ok !== true) throw new Error('Settings could not be saved');
    setStatus(forKey ? `${provider} API key saved.` : 'Saved');
    props.onSaved?.(next);
    props.onConfigured?.();
  }, forKey || onboarding);

  const testKey = () => run(async () => {
    const typedKey = key.trim();
    const result = await send({ type: 'modelKeyTest', model: settings.model, ...(typedKey ? { key: typedKey } : {}) });
    if (acceptKeyResponse(result)) setStatus(`${provider} API key works with this model.`);
  }, true);

  const removeKey = () => run(async () => {
    if (acceptKeyResponse(await send({ type: 'modelKeyRemove', model: settings.model }))) {
      setKey('');
      setStatus(`${provider} API key removed.`);
    }
  }, true);

  const openAccountSettings = () => run(async () => {
    const result = await send({ type: 'openAccountSettings' });
    if (result.ok !== true) throw new Error('Extension settings could not be opened');
  });

  const clear = () => run(async () => {
    const r = await send({ type: 'clearCache' });
    if (r.ok !== true) throw new Error('Cached digests could not be cleared');
    setStatus(`Cleared ${r.removed} cached digest${r.removed === 1 ? '' : 's'}`);
  });

  const clearChats = () => run(async () => {
    const r = await send({ type: 'clearChats' });
    if (r.ok !== true) throw new Error('Past chats could not be cleared');
    setStatus(`Deleted ${r.removed} past chat${r.removed === 1 ? '' : 's'}. Saved debates stay in your library.`);
  });

  const feedback = (
    <>
      {status && <p class="ed-saved" role="status">{status}</p>}
      {error && <p class="ed-field-help" role="alert">{error}</p>}
    </>
  );

  return (
    <div class="ed-settings ed-anim" data-testid="settings">
      <h2>{onboarding ? 'Set up your model' : 'Settings'}</h2>
      {!extensionPage && <p class="ed-field"><PrivacyPolicyLink /></p>}
      {onboarding && (
        <p class="ed-settings-sub">
          Choose a model and save its API key. Digest works without an account. Sign in to EasyDigest to use Ask and Debate.
          Your chosen model provider receives page content and questions and bills you for API usage.
        </p>
      )}

      {extensionPage ? <>
        <div class="ed-field">
          <label for="ed-model">Model</label>
          <select
            id="ed-model"
            class="ed-select"
            data-testid="model-select"
            value={settings.model}
            disabled={busy}
            onChange={(e) => {
              setKey('');
              update({ model: e.currentTarget.value });
            }}
          >
            {MODELS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
                {m.id === DEFAULT_SETTINGS.model ? '  (default)' : ''}
              </option>
            ))}
          </select>
          {!onboarding && <p class="ed-field-help">Writes your digests. The Ask tab has its own model switch.</p>}
        </div>

        <div class="ed-field">
          <label for="ed-key">{provider} API key</label>
          <input
            id="ed-key"
            class="ed-input"
            type="password"
            autocomplete="off"
            data-testid="key-input"
            placeholder={hasKey ? 'Key saved on this device' : hasEnvKey ? 'Using the key from .env' : 'Paste an API key'}
            value={key}
            disabled={busy}
            onInput={(event) => {
              setKey(event.currentTarget.value);
              setStatus('');
              setError('');
            }}
          />
          <p class="ed-field-help">Your key stays with this Chrome profile and is sent directly to {provider} with model requests. Testing may count toward your usage.</p>
          <div class="ed-settings-actions ed-key-actions">
            <button class="ed-btn" data-testid="test-model-key" disabled={busy || (!key.trim() && !hasKey && !hasEnvKey)} onClick={testKey}>
              Test key
            </button>
            {!onboarding && (
              <button class="ed-btn" disabled={busy || !key.trim()} onClick={() => save(true)}>
                Save key
              </button>
            )}
            {hasKey && <button class="ed-btn" data-testid="remove-model-key" disabled={busy} onClick={removeKey}>Remove saved key</button>}
          </div>
          {keyAction && busy && <p class="ed-field-help" role="status">Working…</p>}
          {keyAction && feedback}
        </div>
      </> : <div class="ed-field">
        <button class="ed-btn" data-testid="open-extension-settings" disabled={busy} onClick={openAccountSettings}>Open account and model settings</button>
      </div>}

      {!onboarding && <>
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
              second. The other levels still use the effort above.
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

      </>}

      <div class="ed-settings-actions">
        <button
          class="ed-btn is-primary"
          data-testid="save-settings"
          disabled={busy || (onboarding && !key.trim() && !hasKey && !hasEnvKey)}
          onClick={() => save()}
        >
          {onboarding ? 'Save and continue' : 'Save'}
        </button>
        {props.onSignIn && <button class="ed-btn" disabled={busy} onClick={props.onSignIn}>Sign in</button>}
        {props.onDone && (
          <button class="ed-btn" data-testid="settings-done" onClick={props.onDone}>
            Back
          </button>
        )}
        {!onboarding && <>
          <button class="ed-btn" style={{ marginLeft: 'auto' }} data-testid="clear-chats" onClick={clearChats}>
            Delete past chats
          </button>
          <button class="ed-btn" onClick={clear}>
            Clear cached digests
          </button>
        </>}
      </div>
      {!keyAction && feedback}
    </div>
  );
}
