// Makes room for the panel: the page is squeezed into the space left of it, so both can
// be used at the same time. Everything is undone when the panel closes.
//
// A margin on <html> narrows the normal page. Elements placed against the window itself
// (fixed headers, chat buttons, full-window apps) ignore that, so they are fitted one by one.

const SCAN_MS = 300;

/** Elements we changed, with their own inline values. */
const changed = new Map<HTMLElement, Map<string, [value: string, priority: string]>>();
let space = 0; // px taken by the panel; 0 = off
let timer = 0;
let observer: MutationObserver | null = null;

function set(el: HTMLElement, prop: string, value: string) {
  const saved = changed.get(el) ?? new Map();
  changed.set(el, saved);
  if (!saved.has(prop)) saved.set(prop, [el.style.getPropertyValue(prop), el.style.getPropertyPriority(prop)]);
  el.style.setProperty(prop, value, 'important');
}

function restore(el: HTMLElement) {
  changed.get(el)?.forEach(([value, priority], prop) => {
    if (value) el.style.setProperty(prop, value, priority);
    else el.style.removeProperty(prop);
  });
  changed.delete(el);
}

/** Placed against the window, not against another element of the page. */
function onWindow(el: HTMLElement): boolean {
  const { position } = getComputedStyle(el);
  if (position === 'fixed') return true;
  if (position !== 'absolute') return false;
  const parent = el.offsetParent;
  return !parent || (parent === document.body && getComputedStyle(parent).position === 'static');
}

/** Shrink or move an element so that it ends where the panel starts. */
function fit(el: HTMLElement) {
  const limit = innerWidth - space;
  let r = el.getBoundingClientRect();
  // Fits already, is hidden, or waits outside the window (a closed drawer).
  if (!r.width || !r.height || r.right <= limit + 1 || r.left >= innerWidth - 1) return;
  set(el, 'transition', 'none');
  if (r.width > limit) {
    const width = limit - Math.max(0, r.left);
    set(el, 'min-width', '0');
    set(el, 'max-width', `${width}px`);
    r = el.getBoundingClientRect();
    if (r.width > width + 1) {
      set(el, 'max-width', `${Math.max(0, 2 * width - r.width)}px`); // padding came on top
      r = el.getBoundingClientRect();
    }
  }
  if (r.right > limit + 1) set(el, 'translate', `${limit - r.right}px 0`);
}

function narrowPage() {
  const html = document.documentElement;
  set(html, 'width', 'auto');
  set(html, 'min-width', '0');
  set(html, 'margin-right', `${space}px`);
}

/** Look for elements to fit; pages add them and change them while in use. */
function scan() {
  timer = 0;
  if (!space) return;
  narrowPage(); // some sites rewrite <html style>
  const html = document.documentElement;
  for (const el of [...changed.keys()]) {
    if (el !== html && (!el.isConnected || !onWindow(el))) restore(el);
  }
  for (const el of document.body?.querySelectorAll<HTMLElement>('*') ?? []) {
    if (el instanceof HTMLElement && !changed.has(el) && onWindow(el)) fit(el);
  }
}

function scanSoon() {
  if (!timer) timer = window.setTimeout(scan, SCAN_MS);
}

/** Leave `px` on the right for the panel; 0 gives the page its full width back. */
export function squeezePage(px: number) {
  if (px === space) return;
  const starting = !space;
  space = px;
  const fitted = [...changed.keys()].filter((el) => el !== document.documentElement);
  if (!px) {
    observer?.disconnect();
    observer = null;
    window.clearTimeout(timer);
    timer = 0;
    [...changed.keys()].forEach(restore);
    return;
  }
  narrowPage();
  if (starting) {
    scan();
    observer = new MutationObserver(scanSoon);
    observer.observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'hidden', 'open'] });
  } else {
    // Dragging the edge: refit what we know now, look for more shortly after.
    for (const el of fitted) {
      restore(el);
      fit(el);
    }
    scanSoon();
  }
}
