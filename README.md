# EasyDigest

A Chrome extension that reads any web page and turns it into a calm, **zoomable digest**.
Zoom out for the gist, zoom in to go deeper — on the whole digest or on a single point.

TSAI EAG V4 · Session 1 assignment, extended in Session 3 with an **Ask** agent that researches questions
about the page with its own tools. Full design: [SPEC.md](SPEC.md).

![EasyDigest thumbnail](assets/easydigest-thumbnail.png)

## What it does

Click the toolbar icon (or press **Alt+Shift+D**) on any page with text, a PDF or a YouTube
video. An overlay slides in with:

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
| Use the page and the panel together | The page is squeezed into the space left of the panel (70% page, 30% panel). Click, type and scroll in either one |
| See it on the page | Hover a point → **source** icon. The page scrolls to the passage and highlights it, next to the panel |
| Make the panel wider | Drag its **left edge** (double-click it to reset). The width is remembered |
| Close | **✕**, **Esc** (while you are in the panel), or click the toolbar icon again. The page gets its full width back |

Also: estimated reading time per view, Copy as Markdown, Regenerate, a theme that matches the page
(light or dark, or forced in settings), and a per-page cache so reopening a page is instant.

**Speed:** the default view streams in as it is written — first text in about 1 s, full view in about
6–9 s on real pages (3–7 s with priority processing). The zoomed-out levels are written at the same time,
and each point's +1 detail right after.

### What it can read

| Open in the tab | What is read | Each point links to |
|---|---|---|
| Web page | The article, or the visible text | The passage, highlighted on the page |
| PDF, online or on your computer | The text of every page (`pdf.js`, inside the extension) | Its page number, e.g. **p. 7** |
| YouTube video | Title, channel, full description and the transcript when there is one | Its time, e.g. **4:05** |

The header says what was read ("PDF, 15 pages", "Video transcript"). If nothing can be read, the panel says why.

- **PDFs on your computer:** turn on **Allow access to file URLs** for EasyDigest in `chrome://extensions` once.
- **YouTube:** the transcript panel opens and closes by itself for a moment, because that is the only place
  YouTube makes the transcript available. If YouTube changes that panel, the digest falls back to the description.
- **YouTube Shorts:** only the title and description are read, as Shorts pages have no transcript panel.
- **Not supported yet:** scanned or password-protected PDFs, text inside embedded frames, and apps that draw
  their text as graphics (Google Docs, Figma). In PDFs with widely spaced letters, words can run apart, which
  makes Ask's page search less reliable.

## Ask: a research agent for the page (Assignment 3)

There are three ways to ask:

- **Right-click selected text on any page** → **Ask EasyDigest about “…”**. The Ask tab opens with your selection
  as a quote. Type a question or click a suggestion; nothing is sent before that. No digest is made until you open
  the Digest tab, and if the panel is already open, the selection joins the current chat.
- **Select text in the digest**: a small box appears next to it ("About “…”").
- Open the **Ask** tab and type.

An agent then researches the answer while you watch:

- every **model step** and **tool call** appears as it happens, with a one-line result
  (e.g. *Searched the web "stale-while-revalidate support" · 5 result(s)*); click a step to see its
  exact JSON arguments and JSON result
- the **answer** follows as short titled sections with bullets, the **sources** it used (this page and
  web pages) and at least three **follow-up questions** to click
- ask follow-ups in the same chat: the model has the whole conversation, though only your new question is sent
- switch the model at the top (GPT-6 Luna by default, or Claude Haiku 5.5); switching starts a new chat
- drag the **Reasoning** slider next to it: low, medium, high, extra high or max. Every new chat starts at medium;
  higher is more thorough but slower and costs more
- mix these freely in one chat: ask from the page, then from the digest, then type. A question asked while an answer
  is still being written waits in the text box; **Stop** ends the running one
- **New chat** starts fresh; **Previous chats** lists the earlier ones on this page. Open one to read it or continue it
- **Download log** saves the chat as JSON: every exact request and response, every tool call and result, and
  the answers

