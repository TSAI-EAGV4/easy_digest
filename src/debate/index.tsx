import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import type { DebateDetail, DebateViewData } from '../shared/debateView';
import { send } from '../shared/messages';
import type { Result, SavedDebate } from '../shared/types';
import styles from './styles.css';

const fragment = new URLSearchParams(location.hash.slice(1));
const grant = fragment.get('grant') ?? '';
const id = fragment.get('id') || null;
if (fragment.get('theme') === 'dark') document.documentElement.classList.add('dark');

const css = document.createElement('style');
css.textContent = styles;
document.head.append(css);

function show(id: string | null) {
  window.parent.postMessage({ easydigest: { show: id } }, '*');
}

function SourceLink({ href, label, quotation }: { href: string; label: string; quotation?: string }) {
  if (!URL.canParse(href)) return null;
  const url = new URL(href);
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) return null;
  if (quotation && !url.pathname.toLowerCase().endsWith('.pdf')) {
    const words = quotation.replace(/^[\s.…"'“”‘’]+|[\s.…"'“”‘’]+$/g, '').split(/\s+/);
    if (words[0]) {
      const segments = words.length > 8 ? [words.slice(0, 4), words.slice(-4)] : [words];
      // URLSearchParams also handles malformed Unicode safely. Dashes and commas
      // in quoted words must stay distinct from text-fragment delimiters.
      const text = segments.map((segment) => new URLSearchParams({ text: segment.join(' ') })
        .toString().slice('text='.length).replaceAll('+', '%20').replaceAll('-', '%2D')).join(',');
      url.hash = `${url.hash.split(':~:', 1)[0]}:~:text=${text}`;
    }
  }
  return <a href={url.href} target="_blank" rel="noopener noreferrer">{label}</a>;
}

const positions: Record<string, string> = { yes: 'Yes', no: 'No', depends: 'It depends' };
const stances: Record<string, string> = { agrees: 'Agrees', disagrees: 'Disagrees', partly: 'Partly agrees' };
const marks: Record<string, string> = { agrees: '✓', disagrees: '×', partly: '~' };
const positionOrder = ['yes', 'depends', 'no'];

function Position({ side }: { side: string }) {
  return <span class="side" data-side={side}>{positions[side] ?? side}</span>;
}

function SourcePositions({ sources }: { sources: DebateDetail['sources'] }) {
  const groups = positionOrder
    .map((side) => ({ side, sources: sources.filter((source) => source.side === side) }))
    .filter((group) => group.sources.length);
  return (
    <section aria-labelledby="source-positions">
      <h2 id="source-positions">What {sources.length} other {sources.length === 1 ? 'source says' : 'sources say'}</h2>
      <div class="bar" aria-hidden="true">
        {groups.flatMap(({ side, sources }) => sources.map((source) => (
          <span class={`bar-part f-${side}`} key={source.url} />
        )))}
      </div>
      <ul class="legend" aria-label="Source answers">
        {groups.map(({ side, sources }) => (
          <li class={`f-${side}`} key={side}><span class="dot" aria-hidden="true" /> {sources.length} · {positions[side]}</li>
        ))}
      </ul>
    </section>
  );
}

function ArgumentMap({ points, sources }: { points: DebateDetail['arguments']; sources: DebateDetail['sources'] }) {
  return (
    <section aria-labelledby="argument-map">
      <h2 id="argument-map">Who agrees with your article</h2>
      <p class="quiet">Each column is one of your article’s numbered points. Focus or hover over a response to see the reason.</p>
      <table class="map" aria-labelledby="argument-map">
        <thead>
          <tr class="row">
            <th scope="col">Source</th>
            {points.map((point) => (
              <th scope="col" key={point.number}><span class="sr-only">Point </span>{point.number}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sources.map((source, index) => (
            <tr class="row" key={source.url}>
              <th scope="row">{source.name}</th>
              {points.map((point) => {
                const reply = source.replies.find((item) => item.argument === point.number);
                if (!reply) return <td key={point.number}><span class="cell"><span class="sr-only">Not discussed</span></span></td>;
                const description = `response-${index}-${point.number}`;
                const stance = stances[reply.stance] ?? reply.stance;
                return (
                  <td key={point.number}>
                    <span class={`cell f-${reply.stance}`} tabIndex={0} aria-describedby={description}>
                      <span aria-hidden="true">{marks[reply.stance]}</span>
                      <span class="sr-only">{stance}</span>
                    </span>
                    <span class="response-reason" id={description} role="tooltip">
                      {source.name} {stance.toLowerCase()} with point {point.number}. {reply.reason}
                    </span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <ul class="legend" aria-label="Response key">
        {Object.entries(stances).map(([stance, label]) => (
          <li key={stance}><span class={`key-mark f-${stance}`} aria-hidden="true">{marks[stance]}</span>{label}</li>
        ))}
        <li><span class="key-mark" aria-hidden="true" />Not discussed</li>
      </ul>
    </section>
  );
}

function Library({ debates }: { debates: SavedDebate[] }) {
  return (
    <section aria-labelledby="debates">
      <h1 id="debates">Saved debates</h1>
      {debates.length ? (
        <ul class="debates">
          {debates.map((debate) => (
            <li key={debate.id}>
              <button onClick={() => show(debate.id)}>{debate.question}</button>
              <small>{debate.page_title}</small>
            </li>
          ))}
        </ul>
      ) : <p>Your saved debates will appear here.</p>}
    </section>
  );
}

function Detail({ debate }: { debate: DebateDetail }) {
  const sources = debate.sources.toSorted((a, b) =>
    Number(a.side === debate.page_side) - Number(b.side === debate.page_side)
    || positionOrder.indexOf(a.side) - positionOrder.indexOf(b.side),
  );
  return (
    <article>
      <button class="back" onClick={() => show(null)}>All saved debates</button>
      <h1>{debate.question}</h1>
      <SourcePositions sources={sources} />
      <section class="voice own" aria-labelledby="article-position">
        <h2 id="article-position">Your article</h2>
        <p><Position side={debate.page_side} /> <b>{debate.page_title}</b></p>
        <p>{debate.page_position}</p>
        <SourceLink href={debate.page_url} label="Read the article" />
      </section>
      <section aria-labelledby="sources">
        <h2 id="sources">Other sources</h2>
        <ul class="voices">
          {sources.map((source) => (
            <li class="voice" key={source.url}>
              <p><Position side={source.side} /> <b>{source.name}</b></p>
              <p>{source.position}</p>
              <SourceLink href={source.url} label="Read the source" />
            </li>
          ))}
        </ul>
      </section>
      <ArgumentMap points={debate.arguments} sources={sources} />
      <section aria-labelledby="points">
        <h2 id="points">Point by point</h2>
        <div class="point-columns" aria-hidden="true"><span>Your article says</span><span>Others reply</span></div>
        <ol class="points" role="list">
          {debate.arguments.map((point) => {
            const replies = sources.flatMap((source) => source.replies.filter((reply) => reply.argument === point.number)
              .map((reply) => ({ source, reply })));
            return (
              <li class="point" key={point.number}>
                <h3><span class="point-number">{point.number}.</span> {point.text}</h3>
                <div class="replies">
                  {!replies.length && <p class="quiet">The other sources don’t discuss this point.</p>}
                  {replies.map(({ reply, source }) => (
                    <div class={`reply f-${reply.stance}`} key={source.url}>
                      <p><b>{source.name}</b> · {stances[reply.stance] ?? reply.stance}</p>
                      <p>{reply.reason}</p>
                      <details>
                        <summary>Show the quote</summary>
                        <blockquote class="quote">{reply.quote}</blockquote>
                        <small>{source.title}</small>
                      </details>
                      <SourceLink href={source.url} quotation={reply.quote} label="Read it in the source" />
                    </div>
                  ))}
                </div>
              </li>
            );
          })}
        </ol>
      </section>
      <section aria-labelledby="comparison">
        <h2 id="comparison">Where they agree and differ</h2>
        <dl>
          <dt>Common ground</dt>
          <dd>{debate.common_ground}</dd>
          <dt>Still disputed</dt>
          <dd>{debate.still_disputed}</dd>
          <dt>What your article leaves out</dt>
          <dd>{debate.left_out}</dd>
        </dl>
      </section>
    </article>
  );
}

function DebateScreen() {
  const [result, setResult] = useState<Result<DebateViewData> | null>(null);
  const [failed, setFailed] = useState(!grant);

  useEffect(() => {
    if (!grant) return;
    let disposed = false;
    send({ type: 'debateData', id, grant }).then((value) => {
      if (!disposed) setResult(value);
    }).catch(() => {
      if (!disposed) setFailed(true);
    });
    return () => { disposed = true; };
  }, []);

  if (failed || (result && !result.ok)) {
    return <p role="alert">{result?.ok === false ? result.error.message : 'Open this debate from the EasyDigest panel.'}</p>;
  }
  if (!result) return <p role="status">Loading the debate…</p>;
  if ('debates' in result.data) return <Library debates={result.data.debates} />;
  return <Detail debate={result.data} />;
}

const app = document.getElementById('app')!;
render(<DebateScreen />, app);
new ResizeObserver(() => {
  const height = Math.ceil(document.body.getBoundingClientRect().height);
  if (height) window.parent.postMessage({ easydigest: { height } }, '*');
}).observe(app);
