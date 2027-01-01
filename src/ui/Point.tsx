import { isReviewerModelError, MAX_LEVEL, POINT_MIN_LEVEL, type AppError, type DeepPoint, type DigestPoint, type Level } from '../shared/types';
import { IconReset, IconSource } from './icons';

export interface PointProps {
  point: DigestPoint;
  index: number;
  level: Level;
  deep?: DeepPoint;
  /** Level +2 content is being generated. */
  loading: boolean;
  error?: AppError;
  /** Levels -1/+1 for all points are still being generated in the background. */
  levelsPending: boolean;
  levelsError?: AppError;
  overridden: boolean;
  sourceFound: boolean;
  /** PDF page or video time of the source; shown instead of the jump button. */
  sourceLabel: string | null;
  /** The point is the current zoom target (hovered). */
  target: boolean;
  /** Ctrl/⌘ is held: zoom target is emphasised. */
  zoomKey: boolean;
  flash: boolean;
  interactive: boolean;
  zoomHint: string;
  onZoom: (dir: 1 | -1) => void;
  onJump: () => void;
  onReset: () => void;
  onRetry: () => void;
  onRetryLevels: () => void;
}

function Shimmer({ lines }: { lines: number }) {
  return (
    <div class="ed-shimmer" aria-label="Loading…">
      {Array.from({ length: lines }, (_, i) => (
        <div key={i} class="ed-bar" style={{ width: `${i === lines - 1 ? 55 : 92 - i * 6}%` }} />
      ))}
    </div>
  );
}

function LevelsState({ pending, error, onRetry, lines }: { pending: boolean; error?: AppError; onRetry: () => void; lines: number }) {
  if (error) {
    return (
      <div class="ed-inline-error" role="alert">
        <span>{error.message}</span>
        {!isReviewerModelError(error.code) && (
          <button class="ed-btn is-small" onClick={onRetry}>Retry</button>
        )}
      </div>
    );
  }
  return pending ? <Shimmer lines={lines} /> : null;
}

function Body(props: PointProps) {
  const { point, level, deep, loading, error, onRetry } = props;
  if (level <= -1) {
    return point.gist ? (
      <p class="ed-point-line">
        <span class="ed-point-heading">{point.heading}:</span> {point.gist}
      </p>
    ) : (
      <>
        <p class="ed-point-line">
          <span class="ed-point-heading">{point.heading}</span>
        </p>
        <LevelsState pending={props.levelsPending} error={props.levelsError} onRetry={props.onRetryLevels} lines={1} />
      </>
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
        {point.detail ? (
          <p class="ed-point-text">{point.detail}</p>
        ) : (
          <>
            <p class="ed-point-text">{point.summary}</p>
            <LevelsState pending={props.levelsPending} error={props.levelsError} onRetry={props.onRetryLevels} lines={3} />
          </>
        )}
      </>
    );
  }
  // Level +2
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
          <p class="ed-point-text">{point.detail || point.summary}</p>
          {loading && <Shimmer lines={3} />}
          {error && !loading && (
            <div class="ed-inline-error" role="alert">
              <span>{error.message}</span>
              {!isReviewerModelError(error.code) && (
                <button class="ed-btn is-small" onClick={onRetry}>Retry</button>
              )}
            </div>
          )}
        </>
      )}
    </>
  );
}

const fmt = (l: Level) => (l > 0 ? `+${l}` : `${l}`);

export function Point(props: PointProps) {
  const { point, index, level, overridden, sourceFound, target, zoomKey, flash, interactive } = props;
  const cls = [
    'ed-point',
    overridden && 'is-zoomed',
    target && 'is-target',
    target && zoomKey && 'is-zoomkey',
    flash && 'is-flash',
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <li class={cls} data-point-id={point.id} data-level={level} data-testid="point">
      <span class="ed-num">
        {index + 1}
        {overridden && (
          <span class="ed-num-badge" data-testid="point-badge">
            {fmt(level)}
          </span>
        )}
      </span>
      <div class="ed-point-body ed-anim" key={`${level}-${props.deep ? 'd' : 'n'}-${point.detail ? 'l' : 'p'}`}>
        <Body {...props} />
      </div>
      {interactive && (
        <div class="ed-point-tools" data-testid="point-tools" title={props.zoomHint}>
          <button
            class="ed-tool-btn"
            data-testid="point-zoom-out"
            aria-label={`Shorter: point ${index + 1}`}
            title="Shorter"
            disabled={level <= POINT_MIN_LEVEL}
            onClick={() => props.onZoom(-1)}
          >
            −
          </button>
          <span class="ed-tool-level" data-testid="point-level">
            {fmt(level)}
          </span>
          <button
            class="ed-tool-btn"
            data-testid="point-zoom-in"
            aria-label={`Deeper: point ${index + 1}`}
            title="Deeper"
            disabled={level >= MAX_LEVEL}
            onClick={() => props.onZoom(1)}
          >
            +
          </button>
          <span class="ed-tool-sep" />
          {overridden && (
            <button class="ed-tool-btn" title="Back to the article's level" aria-label="Reset this point" onClick={props.onReset}>
              <IconReset />
            </button>
          )}
          {props.sourceLabel ? (
            <span class="ed-tool-where" data-testid="source-label" title="Where this comes from">
              {props.sourceLabel}
            </span>
          ) : <button
            class="ed-tool-btn"
            data-testid="jump"
            title={sourceFound ? 'Show this on the page' : "Couldn't locate on page"}
            aria-label="Show source on page"
            disabled={!sourceFound}
            onClick={props.onJump}
          >
            <IconSource />
          </button>}
        </div>
      )}
    </li>
  );
}
