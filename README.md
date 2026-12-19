# EasyDigest

A Chrome extension that reads any web page and turns it into a calm, **zoomable digest**.
Zoom out for the gist, zoom in to go deeper — on the whole digest or on a single point.

TSAI EAG V4 · Session 1 assignment. Full design: [SPEC.md](SPEC.md).

![EasyDigest thumbnail](assets/easydigest-thumbnail.png)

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

Pick the model and put your keys in `.env` (git-ignored):

```bash
cp .env.example .env
```

```bash
EASYDIGEST_MODEL=claude-haiku-5-5   # or an OpenAI model such as gpt-6-luna
OPENAI_API_KEY=sk-...               # for OpenAI models
ANTHROPIC_API_KEY=sk-ant-...        # for Claude models
```

Models whose name starts with `claude` use the Anthropic API with `ANTHROPIC_API_KEY`; all others use
OpenAI with `OPENAI_API_KEY`. Rebuild after editing `.env`. A model picked in Settings wins until
`EASYDIGEST_MODEL` changes.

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

- **Model** — dropdown of the OpenAI and Claude models your keys can use (default: `EASYDIGEST_MODEL`), or a custom id
- **Reasoning effort** — low / **medium** (default) / high
- **Fast first view** — on by default: writes the default view without reasoning so it starts in about a
  second; the other levels and +2/+3 still use the effort above
- **Priority processing** — off by default: OpenAI priority tier, about 40% faster, billed at a higher rate
- **Theme** — **Match page** (default) / Light / Dark
- **API key** — optional; overrides the `.env` key for the selected model's provider
- **Clear cached digests**

## How it works

### Architecture

The page never sees the API key: the content script only reads the page and draws the overlay,
and every model call goes through the background service worker.

```mermaid
flowchart LR
  user(["You: toolbar icon or Alt+Shift+D"])

  subgraph tab["Web page tab"]
    direction TB
    cs["Content script<br/>injected on demand (activeTab)"]
    extract["Text extraction<br/>Readability + visible-text fallback"]
    theme["Page theme detection<br/>samples background colour"]
    ui["Overlay UI<br/>Preact in a Shadow DOM"]
    locate["Jump to source<br/>CSS Custom Highlight API"]
    cs --> extract
    cs --> theme
    cs --> ui
    ui --> locate
  end

  subgraph ext["Extension background (MV3 service worker)"]
    direction TB
    toggle["Toggle + inject"]
    router["Digest port + message router"]
    calls["Model calls<br/>core · overview levels · point details · deepen"]
    client["Model client<br/>streaming, JSON schema, validate + retry once"]
    cache[("Cache<br/>chrome.storage.local<br/>URL + text hash + model")]
    settings[("Settings + panel width<br/>chrome.storage.local")]
    router --> calls --> client
    router <--> cache
    calls --> settings
  end

  openai["OpenAI Responses API<br/>gpt-6-luna"]
  claude["Anthropic Messages API<br/>claude-haiku-5-5"]

  user --> toggle
  toggle -->|"executeScript + toggle"| cs
  ui <-->|"port: page text in,<br/>partial / core / levels out"| router
  client <-->|"HTTPS stream"| openai
  client <-->|"HTTPS stream"| claude
```

### Workflow: opening a digest

The default view streams in while the model writes it. The zoomed-out levels are written at the same
time, and each point's +1 detail as soon as the points exist. Levels +2 and +3 are only fetched for
what you zoom into.

```mermaid
sequenceDiagram
  autonumber
  actor U as You
  participant BG as Background worker
  participant CS as Content script + overlay
  participant C as Cache
  participant AI as Model (Claude or OpenAI)

  U->>BG: Click toolbar icon
  BG->>AI: Pre-open connection (HEAD)
  BG->>CS: Inject script, toggle
  CS->>CS: Detect page theme, extract text
  CS->>BG: start (page text) over port
  BG->>C: Look up URL + text hash + model
  alt Cached
    C-->>BG: Digest (+ any deepened levels)
    BG-->>CS: core (from cache), shown at once
  else Not cached
    par Default view
      BG->>AI: core (no reasoning, streamed)
      loop about every 120 ms
        AI-->>BG: JSON so far
        BG-->>CS: partial digest, drawn as it arrives
      end
      AI-->>BG: core complete
      BG->>C: Save level 0
      BG-->>CS: core: level 0 ready, zoom enabled
    and Zoomed-out levels
      BG->>AI: overview levels (-3, -2, -1 overview)
    end
    BG->>AI: point details (-1 gist, +1 detail)
    AI-->>BG: overview levels
    AI-->>BG: point details
    BG->>C: Save all levels
    BG-->>CS: levels done
  end

  U->>CS: Pinch or Ctrl/⌘ + scroll, or − / +
  alt Level −3 … +1
    CS->>CS: Switch view, no request
  else Level +2 / +3, not cached
    CS->>BG: deepen (only those points)
    BG->>AI: deepen
    AI-->>BG: blocks, figures, quotes
    BG->>C: Save
    BG-->>CS: Deeper view
  end
```

