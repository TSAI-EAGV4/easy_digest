import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { send, type ResponseMap } from '../shared/messages';
import { DEFAULT_SETTINGS, isClaude, MODELS, type Effort, type Settings as SettingsT, type SettingsPatch, type ThemeChoice } from '../shared/types';

const EFFORTS: Effort[] = ['low', 'medium', 'high'];
const THEMES: Array<{ value: ThemeChoice; label: string }> = [
  { value: 'auto', label: 'Match page' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

const LOST = 'EasyDigest was updated or reloaded. Refresh this page and try again.';
const DELETE_CHOICES = {
  chats: {
    title: 'Delete past chats?',
    description: 'This deletes your chat history in this Chrome profile. Saved debates stay in My Debates.',
    action: 'Delete chats',
  },
  cache: {
    title: 'Clear cached Digests?',
    description: 'This removes saved Digests and cached debate suggestions from this Chrome profile.',
    action: 'Clear cache',
  },
};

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
  onConfigured?: () => void;
  onSignIn?: () => void;
  embedded?: boolean;
  requireKey?: boolean;
  /** Called when the theme choice changes, before saving, for a live preview. */
  onThemePreview?: (t: ThemeChoice) => void;
  onKeySaved?: () => void | Promise<void>;
}) {
  const [settings, setSettings] = useState<SettingsT | null>(null);
  const [environmentModel, setEnvironmentModel] = useState<string | null>(null);
  const [storedKeys, setStoredKeys] = useState<KeyStatus>({ openai: false, anthropic: false });
  const [key, setKey] = useState('');
  const [busy, setBusy] = useState(false);
  const running = useRef(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<keyof typeof DELETE_CHOICES | null>(null);
  const deleteDialog = useRef<HTMLDialogElement>(null);
  const [keyAction, setKeyAction] = useState(false);
  const [preferenceStatus, setPreferenceStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const selectedModel = useRef(DEFAULT_SETTINGS.model);
  const pendingPreferences = useRef(0);
  const preferenceRevision = useRef(0);
  const failedPreference = useRef(false);
  const onboarding = !!props.onConfigured;
  const keySetup = onboarding || !!props.requireKey;

  useEffect(() => {
    const credentials = send({ type: 'modelKeyStatus' });
    Promise.all([send({ type: 'getSettings' }), credentials]).then(([view, keys]) => {
      selectedModel.current = view.settings.model;
      setSettings({ ...DEFAULT_SETTINGS, ...view.settings });
      setEnvironmentModel(view.hasEnvKey ? view.settings.model : null);
      if (keys.ok) setStoredKeys(keys.data);
      else setError(keys.error.message);
    }).catch(() => setError(LOST));
  }, []);

  useLayoutEffect(() => {
    if (confirmDelete && !deleteDialog.current?.open) deleteDialog.current?.showModal();
  }, [confirmDelete]);

  if (!settings) return <div class="ed-settings" role={error ? 'alert' : 'status'}>{error || 'Loading…'}</div>;

  const anthropic = isClaude(settings.model);
  const provider = anthropic ? 'Anthropic' : 'OpenAI';
  const hasKey = storedKeys[anthropic ? 'anthropic' : 'openai'];
  const hasEnvKey = environmentModel !== null && isClaude(environmentModel) === anthropic;
  const typedKey = key.trim();
  const working = busy || preferenceStatus === 'saving';

  const update = async (patch: SettingsPatch) => {
    preferenceRevision.current++;
    pendingPreferences.current++;
    if (patch.model) selectedModel.current = patch.model;
    setSettings((current) => current ? { ...current, ...patch } : current);
    if (patch.theme) props.onThemePreview?.(patch.theme);
    setPreferenceStatus('saving');

    // Send each patch immediately so it can finish in the worker if Settings closes.
    const result = await send({ type: 'saveSettings', settings: patch }).catch(() => null);
    if (!result?.ok) failedPreference.current = true;
    if (--pendingPreferences.current > 0) return;
    if (!failedPreference.current) {
      setPreferenceStatus('saved');
      return;
    }
    const revision = preferenceRevision.current;
    const stored = await send({ type: 'getSettings' }).catch(() => null);
    if (preferenceRevision.current !== revision) return;
    failedPreference.current = false;
    if (stored) {
      const { model, theme } = stored.settings;
      // A draft key belongs to the provider that was selected when it was typed.
      if (model !== selectedModel.current) setKey('');
      selectedModel.current = model;
      setSettings(stored.settings);
      props.onThemePreview?.(theme);
    }
    setPreferenceStatus('error');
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

  const checkKey = () => run(async () => {
    if (!typedKey) {
      if (acceptKeyResponse(await send({ type: 'modelKeyTest', model: settings.model }))) {
        setStatus(`${provider} API key works with this model.`);
      }
      return;
    }
    if (!acceptKeyResponse(await send({ type: 'modelKeySave', model: settings.model, key: typedKey }))) return;
    setKey('');
    setStatus(`${provider} API key saved.`);
    await props.onKeySaved?.();
    props.onConfigured?.();
  }, true);

  const removeKey = () => run(async () => {
    if (acceptKeyResponse(await send({ type: 'modelKeyRemove', model: settings.model }))) {
      setKey('');
      setStatus(`${provider} API key removed.`);
    }
  }, true);

  const clear = () => run(async () => {
    const r = await send({ type: 'clearCache' });
    if (r.ok !== true) throw new Error('Cached digests could not be cleared');
    setStatus(`Cleared ${r.removed} cached item${r.removed === 1 ? '' : 's'}`);
  });

  const clearChats = () => run(async () => {
    const r = await send({ type: 'clearChats' });
    if (r.ok !== true) throw new Error('Past chats could not be cleared');
    setStatus(`Deleted ${r.removed} past chat${r.removed === 1 ? '' : 's'}. Saved debates stay in your library.`);
  });

  const deleteChoice = confirmDelete ? DELETE_CHOICES[confirmDelete] : null;

  const feedback = (
    <>
      {status && <p class="ed-saved" role="status">{status}</p>}
      {error && <p class="ed-field-help" role="alert">{error}</p>}
    </>
  );

  return (
    <div class="ed-settings ed-anim" data-testid="settings">
      <h2>{keySetup ? 'Set up your model' : props.embedded ? 'Model and reading preferences' : 'Settings'}</h2>
      {onboarding && (
        <p class="ed-settings-sub">
          Choose a model and use Test and save key. Digest works without an account. Sign in to EasyDigest to use Ask and Debate.
          Your chosen model provider receives page content and questions and bills you for API usage.
        </p>
      )}
      {props.requireKey && (
        <p class="ed-settings-sub">Choose a model and use Test and save key. Your provider receives the content needed for model requests and bills you for usage.</p>
      )}

      <div class="ed-field">
        <label for="ed-model">Model</label>
        <select
          id="ed-model"
          class="ed-select"
          data-testid="model-select"
          value={settings.model}
          disabled={busy}
          onChange={(event) => {
            const model = event.currentTarget.value;
            setKey('');
            setStatus('');
            setError('');
            void update({ model, ...(onboarding ? { askModel: model } : {}) });
          }}
        >
          {MODELS.map((m) => (
            <option key={m.id} value={m.id}>
              {m.label}
              {m.id === DEFAULT_SETTINGS.model ? '  (default)' : ''}
            </option>
          ))}
        </select>
        {!keySetup && <p class="ed-field-help">Writes your digests. The Ask tab has its own model switch.</p>}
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
          disabled={working}
          onInput={(event) => {
            setKey(event.currentTarget.value);
            setStatus('');
            setError('');
          }}
        />
        <p class="ed-field-help">Your key stays with this Chrome profile and is sent directly to {provider} with model requests. Testing may count toward your usage.</p>
        <div class="ed-settings-actions ed-key-actions">
          <button class={keySetup ? 'ed-btn is-primary' : 'ed-btn'} data-testid="test-model-key"
            disabled={working || (!typedKey && !hasKey && !hasEnvKey)} onClick={checkKey}>
            {typedKey || (!hasKey && !hasEnvKey) ? 'Test and save key' : 'Test key'}
          </button>
          {hasKey && <button class="ed-btn" data-testid="remove-model-key" disabled={working} onClick={removeKey}>Remove saved key</button>}
        </div>
        {keyAction && busy && <p class="ed-field-help" role="status">Working…</p>}
        {keyAction && feedback}
      </div>

      {!keySetup && (
        <details class="ed-advanced">
          <summary>Advanced settings</summary>
          <div class="ed-advanced-fields">
            <div class="ed-field">
              <label>Reasoning effort</label>
              <div class="ed-segment" role="group" aria-label="Reasoning effort">
                {EFFORTS.map((e) => (
                  <button key={e} aria-pressed={settings.effort === e} data-testid={`effort-${e}`} onClick={() => void update({ effort: e })}>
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
                  onChange={(e) => void update({ fastFirstView: e.currentTarget.checked })}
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
                  onChange={(e) => void update({ priority: e.currentTarget.checked })}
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
                    onClick={() => void update({ theme: t.value })}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <p class="ed-field-help">"Match page" picks light or dark from the page you're reading.</p>
            </div>
          </div>
        </details>
      )}

      <div class="ed-settings-actions">
        {onboarding && !typedKey && (hasKey || hasEnvKey) && (
          <button class="ed-btn is-primary" disabled={working} onClick={props.onConfigured}>Continue</button>
        )}
        {props.onSignIn && <button class="ed-btn" disabled={busy} onClick={props.onSignIn}>Sign in</button>}
        {!keySetup && <>
          <button class="ed-btn" type="button" data-testid="clear-chats" disabled={working}
            onClick={() => setConfirmDelete('chats')}>
            Delete past chats
          </button>
          <button class="ed-btn" type="button" data-testid="clear-cache" disabled={working}
            onClick={() => setConfirmDelete('cache')}>
            Clear cached Digests
          </button>
        </>}
      </div>
      {deleteChoice && (
        <dialog class="ed-delete-dialog" role="alertdialog" ref={deleteDialog}
          aria-labelledby="ed-delete-title" aria-describedby="ed-delete-description"
          onClose={() => setConfirmDelete(null)}
          onKeyDown={(event) => {
            if (event.key !== 'Escape') return;
            event.preventDefault();
            event.stopPropagation();
            deleteDialog.current?.close();
          }}>
          <h3 id="ed-delete-title">{deleteChoice.title}</h3>
          <p id="ed-delete-description">{deleteChoice.description}</p>
          <div class="ed-delete-actions">
            <button class="ed-btn" type="button" autofocus onClick={() => deleteDialog.current?.close()}>Cancel</button>
            <button class="ed-btn ed-delete-confirm" type="button" onClick={() => {
              deleteDialog.current?.close();
              if (confirmDelete === 'chats') void clearChats();
              if (confirmDelete === 'cache') void clear();
            }}>{deleteChoice.action}</button>
          </div>
        </dialog>
      )}
      {preferenceStatus === 'saving' && <p class="ed-field-help" role="status">Saving settings…</p>}
      {preferenceStatus === 'saved' && <p class="ed-saved" role="status">Settings saved.</p>}
      {preferenceStatus === 'error' && <p class="ed-field-help" role="alert">Couldn’t save all changes. Try again.</p>}
      {!keyAction && feedback}
    </div>
  );
}
