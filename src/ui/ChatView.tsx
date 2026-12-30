// What the Ask and Debate tabs share: a chat with the agent. The first view shows only what the
// user needs: the answer, the debate and changes to approve. "Behind the scenes" shows every step.

import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { ASK_EFFORTS, MODELS, type AskAnswer, type AskStep, type LibraryAccess, type PageInput, type PageLink } from '../shared/types';
import { normalizeUrl } from '../shared/util';
import { Approval, pendingApproval } from './Approval';
import type { AskState, Chat, Turn } from './chat';
import { Debate } from './Debate';
import { questionIn, RETRY } from './debatePrompt';
import { Inspector } from './Inspector';

/** What both tabs get from the panel. */
export interface ChatProps {
  chat: Chat;
  state: AskState;
  page: PageInput | null;
  links: () => PageLink[];
  visible: boolean;
  onModelChange: (model: string) => void;
  copy: (text: string) => void;
  theme: 'light' | 'dark';
  /** The panel is wide, so both sides of a debate fit next to each other. */
  wide: boolean;
  onWide: () => void;
  /** What the settings allow in the library. */
  library: LibraryAccess;
  onSettings: () => void;
}

/** The chat was started on another page than the one that is open. */
export const isElsewhere = (about: { url: string } | undefined, page: PageInput | null) => !!about && !!page && normalizeUrl(about.url) !== normalizeUrl(page.url);

/** What the agent is doing while a tool runs. */
const DOING: Record<string, string> = {
  read_page: 'Reading this page',
  search_page: 'Searching this page',
  list_page_links: "Looking at this page's links",
  web_search: 'Searching the web',
  read_url: 'Reading other sources',
  save_debate: 'Checking the quotes',
  list_debates: 'Looking in your library',
  get_debate: 'Looking in your library',
  update_debate: 'Checking the change',
  delete_debate: 'Checking the change',
  show_debate: 'Opening the debate',
  give_answer: 'Writing the answer',
};

/** What a tool call was about, in a few words. */
function argSummary(name: string, args: any): string {
  if (!args || typeof args !== 'object') return '';
  if (name === 'give_answer') return args.title ?? '';
  if (name === 'read_page') return '';
  if (name === 'save_debate') return args.question ?? '';
  if (name === 'show_debate') return args.debate_id ?? 'all debates';
  if (name === 'list_debates') return args.query || (args.page_url ? 'this page' : 'all debates');
  const v = args.query ?? args.url ?? args.quote ?? args.filter ?? args.debate_id;
  return typeof v === 'string' ? (v ? `"${v}"` : 'all links') : '';
}

/** A one-line summary of a tool result. */
function resultSummary(step: Extract<AskStep, { type: 'tool' }>): string {
  const r = step.result;
  if (!r.ok) return r.error;
  const d = r.data as any;
  if (step.name === 'search_page') return `${d.matches?.length ?? 0} passage(s) found`;
  if (step.name === 'list_page_links') return `${d.total} link(s)`;
  if (step.name === 'web_search') return `${d.results?.length ?? 0} result(s)`;
  if (step.name === 'read_url') return `${(d.text?.length ?? 0).toLocaleString()} characters from ${d.title || d.url}`;
  if (step.name === 'read_page') return `${(d.text?.length ?? 0).toLocaleString()} characters`;
  if (step.name === 'save_debate') return `${d.saved?.id}, ${d.saved?.sources?.length} source(s)`;
  if (step.name === 'update_debate') return `${d.updated?.id}, now ${d.updated?.sources?.length} source(s)`;
  if (step.name === 'list_debates') return `${d.total} debate(s)`;
  if (step.name === 'give_answer') return 'Answer accepted';
  return 'Done';
}

