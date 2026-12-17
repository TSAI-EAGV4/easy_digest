import type { AppError, DeepPoint, DigestPoint, Level } from '../shared/types';
import { IconReset, IconSource } from './icons';

export interface PointProps {
  point: DigestPoint;
  index: number;
  level: Level;
  deep?: DeepPoint;
  loading: boolean;
  error?: AppError;
  overridden: boolean;
  sourceFound: boolean;
  onJump: () => void;
  onReset: () => void;
  onRetry: () => void;
}

function Shimmer({ lines }: { lines: number }) {
  return (
    <div aria-label="Going deeper…">
      {Array.from({ length: lines }, (_, i) => (
        <div class="ed-bar" style={{ width: `${i === lines - 1 ? 55 : 92 - i * 6}%` }} />
      ))}
    </div>
  );
}

function Body({ point, level, deep, loading, error, onRetry }: PointProps) {
  if (level <= -1) {
    return (
      <p class="ed-point-line">
        <span class="ed-point-heading">{point.heading}:</span> {point.gist}
      </p>
    );
  }
  if (level === 0) {
    return (
      <p class="ed-point-line">
        <span class="ed-point-heading">{point.heading}:</span> {point.summary}
      </p>
    );
  }
  if (level === 1) {
    return (
      <>
        <div class="ed-point-title">{point.heading}</div>
        <p class="ed-point-text">{point.detail}</p>
      </>
    );
  }
  // Levels +2 / +3
  return (
    <>
      <div class="ed-point-title">{point.heading}</div>
      {deep ? (
        <>
          <div class="ed-blocks">
            {deep.blocks.map((b, i) => (
              <div class="ed-block" key={i}>
                <h4>{b.heading}</h4>
                <p>{b.text}</p>
              </div>
            ))}
          </div>
          {deep.figures.length > 0 && (
            <div class="ed-figures">
              <div class="ed-figures-label">Key figures</div>
              <ul>
                {deep.figures.map((f, i) => (
                  <li key={i}>{f}</li>
                ))}
              </ul>
            </div>
          )}
          {deep.quotes.map((q, i) => (
            <blockquote class="ed-quote" key={i}>
              “{q}”
            </blockquote>
          ))}
        </>
      ) : (
        <>
          <p class="ed-point-text">{point.detail}</p>
          {loading && <Shimmer lines={level === 3 ? 4 : 3} />}
          {error && !loading && (
            <div class="ed-inline-error" role="alert">
              <span>{error.message}</span>
              <button class="ed-btn is-small" onClick={onRetry}>
                Retry
              </button>
            </div>
          )}
        </>
      )}
    </>
  );
}

export function Point(props: PointProps) {
  const { point, index, level, overridden, sourceFound, onJump, onReset } = props;
  return (
    <li
      class={`ed-point${overridden ? ' is-zoomed' : ''}`}
      data-point-id={point.id}
      data-level={level}
      data-testid="point"
    >
      <span class="ed-num">
        {index + 1}
        {overridden && (
          <span class="ed-num-badge" data-testid="point-badge">
            {level > 0 ? `+${level}` : level}
          </span>
        )}
      </span>
      <div class="ed-point-body ed-anim" key={`${level}-${props.deep ? 'd' : 'n'}`}>
        <Body {...props} />
      </div>
      <div class="ed-point-actions">
        {overridden && (
          <button class="ed-icon-btn" title="Reset to the digest's level" aria-label="Reset this point" onClick={onReset}>
            <IconReset />
          </button>
        )}
        <button
          class="ed-icon-btn"
          data-testid="jump"
          title={sourceFound ? 'Show this on the page' : "Couldn't locate on page"}
          aria-label="Show source on page"
          disabled={!sourceFound}
          onClick={onJump}
        >
          <IconSource />
        </button>
      </div>
    </li>
  );
}
