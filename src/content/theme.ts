// Decide whether the page looks light or dark, so the overlay can match it.
//
// We sample what is actually painted: at a 3×3 grid of viewport points, find the
// first element with an opaque background and measure its brightness. That works
// for sites with their own dark mode toggle, not just the OS setting.

type Theme = 'light' | 'dark';

function parseRgb(color: string): { r: number; g: number; b: number; a: number } | null {
  const m = color.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+%?))?\s*\)/);
  if (!m) return null;
  let a = m[4] === undefined ? 1 : parseFloat(m[4]);
  if (m[4]?.endsWith('%')) a /= 100;
  return { r: +m[1], g: +m[2], b: +m[3], a };
}

/** Relative luminance, 0 (black) … 1 (white). */
export function luminance(color: string): number | null {
  const c = parseRgb(color);
  if (!c || c.a < 0.5) return null;
  const lin = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
}

function canvasTheme(): Theme {
  // With transparent html/body, the browser canvas shows: dark only if the page opts into it.
  const scheme = getComputedStyle(document.documentElement).colorScheme || '';
  const prefersDark = matchMedia('(prefers-color-scheme: dark)').matches;
  if (scheme.includes('dark') && (!scheme.includes('light') || prefersDark)) return 'dark';
  return 'light';
}

export function detectPageTheme(): Theme {
  const samples: number[] = [];
  const w = innerWidth;
  const h = innerHeight;
  for (const fx of [0.2, 0.5, 0.8]) {
    for (const fy of [0.2, 0.5, 0.8]) {
      const stack = document.elementsFromPoint(w * fx, h * fy);
      let found: number | null = null;
      for (const el of stack) {
        if (el.tagName === 'EASYDIGEST-ROOT') continue;
        found = luminance(getComputedStyle(el).backgroundColor);
        if (found !== null) break;
      }
      if (found !== null) samples.push(found);
    }
  }

  if (samples.length >= 3) {
    samples.sort((a, b) => a - b);
    const median = samples[Math.floor(samples.length / 2)];
    return median < 0.2 ? 'dark' : 'light';
  }

  // Few opaque backgrounds: look at the canvas and the main text colour.
  const text = luminance(getComputedStyle(document.body ?? document.documentElement).color);
  if (text !== null && text > 0.6) return 'dark';
  return canvasTheme();
}
