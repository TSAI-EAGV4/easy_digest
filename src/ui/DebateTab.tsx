// The Debate tab: what other people think about a question this page takes a side on. It starts
// with questions to pick from and every debate saved before, whichever page it was about.

import { useEffect, useRef, useState } from 'preact/hooks';
import { send } from '../shared/messages';
import { isReviewerModelError, type DebateRef, type Result, type SavedDebate, type Topics } from '../shared/types';
import { normalizeUrl } from '../shared/util';
import { ChatView, isElsewhere, type ChatProps } from './ChatView';
import { debatePrompt, questionIn } from './debatePrompt';
import { HistoryItem } from './HistoryItem';

const LOST: Result<never> = { ok: false, error: { code: 'unknown', message: 'EasyDigest was updated or reloaded. Refresh this page and try again.' } };
const SIDES: Record<string, string> = { yes: 'yes', no: 'no', depends: 'it depends', for: 'yes', against: 'no', mixed: 'it depends' };
const plain = (s: string) => s.toLowerCase().replace(/ß/g, 'ss').replace(/ς/g, 'σ').replace(/[^\p{L}\p{N}]/gu, '');
const site = (url: string) => (URL.canParse(url) && new URL(url).hostname.replace(/^www\./, '')) || 'local file';
const day = (iso: string) => new Date(iso).toLocaleDateString([], { day: 'numeric', month: 'short' });

