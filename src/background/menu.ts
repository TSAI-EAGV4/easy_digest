// Right-click on selected text → "Ask EasyDigest about …" → the Ask tab with that text.

import { sendToOverlay } from './toggle';

const ASK_ID = 'ask-selection';
/** Enough for a long passage; the agent can search the page for the rest. */
const MAX_SELECTION = 4000;

export function createMenu() {
  chrome.contextMenus.removeAll(() => {
    // Chrome puts the (shortened) selected text in place of %s.
    chrome.contextMenus.create({ id: ASK_ID, title: 'Ask EasyDigest about “%s”', contexts: ['selection'] });
  });
}

export async function onMenuClick(info: chrome.contextMenus.OnClickData, tab?: chrome.tabs.Tab) {
  const selected = info.selectionText?.trim().slice(0, MAX_SELECTION);
  if (info.menuItemId !== ASK_ID || !selected) return;
  // In Chrome's PDF viewer the click may come without a usable tab: it is the active one.
  if (!tab || tab.id === undefined || tab.id < 0) {
    [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  }
  if (tab) await sendToOverlay(tab, { type: 'ask', selected });
}
