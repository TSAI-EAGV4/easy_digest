// JSON as a tree: every object and list folds with a click on its line.

import { useState } from 'preact/hooks';

/** Long and the same in every request, so folded until opened. */
const FOLDED = new Set(['tools']);

const isBranch = (v: unknown): v is object => typeof v === 'object' && v !== null && Object.keys(v).length > 0;

/** What a folded part holds, e.g. `search_page · 5 fields` or `6 items`. */
function summary(value: object): string {
  const n = Object.keys(value).length;
  if (Array.isArray(value)) return `${n} item${n === 1 ? '' : 's'}`;
  const v = value as Record<string, unknown>;
  const label = [v.name, v.type, v.role].find((x) => typeof x === 'string');
  return `${label ? `${label} · ` : ''}${n} field${n === 1 ? '' : 's'}`;
}

function Node(props: { name?: string; value: unknown; last: boolean; /** Overrides what is open at first. */ open?: boolean; root?: boolean }) {
  const { name, value, last } = props;
  const [open, setOpen] = useState(props.root || (props.open ?? !FOLDED.has(name ?? '')));
  const key = name !== undefined && (
    <>
      <span class="is-key">{JSON.stringify(name)}</span>
      {': '}
    </>
  );
  const comma = last ? '' : ',';
  if (!isBranch(value)) {
    return (
      <div class="ed-json-line">
        {key}
        <span class={typeof value === 'string' ? 'is-string' : 'is-literal'}>{JSON.stringify(value) ?? 'null'}</span>
        {comma}
      </div>
    );
  }
  const list = Array.isArray(value);
  const [start, end] = list ? '[]' : '{}';
  const items = Object.entries(value).filter(([, v]) => v !== undefined);
  return (
    <div class="ed-json-node">
      <button class="ed-json-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span class={`ed-fold-arrow${open ? ' is-open' : ''}`} aria-hidden="true" />
        {key}
        {start}
        {!open && (
          <>
            <span class="ed-json-more">{summary(value)}</span>
            {end}
            {comma}
          </>
        )}
      </button>
      {open && (
        <>
          <div class="ed-json-kids">
            {items.map(([k, v], i) => (
              <Node key={k} name={list ? undefined : k} value={v} last={i === items.length - 1} open={props.open} />
            ))}
          </div>
          <div class="ed-json-line">
            {end}
            {comma}
          </div>
        </>
      )}
    </div>
  );
}

export function Json({ value, controls }: { value: unknown; /** Show "Fold all" and "Unfold all". */ controls?: boolean }) {
  const [all, setAll] = useState<{ open?: boolean; n: number }>({ n: 0 });
  return (
    <>
      {controls && (
        <div class="ed-json-bar">
          <span>Click a line with an arrow to fold or unfold it.</span>
          <span class="ed-spacer" />
          <button class="ed-link-btn" onClick={() => setAll({ open: false, n: all.n + 1 })}>
            Fold all
          </button>
          <button class="ed-link-btn" onClick={() => setAll({ open: true, n: all.n + 1 })}>
            Unfold all
          </button>
        </div>
      )}
      <div class="ed-json" data-testid="json">
        <Node key={all.n} value={value} last root open={all.open} />
      </div>
    </>
  );
}
