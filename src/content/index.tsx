// Content script: injected on demand by the background worker when the user
// clicks the toolbar icon. Mounts the overlay in a Shadow DOM and toggles it.

import { render } from 'preact';
import css from '../ui/styles.css';
import { App, type PageHost } from '../ui/App';
import { backgroundApi } from '../ui/api';
import { PageChats } from '../ui/chat';
import { send, type ContentMessage } from '../shared/messages';
import type { HistoryTab } from '../shared/types';
import { normalizeUrl } from '../shared/util';
import { extractLinks } from './extract';
import { canLocate, clearHighlight, jumpTo } from './locate';
import { readPage } from './read';
import { squeezePage } from './squeeze';
import { detectPageTheme } from './theme';

const TAG = 'easydigest-root';

let hostEl: HTMLElement | null = null;
let initialHistory: HistoryTab | undefined;
let openHistory: ((tab: HistoryTab) => void) | null = null;
let requestClose: (() => void) | null = null;
/** Text to ask about, from the right-click menu: read by the overlay when it opens… */
let firstSelection = '';
/** …or handed to it when it is already open. */
let askAbout: ((text: string) => void) | null = null;

async function copy(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Clipboard API needs focus + a secure context; fall back to execCommand.
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:-1000px;opacity:0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  }
}

/** The chats of each page shown in this document (sites like YouTube change page without a reload). */
const chats = new Map<string, PageChats>();

async function chatsForPage(): Promise<PageChats> {
  const url = normalizeUrl(location.href);
  const saved = chats.has(url) ? null : await send({ type: 'loadPage', url }).catch(() => null);
  let page = chats.get(url);
  if (!page) {
    page = new PageChats(
      {
        api: backgroundApi,
        save: (chat, shown) => void send({ type: 'saveChat', url, chat, shown }).catch(() => {}),
        load: (id) => send({ type: 'openChat', id }).catch(() => null),
      },
      (view) => void send({ type: 'saveView', url, view }).catch(() => {}),
      saved,
    );
    chats.set(url, page);
  }
  return page;
}

const WIDTH_KEY = 'panelWidth';

const host: PageHost = {
  pageTheme: 'light',
  panelWidth: 0,
  savePanelWidth(w) {
    host.panelWidth = w;
    try {
      chrome.storage.local.set({ [WIDTH_KEY]: w }).catch(() => {});
    } catch {
      // The extension was reloaded; the width still applies to this panel.
    }
  },
  read: readPage,
  links: () => extractLinks(document),
  canLocate,
  jump: jumpTo,
  clearHighlight,
  squeezePage,
  copy,
  isMac: /Mac|iPhone|iPad/.test(navigator.platform),
};

let panelContainer: HTMLDivElement | null = null;

function unmount() {
  if (!hostEl) return;
  const container = panelContainer;
  panelContainer = null;
  try {
    if (container) render(null, container);
  } catch {
    // The extension was reloaded: its ports are gone, but the panel still has to go.
  }
  hostEl.remove();
  hostEl = null;
  requestClose = null;
  askAbout = null;
  firstSelection = '';
  initialHistory = undefined;
  openHistory = null;
  squeezePage(0);
  clearHighlight();
}

function mount() {
  // Measure the page's look before our overlay covers it.
  try {
    host.pageTheme = detectPageTheme();
  } catch {
    host.pageTheme = 'light';
  }
  hostEl = document.createElement(TAG);
  hostEl.setAttribute('style', 'all: initial; position: fixed; inset: 0; z-index: 2147483647; pointer-events: none;');
  // Covers the window but lets clicks through; only the panel takes them (styles.css).
  hostEl.tabIndex = -1;
  const shadow = hostEl.attachShadow({ mode: __TEST_BUILD__ ? 'open' : 'closed' });

  // Keep the page's own keyboard shortcuts from reacting to typing in the overlay.
  for (const type of ['keydown', 'keyup', 'keypress']) {
    hostEl.addEventListener(type, (e) => e.stopPropagation());
  }

  const style = document.createElement('style');
  style.textContent = css;
  shadow.appendChild(style);
  const container = document.createElement('div');
  panelContainer = container;
  shadow.appendChild(container);
  document.documentElement.appendChild(hostEl);

  const el = hostEl;
  // The saved width is read before the first paint, so the panel opens at its size.
  const width = chrome.storage.local
    .get(WIDTH_KEY)
    .then((v) => (host.panelWidth = Number(v[WIDTH_KEY]) || 0))
    .catch(() => 0);
  Promise.all([chatsForPage(), width]).then(([chats]) => {
    if (hostEl !== el) return; // closed meanwhile
    render(
    <App
      api={backgroundApi}
      host={host}
      chats={chats}
      hostEl={el}
      onClose={unmount}
      registerClose={(fn) => (requestClose = fn)}
      initialSelection={firstSelection}
      initialHistory={initialHistory}
      registerHistory={(fn) => (openHistory = fn)}
      registerAsk={(fn) => (askAbout = fn)}
    />,
    container,
  );
  });
}

function toggle() {
  if (hostEl) {
    if (requestClose) requestClose();
    else unmount();
  } else {
    mount();
  }
}

/** The worker injects this script only when no copy of it answers: the first time, and after the
 * extension was reloaded or updated. An older copy can't reach the extension any more, so it leaves. */
const REPLACED = 'easydigest-replaced';
document.dispatchEvent(new Event(REPLACED));

function onMessage(msg: ContentMessage, _sender: unknown, sendResponse: (r: unknown) => void) {
  if (msg.type === 'toggle') {
    const wasOpen = !!hostEl;
    toggle();
    sendResponse({ ok: true, opened: !wasOpen && !!hostEl });
  } else if (msg.type === 'ask') {
    const wasOpen = !!hostEl;
    if (askAbout) askAbout(msg.selected);
    else {
      firstSelection = msg.selected;
      initialHistory = undefined;
      if (!hostEl) mount();
    }
    sendResponse({ ok: true, opened: !wasOpen && !!hostEl });
  } else if (msg.type === 'openHistory') {
    const wasOpen = !!hostEl;
    if (openHistory) openHistory(msg.tab);
    else {
      firstSelection = '';
      initialHistory = msg.tab;
      if (!hostEl) mount();
    }
    sendResponse({ ok: true, opened: !wasOpen && !!hostEl });
  } else if (msg.type === 'askChatDeleted') {
    for (const page of chats.values()) page.ask.discard(msg.id);
    sendResponse({ ok: true });
  } else if (msg.type === 'debateDeleted') {
    for (const page of chats.values()) page.debate.discardDebate(msg.id);
    sendResponse({ ok: true });
  } else if (msg.type === 'signedOut') {
    unmount();
    for (const page of chats.values()) {
      page.ask.closeRuns();
      page.debate.closeRuns();
    }
    chats.clear();
    sendResponse({ ok: true });
  } else if (msg.type === 'getPageTheme') {
    // Use the reader's own theme sample while it is open.
    sendResponse(hostEl ? host.pageTheme : null);
  } else if (msg.type === 'ping') {
    sendResponse({ ok: true });
  }
}
chrome.runtime.onMessage.addListener(onMessage);

document.addEventListener(
  REPLACED,
  () => {
    unmount();
    chrome.runtime?.onMessage?.removeListener(onMessage);
  },
  { once: true },
);
