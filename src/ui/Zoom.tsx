import { LEVEL_NAMES, MAX_LEVEL, MIN_LEVEL, type Level } from '../shared/types';

const LEVELS: Level[] = [MIN_LEVEL, -1, 0, 1, MAX_LEVEL];

export function levelLabel(l: Level): string {
  return `${l > 0 ? '+' : ''}${l} · ${LEVEL_NAMES[l]}`;
}

export function ZoomControl(props: { level: Level; onChange: (l: Level) => void; disabled?: boolean }) {
  const { level, onChange, disabled } = props;
  return (
    <div class="ed-zoom" role="group" aria-label="Digest depth">
      <button
        class="ed-zoom-btn"
        data-testid="zoom-out"
        aria-label="Shorter (zoom out)"
        title="Shorter  ( − )"
        disabled={disabled || level <= MIN_LEVEL}
        onClick={() => onChange((level - 1) as Level)}
      >
        −
      </button>
      <span class="ed-dots">
        {LEVELS.map((l) => (
          <button
            key={l}
            class={`ed-dot${l === level ? ' is-active' : ''}${l === 0 ? ' is-default' : ''}`}
            aria-label={`Level ${levelLabel(l)}`}
            aria-current={l === level ? 'true' : undefined}
            title={levelLabel(l)}
            disabled={disabled}
            onClick={() => onChange(l)}
          />
        ))}
      </span>
      <button
        class="ed-zoom-btn"
        data-testid="zoom-in"
        aria-label="Deeper (zoom in)"
        title="Deeper  ( + )"
        disabled={disabled || level >= MAX_LEVEL}
        onClick={() => onChange((level + 1) as Level)}
      >
        +
      </button>
    </div>
  );
}