**The chat stays while the tab is open.** Close the panel with ✕ or the toolbar icon, or reload the page, and the
chats are still there; a question that is running finishes while the panel is closed. Each tab and page has its own
chats. Your copy is kept in memory only and goes away when you close the tab. The model
providers keep one too, for a limited time: see [Who keeps the conversation](#who-keeps-the-conversation).

### Behind the scenes

The **Answer | Behind the scenes** switch at the top of the Ask tab changes the whole chat between the normal
answers and what really happened, at any time, even while the agent is working. It is one numbered timeline from
the first LLM call to the final answer, with a separate card for every step:

| Card | What it shows when opened |
|---|---|
| **LLM call** (blue) | **Request**: endpoint, settings, tool schemas and the new messages. What the provider already has is listed separately as **earlier messages, kept by OpenAI/Anthropic**. **Response**: what the model decided, with its tool calls |
| **Tool call** (amber) | Which LLM call asked for it, the **Input** the model gave and the **Output** sent back in the next LLM call |
| **Final answer** (green) | The accepted `give_answer` call that ends the run |

Request and Response each switch between **Readable** and **Exact JSON** (the body sent to or received from OpenAI
or Anthropic), with a **Copy JSON** button. The JSON is a tree: click any line with an arrow to fold or unfold it,
or use **Fold all** / **Unfold all**. It starts with
only the top-level keys showing. API keys travel in a header, so they are never in this JSON. The
models' private reasoning only comes back encrypted, so those long strings are shortened and labelled.

### The agent loop

Each question runs one loop in the background worker (`src/background/agent.ts`), at most 8 model calls:

1. The question goes to the model as a **JSON object**, after the earlier turns of the chat:
   `{"question": "...", "selected_text": "...", "page": {"title", "url", "site", "words"}}`
2. The model replies with tool calls. The extension runs **every** call and appends each result (JSON) to
   the conversation.
3. The tool results go to the model as a **continuation of its last reply**. The provider adds everything
   before them, so the model still reads the **whole conversation** (questions, replies, tool calls, tool
   results) and decides the next step.
4. It ends when the model calls **`give_answer`** with a final answer that passes the answer schema. If the
   answer doesn't fit the schema, the errors go back as that tool's result and the model fixes it.

```mermaid
sequenceDiagram
  autonumber
  participant U as Ask tab
  participant W as Background worker (agent loop)
  participant M as Model (GPT-6 Luna or Claude Haiku 5.5)
  participant T as Tools (page · Exa web search)
  U->>W: question JSON + chat history
  loop until give_answer (max 8 model calls)
    W->>M: what is new (first call: system prompt, tools, question)
    Note over M: adds the conversation it kept
    M-->>W: tool calls (JSON arguments)
    W->>T: run each call
    T-->>W: {"ok": true, "data": …} or {"ok": false, "error": …, "hint": …}
    W-->>U: each step, live
  end
  M-->>W: give_answer {title, sections, sources, from_page, follow_ups}
  W-->>U: answer + updated history
```

One shared harness (`src/background/llm/`) serves both providers: the loop, timeouts, retries and errors
are common code, and two thin translators map the same messages and tool schemas to OpenAI's Responses
API (`function_call` / `function_call_output`) and Anthropic's Messages API (`tool_use` / `tool_result`).

#### Who keeps the conversation

Both providers can keep a conversation, so a request carries only what is new:

| | OpenAI | Anthropic |
|---|---|---|
| Feature | [`previous_response_id`](https://developers.openai.com/api/docs/guides/conversation-state) with `store: true` | [Message threads](https://platform.claude.com/docs/en/build-with-claude/message-threads) (beta): `thread: {type: "continue", previous_message_id}` |
| Sent with every request | New messages + tool schemas | New messages only |
| Kept for | 30 days by default | Plan for 5 minutes after the last reply; 1 hour at most |

- **It saves upload, not tokens**: the model still reads the earlier messages. Prompt caching makes those cheap (below).
- **Nothing breaks when it expires.** EasyDigest keeps its own full copy of the chat. If the provider no longer
  has the conversation, that call fails, and the next one sends everything again and continues from there. Both
  calls show up in Behind the scenes.
- Only the Ask agent does this. Digest calls are single requests and are sent to OpenAI with `store: false`.
- Claude can't change the reasoning level inside a thread, so after moving the slider the next question sends the
  whole chat once.

#### Prompt caching

Input the provider has seen moments ago costs 10% of the normal price and is read faster. Writing it to the cache
costs 25% extra, once.

| | What is cached | OpenAI | Anthropic |
|---|---|---|---|
| Ask: system prompt + tools | Shared by all chats | `prompt_cache_breakpoint` after the system prompt | `cache_control` on the system prompt |
| Ask: the conversation | Every call reuses everything before it | Automatic | Top-level `cache_control` |
| Digest: page text for levels +2 / +3 | The second zoomed point onwards | `prompt_cache_breakpoint` after the page | `cache_control` after the page |

In the example logs below, 66% (GPT-6 Luna) and 69% (Claude Haiku 5.5) of all input tokens came from the cache; the rest is new text the model had
not seen yet. The other digest calls are not cached on purpose: each uses a different output schema, which never
matches the cache, so writing would only add cost. **Behind the scenes** shows the cached tokens of each question.

### Tools

Four custom tools plus `give_answer`. Each has a clear name, a described JSON schema, and returns
`{"ok": false, "error", "hint"}` on failure so the model can correct its next call.

| Tool | What it does | Arguments | Example error (with hint) |
|---|---|---|---|
| `search_page` | Finds the passages of the page that best match, exactly as written | `query`, `max_results` (1–8) | No passage matches "…" → *try fewer or different words, or use web_search* |
| `list_page_links` | Lists the page's links (text + URL), optionally filtered | `filter` (`""` for all) | No link contains "…" → *try a shorter filter, or `""` for all links* |
| `web_search` | Searches the web (Exa): title, URL, date and an extract per result | `query`, `num_results` (1–8) | Search service unreachable / key rejected → *answer from the page and say web search is off* |
| `read_url` | Reads the main text of one web page (Exa) | `url` | Couldn't read that page (CRAWL_…) → *try another result* |
| `give_answer` | Ends the loop with the final answer shown to the user | `title`, `sections[]`, `sources[]`, `from_page`, `follow_ups[]` | Doesn't match the schema: `sections[0].body: empty` → *fill in every field* |

Web search uses [Exa](https://exa.ai) (about $0.007 per search with text, $0.001 per page read).
Its key stays in the background worker like the model keys.

### Examples and logs

`npm run agent` runs these questions on real pages with both models, using the extension's own loop and
tools, and writes the full LLM logs to [`logs/`](logs/): a `.json` file (every exact request and response, every
tool call with its arguments and result, timing, tokens, cost) and a readable `.md` transcript per run.

| # | Page · question | Model | Tools used, in order | Time | Model cost | Log |
|---|---|---|---|---|---|---|
| 1 | Wikipedia *Sourdough*, selected "lactic acid bacteria": *usual ratio to yeast, and recent research?* | GPT-6 Luna | search_page ×2, web_search ×2, read_url ×2, give_answer | 18.9 s | $0.0016 | [md](logs/example-1-gpt-6-luna.md) · [json](logs/example-1-gpt-6-luna.json) |
| | | Claude Haiku 5.5 | search_page, web_search ×2, give_answer | 10.5 s | $0.0017 | [md](logs/example-1-claude-haiku-5-5.md) · [json](logs/example-1-claude-haiku-5-5.json) |
| 2 | Paul Graham *How to Do Great Work*: *what does it say about curiosity? Quote the key line.* | GPT-6 Luna | search_page, give_answer | 8.3 s | $0.0003 | [md](logs/example-2-gpt-6-luna.md) · [json](logs/example-2-gpt-6-luna.json) |
| | | Claude Haiku 5.5 | search_page, give_answer | 3.9 s | $0.0005 | [md](logs/example-2-claude-haiku-5-5.md) · [json](logs/example-2-claude-haiku-5-5.json) |
| 3 | Anthropic *Building effective agents*: *which links are about tools? Read one and summarize it.* | GPT-6 Luna | search_page, list_page_links, read_url, give_answer | 11.5 s | $0.0006 | [md](logs/example-3-gpt-6-luna.md) · [json](logs/example-3-gpt-6-luna.json) |
| | | Claude Haiku 5.5 | list_page_links, search_page, read_url, give_answer | 6.2 s | $0.0010 | [md](logs/example-3-claude-haiku-5-5.md) · [json](logs/example-3-claude-haiku-5-5.json) |
| 4 | MDN *HTTP caching*, selected "stale-while-revalidate": *supported in all major browsers today?* | GPT-6 Luna | search_page, web_search, read_url, give_answer | 14.8 s | $0.0008 | [md](logs/example-4-gpt-6-luna.md) · [json](logs/example-4-gpt-6-luna.json) |
| | | Claude Haiku 5.5 | search_page, web_search, give_answer | 8.0 s | $0.0012 | [md](logs/example-4-claude-haiku-5-5.md) · [json](logs/example-4-claude-haiku-5-5.json) |

Every run answered, and every tool was used. Web search and page reads add up to at most $0.016 per question.

## Setup

Requires Node 20+ and Chrome 120+.

```bash
npm install
```

GPT-6 Luna is the default model. Put your provider keys in `.env` (git-ignored):

```bash
cp .env.example .env
```

```bash
EASYDIGEST_MODEL=gpt-6-luna
OPENAI_API_KEY=sk-...
ANTHROPIC_API_KEY=sk-ant-...
EXA_API_KEY=...          # web search for Ask (exa.ai)
```

EasyDigest offers two models: **GPT-6 Luna** (OpenAI, `OPENAI_API_KEY`) and **Claude Haiku 5.5**
(Anthropic, `ANTHROPIC_API_KEY`). `EXA_API_KEY` powers web search in the Ask tab; without it Ask still
answers from the page. Rebuild after editing `.env`. A model picked in Settings wins until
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

After changing code, run `npm run build` again, click the reload icon on the extension card and reload open pages.
Until then Chrome runs the new panel with the old background worker.
`npm run watch` rebuilds on every save.

> The keys are copied into `dist/background.js` at build time, so never share or commit `dist/`
> (it is git-ignored). You can also leave `.env` empty and paste a key in the extension's settings.

## Settings

Open the ⚙ icon in the overlay (or right-click the toolbar icon → Options):

- **Model** — GPT-6 Luna (default) or Claude Haiku 5.5, for digests. The Ask tab has its own model switch.
- **Reasoning effort** — **low** (default) / medium / high
- **Fast first view** — on by default: writes the default view without reasoning so it starts in about a
  second; the other levels and +2/+3 still use the effort above
- **Priority processing** — off by default: OpenAI priority tier, about 40% faster, billed at a higher rate
- **Theme** — **Match page** (default) / Light / Dark
- **API key** — optional; overrides the `.env` key for the selected model's provider
- **Clear cached digests**

## How it works

### Architecture

The page never sees an API key: the content script only reads the page and draws the overlay,
and every model and web-search call goes through the background service worker.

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
    askui["Ask tab + selection popover"]
    cs --> extract
    cs --> theme
    cs --> ui
    ui --> locate
    ui --> askui
  end

  subgraph ext["Extension background (MV3 service worker)"]
    direction TB
    toggle["Toggle + inject"]
    router["Digest port + message router"]
    calls["Model calls<br/>core · overview levels · point details · deepen"]
    agent["Ask agent loop<br/>sends what is new, ≤ 8 steps"]
    tools["Tools<br/>search_page · list_page_links<br/>web_search · read_url"]
    client["Model harness<br/>one loop for both providers<br/>streaming, JSON schema, validate + retry once"]
    cache[("Cache<br/>chrome.storage.local<br/>URL + text hash + model")]
    settings[("Settings + panel width<br/>chrome.storage.local")]
    router --> calls --> client
    router --> agent --> client
    agent --> tools
    router <--> cache
    calls --> settings
  end

  openai["OpenAI Responses API<br/>gpt-6-luna"]
  claude["Anthropic Messages API<br/>claude-haiku-5-5"]
  exa["Exa search API<br/>web search + page text"]

  user --> toggle
  toggle -->|"executeScript + toggle"| cs
  ui <-->|"port: page text in,<br/>partial / core / levels out"| router
  client <-->|"HTTPS stream"| openai
  client <-->|"HTTPS stream"| claude
  askui <-->|"ask port: question + history in,<br/>steps / answer out"| router
  tools <-->|HTTPS| exa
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

Permissions: `activeTab`, `contextMenus` (the right-click item), `scripting`, `storage`; the model and search APIs (`https://api.openai.com/*`, `https://api.anthropic.com/*`, `https://api.exa.ai/*`); and `file:///*` for local PDFs, which does nothing until you allow it.

## Structured output, validation and retry

Every model call asks for **strict JSON** that follows a schema (`src/background/schema.ts`), streamed so
the reply appears while it arrives. Every reply is then **validated** against that same schema
(`src/shared/validate.ts`: types, required fields, no extra fields, array sizes, enums, no empty strings,
each point id exactly once). If validation fails, the call is **retried once** with the error messages sent
back to the model ("points[2].heading: missing" …); if the retry also fails, the overlay shows a clear error.

## Results: models on the baseline task set

Measured for the digest (before Ask, at medium effort). `npm run baseline` runs the extension's real calls on 7 pages × 4 tasks (default view, zoom-out levels,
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
npm run agent       # Ask agent on 4 example questions × 2 models → logs/ (about 10 cents)
```

The end-to-end tests call the real OpenAI and Exa APIs with your keys (a few cents per run), whatever `.env` picks. First run:
`npx playwright install chromium`.

Other checks:

```bash
npm run build:test && node scripts/sites-check.mjs site-check     # digest 9 live pages, incl. a PDF and a video
npm run build:test && node scripts/qa-screens.mjs qa-screens      # screenshot every UI state
```

## Demo

[Watch the EasyDigest extension demo on YouTube](https://youtu.be/HkybRokvkZo)