### Zoom levels and what produces them

```mermaid
flowchart LR
  m3["−3 Takeaway"] --- m2["−2 Three bullets"] --- m1["−1 Outline"] --- z0["0 Default"] --- p1["+1 Expanded"] --- p2["+2 Detailed"] --- p3["+3 Walkthrough"]
  ov[["overview levels<br/>parallel with core"]] -.-> m3 & m2 & m1
  core[["core<br/>streamed first"]] -.-> z0
  pd[["point details<br/>right after core"]] -.-> m1 & p1
  dp[["deepen<br/>on demand"]] -.-> p2 & p3
```

| Folder | Contents |
|---|---|
| `src/background/` | toggle, model clients (OpenAI, Claude), prompts, JSON schemas, cache, settings |
| `src/content/` | content script entry, text extraction, quote location / highlight |
| `src/ui/` | overlay app, point, zoom control, settings, styles |
| `src/shared/` | types, messages, pure helpers and level views (unit-tested) |
| `scripts/` | build, icon generator, real-site check, visual QA screenshots |
| `tests/` | unit tests (Vitest) and end-to-end tests (Playwright) |

Permissions: `activeTab`, `scripting`, `storage`, and the two model APIs only (`https://api.openai.com/*`, `https://api.anthropic.com/*`).

## Structured output, validation and retry

Every model call asks for **strict JSON** that follows a schema (`src/background/schema.ts`), streamed so
the reply appears while it arrives. Every reply is then **validated** against that same schema
(`src/shared/validate.ts`: types, required fields, no extra fields, array sizes, enums, no empty strings,
each point id exactly once). If validation fails, the call is **retried once** with the error messages sent
back to the model ("points[2].heading: missing" …); if the retry also fails, the overlay shows a clear error.

## Results: models on the baseline task set

`npm run baseline` runs the extension's real calls on 7 pages × 4 tasks (default view, zoom-out levels,
point details, deepen +2) for `gpt-6-luna`, `gpt-5.4-mini` and `claude-haiku-5-5`, and writes
[RESULTS.md](RESULTS.md). Pick models with `npm run baseline -- --models a,b`.

| Model | Success | Valid JSON (first reply) | Median latency | Default view: first text / done | Cost per page |
|---|---|---|---|---|---|
| `gpt-6-luna` | 28/28 (100%) | 100% | 4.2 s | 0.6 s / 4.5 s | $0.0046 |
| `gpt-5.4-mini` | 28/28 (100%) | 100% | 3.3 s | 0.7 s / 2.9 s | $0.0233 |
| `claude-haiku-5-5` | 28/28 (100%) | 100% | 6.1 s | 1.1 s / 5.7 s | $0.0083 |

All three models pass every task with valid JSON on the first reply. `gpt-6-luna` is the cheapest (about 5× less
than `gpt-5.4-mini`, half of `claude-haiku-5-5`); `gpt-5.4-mini` is the fastest; `claude-haiku-5-5` costs
the same per token as `gpt-6-luna`, but counts about 1.5× more input tokens for the same page and writes
longer point details (≈3.6k vs 0.9k output tokens), so it is slower on those calls and dearer per page.

## Tests

```bash
npm test            # unit tests
npm run test:e2e    # builds a test build and drives the real extension in Chromium
npm run baseline    # benchmark: gpt-6-luna, gpt-5.4-mini, claude-haiku-5-5 → RESULTS.md (a few cents)
```

The end-to-end tests call the real OpenAI API with your key (a few cents per run), whatever `.env` picks. First run:
`npx playwright install chromium`.

Other checks:

```bash
npm run build:test && node scripts/sites-check.mjs site-check     # digest 6 real websites
npm run build:test && node scripts/qa-screens.mjs qa-screens      # screenshot every UI state
```

## Demo

[Watch the EasyDigest extension demo on YouTube](https://youtu.be/HkybRokvkZo)
