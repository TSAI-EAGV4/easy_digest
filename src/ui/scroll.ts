/** Whether something between the pointer and `root` can still scroll the way the wheel turns. */
export function canScroll(path: EventTarget[], root: Element, deltaX: number, deltaY: number): boolean {
  const room = (at: number, size: number, full: number, delta: number) => (delta > 0 ? at + size < full - 1 : delta < 0 && at > 0);
  for (const el of path) {
    if (el === root) return false;
    if (!(el instanceof Element)) continue;
    const { overflowX, overflowY } = getComputedStyle(el);
    if (/auto|scroll/.test(overflowY) && room(el.scrollTop, el.clientHeight, el.scrollHeight, deltaY)) return true;
    if (/auto|scroll/.test(overflowX) && room(el.scrollLeft, el.clientWidth, el.scrollWidth, deltaX)) return true;
  }
  return false;
}