export function DebateTab(props: ChatProps) {
  const { chat, state, page } = props;
  const [draft, setDraft] = useState('');
  const [count, setCount] = useState(3);
  const [saved, setSaved] = useState<Result<SavedDebate[]> | null>(null);
  const [topics, setTopics] = useState<Result<Topics> | null>(null);
  const [deleteNotice, setDeleteNotice] = useState('');
  const savedHeading = useRef<HTMLHeadingElement>(null);
  const savedRequest = useRef(0);
  const starting = useRef(false);
  /** The start has two parts: questions for a new debate, and the saved ones. */
  const [list, setList] = useState<'new' | 'saved' | null>(() => props.historyRequest === undefined ? null : 'saved');
  const lastHistoryRequest = useRef<number | undefined>(undefined);
  const openingHistory = props.historyRequest !== undefined && props.historyRequest !== lastHistoryRequest.current;
  const atHome = !state.turns.length && !state.debate;
  const running = state.turns.some((t) => t.running);
  const debates = saved?.ok ? saved.data : [];
  const here = (d: DebateRef) => !!page && normalizeUrl(d.page_url) === normalizeUrl(page.url);

  async function loadSaved() {
    const request = ++savedRequest.current;
    const result = await send({ type: 'listDebates' }).catch(() => LOST);
    if (request === savedRequest.current) setSaved(result);
    return result;
  }

  async function deleteSaved(id: string): Promise<boolean> {
    const result = await send({ type: 'deleteDebate', id }).catch(() => LOST);
    if (!result.ok) return false;
    setDeleteNotice('Debate deleted.');
    setSaved((previous) => previous?.ok ? { ...previous, data: previous.data.filter((d) => d.id !== id) } : previous);
    savedHeading.current?.focus();
    void loadSaved();
    return true;
  }

  const finding = useRef(false);
  /** `fresh`: other questions than before. */
  function loadTopics(fresh = false) {
    if (!page?.text || finding.current) return;
    finding.current = true;
    setTopics(null);
    const besides = fresh ? [...debates.filter(here), ...(state.debate && here(state.debate) ? [state.debate] : [])].map((d) => d.question) : undefined;
    send({ type: 'topics', page, besides })
      .then(setTopics, () => setTopics(LOST))
      .finally(() => (finding.current = false));
  }
  const finished = chat.others.filter((c) => !c.turns.some((t) => t.running)).length;

  useEffect(() => {
    if (props.visible && atHome) loadSaved();
  }, [props.visible, atHome, finished, props.historyRequest]);
  useEffect(() => {
    if (!openingHistory) return;
    lastHistoryRequest.current = props.historyRequest;
    if (atHome) setList('saved');
    else home();
  }, [props.historyRequest]);
  useEffect(() => {
    if (props.visible && atHome && !list && !openingHistory && page && saved?.ok) {
      setList(saved.data.some(here) ? 'saved' : 'new');
    }
  }, [props.visible, atHome, list, openingHistory, page, saved]);
  useEffect(() => {
    if (props.visible && atHome && list === 'new' && !openingHistory && !topics) loadTopics();
  }, [props.visible, atHome, list, openingHistory, page?.url]);

  async function start(question: string) {
    if (!page || chat.running || starting.current) return;
    starting.current = true;
    const chatId = chat.state.id;
    try {
      const latest = await loadSaved();
      if (!latest.ok || chat.state.id !== chatId || chat.running) return;
      const existing = latest.data.find((d) => here(d) && plain(d.question) === plain(question));
      setDraft('');
      if (existing) await openMatched(existing, chatId);
      else chat.ask(debatePrompt(question, count), '', page, props.links(), question);
    } finally {
      starting.current = false;
    }
  }

  function ask(question: string) {
    if (!page || running) return;
    setDraft('');
    chat.ask(question, '', page, props.links());
  }

  async function openMatched(debate: DebateRef, expectedChat = chat.state.id) {
    if (await open(debate, expectedChat)) {
      void send({ type: 'performanceView', feature: 'debate', model: chat.state.model, level: null, reused: true }).catch(() => {});
    }
  }

  /** Opens a saved debate with the chat that made it, if that is still kept. */
  async function open(d: DebateRef, expectedChat?: string) {
    const going = chat.others.find((c) => c.debate?.id === d.id && c.debate.question === d.question);
    if (going) return chat.open(going.id, expectedChat);
    const chats = await send({ type: 'listChats', kind: 'debate' }).catch(() => []);
    // Ids start again in another library file, so the question must match too.
    const made = chats.find((c) => c.debate?.id === d.id && c.debate.question === d.question);
    if (made && await chat.open(made.id, expectedChat)) return true;
    if (expectedChat && chat.state.id !== expectedChat) return false;
    chat.openDebate({ id: d.id, question: d.question, page_title: d.page_title, page_url: d.page_url });
    return true;
  }

  /** A link inside the debate screen. */
  async function onShow(id: string | null) {
    const r = id ? await send({ type: 'listDebates' }).catch(() => LOST) : null;
    const d = r?.ok ? r.data.find((x) => x.id === id) : undefined;
    if (d) await open(d);
    else home();
  }

  /** Back to the start, at the saved debates. */
  function home() {
    setList('saved');
    chat.reset();
  }

  /** Back to the start, with new questions to pick from. */
  function another() {
    setList('new');
    loadTopics(true);
    chat.reset();
  }

  const ready = !!page && !!saved?.ok;
  return (
    <ChatView
      {...props}
      label="Debate"
      draft={draft}
      setDraft={setDraft}
      placeholder={atHome ? 'Or type your own question to debate…' : 'Ask about this debate…'}
      submitLabel={atHome ? 'Debate' : 'Ask'}
      onSubmit={atHome ? start : ask}
      onAsk={ask}
      onShowDebate={onShow}
      homeSteps={topics?.ok ? [topics.data.step] : undefined}
      actions={
        <>
          <button class="ed-btn is-small" data-testid="all-debates" disabled={atHome} onClick={home}>
            My Debates
          </button>
          <button class="ed-btn is-small" data-testid="new-debate" disabled={atHome || !page} onClick={another}>
            New debate
          </button>
        </>
      }
      note={
        isElsewhere(state.debate && { url: state.debate.page_url }, page) && (
          <p class="ed-elsewhere" data-testid="elsewhere">
            This debate is about another page:{' '}
            <a href={state.debate!.page_url} target="_blank" rel="noopener noreferrer">
              {state.debate!.page_title}
            </a>
          </p>
        )
      }
      home={
        <div class="ed-home">
          {saved && !saved.ok && (
            <div class="ed-ask-error" role="alert" data-testid="debate-problem">
              {saved.error.message}{' '}
              <button class="ed-link-btn" data-testid="debate-retry" onClick={loadSaved}>
                Try again
              </button>
            </div>
          )}
          <div class="ed-segment" role="group" aria-label="New or saved debates">
            <button data-testid="list-new" aria-pressed={list === 'new'} onClick={() => setList('new')}>
              New debate
            </button>
            <button data-testid="list-saved" aria-pressed={list === 'saved'} onClick={() => setList('saved')}>
              My Debates{debates.length > 0 && ` (${debates.length})`}
            </button>
          </div>
          {list === 'new' && (
          <section>
            <h3>What do others think?</h3>
            <p>Pick a question this page takes a side on. You'll see its view next to what other sources say.</p>
            <div class="ed-debate-row">
              <span>Compare with</span>
              <div class="ed-segment" role="group" aria-label="Number of sources">
                {[3, 5].map((n) => (
                  <button key={n} aria-pressed={count === n} data-testid={`debate-${n}`} onClick={() => setCount(n)}>
                    {n} sources
                  </button>
                ))}
              </div>
            </div>
            {page && !page.text ? (
              <p>There is no text on this page to find questions in. You can type your own below.</p>
            ) : !topics ? (
              <p class="ed-progress" role="status" data-testid="topics-loading">
                <span class="ed-spinner" />
                Finding questions worth debating…
              </p>
            ) : !topics.ok ? (
              <p data-testid="topics-error" role="alert">
                {isReviewerModelError(topics.error.code) ? topics.error.message : (
                  <>
                    Couldn't suggest questions. {topics.error.message}{' '}
                    <button class="ed-link-btn" onClick={() => loadTopics()}>Try again</button>
                  </>
                )}
              </p>
            ) : topics.data.topics.length === 0 ? (
              <p data-testid="topics-none">This page doesn't take a side on anything people argue about. You can type your own question below.</p>
            ) : (
              <>
              {topics.data.noNew && <p data-testid="topics-no-new">There are no new questions on this page, so here are the ones from before. You can also type your own.</p>}
              <ul class="ed-topics">
                {topics.data.topics.map((t) => {
                  const before = debates.find((d) => here(d) && plain(d.question) === plain(t.question));
                  const going = chat.others.find((c) => plain(questionIn(c.turns[0].question)) === plain(t.question));
                  return (
                    <li key={t.question}>
                      <button data-testid="topic" disabled={!ready} onClick={() => (going ? chat.open(going.id) : before ? openMatched(before) : start(t.question))}>
                        <b>{t.question}</b>
                        <span>
                          This page says <em class={`is-${t.side}`}>{SIDES[t.side]}</em>. {t.why}
                        </span>
                        {(going || before) && <span class="ed-side">{going ? 'Being researched, click to open' : 'Saved, click to open'}</span>}
                      </button>
                    </li>
                  );
                })}
              </ul>
              </>
            )}
          </section>
          )}
          {(list === null || (list === 'saved' && !saved)) && saved?.ok !== false && <p role="status">Loading your debates…</p>}
          {list === 'saved' && saved?.ok && (
            <section data-testid="my-debates">
              <h3 tabIndex={-1} ref={savedHeading}>My Debates</h3>
              <p>{debates.length ? 'Every debate you saved, from any page.' : 'Nothing saved yet. Debates are kept here, whichever page you are on.'}</p>
              {deleteNotice && <p role="status">{deleteNotice}</p>}
              <ul class="ed-saved-list">
                {debates.map((d) => (
                  <HistoryItem
                    key={d.id}
                    title={d.question}
                    meta={`${here(d) ? 'This page' : `${d.page_title}, ${site(d.page_url)}`} · ${d.sources.length} source${d.sources.length === 1 ? '' : 's'} · ${day(d.updated)}`}
                    testId="saved-debate"
                    deleteTestId="delete-saved-debate"
                    onOpen={() => void open(d)}
                    onDelete={() => deleteSaved(d.id)}
                  />
                ))}
              </ul>
            </section>
          )}
        </div>
      }
    />
  );
}
