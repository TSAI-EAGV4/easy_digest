# EasyDigest — Specification

> A Chrome extension that reads any web page and turns it into a calm, zoomable digest.
> Zoom out for the gist; zoom in — on the whole digest or on a single point — to go deeper.

Status: **v1 built (M0–M5 done)** — see §16 for what changed during the build and the test results · Owner: Arjun Gupta · Course: TSAI EAG V4, Session 1 assignment

---

## 1. Problem

Long blogs and web pages take too long to read line by line. Fixed-length summaries are either too
short to trust or too long to save time. Readers need to choose *how deep* to go, and change that
choice point by point while reading.

## 2. Goals and non-goals

**Goals (v1)**
- One click on the toolbar icon opens a digest of the current page in an overlay.
- The default view has a fixed, skimmable format (see §4, level 0).
- Seven depth levels, from −3 (one line) to +3 (section by section).
- Zoom the **whole digest** with the + / − buttons, or **a single point** with Ctrl/⌘ + scroll or a trackpad pinch over it.
- Every point can jump to and highlight its source text on the page.
- Minimal, calm, simple UI that uses a good share of the screen.
- All model output is **structured JSON** (OpenAI structured outputs, strict schema).

**Non-goals (v1)**
- Languages other than English (the digest is always in English).
- Canvas-rendered apps, scanned PDFs, audio. (PDFs and YouTube transcripts were added later, see §18.)
- Chrome's own pages (`chrome://`, Chrome Web Store) — Chrome does not allow extensions there.
- Publishing to the Chrome Web Store.
- Sync across devices, accounts, history of digests.

## 3. User flow

1. The user is on any page that contains text.
2. They click the **EasyDigest** toolbar icon (or press **Alt+Shift+D**).
3. The overlay slides in from the right, showing a calm loading skeleton and "Reading the page…".
4. The digest appears at **level 0**.
5. They zoom the whole digest with **+ / −**, or hover a point and use **Ctrl/⌘ + scroll** or **pinch** to zoom just that point.
6. They click a point's source link to scroll the page to that passage, which is briefly highlighted.
7. They close the overlay with **✕**, **Esc**, or by clicking the toolbar icon again.

## 4. Zoom levels

| Level | Name | What the reader sees |
|---|---|---|
| −3 | Takeaway | One sentence: the single most important idea. |
| −2 | Three bullets | Three short bullets, no overview. |
| −1 | Outline | One-sentence overview, then the numbered points as `Heading: few words`. |
| **0** | **Default** | **1–3 line overview → numbered list of `Heading: 1–2 lines` → 1–2 line conclusion.** |
| +1 | Explained | Same points, each expanded to a short paragraph (3–5 sentences). |
| +2 | Detailed | Each point gets sub-points, plus examples, numbers and short quotes from the page. |
| +3 | Walkthrough | Section-by-section explanation, close to the original, still in plain English. |

Rules:
- **Points are stable across levels.** Point *n* at level 0 is the same point *n* at −1, +1, +2 and +3 (stable IDs `p1…pN`).
- Number of points scales with page length: **4–9 points**.
- Each view shows its **estimated reading time** (words ÷ 230 wpm, rounded, e.g. "~20 s read", "~2 min read").

### 4.1 Whole-digest zoom vs per-point zoom

- **Global level** (−3…+3) is set with the + / − buttons and shown as a 7-dot indicator.
- **Per-point level** is set by Ctrl/⌘ + scroll or pinch while hovering a point. A point's own range is
  −1 (heading + few words) to +3. Zooming out past −1 is ignored.
- A point with its own level shows a small level badge on its number; a "reset" affordance returns it to the global level.
- **Showing what will zoom.** Hovering a point draws a box around it with a small − / level / + toolbar
  (plus reset and jump to source). Hovering anywhere else draws a dashed box around the whole digest,
  labelled "Whole article · level". Holding Ctrl/⌘ makes the current box solid and accented, so it is clear
  what a scroll will change. The box pulses briefly after each zoom. A guide bar above the footer always
  says the same in words ("Point 2 · pinch or ⌘ + scroll to zoom only this point…" / "Whole article · …"),
  and the header − / + are labelled "Whole article".
- Changing the global level **clears all per-point overrides**.
- Ctrl/⌘ + scroll **not over a point** (overview, conclusion, empty space) zooms the whole digest.
- At global levels −3 and −2 the numbered points are not shown, so per-point zoom does not apply.

## 5. Interaction details

