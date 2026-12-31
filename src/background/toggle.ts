// Toolbar click / Alt+Shift+D → open or close the overlay in the active tab.
// The right-click menu (menu.ts) opens it the same way, on the Ask tab.

import type { ContentMessage } from '../shared/messages';
import { preconnect } from './llm/harness';
import { usageReporter } from './usage';

const RESTRICTED = [
  /^chrome:/,
  /^chrome-extension:/,
  /^edge:/,
  /^about:/,
  /^devtools:/,
  /^view-source:/,
  /^https:\/\/chromewebstore\.google\.com\//,
  /^https:\/\/chrome\.google\.com\/webstore/,
];

export function isRestricted(url: string | undefined): boolean {
  if (!url) return false; // unknown: try anyway
  return RESTRICTED.some((re) => re.test(url));
}

async function flagRestricted(tabId: number | undefined, title = "EasyDigest can't run on this page.") {
  if (tabId === undefined) return;
  await chrome.action.setBadgeBackgroundColor({ tabId, color: '#A4473B' });
  await chrome.action.setBadgeText({ tabId, text: '!' });
  await chrome.action.setTitle({ tabId, title });
  setTimeout(() => {
    chrome.action.setBadgeText({ tabId, text: '' }).catch(() => {});
    chrome.action.setTitle({ tabId, title: 'EasyDigest this page (Alt+Shift+D)' }).catch(() => {});
  }, 4000);
}

export const toggleOverlay = (tab: chrome.tabs.Tab) => sendToOverlay(tab, { type: 'toggle' });

/** Sends a message to the page's overlay script, injecting it first if needed. */
export async function sendToOverlay(tab: chrome.tabs.Tab, message: ContentMessage): Promise<'sent' | 'restricted'> {
  const tabId = tab.id;
  if (tabId === undefined || isRestricted(tab.url)) {
    await flagRestricted(tabId);
    return 'restricted';
  }
  const report = await usageReporter();
  const deliver = async () => {
    const reply = await chrome.tabs.sendMessage<ContentMessage, { opened?: boolean }>(tabId, message);
    if (reply?.opened) report?.('panel_open');
  };
  // Open the connection to OpenAI now, while the page is injected and read.
  if (message.type !== 'openHistory') preconnect();
  try {
    await deliver();
    return 'sent';
  } catch {
    // Not injected yet (or the page was reloaded): inject, then send again.
  }
  try {
    await chrome.scripting.executeScript({ target: { tabId }, files: ['content.js'] });
    await deliver();
    return 'sent';
  } catch {
    const blockedFile = tab.url?.startsWith('file:') && !(await chrome.extension.isAllowedFileSchemeAccess());
    await flagRestricted(
      tabId,
      blockedFile ? 'To read local files, turn on "Allow access to file URLs" for EasyDigest in chrome://extensions.' : undefined,
    );
    return 'restricted';
  }
}