/** Body text: paragraphs, "- " bullets and **bold**. */
function RichText({ text }: { text: string }) {
  const blocks: Array<{ list: boolean; lines: string[] }> = [];
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    const list = /^[-•*]\s+/.test(line);
    const clean = line.replace(/^[-•*]\s+/, '');
    const last = blocks[blocks.length - 1];
    if (last && last.list === list && list) last.lines.push(clean);
    else blocks.push({ list, lines: [clean] });
  }
  const inline = (s: string) =>
    s.split(/(\*\*[^*]+\*\*)/g).map((part, i) => (part.startsWith('**') && part.endsWith('**') ? <b key={i}>{part.slice(2, -2)}</b> : part));
  return (
    <>
      {blocks.map((b, i) =>
        b.list ? (
          <ul key={i}>
            {b.lines.map((l, j) => (
              <li key={j}>{inline(l)}</li>
            ))}
          </ul>
        ) : (
          <p key={i}>{inline(b.lines[0])}</p>
        ),
      )}
    </>
  );
}

/** One line about what is happening now. The steps themselves are behind the scenes. */
function Progress({ steps }: { steps: AskStep[] }) {
  const model = steps.findLast((s) => s.type === 'model');
  const now = model?.calls.find((c) => !steps.some((s) => s.type === 'tool' && s.id === c.id));
  return (
    <p class="ed-progress" role="status" data-testid="ask-progress">
      <span class="ed-spinner" />
      {(now && DOING[now.name]) ?? 'Thinking'}…
    </p>
  );
}

/** The debate a turn put on screen: its id, null for the list of all, undefined for none. */
function shownDebate(t: Turn): string | null | undefined {
  const s = t.steps.findLast((s) => s.type === 'tool' && s.name === 'show_debate' && s.result.ok);
  return s?.type === 'tool' ? ((s.args as { debate_id?: string }).debate_id ?? null) : undefined;
}

/** The change the server refused in this turn, unless it was made after all. */
function refused(t: Turn): string | undefined {
  const s = t.steps.findLast((s) => s.type === 'tool' && s.name in RETRY);
  return s?.type === 'tool' && !s.result.ok && s.result.error.startsWith('Permission denied') ? s.name : undefined;
}

const REFUSED: Record<string, string> = { save_debate: 'This debate was not saved', update_debate: 'The debate was not changed', delete_debate: 'The debate was not deleted' };

/** The library is read-only: what didn't happen, and the way on. */
function Refused({ tool, library, onSettings, onRetry }: { tool: string; library: LibraryAccess; onSettings: () => void; onRetry: () => void }) {
  return (
    <div class="ed-refused" role="alert" data-testid="refused">
      <h4>Permission denied</h4>
      {library === 'full' ? (
        <p>{REFUSED[tool]}. Library access is Full now, so you can try it again. You will still be asked to approve it.</p>
      ) : (
        <p>
          {REFUSED[tool]}, because Library access is set to {library === 'read' ? 'Read only' : 'Off'}. Set it to Full in the settings, then come back here.
        </p>
      )}
      {library !== 'full' ? (
        <button class="ed-btn is-primary" data-testid="refused-settings" onClick={onSettings}>
          Open settings
        </button>
      ) : (
        <button class="ed-btn is-primary" data-testid="refused-retry" onClick={onRetry}>
          {tool === 'save_debate' ? 'Save it now' : 'Try again'}
        </button>
      )}
    </div>
  );
}

/** A chat that went on while another one was opened. */
function Away({ chat, onOpen }: { chat: AskState; onOpen: () => void }) {
  const t = chat.turns[chat.turns.length - 1];
  const waiting = t.running && pendingApproval(t.steps);
  return (
    <div class={`ed-away${waiting ? ' is-waiting' : ''}`} role="status" data-testid="away">
      {t.running && !waiting && <span class="ed-spinner" />}
      <b>{waiting ? 'Needs your approval' : t.running ? 'Still working' : t.error ? 'Stopped' : 'Ready'}</b>
      <span class="ed-away-title">{chat.debate?.question ?? questionIn(t.question)}</span>
      <button class="ed-btn is-small" data-testid="away-open" onClick={onOpen}>
        {t.running && !waiting ? 'Go back' : 'Open'}
      </button>
    </div>
  );
}

