// Toolbar click / Alt+Shift+D → open or close the overlay in the active tab.

import { preconnect } from './llm/harness';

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

export async function toggleOverlay(tab: chrome.tabs.Tab): Promise<'toggled' | 'restricted'> {
  const tabId = tab.id;
  if (tabId === undefined || isRestricted(tab.url)) {
    await flagRestricted(tabId);
    return 'restricted';
  }
  // Open the connection to OpenAI now, while the page is injected and read.
  preconnect();
  try {
    await chrome.tabs.sendMessage(tabId, { type: 'toggle' });
    return 'toggled';
  } catch {
    // Not injected yet (or the page was reloaded): inject, then toggle.
  }
  try {
    await chrome.scripting.executeScript({ target: { tabId }, files: ['content.js'] });
    await chrome.tabs.sendMessage(tabId, { type: 'toggle' });
    return 'toggled';
  } catch {
    const blockedFile = tab.url?.startsWith('file:') && !(await chrome.extension.isAllowedFileSchemeAccess());
    await flagRestricted(
      tabId,
      blockedFile ? 'To read local files, turn on "Allow access to file URLs" for EasyDigest in chrome://extensions.' : undefined,
    );
    return 'restricted';
  }
}