**Opening / closing**
- Open: toolbar icon click, or **Alt+Shift+D** (Chrome `commands`, `_execute_action`).
- Close: **✕** button (top right), **Esc** while the focus is in the panel, or toolbar icon click again (toggle).
- **Page and panel work together.** The page is squeezed into the space left of the panel (`src/content/squeeze.ts`):
  a right margin on `<html>`, and elements placed against the window (fixed headers, chat buttons, full-window apps)
  are shrunk or moved one by one, also when the page adds them later. The page never gets narrower than 320 px; a
  wider panel covers part of it. Closing the panel restores everything. Limit: a page still sees the full window
  size, so layouts that switch on window width (YouTube's two columns) keep their wide form and can be partly covered.
- Cmd/Ctrl + W is **not** used: Chrome reserves it to close the tab and extensions cannot intercept it.

**Scrolling vs zooming (option A)**
- **Plain wheel / two-finger scroll** scrolls what is under the pointer: the page, or the panel. Scrolling over the
  panel never moves the page.
- **Ctrl/⌘ + wheel** and **trackpad pinch** (delivered by Chrome as `wheel` with `ctrlKey = true`) zoom.
  The handler calls `preventDefault()` so the browser's own page zoom does not fire.
- **One level per gesture:** accumulate `deltaY`; change one level when it crosses a threshold
  (~60 px), then ignore further input for ~300 ms. Prevents a trackpad swipe from jumping several levels.
- Wheel up / pinch out = **deeper** (+); wheel down / pinch in = **shorter** (−).
- The guide bar (§4.1) replaces a one-time hint, so the gesture is always explained in context.

**Keyboard** (when the overlay has focus): `Esc` close · `+` / `=` zoom in · `-` zoom out (global).

**Jump to source**
- Each point carries a short verbatim `source_quote` (≤ 25 words) copied from the page text.
- Clicking the point's source link finds that text in the live page (normalised whitespace/case,
  fuzzy fallback on the longest matching run of ≥ 5 words), scrolls it into view and highlights it.
- The passage shows next to the panel. **Peek mode**, only when the page has less than 320 px: the panel slides away,
  leaving a "Back to digest" pill. The pill or **Esc** brings the panel back and clears the highlight.
- If the quote cannot be found, the link is shown disabled with a tooltip "Couldn't locate on page".

## 6. Layout and visual style

- **Overlay:** right-docked panel, 30% of the window width (min 400 px, max 800 px), full height; the page gets the other 70%.
- **Resizing:** drag the panel's left edge (a grip at mid-height; the edge lights up on hover) to make it
  wider or narrower. While dragging, a label shows the share of the window. Width is kept between 360 px
  and the window width minus 48 px, saved in `chrome.storage.local` (`panelWidth`) and reused on every page.
  Double-click the edge to reset. Keyboard: focus the edge, ← / → change it by 40 px (Shift: 120 px),
  Enter resets. A wider panel also gets a wider reading column (82ch from 860 px, 96ch from 1100 px).
- **Isolation:** rendered inside a Shadow DOM root so page CSS cannot leak in and ours cannot leak out.
- **Header:** EasyDigest wordmark · page title (one line, truncated) · reading time ·
  `−` · 7-dot level indicator · `+` · ⚙ settings · ✕.
- **Body:** overview → numbered points → conclusion. Generous line height, comfortable measure (~68ch).
- **Footer:** "Copy as Markdown" · "Regenerate" · model name in small muted text.
- **Style:** minimal and calm. Neutral palette, one soft accent colour, system UI font, no heavy shadows,
  subtle 150–250 ms transitions when text grows or shrinks.
- **Theme:** by default it matches the page: when the overlay opens it samples the page's background
  colour (a 3×3 grid of points, median luminance), falling back to the text colour and then `color-scheme`.
  Settings can force Light or Dark. The options page follows the system setting when set to "Match page".
- **States:** loading skeleton · streaming (points appear as they are written, zoom disabled, "Writing…") · digest · deepening a point (inline shimmer on that point only) · error · "page too short".

## 7. Settings

Opened from the ⚙ icon (inside the overlay) and also available as the extension's options page.

| Setting | Control | Default |
|---|---|---|
| Model | GPT-6 Luna or Claude Haiku 5.5 | GPT-6 Luna (`gpt-6-luna`, configurable through `EASYDIGEST_MODEL`) |
| Ask model | Switch in the Ask tab: GPT-6 Luna or Claude Haiku 5.5 (always medium reasoning) | GPT-6 Luna |
| Reasoning effort | Low · medium · high | **low** |
| Fast first view | Checkbox: write the default view with no reasoning and low verbosity; other levels and +2/+3 keep the effort above | on |
| Priority processing | Checkbox: OpenAI `service_tier: "priority"` for every call, ~40% faster, billed at a higher rate | off |
| Theme | Match page · Light · Dark | Match page |
| API key override | Password field (optional). Overrides the key from `.env` | empty |
| Cache | "Clear cached digests" button | — |