/** `children`: the debate, which lists its own sources. Without `onAsk` there are no follow-ups. */
function Answer({ answer, onAsk, children }: { answer: AskAnswer; onAsk?: (q: string) => void; children?: ComponentChildren }) {
  return (
    <div class="ed-answer" data-testid="ask-answer">
      <h3>{answer.title}</h3>
      {answer.sections.map((s, i) => (
        <section key={i}>
          <h4>{s.heading}</h4>
          <RichText text={s.body} />
        </section>
      ))}
      {children}
      {!children && (answer.sources.length > 0 || answer.from_page) && (
        <div class="ed-sources">
          <span class="ed-sources-label">Sources</span>
          {answer.from_page && <span class="ed-chip is-static">This page</span>}
          {answer.sources.map((s, i) => (
            <a key={i} class="ed-chip" href={s.url} target="_blank" rel="noopener noreferrer" title={s.url}>
              {s.title || new URL(s.url).hostname}
            </a>
          ))}
        </div>
      )}
      {onAsk && answer.follow_ups.length > 0 && (
        <div class="ed-followups">
          {answer.follow_ups.map((q, i) => (
            <button key={i} class="ed-chip is-ask" onClick={() => onAsk(q)}>
              {q}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function ChatView(
  props: ChatProps & {
    /** Name of the first view. */
    label: string;
    /** Buttons for past chats and a new one. */
    actions: ComponentChildren;
    /** Shown until something is asked or opened. */
    home: ComponentChildren;
    /** The model call behind `home`, if there was one. */
    homeSteps?: AskStep[];
    /** A note above the chat, such as the page it is about. */
    note?: ComponentChildren;
    /** Above the text box. */
    above?: ComponentChildren;
    /** The text it shows; a new one puts the cursor in the text box. */
    about?: string;
    draft: string;
    setDraft: (text: string) => void;
    placeholder: string;
    submitLabel: string;
    /** Why nothing can be typed; replaces the text box. */
    closed?: ComponentChildren;
    /** Sends what was typed. */
    onSubmit: (question: string) => void;
    /** Sends a follow-up question; without it they are not offered. */
    onAsk?: (question: string) => void;
    /** A link in the debate screen: another debate, or null for all of them. */
    onShowDebate?: (id: string | null) => void;
  },
) {
  const { state, page } = props;
  /** "Behind the scenes": show the model calls instead of the answers. */
  const [behind, setBehind] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const running = state.turns.some((t) => t.running);
  const effortAt = ASK_EFFORTS.findIndex((e) => e.id === state.effort);
  const atHome = !state.turns.length && !state.debate;
  /** Counts the changes made, so the debate on screen is drawn again after each. */
  const changes = state.turns.flatMap((t) => t.steps).filter((s) => s.type === 'tool' && s.approved && s.result.ok).length;
  /** Only the newest debate is drawn; the one before it may show an older state. */
  const debateTurn = state.turns.findLastIndex((t) => shownDebate(t) !== undefined);
  const debate = (id: string | null) => <Debate key={`${id}-${changes}`} id={id} theme={props.theme} onShow={props.onShowDebate} />;

  // Follow new steps and answers, unless the user has scrolled up to read.
  const following = useRef(true);
  const asked = useRef({ id: state.id, turns: state.turns.length });
  /** What was there when the chat was last on screen. */
  const seen = useRef<Turn[] | null>(null);
  useEffect(() => {
    const before = asked.current;
    asked.current = { id: state.id, turns: state.turns.length };
    if (before.id !== state.id) {
      // Another chat: from its start.
      places.current = { answer: 0, behind: null };
      following.current = false;
      listRef.current!.scrollTop = 0;
      if (atHome) setBehind(false);
    } else if (state.turns.length > before.turns) {
      places.current.behind = null;
      following.current = true;
    }
    if (!props.visible) return;
    // Only back from another tab or the settings: stay where the user was.
    const nothingNew = seen.current === state.turns;
    seen.current = state.turns;
    if (nothingNew || !following.current) return;
    // A finished answer is read from its start.
    if (state.turns.length) listRef.current?.lastElementChild?.scrollIntoView({ block: running ? 'end' : 'start', behavior: 'smooth' });
  }, [state.id, state.turns, props.visible]);

  // A new width moves everything: go back to the start of the debate.
  useEffect(() => {
    listRef.current?.querySelector('.ed-screen')?.scrollIntoView({ block: 'start' });
  }, [props.wide]);

  // Each view keeps its place. Behind the scenes first opens at the latest question.
  const places = useRef<{ answer: number; behind: number | null }>({ answer: 0, behind: null });
  function show(next: boolean) {
    if (next === behind) return;
    places.current[behind ? 'behind' : 'answer'] = listRef.current!.scrollTop;
    setBehind(next);
  }
  useLayoutEffect(() => {
    const place = places.current[behind ? 'behind' : 'answer'];
    if (place === null) listRef.current?.lastElementChild?.scrollIntoView({ block: 'start' });
    else listRef.current!.scrollTop = place;
  }, [behind]);

  // Something to ask about: ready to type.
  useEffect(() => {
    if (props.about && page && props.visible) inputRef.current?.focus();
  }, [props.about, !!page, props.visible]);

  const submit = () => props.draft.trim() && page && !running && props.onSubmit(props.draft.trim());

  function downloadLog() {
    const log = {
      app: `EasyDigest ${props.chat.kind === 'ask' ? 'Ask' : 'Debate'}`,
      saved: new Date().toISOString(),
      model: state.model,
      reasoning: state.effort,
      page: state.page ?? null,
      ...(state.debate ? { debate: state.debate } : {}),
      turns: state.turns.map(({ question, selected, steps, answer, error, seconds }) => ({ question, selected, seconds, steps, answer, error })),
      // The conversation in our own format; each step's `exchange` has the exact request and response.
      conversation: state.history.map((m) => (m.role === 'assistant' ? { role: m.role, text: m.text, calls: m.calls } : m)),
    };
    const url = URL.createObjectURL(new Blob([JSON.stringify(log, null, 2)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `easydigest-${props.chat.kind}-${Date.now()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const inspect = (steps: AskStep[], more: { earlier?: AskStep[]; running?: boolean; answerTitle?: string; intro?: string } = {}) => (
    <Inspector
      steps={steps}
      earlier={more.earlier ?? []}
      running={!!more.running}
      copy={props.copy}
      toolInput={(t) => argSummary(t.name, t.args)}
      toolOutput={resultSummary}
      answerTitle={more.answerTitle}
      intro={more.intro}
      onShowAnswer={() => show(false)}
    />
  );

  return (
    <div class="ed-ask" data-testid={props.chat.kind}>
      <div class="ed-ask-bar">
        <select
          class="ed-select is-compact"
          data-testid="ask-model"
          aria-label="Model"
          value={state.model}
          disabled={running}
          onChange={(e) => props.onModelChange((e.target as HTMLSelectElement).value)}
        >
          {MODELS.map((m) => (
            <option key={m.id} value={m.id}>
              {m.label}
            </option>
          ))}
        </select>
        <label class="ed-effort" title="How long the model thinks before each step. Higher is more thorough, slower and costs more.">
          <span>
            Reasoning <b data-testid="ask-effort-label">{ASK_EFFORTS[effortAt].label}</b>
          </span>
          <input
            type="range"
            min={0}
            max={ASK_EFFORTS.length - 1}
            step={1}
            value={effortAt}
            aria-label="Reasoning"
            aria-valuetext={ASK_EFFORTS[effortAt].label}
            data-testid="ask-effort"
            onInput={(e) => props.chat.setEffort(ASK_EFFORTS[Number((e.target as HTMLInputElement).value)].id)}
          />
        </label>
        <span class="ed-spacer" />
        <button class="ed-btn is-small" data-testid="ask-download" disabled={!state.turns.length} onClick={downloadLog}>
          Download log
        </button>
        {props.actions}
      </div>
      <div class="ed-ask-view">
        <div class="ed-tabs" role="tablist" aria-label="What to show">
          <button role="tab" data-testid="view-answer" aria-selected={!behind} onClick={() => show(false)}>
            {props.label}
          </button>
          <button role="tab" data-testid="view-behind" aria-selected={behind} onClick={() => show(true)}>
            Behind the scenes
          </button>
        </div>
        {behind && <span class="ed-ask-hint">Every request, response and tool run</span>}
        <span class="ed-spacer" />
        {!behind && (debateTurn >= 0 || state.debate) && (
          <button class="ed-btn is-small ed-wide-btn" data-testid="debate-wide" aria-pressed={props.wide} onClick={props.onWide}>
            {props.wide ? 'Narrow panel' : 'Side by side'}
          </button>
        )}
      </div>

      {props.chat.others.map((c) => (
        <Away key={c.id} chat={c} onOpen={() => props.chat.open(c.id)} />
      ))}

      <div
        class="ed-ask-list"
        ref={listRef}
        onWheel={(e) => {
          const el = listRef.current!;
          following.current = e.deltaY > 0 && el.scrollTop + el.clientHeight + e.deltaY >= el.scrollHeight - 40;
        }}
      >
        {props.note}
        {atHome && <div hidden={behind}>{props.home}</div>}
        {behind && !state.turns.length &&
          (atHome && props.homeSteps?.length ? (
            inspect(props.homeSteps, { intro: 'The page goes to the model, which looks for questions people disagree about.' })
          ) : (
            <p class="ed-screen-note" data-testid="behind-empty">
              Nothing has run yet. Every model call and tool run will appear here.
            </p>
          ))}
        {/* Only hidden behind the scenes: a debate would have to load again. */}
        {state.debate && debateTurn < 0 && (
          <div class="ed-turn" hidden={behind}>
            {debate(state.debate.id)}
          </div>
        )}
        {state.turns.map((t, i) => {
          const waiting = t.running && pendingApproval(t.steps);
          return (
            <div class="ed-turn" key={`${state.id}-${i}`} data-testid="ask-turn">
              <div class="ed-question">
                {t.selected && <blockquote>{t.selected}</blockquote>}
                {t.question}
              </div>
              {waiting && <Approval key={waiting.id} step={waiting} onDecide={(ok) => props.chat.decide(waiting.id, ok)} />}
              {behind
                ? inspect(t.steps, { earlier: state.turns.slice(0, i).flatMap((x) => x.steps), running: t.running, answerTitle: t.answer?.title })
                : t.running && !waiting && <Progress steps={t.steps} />}
              {/* Not in earlier turns: it may have been done since. */}
              {!behind && !t.running && i === state.turns.length - 1 && refused(t) && (
                <Refused
                  tool={refused(t)!}
                  library={props.library}
                  onSettings={props.onSettings}
                  onRetry={() => props.onAsk?.(RETRY[refused(t)!])}
                />
              )}
              {t.answer && (
                <div hidden={behind}>
                  <Answer answer={t.answer} onAsk={props.onAsk}>
                    {i === debateTurn && debate(shownDebate(t)!)}
                  </Answer>
                </div>
              )}
              {t.error && (
                <div class="ed-ask-error" role="alert" data-testid="ask-error">
                  {t.error.message}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {props.above}
      {props.closed ?? (
        <form
          class="ed-ask-input"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <textarea
            ref={inputRef}
            class="ed-input"
            data-testid="ask-input"
            rows={2}
            placeholder={page ? props.placeholder : 'Reading the page…'}
            value={props.draft}
            disabled={!page}
            onInput={(e) => props.setDraft((e.target as HTMLTextAreaElement).value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
                e.preventDefault();
                submit();
              }
            }}
          />
          {running ? (
            <button key="stop" class="ed-btn" data-testid="ask-stop" type="button" onClick={() => props.chat.cancel()}>
              Stop
            </button>
          ) : (
            <button key="ask" class="ed-btn is-primary" data-testid="ask-send" type="submit" disabled={!props.draft.trim() || !page}>
              {props.submitLabel}
            </button>
          )}
        </form>
      )}
    </div>
  );
}
