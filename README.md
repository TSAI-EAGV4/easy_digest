# EasyDigest

A Chrome extension that reads any web page and turns it into a calm, **zoomable digest**.
Zoom out for the gist, zoom in to go deeper — on the whole digest or on a single point.

TSAI EAG V4 · Session 1 assignment. Full design: [SPEC.md](SPEC.md).

## What it does

Click the toolbar icon (or press **Alt+Shift+D**) on any page with text. An overlay slides in with:

- a 1–3 line **overview**
- a numbered list of **`Heading: one or two lines`** key points
- a 1–2 line **conclusion**

Then change the depth:

| Level | View |
|---|---|
| −3 | One-line takeaway |
| −2 | Three bullets |
| −1 | Outline |
| **0** | **Default** (overview → points → conclusion) |
| +1 | Each point explained in a short paragraph |
| +2 | Sub-points, key figures and quotes |
| +3 | Section-by-section walkthrough |

| Action | How |
|---|---|
| Zoom the whole digest | **+ / −** buttons (top right), the level dots, or the `+` / `-` keys |
| Zoom one point | Hover it (a box and a − / + toolbar appear), then **pinch**, **Ctrl/⌘ + scroll**, or click − / + |
| Zoom with the gesture, whole article | Hover outside the points (a dashed "Whole article" box appears), then pinch or Ctrl/⌘ + scroll. Hold Ctrl/⌘ to see which box will zoom |
| Read / scroll | Plain scroll — the page underneath never moves |
| See it on the page | Hover a point → **source** icon. The page scrolls to the passage and highlights it |
| Make the panel wider | Drag its **left edge** (double-click it to reset). The width is remembered |
| Close | **✕**, **Esc**, or click the toolbar icon again |

Also: estimated reading time per view, Copy as Markdown, Regenerate, a theme that matches the page
(light or dark, or forced in settings), and a per-page cache so reopening a page is instant.

**Speed:** the default view streams in as it is written — first text in about 1 s, full view in about
6–9 s on real pages (3–7 s with priority processing). The zoomed-out levels are written at the same time,
and each point's +1 detail right after.

## Setup

Requires Node 20+ and Chrome 120+.

```bash
npm install
```

Put your OpenAI key in `.env` (git-ignored):

```bash
cp .env.example .env   # then set OPENAI_API_KEY=sk-...
```

Build:

```bash
npm run build
```

Load it in Chrome:

1. Open `chrome://extensions`
2. Turn on **Developer mode** (top right)
3. Click **Load unpacked** and choose the `dist/` folder
4. Pin EasyDigest from the puzzle-piece menu

After changing code, run `npm run build` again and click the reload icon on the extension card.
`npm run watch` rebuilds on every save.

> The key is copied into `dist/background.js` at build time, so never share or commit `dist/`
> (it is git-ignored). You can also leave `.env` empty and paste a key in the extension's settings.

## Settings

Open the ⚙ icon in the overlay (or right-click the toolbar icon → Options):

- **Model** — dropdown filled from the models your key can use (default `gpt-6-luna`), or a custom id
- **Reasoning effort** — low / **medium** (default) / high
- **Fast first view** — on by default: writes the default view without reasoning so it starts in about a
  second; the other levels and +2/+3 still use the effort above
- **Priority processing** — off by default: OpenAI priority tier, about 40% faster, billed at a higher rate
- **Theme** — **Match page** (default) / Light / Dark
- **API key** — optional; overrides the key built in from `.env`
- **Clear cached digests**

## How it works

```
toolbar click ─▶ background worker ─▶ injects content script (activeTab)
                       │                    │
                       │                    ├─ extracts text (Readability, visible-text fallback)
                       │                    ├─ overlay UI (Preact in Shadow DOM)
                       │                    └─ jump-to-source (CSS Custom Highlight API)
                       │
                       ├─ OpenAI Responses API, streamed, strict JSON schema
                       │    core    → default view, streamed over a port and drawn as it arrives
                       │    overview levels → −3, −2, −1 overview, in parallel with core
                       │    point details   → each point's −1 gist and +1 detail, right after core
                       │    deepen  → +2 / +3 only for the points you zoom into
                       └─ cache in chrome.storage.local (URL + text hash + model, 50 pages)
```

| Folder | Contents |
|---|---|
| `src/background/` | toggle, OpenAI client, prompts, JSON schemas, cache, settings |
| `src/content/` | content script entry, text extraction, quote location / highlight |
| `src/ui/` | overlay app, point, zoom control, settings, styles |
| `src/shared/` | types, messages, pure helpers and level views (unit-tested) |
| `scripts/` | build, icon generator, real-site check, visual QA screenshots |
| `tests/` | unit tests (Vitest) and end-to-end tests (Playwright) |

Permissions: `activeTab`, `scripting`, `storage`, and `https://api.openai.com/*` only.

## Tests

```bash
npm test            # unit tests
npm run test:e2e    # builds a test build and drives the real extension in Chromium
```

The end-to-end tests call the real OpenAI API with your key (a few cents per run). First run:
`npx playwright install chromium`.

Other checks:

```bash
npm run build:test && node scripts/sites-check.mjs site-check     # digest 6 real websites
npm run build:test && node scripts/qa-screens.mjs qa-screens      # screenshot every UI state
```
