import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';

interface HistoryItemProps {
  title: string;
  meta: ComponentChildren;
  testId: string;
  deleteTestId: string;
  onOpen: () => void;
  onDelete?: () => Promise<boolean>;
}

export function HistoryItem({ title, meta, testId, deleteTestId, onOpen, onDelete }: HistoryItemProps) {
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function remove() {
    if (!onDelete || busy) return;
    setBusy(true);
    setFailed(false);
    if (!(await onDelete().catch(() => false))) {
      setFailed(true);
      setBusy(false);
    }
  }

  return (
    <li>
      <div class="ed-history-row">
        <button class="ed-history-open" type="button" data-testid={testId} onClick={onOpen} disabled={busy}>
          <b>{title}</b>
          <span>{meta}</span>
        </button>
        {onDelete && !confirm && (
          <button class="ed-btn is-small ed-history-action" type="button" data-testid={deleteTestId}
            aria-label={`Delete ${title}`} onClick={() => setConfirm(true)}>Delete</button>
        )}
      </div>
      {confirm && (
        <div class="ed-history-confirm">
          <span>{failed ? 'Couldn’t delete this item. Try again.' : 'Delete from history?'}</span>
          <button class="ed-btn is-small ed-history-action" type="button" data-testid={`cancel-${deleteTestId}`}
            disabled={busy} ref={(button) => { if (button && !busy && !failed) button.focus(); }}
            onClick={() => { setConfirm(false); setFailed(false); }}>Cancel</button>
          <button class="ed-btn is-small ed-history-action is-danger" type="button" data-testid={`confirm-${deleteTestId}`}
            disabled={busy || !onDelete} onClick={remove}>{busy ? 'Deleting…' : 'Delete'}</button>
        </div>
      )}
    </li>
  );
}
