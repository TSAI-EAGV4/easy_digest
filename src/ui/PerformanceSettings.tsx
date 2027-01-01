import { useEffect, useRef, useState } from 'preact/hooks';
import { send } from '../shared/messages';
import type { PerformancePreference } from '../shared/performance';

export function PerformanceSettings() {
  const [status, setStatus] = useState<PerformancePreference | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef(false);
  const mounted = useRef(false);

  async function update(enabled?: boolean) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError('');
    const result = await (enabled === undefined ? send({ type: 'performanceStatus' })
      : send({ type: 'setPerformance', enabled })).catch(() => null);
    pending.current = false;
    if (!mounted.current) return;
    setBusy(false);
    if (result?.ok) setStatus(result.data);
    else setError(result?.error.message ?? 'Couldn’t reach performance settings. Try again.');
  }

  useEffect(() => {
    mounted.current = true;
    void update();
    return () => { mounted.current = false; };
  }, []);

  const checked = status?.enabled === true;

  return (
    <div class="ed-field">
      <label class="ed-check">
        <input type="checkbox" checked={checked} disabled={busy || !status?.available}
          aria-describedby="ed-performance-detail"
          onChange={(event) => {
            const enabled = event.currentTarget.checked;
            event.currentTarget.checked = checked;
            void update(enabled);
          }} />
        <span>Share performance metrics with EasyDigest</span>
      </label>
      <p id="ed-performance-detail" class="ed-field-help">
        While you’re signed in, EasyDigest can use counts of views, saved results, model requests, and tokens
        to improve speed and lower model costs. EasyDigest stores only app-wide totals for these measurements.
      </p>
      {busy && <p class="ed-field-help" role="status">{status ? 'Saving performance preference…' : 'Checking performance preference…'}</p>}
      {error && <p class="ed-field-help" role="alert">{error}</p>}
      {error && <button type="button" class="ed-btn" disabled={busy} onClick={() => void update()}>Refresh performance settings</button>}
    </div>
  );
}
