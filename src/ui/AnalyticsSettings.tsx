import { useEffect, useRef, useState } from 'preact/hooks';
import { send, type ResponseMap } from '../shared/messages';

type AnalyticsState = Extract<ResponseMap['analyticsStatus'], { ok: true }>['data'];
let savingPreference: Promise<ResponseMap['setAnalytics']> | undefined;

export function AnalyticsSettings() {
  const [status, setStatus] = useState<AnalyticsState | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef(false);
  const mounted = useRef(false);

  async function update(enabled?: boolean) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError('');
    try {
      // A new account view can mount while a previous preference is being saved.
      await savingPreference?.catch(() => undefined);
      if (!mounted.current) return;
      const request = enabled === undefined ? send({ type: 'analyticsStatus' }) : send({ type: 'setAnalytics', enabled });
      if (enabled !== undefined) savingPreference = request;
      const result = await request.finally(() => {
        if (savingPreference === request) savingPreference = undefined;
      });
      if (!mounted.current) return;
      if (result.ok) setStatus(result.data);
      else setError(result.error.message);
    } catch {
      if (mounted.current) setError('Couldn’t reach Analytics settings. Try again.');
    } finally {
      pending.current = false;
      if (mounted.current) setBusy(false);
    }
  }

  useEffect(() => {
    mounted.current = true;
    void update();
    return () => { mounted.current = false; };
  }, []);

  const awaitingConsent = status?.available === true && status.consentRequired === true;
  const checked = status?.enabled === true || awaitingConsent;

  return (
    <div class="ed-field">
      <label class="ed-check">
        <input
          type="checkbox"
          aria-describedby="ed-analytics-detail"
          checked={checked}
          disabled={busy || !status || (!status.available && !status.enabled)}
          onChange={(event) => {
            const enabled = event.currentTarget.checked;
            event.currentTarget.checked = checked;
            void update(enabled);
          }}
        />
        <span>Share feature usage with Google Analytics</span>
      </label>
      <p id="ed-analytics-detail" class="ed-field-help">
        When enabled, Google Analytics receives feature events and a resettable identifier while you’re signed in. EasyDigest keeps separate daily feature and research counts for your account.
        {awaitingConsent && ' Sharing starts when you choose Start sharing.'}
      </p>
      {awaitingConsent && <button class="ed-btn is-primary" disabled={busy} onClick={() => void update(true)}>Start sharing</button>}
      {busy && <p class="ed-field-help" role="status">{status ? 'Saving Analytics preference…' : 'Checking Analytics availability…'}</p>}
      {status && !status.available && <p class="ed-field-help" role="status">Google Analytics is currently unavailable.</p>}
      {error && <p class="ed-field-help" role="alert">{error}</p>}
      {error && <button class="ed-btn" disabled={busy} onClick={() => void update()}>Refresh Analytics settings</button>}
    </div>
  );
}
