import { useEffect, useState } from 'preact/hooks';
import { send } from '../shared/messages';
import { MODELS, type SavedDigest } from '../shared/types';

import { HistoryItem } from './HistoryItem';

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });

export function SavedDigests({ onOpen }: { onOpen: (digest: SavedDigest) => void }) {
  const [digests, setDigests] = useState<SavedDigest[] | 'error' | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    send({ type: 'listSavedDigests' }).then(
      (items) => { if (current) setDigests(Array.isArray(items) ? items : 'error'); },
      () => { if (current) setDigests('error'); },
    );
    return () => { current = false; };
  }, [attempt]);

  useEffect(() => {
    const removed = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
      if (area !== 'local') return;
      setDigests((items) => Array.isArray(items)
        ? items.filter(({ key }) => !(changes[key]?.oldValue && !changes[key]?.newValue))
        : items);
    };
    chrome.storage?.onChanged.addListener(removed);
    return () => chrome.storage?.onChanged.removeListener(removed);
  }, []);

  function retry() {
    setDigests(null);
    setAttempt((n) => n + 1);
  }

  return (
    <section class="ed-home" aria-label="Previous digests" data-testid="saved-digests">
      {digests === null ? (
        <p role="status">Loading previous digests…</p>
      ) : digests === 'error' ? (
        <div class="ed-ask-error">
          <span role="alert">Couldn’t load previous digests.</span>{' '}
          <button class="ed-link-btn" onClick={retry}>Try again</button>
        </div>
      ) : digests.length === 0 ? (
        <p role="status">No digests saved yet.</p>
      ) : (
        <ul class="ed-saved-list">
          {digests.map((digest) => {
            const site = (URL.canParse(digest.url) && new URL(digest.url).hostname.replace(/^www\./, '')) || 'Local file';
            const model = MODELS.find(({ id }) => id === digest.model)?.label ?? digest.model;
            return (
              <HistoryItem
                key={digest.key}
                title={digest.title || site}
                meta={`${site} · ${model} · ${dateFormat.format(digest.createdAt)}`}
                testId="saved-digest"
                deleteTestId="delete-saved-digest"
                onOpen={() => onOpen(digest)}
                onDelete={async () => {
                  const result = await send({ type: 'deleteSavedDigest', key: digest.key });
                  if (typeof result.removed !== 'boolean') return false;
                  setDigests((items) => Array.isArray(items) ? items.filter((item) => item.key !== digest.key) : items);
                  return true;
                }}
              />
            );
          })}
        </ul>
      )}
    </section>
  );
}