Settings are saved in `chrome.storage.local`.

## 8. Content extraction

1. In the page, clone the document and run **Mozilla Readability** on the clone.
2. If Readability returns fewer than ~150 words, fall back to the visible text of `document.body`
   (skipping `nav`, `header`, `footer`, `aside`, scripts, hidden elements).
3. **Too short:** under ~150 words → show "This page is already short" with a "Digest anyway" button.
4. **Too long:** text is capped at ~60,000 words. If truncated, the digest shows
   "Covers the first N% of the page."
5. Sent to the model: page title, URL, site name, and the extracted text (plain text with headings marked).

## 9. Architecture

**Stack:** TypeScript · esbuild (one IIFE bundle per entry — scripts injected with `chrome.scripting`
can't be ES modules) · Manifest V3 · Preact for the overlay UI · `@mozilla/readability` for extraction.

| Part | Responsibility |
|---|---|
| `background` (service worker) | Toolbar click / command → inject content script (`chrome.scripting`) or toggle the overlay. **All model and web-search calls** (digest and the Ask agent with its tools). Cache read/write. |
| `content` script | Extraction, overlay UI in Shadow DOM, zoom gestures, jump-to-source highlighting. Talks to background via `chrome.runtime` messages. |
| `options` page | Settings (same component as the in-overlay settings). |

**API keys:** read from `.env` (`OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `EXA_API_KEY`; the server also reads the last) and injected into the
background bundle only, at build time. The settings override, if set, takes precedence for its provider.
`.env` and `dist/` are git-ignored. No key reaches the content script or the page.

**Permissions:** `activeTab`, `contextMenus`, `scripting`, `storage`, `unlimitedStorage`; host permissions `https://api.openai.com/*`, `https://api.anthropic.com/*`, `https://api.exa.ai/*` (Ask's web search) and `http://127.0.0.1:8765/*` (the MCP server),
plus `file:///*` for local PDFs, which Chrome ignores until the user turns on "Allow access to file URLs".
No "read and change all your data on all websites" warning.

## 10. Model calls

All calls use the OpenAI **Responses API** with `reasoning.effort` from settings and
**structured outputs** (`text.format` = `json_schema`, `strict: true`). Requests are **streamed**: an MV3
service worker is shut down if a `fetch()` response takes more than 30 s to arrive, and a reasoning model
can think longer than that on a long page.

| Call | When | Returns |
|---|---|---|
| `core` | Overlay opens (cache miss) or Regenerate | The default view: title, overview, points (heading, summary, source quote), conclusion. Streamed and drawn as it arrives |
| `overview_levels` | At the same time as `core` (it needs only the page) | Levels −3, −2 and the −1 overview: takeaway, three bullets, short overview |
| `point_details` | As soon as `core` finishes | Each point's −1 gist and +1 detail |
| `deepen_point` | A point is zoomed to +2 or +3 and that point/level is not cached | That point at the requested level |
| `deepen_all` | Global zoom to +2 or +3, not cached | All points at the requested level, in one call |

### 10.1 `core`, `overview_levels` and `point_details` schemas

The default view used to come from one call that wrote every level at once, which took 12–24 s.
It is now split, so the first view only waits for what it shows:

```json
// core — fields in reading order, so the stream can be drawn top to bottom
{
  "title": "string",
  "overview": "string — 1–3 sentences",
  "points": [
    { "heading": "string — 2–6 words", "summary": "string — 1–2 sentences", "source_quote": "verbatim, ≤ 25 words" }
  ],
  "conclusion": "string — 1–2 sentences"
}

// overview_levels — from the page alone, so it runs in parallel with core
{
  "takeaway": "string — level −3",
  "three_bullets": ["string", "string", "string"],
  "overview_short": "string — level −1"
}

// point_details — given the core digest; point ids are an enum and the count is exact
{
  "points": [ { "id": "p1", "gist": "≤ 10 words — level −1", "detail": "3–5 sentences — level +1" } ]
}
```

The streamed JSON is parsed as it arrives (`src/shared/partialJson.ts` closes open strings and brackets)
and sent to the overlay over a port about every 120 ms. Until the level calls return, levels −3…−1 and +1 show a
"Preparing this level…" shimmer; if it fails, they show a Retry button. The page text comes first in
every prompt so OpenAI's prompt caching can reuse it across the three kinds of call.

### 10.2 `deepen_point` / `deepen_all` schema

```json
{
  "level": 2,
  "points": [
    {
      "id": "p3",
      "blocks": [ { "heading": "string", "text": "string" } ],
      "figures": ["string — numbers, examples or facts from the page"],
      "quotes": ["string — short verbatim quotes"]
    }
  ]
}
```

Level +2: 2–4 blocks per point, short. Level +3: 3–6 blocks per point, walking through the source section in order.
The full page text is sent again so the model stays grounded in the original.

### 10.3 Prompt rules (both calls)
- Only use information from the page. No outside facts, no opinions.
- Plain, simple English; short sentences; no jargon unless the page depends on it (then explain it).
- Keep point IDs and headings exactly as given in deepen calls.
- `source_quote` must be copied character-for-character from the input text.

## 11. Caching

- Stored in `chrome.storage.local`, keyed by **normalised URL** (no `#hash`, no `utm_*` / tracking params)
  + **hash of extracted text** + **model id**.
- Holds the digest and any deepened point/levels fetched later.
- Keeps the 50 most recently used pages (LRU).
- **Regenerate** ignores and replaces the cache entry for the page.

## 12. Error handling

| Situation | What the user sees |
|---|---|
| No API key | "Add your OpenAI key" with a button that opens settings. |
| 401 invalid key | "Your OpenAI key was rejected." + settings button. |
| 404 / unknown model | "Model `<id>` isn't available for this key." + settings button. |
| 429 rate limit / quota | "OpenAI is rate-limiting requests. Try again in a moment." + Retry. |
| Timeout (> 150 s) or network error | "OpenAI took too long" / "Couldn't reach OpenAI." + Retry. |
| Invalid / truncated JSON | One automatic retry, then "Something went wrong generating the digest." + Retry. |
| Restricted page (`chrome://`, Web Store) | Toolbar badge + "EasyDigest can't run on this page." |
| No readable text | "Couldn't find readable text on this page." |
| Deepen fails for one point | Inline error on that point only; the rest of the digest stays usable. |

## 13. Acceptance criteria

1. On a typical blog post, clicking the icon shows the overlay with a skeleton within 300 ms, and the level-0 digest when the model responds.
2. Level 0 always has: an overview of 1–3 lines, a numbered list where every item is `Heading: 1–2 lines`, and a 1–2 line conclusion.
3. All seven levels are reachable with + / −; the indicator and reading time update on every change.
4. Switching between levels −3 … +1 makes **no** network request.
5. Ctrl/⌘ + scroll and pinch over a point change only that point's level, one level per gesture, and never trigger browser page zoom.
6. Plain scrolling over the panel scrolls the digest and never the page; the page can be scrolled, clicked and typed in while the panel is open.
7. Point *n* keeps the same ID and heading across all levels.
8. Clicking a point's source link scrolls the page to the matching text and highlights it, for at least 80% of points on typical articles.
9. Reopening the overlay on a previously digested page shows the cached digest with no network request.
10. Esc, ✕ and a second toolbar click each close the overlay and restore page scrolling.
11. Page CSS does not change the overlay's look (tested on 5+ different sites).
12. Model and reasoning effort changed in settings are used by the next request.
13. Every error in §12 shows its message and recovery action; none leaves a blank overlay.
14. No API key appears in the git history or in any committed file.

## 14. Milestones

Each milestone ends with a commit on `main` (clear title + message explaining what changed and why) and a push.

| # | Milestone | Done when |
|---|---|---|
| M0 | Spec, repo hygiene | This file, `.gitignore`, `.env.example` committed |
| M1 | Extension shell + overlay with sample data | Icon toggles the overlay; layout, levels, + / −, Esc/✕ work on hard-coded JSON |
| M2 | Extraction + `digest` call | Real pages produce a real digest at levels −3 … +1 |
| M3 | Per-point zoom + `deepen` calls | Ctrl/⌘ + scroll / pinch per point; +2/+3 generated and cached |
| M4 | Jump to source, cache, settings, errors | §5, §7, §11, §12 implemented |
| M5 | Polish + testing | Animations, dark mode, acceptance criteria checked on 5–6 real sites |

## 15. Open items

- ~~Confirm the exact API model id for "GPT-6 Luna"~~ — confirmed: `gpt-6-luna`.

## 16. Build notes and test results

**Changes from the original plan**
- esbuild instead of Vite (see §9); streamed requests (see §10); timeout raised to 150 s.
- Jump to source uses a peek mode only in small windows; otherwise the page and the panel are side by side.
- Site name comes from `og:site_name` / `application-name` / hostname, not Readability's publisher field.
- Cmd/Ctrl + W is not used to close (Chrome reserves it); Esc, ✕ and the toolbar icon close the overlay.

**Speed (December 2026 update)**
- Before: one call for every level, 16–24 s before anything showed on real sites.
- Now: the split `core` call is streamed, with low effort for the first view (setting, on by default; measured
  first text 0.7–1.7 s at low against 10–16 s at medium), and `levels` runs in the background at the chosen effort.
- Real sites: first text in 1.0–2.4 s, full default view in 4.2–7.6 s, all levels ready in 10–18 s.

**Speed, second pass**
- First view with **no reasoning** (`effort: "none"`) and `text.verbosity: "low"`: first text in 0.7–0.9 s
  every time (with `low`, the model sometimes still thought for up to 4.5 s). Models that reject either
  option are retried with `low` / without verbosity.
- The page-wide levels (−3, −2, −1 overview) now run **in parallel** with the first view, so zooming out
  works as soon as the first view is done (6–10 s) instead of after another call (15–21 s).
- The connection to OpenAI is opened (`HEAD /v1/models`) the moment the toolbar is clicked, while the
  page is still being read.
- Optional **priority processing**: default view in 3–7 s and all levels in 7–12 s on the same sites,
  instead of 6–9 s and 14–26 s, billed at a higher rate, so off by default.
- Tried and dropped: shorter source quotes, and moving quotes out of the first call. No measurable time
  saved (the model wrote longer summaries instead), and shorter quotes located fewer passages (54/57).
- Most of the remaining time is the model writing ~500–800 output tokens; the API's speed varies by
  roughly ±30% from run to run.

**Tests (all passing)**
- Unit (Vitest): 25 tests — URL/text helpers, level views, per-point overrides, deepen planning, schema shape,
  core/levels merging, partial JSON parsing.
- End-to-end (Playwright, real `gpt-6-luna`, default settings): tests covering acceptance criteria 1–14 —
  default format, levels −3…+1 with no extra calls, plain scroll vs zoom, per-point zoom without browser zoom,
  one level per gesture, +2/+3 deepening per point and for all points, jump to source, cache hits with zero calls,
  Esc / ✕ / toolbar toggle, invalid key, short page, `chrome://` badge, settings; plus streaming,
  the point and whole-article zoom boxes, the point toolbar, theme (dark page, light page, setting override),
  and panel resizing (drag, saved width, limits, keyboard, double-click reset).
- Real sites (`scripts/sites-check.mjs`): Wikipedia, Paul Graham, Martin Fowler, MDN, Anthropic engineering blog,
  Lilian Weng, GitHub blog (dark) — 7/7 ready, default format held on all, source located for 57/57 points,
  dark theme chosen for the dark page only.

**Validation and baseline (assignment 2)**
- Every reply is validated against the request's JSON schema (`src/shared/validate.ts`) plus an id check for
  point lists. A failing reply is retried once with the validation errors sent back to the model.
- `npm run baseline` (`scripts/baseline.ts`) runs the real calls on 7 pages × 4 tasks for `gpt-6-luna`,
  `gpt-5.4-mini` and `claude-haiku-5-5` and writes `RESULTS.md`: all three 28/28 successful with 100% valid
  JSON on the first reply; cost per page $0.0046 / $0.0233 / $0.0083.

**Claude models**
- `.env` holds `EASYDIGEST_MODEL` (default `gpt-6-luna`), `OPENAI_API_KEY`, `ANTHROPIC_API_KEY` and `EXA_API_KEY`.
  A model whose name starts with `claude` goes to the Anthropic Messages API (`src/background/llm/anthropic.ts`,
  official `@anthropic-ai/sdk`: streamed, JSON schema as `output_config.format`, thinking off for the fast
  first view, `output_config.effort` otherwise); every other model goes to OpenAI.
- Both providers share one call path: the same schemas, validation, one-retry repair and error messages.

## 17. Ask: the research agent (assignment 3)

**What.** A second tab in the overlay where an agent answers questions about the page, researching with
its own tools and showing every step. Questions come from the Ask tab's input, from suggestion chips, from
follow-up chips under an answer, or from the **selection popover**: selecting text in the digest shows a
box next to it ("About “…”" + a question input; Enter asks and switches to Ask; Esc closes the popover
first, then the overlay).

**Models.** Two only, everywhere: `gpt-6-luna` (default) and `claude-haiku-5-5`. Ask's reasoning
is set by a slider next to the model (`ASK_EFFORTS`: low, medium, high, xhigh, max; accepted by both models). It
belongs to the chat, and New chat goes back to medium. Switching the Ask model starts a new chat (each provider's
replies are replayed only to that provider) and is saved as `askModel`.

**Loop** (`src/background/agent.ts`, over the `ask` port):
- Input to the model is JSON: `{"question", "selected_text", "page": {"title", "url", "site", "words"}}`,
  appended to the earlier turns of the chat. The UI holds the conversation and sends it with each question,
  so the service worker keeps no state and survives being restarted.
- Every tool call in a reply is run and its JSON result appended; then the model is called again. The model
  always reads the **whole conversation**, but a request carries only what is new (`keep` in `TurnRequest`):
  OpenAI continues from `previous_response_id` (`store: true`; the tools are sent each time, as they don't carry
  over), Claude from `thread.previous_message_id` (beta `message-threads-2026-08-12`; system prompt and tools
  only on the first request). Each assistant message keeps its reply id (`native.id`), so follow-ups and chats
  restored after a reload continue too.
- If the provider can't continue (`previous_response_not_found`, or any Claude `thread_*` error), the full
  conversation is sent as a new start. The second time that happens in one question, the rest of it runs without
  provider-side keeping. A request whose reply hasn't started after 25 s is sent once more (`sendTurn`). A Claude thread can't change its effort, so a new level starts a new thread.
- **Prompt caching.** OpenAI: a cache breakpoint after the system prompt (with the tools it must exceed 1,024
  tokens), and automatic caching of the conversation. Claude: `cache_control` on the system prompt and at the top
  level. Deepen calls keep the page and outline in a `shared` first part with one schema for all points and levels,
  since a different schema or effort misses the cache; other digest calls are never repeated and not cached.
- The loop ends when the model calls `give_answer` with arguments that pass `ANSWER_SCHEMA`
  (`title`, 1–5 `sections` of `{heading, body}`, `sources[]`, `from_page`, 3–4 `follow_ups`). Validation errors
  go back as that call's result. A plain-text reply gets one nudge to use `give_answer`. At most 12 model calls;
  the last one is told to answer with what it has.
- Each step is sent to the UI as it happens (`model` step with its calls and timing, `tool` step with
  arguments, result and timing).

**Tools** (`src/background/tools.ts` for the page, `src/background/web.ts` for the web). They all run in the extension: Ask never uses the MCP server (section 19). Results are `{"ok": true, "data"}` or `{"ok": false, "error", "hint"}`.

| Tool | Arguments | Result |
|---|---|---|
| `search_page` | `query`, `max_results` 1–8 | Best-matching passages (paragraph-sized, as written) with their position in the page; a heading or one-liner also has the text after it (`followed_by`) |
| `list_page_links` | `filter` | Up to 25 links `{text, url}` whose text or URL contains the filter |
| `web_search` | `query`, `num_results` 1–8 | Exa search: title, URL, date, 900-character extract per result |
| `read_url` | `url` | Exa contents: up to 6,000 characters of the page's main text |
| `give_answer` | the answer | Ends the loop |

**Shared harness** (`src/background/llm/`). `types.ts` defines provider-neutral messages (user, assistant
with text + tool calls + the provider's own copy of its output, tool results). `openai.ts` and `anthropic.ts`
translate them to the Responses API (`function_call` / `function_call_output`, `reasoning.encrypted_content`
so that a full resend includes the reasoning) and the Messages API (`tool_use` / `tool_result`,
thinking blocks unchanged in a full resend). `harness.ts` holds everything shared: timeout, keep-alive, retries
without options a model rejects, error messages, and the validated JSON call the digest uses.

**After an extension reload or update**, a panel that is still open can't reach the worker: a question ends with a
message to refresh. The next toolbar or menu click injects a new copy of the content script, which removes the old panel.

**UI.** Ask turns into Stop while a question runs. Model switch, reasoning slider, Previous chats (from every page; opening one from this page continues it, one from another page is read-only), Download log (JSON: steps with their exact requests and responses, answers) and New chat at the top; the chat in the middle; a text box at the bottom (Enter sends,
Shift+Enter new line). The Answer view shows only what the user needs: one progress line while the agent
works, changes to approve, and a card with the sections, source chips and follow-up chips. The steps are in Behind the scenes. Chats are kept (below).

**Logs.** `npm run agent` (`scripts/agent.ts`) runs four example questions on real pages with both models and
writes `logs/example-N-MODEL.{json,md}`. All 8 runs answered; times 4–27 s, model cost $0.0002–$0.0020 per
question, plus Exa ($0.007 per search, $0.001 per page read).

**Tests.** Unit: tools (ranking, every failure has an error and a hint, Exa mapping), the loop on OpenAI
(only new messages, full resend when the conversation is lost, reasoning replay, invalid answer retried, nudge,
step limit) and on Claude (`tool_use` / `tool_result`, message threads). End-to-end (`tests/e2e/ask.spec.ts`): select text → popover → Ask tab shows
an answer → follow-up with history → log download → New chat.
`tests/e2e/chats.spec.ts`: slider, New chat, reload, open an earlier chat and continue it.

**Behind the scenes.** `sendTurn` fills a `trace` with the request body and the raw reply; each `model` step carries
it as `exchange` (keys are in headers, so never included; encrypted reasoning is shortened). `src/shared/exchange.ts`
reads both providers' JSON into one shape, and `src/ui/Inspector.tsx` draws it as a numbered timeline with separate
cards: LLM call (Request, Response; `keptBefore` rebuilds what the provider already had, shown folded), MCP server, Web tool or Page tool call (Input, Output,
and which LLM call asked for it) and Final answer (the accepted `give_answer`). Failed calls are shown too.
JSON is drawn by `src/ui/Json.tsx` as a tree in which every object and list folds. Exact JSON
starts with only the top-level keys showing.
Tests: `tests/unit/exchange.test.ts`, `tests/e2e/ask.spec.ts` (OpenAI) and `tests/e2e/behind.spec.ts` (Claude).

**Keeping the chats.** `src/ui/chat.ts` holds a page's two chats (Ask, Debate) in the content script, outside the panel, so
closing the panel neither loses them nor stops a running question; the panel reopens on the tab it was left on. The worker
(`src/background/chats.ts`) stores every chat when a question starts and ends: a small index and one entry per chat in
`chrome.storage.local`, the last 100 Ask and 30 Debate chats. `chrome.storage.session` remembers which chats a page in a tab was
showing, so a reload brings them back; a question cut off by the reload says so. Closing a tab deletes only that.
Tests: `tests/unit/chat.test.ts`, `tests/e2e/history.spec.ts`.

**Mouse wheel.** The overlay blocks the wheel only when nothing under the pointer can scroll that way
(`src/ui/scroll.ts`), so every list and box scrolls and the page underneath never does.

**Right-click on the page.** `src/background/menu.ts` adds "Ask EasyDigest about “…”" for selected text and sends
`{type: 'ask', selected}` (at most 4,000 characters) to the content script, injecting it first if needed; using the
menu item grants `activeTab`, like a toolbar click. The overlay opens on Ask with status `idle`: the page is read
for the agent, but the digest starts only when its tab is first shown. The selection waits above the text box until
a question is sent or it is removed. Tests: `tests/e2e/menu.spec.ts` (calls the click handler with Chrome's event,
because the native menu can't be driven by a test).

## 18. PDFs and YouTube

`src/content/read.ts` picks a reader for the open tab; all of them return the same `PageInput`, so the digest,
zoom levels, cache and Ask work unchanged. PDFs and videos also set `source`: a label shown in the header, and
where each PDF page or stretch of video starts in the text.

- **PDF** (`document.contentType` is `application/pdf`): the content script downloads the file again from the
  tab's address, and the worker injects `pdf-reader.js` (`pdf.js`, 1.7 MB, loaded only on PDFs). Lines are joined
  into paragraphs (`pdf-text.ts`) and rotated margin text is dropped. Local files are read by the worker, and
  only the file open in the asking tab. Under 5 words per page counts as a scan. Scanned, locked, damaged and
  unreachable files each get their own message.
- **YouTube** (`/watch`, `/shorts/`, `/live/`): details come from a fresh copy of the watch page, so they are right
  after in-app navigation. Direct transcript requests are refused by YouTube (tested: empty reply and HTTP 400),
  so the transcript is read from YouTube's own panel, which is then closed again. Without a transcript, the
  description is used and the header says so.
- **Locating a point:** `locatePart` finds the source quote and returns "p. 7" or "4:05", shown in place of the jump
  button. `search_page` returns the same label, and the system prompt asks the model to cite it.

**Tests.** Unit: `tests/unit/read.test.ts`. End-to-end: `tests/e2e/pdf.spec.ts` (digest, page numbers, Ask, local,
scanned and locked files). YouTube depends on the live site, so it is in `scripts/sites-check.mjs` instead.

## 19. Debates and the MCP server (assignment 4)

**What.** An article gives one point of view; a debate sets it against other sources. It has its own tab with its own chat and
Behind the scenes. A click on a suggested question sends one visible prompt that uses the web, the library file and the Prefab
screen. `server/` is a FastMCP server with the web tools, the library (CRUD on one JSON file) and the screen. Debate connects
to it at the start of every question, so its tools always match what is running. Digest and Ask never use it: `runAgent` ignores
a server for Ask, and Ask searches the web with its own two tools.

**Two agents.** `runAgent` takes a `kind`. Ask and Debate have their own instructions, and Ask has no library tools: it
points to the Debate tab. Debate is told which debate is open and whether it is about the open page. A question that can't be
debated is answered with a pointer to Ask, and nothing is saved.

**Suggested questions.** `src/background/topics.ts`: one structured call per page and model at low reasoning, cached with the
digests: up to five yes-or-no questions the page takes a side on, its answer and why. The call is shown behind the scenes.
**New debate** asks again with every earlier question listed, so it gets others; if there are none, the earlier ones stay.

**In the background.** Opening another chat doesn't stop a running question (`Chat.others` in `src/ui/chat.ts`, for Ask and
Debate). Each run writes to its own chat, several can run at once, and a bar above the chat says whether one is working, needs
approval or is ready. Reloading the page still stops them.

**A refused change.** When the server answers "Permission denied", the Debate view shows it above the answer with a button to the
settings. Once Library access is Full, the button sends the change again, which still needs approval.

**Settings** cover the open tab; closing them brings it back at the same place.

**Saved debates.** The start of the tab lists every debate in the library, from all pages. Opening one brings back the chat that
made it if that is still kept (same id and question), otherwise just the debate.

**A debate.** A yes-or-no question; the article's side, view and 1-5 arguments; 1-8 sources, each with a name, a side, a view and
replies to arguments (`agrees`, `partly`, `disagrees`, a reason and a quote); and three short texts: common ground, still
disputed, left out. One debate per question of an article. IDs (`D-1`) are never reused.
The prompt and the field descriptions ask for everyday words and one sentence of at most 20-25 words per text.

**Sources.** Every source and every reply has a link to its page. A reply's link has a text fragment (`#:~:text=`) with its quote,
so the browser can scroll to it; PDFs open at the start.

**Quotes.** `read_url` remembers the text of a page. Before a debate is saved or a source added, every quote must be in its
page's text; only case, punctuation, spacing and markup may differ. A page not read before is read first.

**Protocol.** Streamable HTTP on `127.0.0.1:8765/mcp`, protocol `2026-07-28` (stateless: `tools/list`, then
`tools/call`). The client is `src/background/mcp.ts`, written without a library. `python server/main.py --stdio`
serves the same tools to other MCP hosts.

**Access.** Two random tokens in `server/data/tokens.json` (owner-only, git-ignored): `full` and `read`. The build puts
them in the background worker; the Library access setting picks one. The server lets only `full` change anything and
answers a read-only caller with an explanation. Requests with a website's `Origin` get 403; extensions are allowed.

**Approval.** A server tool runs without asking only if it says `readOnlyHint: true`. For any other the loop first calls
`preview_change`, a read-only tool that runs the change with writing turned off. If that fails, the model gets the error and
the user isn't asked. Otherwise the loop emits an `approval` step (with the current debate for update and delete) and waits for
`decide` on the `ask` port. The worker is kept awake while it waits. Declining returns an error result to the model; Stop
aborts the loop, so nothing is sent.

**Schemas.** Tools without optional fields are sent as strict to both providers, so `save_debate` calls always have the right
shape. Making every tool strict is too much for Claude ("compiled grammar is too large").

**Results.** A failed read says the server isn't answering. A failed change says it may or may not have been made, and
tells the model to look before repeating it. `show_debate` returns the Prefab view to MCP hosts, and in `_meta` the
address of the same page; the extension reads only addresses of its own server.

**The screen in the panel.** `server/screen.py` draws it, one column at 350 px and two from 560 px. On top a bar with one block per
source (yes, it depends, no); after the answers a grid of sources by points, with a Prefab `Tooltip` holding each reason. A grid
and not a donut: with 3-5 sources a donut only repeats the bar. The fill colors stay apart for color-blind readers and every box has a sign. The worker fetches the page
(`debateScreen`) and `src/ui/Debate.tsx` hands it to `public/debate.html`, a sandboxed extension page in a frame. The web page
never sees the server's address or key, and a strict site policy can't block it (checked on GitHub, on `frame-src 'none'` and on
`require-corp`). The frame reports its height, so there is one scrollbar, and links between debates stay inside. The screen is
fetched when it first appears and after every approved change. Behind the scenes only hides it, so it is there at once when
the user comes back, and each view keeps its scroll position.

**Tests.** `server/test_contract.py` (49, no model), `tests/unit/mcp.test.ts` (client, approvals, Stop) and
`tests/e2e/mcp.spec.ts` (both models: a suggested question, the source buttons, opening a debate from another page, declining, deleting, hidden instructions on a page; and read-only,
waiting 40 s with the panel closed, Stop, off). They use port 8766, so a server in use isn't touched.
