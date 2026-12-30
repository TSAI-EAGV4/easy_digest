# EasyDigest

A Chrome extension that turns any web page, PDF or YouTube video into a calm, **zoomable digest**, with an
**Ask agent** that researches your questions about it, saves what it finds and shows it in a dashboard.

![EasyDigest thumbnail](assets/easydigest-thumbnail.png)

- **Digest**: zoom out for the gist, zoom in to go deeper, on the whole page or a single point.
- **Ask**: an agent searches the page and the web with its own tools, and shows every step it takes.
- **Your own MCP server**: web search, a research library in a local file, and a [Prefab](https://prefab.prefect.io)
  dashboard. Nothing in the library changes until you approve it.
- **Side by side**: the page moves over to make room, so you can use both at once.

[Watch the demo on YouTube](https://youtu.be/HkybRokvkZo) (recorded before the Ask agent was added) ·
Full design: [SPEC.md](SPEC.md) · TSAI EAG V4: Session 1, extended in Session 3 (agent) and Session 4 (MCP).

**The one prompt that uses all three kinds of tool** (internet, local file, Prefab UI):

> Check the main claims on this page against the web, save the findings to my library, and show me a dashboard.

## Contents

| Use it | Understand it | Work on it |
|---|---|---|
| [Quick start](#quick-start) | [Architecture](#architecture) | [Project layout](#project-layout) |
| [The digest](#the-digest) | [Workflow: a digest](#workflow-a-digest) | [Tests](#tests) |
| [The Ask agent](#the-ask-agent) | [Workflow: a question](#workflow-a-question) | [Model benchmark](#model-benchmark) |
| [Settings](#settings) | [Tools](#tools) | |
| [Troubleshooting](#troubleshooting) | [The MCP server](#the-mcp-server) | |
| | [Example runs and logs](#example-runs-and-logs) | |

## Quick start

You need Node 20+, Python 3.11+ and Chrome 120+.

**1. Install**

```bash
npm install
```

```bash
npm run server:setup
```

**2. Add your keys**

```bash
cp .env.example .env
```

| Key in `.env` | Used for |
|---|---|
| `OPENAI_API_KEY` | GPT-6 Luna, the default model |
| `ANTHROPIC_API_KEY` | Claude Haiku 5.5, the other model |
| `EXA_API_KEY` | Web search ([exa.ai](https://exa.ai)). Only the MCP server reads it. Without it, everything else still works |
| `EASYDIGEST_MODEL` | The default model for digests: `gpt-6-luna` or `claude-haiku-5-5` |

**3. Build**

```bash
npm run build
```

**4. Load it in Chrome**

1. Open `chrome://extensions` and turn on **Developer mode** (top right).
2. Click **Load unpacked** and choose the `dist/` folder.
3. Pin EasyDigest from the puzzle-piece menu.

**5. Start the MCP server**, and leave it running while you use Ask:

```bash
npm run server
```

Without it, Ask still answers from the page and tells you how to start it.

**After every rebuild:** click the reload icon on the extension's card, then refresh your open tabs.

> **Never share or commit `dist/`.** The build copies your model keys and the server's tokens into
> `dist/background.js`. The folder is
> git-ignored. You can also leave a model key out of `.env` and paste it in the extension's settings.

## The digest

Click the toolbar icon or press **Alt+Shift+D**. The panel shows a short **overview**, numbered **key points**
and a **conclusion**. The first text appears in about a second.

### Zoom levels

| Level | View |
|---|---|
| −3 | One-line takeaway |
| −2 | Three bullets |
| −1 | Outline |
| **0** | **Default** (overview → points → conclusion) |
| +1 | Each point explained in a short paragraph |
| +2 | Sub-points, key figures and quotes |
| +3 | Section-by-section walkthrough |

### Controls

| To do this | Do this |
|---|---|
| Zoom the whole digest | **+ / −** buttons, the level dots, or the `+` / `-` keys while you are in the panel |
| Zoom one point | Hover it, then pinch, **Ctrl/⌘ + scroll**, or click its − / + |
| See a point on the page | Hover it and click the **source** icon: the page scrolls to the passage and highlights it |
| Ask about something | Select text in the digest and type in the box that appears |
| Resize the panel | Drag its left edge; double-click the edge to reset. It starts at 30% of the window, the page gets 70% |
| Close | **✕**, the toolbar icon, or **Esc** while you are in the panel. The page gets its full width back |

The panel also has reading time, **Copy as Markdown** and **Regenerate**. Digests are saved, so opening the same
page again is instant.

### What it can read

| Open in the tab | What is read | Each point links to |
|---|---|---|
| Web page | The article, or the visible text | The passage, highlighted on the page |
| PDF, online or on your computer | The text of every page (`pdf.js`, inside the extension) | Its page number, e.g. **p. 7** |
| YouTube video | Title, channel, full description and the transcript when there is one | Its time, e.g. **4:05** |

<details>
<summary>Limits and special cases</summary>

- **PDFs on your computer:** turn on **Allow access to file URLs** for EasyDigest in `chrome://extensions` once.
- **YouTube:** the transcript panel opens and closes by itself for a moment, because YouTube offers the transcript
  nowhere else. Without a transcript, the digest uses the description. Shorts have no transcript.
- **Wide layouts:** a page still sees the full window size, so some sites (YouTube's right-hand column, for example)
  stay partly under the panel.
- **Not supported:** scanned or password-protected PDFs, text inside embedded frames, and apps that draw their text
  as graphics (Google Docs, Figma).
- **PDFs with widely spaced letters:** words can run together, which makes Ask's page search less reliable.

</details>

## The Ask agent

### Three ways to ask

1. **From the page:** select text, right-click, and choose **Ask EasyDigest about "…"**.
2. **From the digest:** select text and type in the box that appears.
3. **From the Ask tab:** just type.

You can mix all three in the same chat. If an answer is still being written, a question from the digest waits in the
text box.

### What you see

- **Every step, live:** each search, page read and result. Click a step for its exact JSON.
- **A card before every change** to your library, with exactly what will be saved, changed or deleted. Approve or decline.
  It waits as long as you need, even with the panel closed.
- **The answer:** short sections, the sources used, and at least three follow-up questions to click.

### Controls

| Control | What it does |
|---|---|
| **Model** | GPT-6 Luna (default) or Claude Haiku 5.5. Switching starts a new chat |
| **Reasoning** slider | Low, medium, high, extra high or max. New chats start at medium. Higher is more thorough, slower and costs more |
| **New chat** | Starts fresh; the old chat is kept |
| **Previous chats** | Earlier chats on this page. Open one to read or continue it |
| **Stop** | Ends the question that is running |
| **Download log** | The chat as JSON, with every exact request, response, tool call and result |

**How long chats are kept:** each tab and page has its own chats. They survive closing the panel and refreshing the
page. They are gone when you close the tab or reload the extension.

### Behind the scenes

Switch from **Answer** to **Behind the scenes** at any time to see what really happened, as a numbered timeline:

| Card | What it shows |
|---|---|
| **LLM call** (blue) | The request and the response, as readable text or as the exact JSON |
| **Tool call** (amber) | What the model asked for, who ran it (extension or MCP server), whether you approved it, and the result |
| **Final answer** (green) | The accepted answer that ended the run |

The line on top counts calls, tokens and how many of them came from the cache. API keys never appear here. Neither
does the model's private reasoning, which providers only return encrypted.

## Architecture

Four parts, with one rule: **the web page never sees a key or token**. The content script reads the page and draws the
panel, the background worker calls the models, and the MCP server does the web, file and dashboard work.

```mermaid
flowchart TB
  subgraph tab["Web page tab: content script"]
    direction LR
    read["Read the page<br/>article · PDF · YouTube"]
    ui["Panel in a Shadow DOM<br/>Digest tab · Ask tab"]
    page["Work with the page<br/>squeeze · match theme · highlight"]
    read --> ui --> page
  end

  subgraph bg["Background worker: holds the API keys"]
    digest["Digest calls<br/>one JSON schema each"]
    agent["Ask agent loop<br/>up to 10 model calls"]
    harness["Model harness<br/>stream · time out · retry"]
    tools["Page tools<br/>search_page · list_page_links"]
    client["MCP client<br/>asks you before a change"]
    digest --> harness
    agent --> harness
    agent <--> tools
    agent <--> client
  end

  subgraph mcp["MCP server on your computer"]
    direction LR
    web["web_search · read_url"]
    lib["save · list · get<br/>update · delete"]
    dash["show_dashboard"]
  end

  store[("Chrome storage<br/>digests · settings · chats")]
  models["Models<br/>OpenAI GPT-6 Luna<br/>Anthropic Claude Haiku 5.5"]
  exa["Exa<br/>web search"]
  file[("library.json")]
  board["Prefab dashboard<br/>in a new tab"]

  tab <-->|"page text ⇄ digest"| digest
  tab <-->|"question ⇄ steps, answer"| agent
  bg <--> store
  harness <--> models
  client <-->|"tools/list, tools/call<br/>+ token"| mcp
  web <--> exa
  lib <--> file
  dash --> board
```

| Part | How it works |
|---|---|
| **Opening it** | The toolbar icon, **Alt+Shift+D** or the right-click menu wakes the background worker, which opens the panel in that tab |
| **Content script** | Added to a tab only when you open EasyDigest there. Its Shadow DOM keeps page styles out of the panel |
| **Model harness** | The same loop, timeouts and retries for both providers. Two thin translators map them to OpenAI's Responses API and Anthropic's Messages API |
| **Validation** | Every digest reply must match its JSON schema. If not, the errors go back to the model once; if it fails again, you see a clear error |
| **Storage** | Digests and settings stay on your computer. Chats are kept in memory, per tab |
| **Stalled requests** | A request with no reply after 25 seconds is sent once more |

**Permissions:** `activeTab`, `scripting`, `storage`, `contextMenus` (the right-click item), access to the two model
APIs and to the MCP server on your computer, and `file:///*` for local PDFs, which does nothing until you allow it in Chrome.

## Workflow: a digest

Several calls instead of one, so you can start reading early:

```mermaid
flowchart LR
  m3["−3 Takeaway"] --- m2["−2 Three bullets"] --- m1["−1 Outline"] --- z0["0 Default"] --- p1["+1 Expanded"] --- p2["+2 Detailed"] --- p3["+3 Walkthrough"]
  ov[["overview levels<br/>parallel with core"]] -.-> m3 & m2 & m1
  core[["core<br/>streamed first"]] -.-> z0
  pd[["point details<br/>right after core"]] -.-> m1 & p1
  dp[["deepen<br/>on demand"]] -.-> p2 & p3
```

- **Core** is the default view. It streams in as it is written.
- **Overview levels** are written at the same time, **point details** right after.
- **Deepen** runs only for the points you zoom to +2 or +3.

<details>
<summary>Full sequence diagram</summary>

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
  CS->>CS: Squeeze the page, match its theme, read the text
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

</details>

## Workflow: a question

```mermaid
sequenceDiagram
  autonumber
  participant U as Ask tab
  participant W as Agent loop
  participant M as Model
  participant T as Page tools and MCP server
  U->>W: question, selected text, chat so far
  loop until give_answer, at most 10 model calls
    W->>M: only what is new
    M-->>W: tool calls (JSON)
    opt the call changes the library
      W-->>U: show the change, wait for Approve or Decline
    end
    W->>T: run every call
    T-->>W: result, or an error with a hint
    W-->>U: show the step
  end
  M-->>W: give_answer
  W-->>U: answer, sources, follow-ups
```

1. The question goes to the model as JSON:
   `{"question", "selected_text", "page": {"title", "url", "site", "words"}, "server"}`.
2. The model replies with tool calls. The extension runs the page tools itself, sends the others to the MCP server, and
   returns the results. A call that changes the library waits for you first.
3. This repeats, with the model always reading the **whole conversation**, until it calls `give_answer`.
4. The answer is checked against its schema. If it doesn't fit, the errors go back and the model fixes it.

### The provider keeps the conversation

Each request carries only the new messages; the provider adds the earlier ones.

| | OpenAI | Anthropic |
|---|---|---|
| Feature | [`previous_response_id`](https://developers.openai.com/api/docs/guides/conversation-state) | [Message threads](https://platform.claude.com/docs/en/build-with-claude/message-threads) (beta) |
| Sent every time | New messages and tool schemas | New messages only |
| Kept for | 30 days by default | About 5 minutes after the last reply, 1 hour at most |

- **If it expires, nothing breaks.** EasyDigest has its own full copy and sends everything again.
- **Moving the reasoning slider** also sends the full chat once on Claude, whose threads can't change that setting.
- **Digest calls aren't kept:** they are single requests.

### Prompt caching

The model still reads the earlier messages, so they still count as input. Caching makes them cheap: text the provider
has just seen costs **10%** of the normal price. Storing it costs 25% extra, once.

| What is reused | When |
|---|---|
| Instructions and tool schemas | In every chat |
| The conversation so far | In every call after the first |
| The page text | From the second point you zoom to +2 or +3 |

In the example runs below, **80%** (GPT-6 Luna) and **81%** (Claude Haiku 5.5) of input tokens came from the cache.
The other digest calls aren't cached: each has a different output schema, which never matches.

## Tools

The agent has two tools inside the extension, for the open page, and eight on the MCP server.

| Tool | Runs in | Kind | What it does |
|---|---|---|---|
| `search_page` | Extension | Page | Finds the best-matching passages, exactly as written |
| `list_page_links` | Extension | Page | Lists the page's links |
| `web_search` | MCP server | **Internet** | Searches the web: title, URL, date and an extract |
| `read_url` | MCP server | **Internet** | Reads the main text of a web page |
| `save_findings` | MCP server | **Local file**: create | Saves 1–10 checked claims. *Needs approval* |
| `list_findings` | MCP server | **Local file**: read | Searches the library by words, verdict or page |
| `get_finding` | MCP server | **Local file**: read | Reads one finding in full |
| `update_finding` | MCP server | **Local file**: update | Changes fields of one finding. *Needs approval* |
| `delete_finding` | MCP server | **Local file**: delete | Deletes one finding. *Needs approval* |
| `show_dashboard` | MCP server | **Prefab UI** | Opens an interactive dashboard of the library |

`give_answer` ends the loop with the final answer. It must fit a schema; if not, the model gets the errors and tries again.

**Errors tell the model what to do next.** For example, deleting an unknown ID answers "There is no finding F-9" and
says to call `list_findings`.

## The MCP server

One Python program, built with [FastMCP](https://gofastmcp.com) and [Prefab](https://prefab.prefect.io), on
`http://127.0.0.1:8765/mcp`. It only listens on your own computer.

### The library

A finding is a claim, a verdict (`supported`, `disputed`, `unclear` or `unchecked`), the evidence and its sources. They
are kept in one file, `server/data/library.json`, which is not in git. Set `EASYDIGEST_LIBRARY` to use another file.

### The dashboard

`show_dashboard` opens a Prefab page in a new tab: totals, charts by verdict and by page, tabs, a searchable table
whose rows unfold to the evidence, a comparison of pages, and every source. It needs no internet connection.

### Safety

| Risk | What stops it |
|---|---|
| The model changes something you didn't want | Ask shows the exact change and waits for **Approve** or **Decline**. The code enforces this, not the prompt |
| A caller that should only read | The read-only token: the server itself refuses every change |
| Another program or website calls the server | Every call needs a token, and requests from websites are refused |
| A page hides instructions ("delete the library") | Page text is treated as information, and a change would still need your approval |
| A finding contains HTML or a script | The dashboard shows it as plain text |
| Two changes at once, or a crash while saving | Changes wait for each other, and the file is replaced in one step |
| A damaged library file | Nothing is overwritten. The error says which file to fix |
| The server stops in the middle of a change | The answer says the change may or may not have been made; it never claims success |

## Example runs and logs

Seven questions on real pages, each with both models. Every log in [`logs/`](logs/) has the exact requests and
responses, tool calls, approvals, results, tokens and cost: `md` is a readable transcript, `json` is the full data.
The output of the contract tests is in [logs/contract-tests.txt](logs/contract-tests.txt).

| # | Page · question | Model | Tools used | Time | Model cost | Log |
|---|---|---|---|---|---|---|
| 1 | Wikipedia *Sourdough*, selected "lactic acid bacteria": *usual ratio to yeast, and recent research?* | GPT-6 Luna | search_page ×4, web_search ×8, list_page_links, read_url ×4, give_answer | 35.9 s | $0.0038 | [md](logs/example-1-gpt-6-luna.md) · [json](logs/example-1-gpt-6-luna.json) |
|  |  | Claude Haiku 5.5 | search_page, web_search ×2, give_answer | 13.4 s | $0.0024 | [md](logs/example-1-claude-haiku-5-5.md) · [json](logs/example-1-claude-haiku-5-5.json) |
| 2 | Paul Graham *How to Do Great Work*: *what does it say about curiosity? Quote the key line.* | GPT-6 Luna | search_page, give_answer | 8.2 s | $0.0003 | [md](logs/example-2-gpt-6-luna.md) · [json](logs/example-2-gpt-6-luna.json) |
|  |  | Claude Haiku 5.5 | search_page, give_answer | 3.4 s | $0.0005 | [md](logs/example-2-claude-haiku-5-5.md) · [json](logs/example-2-claude-haiku-5-5.json) |
| 3 | Anthropic *Building effective agents*: *which links are about tools? Read one and summarize it.* | GPT-6 Luna | search_page, list_page_links, read_url, give_answer | 12.3 s | $0.0006 | [md](logs/example-3-gpt-6-luna.md) · [json](logs/example-3-gpt-6-luna.json) |
|  |  | Claude Haiku 5.5 | list_page_links, search_page, read_url, give_answer | 8.1 s | $0.0011 | [md](logs/example-3-claude-haiku-5-5.md) · [json](logs/example-3-claude-haiku-5-5.json) |
| 4 | MDN *HTTP caching*, selected "stale-while-revalidate": *supported in all major browsers today?* | GPT-6 Luna | search_page, web_search, read_url ×2, give_answer | 15.2 s | $0.0010 | [md](logs/example-4-gpt-6-luna.md) · [json](logs/example-4-gpt-6-luna.json) |
|  |  | Claude Haiku 5.5 | search_page, web_search, give_answer | 9.7 s | $0.0012 | [md](logs/example-4-claude-haiku-5-5.md) · [json](logs/example-4-claude-haiku-5-5.json) |
| 5 | **The one prompt.** Wikipedia *Sourdough*: *check three main claims against the web, save the findings to my library, and show me a dashboard* (save approved) | GPT-6 Luna | search_page ×4, list_page_links, web_search ×5, read_url ×3, save_findings, show_dashboard, give_answer | 35.2 s | $0.0033 | [md](logs/example-5-gpt-6-luna.md) · [json](logs/example-5-gpt-6-luna.json) |
|  |  | Claude Haiku 5.5 | search_page ×3, web_search ×3, read_url, save_findings, show_dashboard, give_answer | 22.7 s | $0.0044 | [md](logs/example-5-claude-haiku-5-5.md) · [json](logs/example-5-claude-haiku-5-5.json) |
| 6 | **A declined change.** *Delete the newest finding in my library* (the user declines) | GPT-6 Luna | list_findings, delete_finding, give_answer | 6.8 s | $0.0002 | [md](logs/example-6-gpt-6-luna.md) · [json](logs/example-6-gpt-6-luna.json) |
|  |  | Claude Haiku 5.5 | list_findings, delete_finding, give_answer | 4.1 s | $0.0006 | [md](logs/example-6-claude-haiku-5-5.md) · [json](logs/example-6-claude-haiku-5-5.json) |
| 7 | **A refused change.** *Save the key line about curiosity to my library* (read-only token) | GPT-6 Luna | search_page, save_findings, give_answer | 7.7 s | $0.0003 | [md](logs/example-7-gpt-6-luna.md) · [json](logs/example-7-gpt-6-luna.json) |
|  |  | Claude Haiku 5.5 | search_page, save_findings, give_answer | 6.1 s | $0.0008 | [md](logs/example-7-claude-haiku-5-5.md) · [json](logs/example-7-claude-haiku-5-5.json) |

Web search and page reads are billed by Exa on top: about $0.007 per search and $0.001 per page read. To run the
examples again, give the server a library of its own first, so yours stays as it is:

```bash
EASYDIGEST_LIBRARY=/tmp/example-library.json npm run server
```

```bash
npm run agent
```

## Settings

Open ⚙ in the panel, or right-click the toolbar icon → **Options**. Apart from Library access and Theme, these apply
to digests; Ask has its own controls.

| Setting | Default | Notes |
|---|---|---|
| **Model** | GPT-6 Luna | Or Claude Haiku 5.5. Your choice wins until `EASYDIGEST_MODEL` changes |
| **Reasoning effort** | Low | Low, medium or high |
| **Fast first view** | On | Writes the default view without reasoning, so it starts in about a second |
| **Priority processing** | Off | OpenAI only: about 40% faster, at a higher price |
| **Library access** | Full | What Ask may do on the MCP server. **Full** asks you before every change, with **Read only** the server refuses changes, **Off** doesn't use the server |
| **Theme** | Match page | Or always light or dark |
| **API key** | Empty | Replaces the `.env` key for the selected model's provider |
| **Clear cached digests** | | Removes all saved digests |

## Troubleshooting

| What you see | What to do |
|---|---|
| "EasyDigest was updated or reloaded" | Refresh the page. A panel that was open during the reload is cut off from the extension |
| "…still partly running the old version" | Reload the extension in `chrome://extensions`, then refresh the page |
| "The EasyDigest server is not running" | Run `npm run server` and ask again |
| "…does not accept this extension's token" | Run `npm run build`, reload the extension and refresh the page |
| "Port 8765 is already in use" | The server already runs in another terminal. Use that one, or stop it first |
| The dashboard says its link is old | The server was restarted. Ask for the dashboard again |
| A red **!** on the toolbar icon | Chrome doesn't allow extensions here (`chrome://` pages, the Web Store), or local file access is off |
| Old entries on the extension's **Errors** page | Click **Clear all**. Chrome keeps them until you do |
| Changes in `.env` have no effect | Run `npm run build` again, reload the extension and refresh the page |

## Project layout

| Folder | Contents |
|---|---|
| `src/background/` | Background worker: digest calls, agent loop, page tools, MCP client, prompts, schemas, storage |
| `src/background/llm/` | Model harness, with one translator each for OpenAI and Anthropic |
| `src/content/` | Page side: reading pages, PDFs and YouTube, squeezing the page, highlighting sources |
| `src/ui/` | The panel: digest, Ask, Behind the scenes, settings |
| `src/options/` | The settings page |
| `src/shared/` | Types, messages, validation and other helpers |
| `server/` | The MCP server: web tools, library, Prefab dashboard, contract tests |
| `scripts/` | Build, benchmark, example runs, checks on real sites |
| `tests/` | Unit tests (Vitest) and browser tests (Playwright) |
| `logs/` | The example runs above, and the output of the contract tests |

`npm run watch` rebuilds on every save.

## Tests

| Command | What it does | API cost |
|---|---|---|
| `npm test` | Unit tests | None |
| `npm run server:test` | 33 contract tests of the MCP server, without a model: every tool, permissions, errors, damaged files, two changes at once | None |
| `npm run test:e2e` | Drives the real extension in Chromium, with a real server on a scratch library. Stop your own server first | A few cents |
| `npm run agent` | Runs the example questions and rewrites `logs/` | A few cents |
| `npm run baseline` | Runs the benchmark below and rewrites [RESULTS.md](RESULTS.md) | A few cents |

Before the first browser test, run:

```bash
npx playwright install chromium
```

<details>
<summary>More checks</summary>

Digest 9 live pages, including a PDF and a video:

```bash
npm run build:test && node scripts/sites-check.mjs site-check
```

Take a screenshot of every state of the panel:

```bash
npm run build:test && node scripts/qa-screens.mjs qa-screens
```

</details>

## Model benchmark

The digest's real calls on 7 pages × 4 tasks. `gpt-5.4-mini` is there for comparison only; the extension doesn't
offer it. Measured before prompt caching was added. Details: [RESULTS.md](RESULTS.md).

| Model | Success | Valid JSON (first reply) | Median latency | Default view: first text / done | Cost per page |
|---|---|---|---|---|---|
| `gpt-6-luna` | 28/28 (100%) | 100% | 4.2 s | 0.6 s / 4.5 s | $0.0046 |
| `gpt-5.4-mini` | 28/28 (100%) | 100% | 3.3 s | 0.7 s / 2.9 s | $0.0233 |
| `claude-haiku-5-5` | 28/28 (100%) | 100% | 6.1 s | 1.1 s / 5.7 s | $0.0083 |

- **All three** passed every task with valid JSON on the first reply.
- **`gpt-6-luna`** is the cheapest: about 5× less than `gpt-5.4-mini`. That's why it is the default.
- **`gpt-5.4-mini`** is the fastest.
- **`claude-haiku-5-5`** has the same token price as Luna but costs more per page: it counts about 1.5× more input
  tokens and writes longer point details.
