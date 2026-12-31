# EasyDigest

A Chrome extension that turns any web page, PDF or YouTube video into a calm, **zoomable digest**, with an
**Ask agent** that researches your questions about it, and shows you **the other side**.

![EasyDigest thumbnail](assets/easydigest-thumbnail.png)

- **Digest**: zoom out for the gist, zoom in to go deeper, on the whole page or a single point.
- **Ask**: an agent searches the page and the web with its own tools, and shows every step it takes.
- **Debate**: suggests questions the page takes a side on. One click finds other sources, also ones that disagree, and sets
  their arguments against the article's. Every argument has a button to its source.
- **Web research**: Ask and Debate search and read sources through the MCP server. It keeps the Exa key on the server.
- **Private reading history**: Digest summaries, Ask chats, and approved debates stay in the user's Chrome profile.
- **Side by side**: the page moves over to make room, so you can use both at once.

[Watch the demo on YouTube](https://youtu.be/HkybRokvkZo) (recorded before the Ask agent was added) ·
Full design: [SPEC.md](SPEC.md) · TSAI EAG V4: Session 1, extended in Session 3 (agent) and Session 4 (MCP).

**A prompt that searches the web, saves a debate in Chrome, and opens it in the panel:**

> Debate this question: "Should founders stay hands-on as their company grows?" Find 3 other sources,
> including ones that disagree with this page. Save the debate to my library and show it to me.

It is one click in the **Debate** tab: pick one of the suggested questions.

## Contents

| Use it | Understand it | Work on it |
|---|---|---|
| [Quick start](#quick-start) | [Architecture](#architecture) | [Project layout](#project-layout) |
| [The digest](#the-digest) | [Workflow: a digest](#workflow-a-digest) | [Tests](#tests) |
| [The Ask agent](#the-ask-agent) · [The Debate tab](#the-debate-tab) | [Workflow: a question in Ask](#workflow-a-question-in-ask) | [Model benchmark](#model-benchmark) |
| [Settings](#settings) | [Workflow: a debate](#workflow-a-debate) | |
| [Troubleshooting](#troubleshooting) | [Tools](#tools) · [The MCP server](#the-mcp-server) | |
| | [Example runs and logs](#example-runs-and-logs) | |

## Quick start

This section is for development. The [Chrome Web Store release checklist](docs/chrome-web-store.md) covers the separate public build with hosted research.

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
| `EXA_API_KEY` | Web research ([exa.ai](https://exa.ai)) for Ask and Debate. Only the MCP server reads this key |
| `EASYDIGEST_MODEL` | The default model for digests: `gpt-6-luna` or `claude-haiku-5-5` |

**3. Build**

```bash
npm run build
```

**4. Load it in Chrome**

1. Open `chrome://extensions` and turn on **Developer mode** (top right).
2. Click **Load unpacked** and choose the `dist/` folder.
3. Pin EasyDigest from the puzzle-piece menu.

**5. Start the MCP server** for web research in Ask and Debate:

```bash
npm run server
```

Digest and the browser-local Debate library work independently of the development MCP server. The public build uses a hosted MCP service.

**After every rebuild:** click the reload icon on the extension's card, then refresh your open tabs.

> **Keep `dist/` local.** Development bundles can contain keys and local server tokens. Use the dedicated Store build for distribution.

### Test account setup

For Google and email sign-in in a development build, set `EASYDIGEST_FIREBASE_CONFIG` to your Firebase Web app configuration. For Google sign-in, set `EASYDIGEST_GOOGLE_CLIENT_ID` to the Chrome Extension OAuth client that matches your unpacked extension ID. The welcome popup asks for a model key first. Users can skip sign-in and use Digest. Ask and Debate require sign-in when Firebase is configured.

Digests, Ask and Debate conversations, and saved debates are stored in Chrome on that device. Signed-in Ask and Debate history and saved debates are scoped to the account within that Chrome profile. Firestore holds account and usage metadata for research and reporting. To move saved debates from the standalone development server, open EasyDigest Options and choose its local library JSON file under **Import a local Debate library**.

To run the account browser tests, start the Firebase Auth emulator for the `demo-easy-digest` project, then run:

```bash
EASYDIGEST_AUTH_EMULATOR_URL=http://127.0.0.1:9099 npm run test:e2e -- account.spec.ts
```

## The digest

Click the toolbar icon or press **Alt+Shift+D**. The panel shows a short **overview**, numbered **key points**
and a **conclusion**. Text streams in as the model writes.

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

- **One line while it works**, such as "Searching the web…". Every step is in **Behind the scenes**.
- **The answer:** short sections, the sources used, and at least three follow-up questions to click.

### Controls

| Control | What it does |
|---|---|
| **Model** | GPT-6 Luna (default) or Claude Haiku 5.5. Switching starts a new chat |
| **Reasoning** slider | Low, medium, high, extra high or max. New chats start at medium. Higher is more thorough, slower and costs more |
| **New chat** | Starts fresh; the old chat is kept |
| **Previous chats** | Everything you asked before, on any page. A chat about this page can be continued; one about another page can be read, with a link to that page |
| **Stop** | Ends the question that is running |
| **Download log** | The chat as JSON, with every exact request, response, tool call and result |

**How long chats are kept:** on your computer, until you delete them: the last 100 Ask chats and 30 debate chats. They survive
closing the panel, the tab and Chrome. **Settings** has a button to delete them all.

### Behind the scenes

Ask and Debate each have their own. Switch from **Answer** (or **Debate**) to **Behind the scenes** at any time to see what really happened, as a numbered timeline:

| Card | What it shows |
|---|---|
| **LLM call** (blue) | The request and the response, as readable text or as the exact JSON |
| **MCP server** or **Page tool** (amber) | What the model asked for, who ran it, whether you approved it, and the result |
| **Final answer** (green) | The accepted answer that ended the run |

The line on top counts calls, tokens and how many of them came from the cache. API keys never appear here. Neither
does the model's private reasoning, which providers only return encrypted.

## The Debate tab

An article gives one point of view. The **Debate** tab shows what others say.

1. **Pick a question.** The tab lists up to five questions the page takes a side on, or type your own.
2. The agent searches the web for other sources, also for the opposite view, and reads them.
3. You see who says yes and who says no, and **approve** or **decline** saving it. The card waits as long as you need, even
   with the panel closed.
4. **The debate opens in the panel.** Click **Side by side** for a wider panel with your article on the left and the replies on
   the right.

**Every argument leads to its source.** **Read the source** opens the page, and **Read it in the source** opens it at the quoted
sentence when the browser finds it there (not in PDFs). Every quote is checked against its source's page before you are asked, so
an invented quote can't get in. If the sources mostly agree with the article, the agent says so.

**Go on with it.** Ask about the open debate, or change it: *"add a source from an economist"*, *"remove the second source"*,
*"delete this debate"*. A page can have several debates, one per question.

**Start another one any time.** **New debate** brings new questions, different from the ones suggested before. You don't have to
wait: while one debate is being researched, open your saved ones or start the next. A bar at the top shows how it is going, and
when it needs your approval.

**If the local library refuses a change**, the Debate page says **Permission denied** and opens the settings for you. Set **Library access**
to **Full**, come back and click **Save it now**. The extension verifies the quotes before asking for approval.

**My debates** lists every debate you saved, from any page. Open one wherever you are, together with its conversation.

A question that can't be debated, such as "summarize this page", is not saved: the tab points to **Ask** and suggests questions
that can.

## Architecture

The content script reads the page you open. The extension worker sends model requests to your chosen provider and manages browser-local storage. Ask and Debate use the MCP server for web search and source reads.

```mermaid
flowchart TB
  page["Page, PDF or YouTube video"] --> panel["EasyDigest in Chrome"]
  panel --> digest["Digest"]
  panel --> ask["Ask"]
  panel --> debate["Debate"]
  digest & ask & debate --> model["Selected model provider"]
  digest & ask & debate --> local[("Chrome profile: digests, chats, saved debates")]
  ask & debate --> mcp["MCP: web search and source reads"]
  mcp --> exa["Exa"]
  mcp --> quota[("Firestore: account usage and research limits")]
```

The Store build uses Firebase sign-in for Ask and Debate. Digest works with a model key. Firestore keeps the research limits, signed-in feature counts and optional Analytics preference. Saved content is scoped to the Chrome profile, with no server sync.

Chrome grants access to the current tab when you invoke EasyDigest. The extension requests host access for the model APIs, Firebase and the configured MCP server. For local PDFs, enable Chrome's **Allow access to file URLs** setting.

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

## Workflow: a question in Ask

```mermaid
sequenceDiagram
  autonumber
  participant U as Ask tab
  participant W as Agent loop
  participant M as Model
  participant T as Page tools and MCP research
  U->>W: question, selected text, chat so far
  loop until give_answer, at most 12 model calls
    W->>M: only what is new
    M-->>W: tool calls (JSON)
    W->>T: run every call
    T-->>W: result, or an error with a hint
    W-->>U: show the step
  end
  M-->>W: give_answer
  W-->>U: answer, sources, follow-ups
```

1. The question goes to the model as JSON:
   `{"question", "selected_text", "page": {"title", "url", "site", "words"}}`.
2. The model replies with tool calls. EasyDigest reads the open page locally and sends any web search or source read to the MCP server.
3. This repeats, with the model always reading the **whole conversation**, until it calls `give_answer`.
4. The answer is checked against its schema. If it doesn't fit, the errors go back and the model fixes it.

## Workflow: a debate

```mermaid
sequenceDiagram
  participant U as Debate tab
  participant W as Extension worker
  participant S as MCP research server
  participant L as Chrome storage
  U->>W: Pick a debate question
  W->>L: Look for existing local debates
  W->>S: Search and read external sources
  S-->>W: Return sources and extracts
  W-->>U: Verify quotes and preview the proposed change
  U->>W: Approve or decline
  opt User approves
    W->>L: Save the debate locally
    L-->>U: Show it in the bundled viewer
  end
```

EasyDigest validates the change and checks the quotes before asking for approval. The local library enforces **Read only** and verifies the record again before saving, in case another tab has changed it. You can open another debate while research or approval is pending.

## Conversations and caching

Both agents work this way.

### The extension keeps the conversation

Ask and Debate keep chat history in Chrome and send the context needed for each model request. The browser build does not create provider-side conversation threads. The standalone example-run script can use provider continuation for the recorded benchmark. Both providers can reuse cached input text under their respective API terms. In the example runs below, both models reported that 81% of input tokens came from cache.

## Tools

**Ask** and **Debate** share three local page tools and two MCP research tools. **Debate** also has tools for the browser-local library.

| Tool | Runs in | Kind | What it does |
|---|---|---|---|
| `read_page` | Extension | Page | Reads the page from the start, to understand it as a whole |
| `search_page` | Extension | Page | Finds the best-matching passages, exactly as written |
| `list_page_links` | Extension | Page | Lists the page's links |
| `web_search` | MCP server | **Internet** | Searches the web: title, URL, date and an extract |
| `read_url` | MCP server | **Internet** | Reads the main text of a web page |
| `save_debate` | Extension | **Chrome storage**: create | Saves a debate: the article's arguments and what each source replies. *Needs approval* |
| `list_debates` | Extension | **Chrome storage**: read | Lists saved debates, by words or by article |
| `get_debate` | Extension | **Chrome storage**: read | Reads one debate in full, with all quotes |
| `update_debate` | Extension | **Chrome storage**: update | Adds, removes or replaces sources, and rewrites the summary. *Needs approval* |
| `delete_debate` | Extension | **Chrome storage**: delete | Deletes one debate. *Needs approval* |
| `show_debate` | Extension | **Bundled viewer** | Shows one debate, or all of them, as an interactive screen in the panel |

The extension previews and validates library changes before asking the user to approve them.

`give_answer` ends the loop with the final answer. It must fit a schema; if not, the model gets the errors and tries again.

**Errors tell the model what to do next.** For example, deleting an unknown ID answers "There is no debate D-9" and
says to call `list_debates`. An invented quote comes back with the source it isn't on.

## The MCP server

The Chrome extension uses MCP for Exa web searches and source reads. In development, `npm run server` listens on `http://127.0.0.1:8765/mcp`. The Store package uses a Cloud Run service that validates Firebase credentials, applies research limits, and holds the Exa key.

The development and hosted modes use the same server. It runs locally with a loopback token and uses Firebase authentication on Cloud Run. The extension owns its local Debate library and bundles the viewer.

## Example runs and logs

Eight questions on real pages, each with both models. Every log in [`logs/`](logs/) has the exact requests and
responses, tool calls, approvals, results, tokens and cost: `md` is a readable transcript, `json` is the full data.
The original assignment’s test output is archived in [logs/contract-tests.txt](logs/contract-tests.txt).

| # | Page · question | Model | Tools used | Time | Model cost | Log |
|---|---|---|---|---|---|---|
| 1 | Wikipedia *Sourdough*, selected "lactic acid bacteria": *usual ratio to yeast, and recent research?* | GPT-6 Luna | search_page ×2, web_search ×4, read_url, give_answer | 26.7 s | $0.0020 | [md](logs/example-1-gpt-6-luna.md) · [json](logs/example-1-gpt-6-luna.json) |
|  |  | Claude Haiku 5.5 | search_page, web_search, give_answer | 14.5 s | $0.0017 | [md](logs/example-1-claude-haiku-5-5.md) · [json](logs/example-1-claude-haiku-5-5.json) |
| 2 | Paul Graham *How to Do Great Work*: *what does it say about curiosity? Quote the key line.* | GPT-6 Luna | search_page, give_answer | 4.8 s | $0.0002 | [md](logs/example-2-gpt-6-luna.md) · [json](logs/example-2-gpt-6-luna.json) |
|  |  | Claude Haiku 5.5 | search_page, give_answer | 5.3 s | $0.0005 | [md](logs/example-2-claude-haiku-5-5.md) · [json](logs/example-2-claude-haiku-5-5.json) |
| 3 | Anthropic *Building effective agents*: *which links are about tools? Read one and summarize it.* | GPT-6 Luna | read_page, list_page_links ×3, read_url, search_page, give_answer | 17.8 s | $0.0015 | [md](logs/example-3-gpt-6-luna.md) · [json](logs/example-3-gpt-6-luna.json) |
|  |  | Claude Haiku 5.5 | list_page_links, read_url, search_page, give_answer | 10.1 s | $0.0013 | [md](logs/example-3-claude-haiku-5-5.md) · [json](logs/example-3-claude-haiku-5-5.json) |
| 4 | MDN *HTTP caching*, selected "stale-while-revalidate": *supported in all major browsers today?* | GPT-6 Luna | search_page, web_search, read_url ×2, give_answer | 14.6 s | $0.0011 | [md](logs/example-4-gpt-6-luna.md) · [json](logs/example-4-gpt-6-luna.json) |
|  |  | Claude Haiku 5.5 | search_page, web_search, give_answer | 9.2 s | $0.0014 | [md](logs/example-4-claude-haiku-5-5.md) · [json](logs/example-4-claude-haiku-5-5.json) |
| 5 | **The one prompt** (a click on a suggested question) on Paul Graham *Founder Mode*. The save is approved | GPT-6 Luna | read_page, list_debates, web_search ×3, read_url ×3, save_debate, show_debate, give_answer | 30.7 s | $0.0035 | [md](logs/example-5-gpt-6-luna.md) · [json](logs/example-5-gpt-6-luna.json) |
|  |  | Claude Haiku 5.5 | read_page, list_debates, web_search ×3, read_url ×3, save_debate, show_debate, give_answer | 25.2 s | $0.0056 | [md](logs/example-5-claude-haiku-5-5.md) · [json](logs/example-5-claude-haiku-5-5.json) |
| 6 | **Update.** *Add one more source to this debate, from someone who studies management.* Approved | GPT-6 Luna | get_debate, web_search, read_url, update_debate ×2, show_debate, give_answer | 24.8 s | $0.0019 | [md](logs/example-6-gpt-6-luna.md) · [json](logs/example-6-gpt-6-luna.json) |
|  |  | Claude Haiku 5.5 | get_debate, web_search ×2, read_url ×2, update_debate, show_debate, give_answer | 17.0 s | $0.0036 | [md](logs/example-6-claude-haiku-5-5.md) · [json](logs/example-6-claude-haiku-5-5.json) |
| 7 | **A declined change.** *Delete this debate from my library.* The user declines | GPT-6 Luna | get_debate, delete_debate, give_answer | 6.7 s | $0.0003 | [md](logs/example-7-gpt-6-luna.md) · [json](logs/example-7-gpt-6-luna.json) |
|  |  | Claude Haiku 5.5 | delete_debate, give_answer | 3.1 s | $0.0004 | [md](logs/example-7-claude-haiku-5-5.md) · [json](logs/example-7-claude-haiku-5-5.json) |
| 8 | **A refused change.** The same request with the read-only token | GPT-6 Luna | get_debate, delete_debate, give_answer | 6.8 s | $0.0002 | [md](logs/example-8-gpt-6-luna.md) · [json](logs/example-8-gpt-6-luna.json) |
|  |  | Claude Haiku 5.5 | delete_debate, give_answer | 3.0 s | $0.0004 | [md](logs/example-8-claude-haiku-5-5.md) · [json](logs/example-8-claude-haiku-5-5.json) |

Web search and page reads are billed by Exa on top: about $0.007 per search and $0.001 per page read. To run the
examples again, run `npm run server` in one terminal and `npm run agent` in another. The example runner uses a scratch Debate library in memory.

## Settings

Open ⚙ in the panel, or right-click the toolbar icon → **Options**. Apart from Library access and Theme, these apply
to digests; Ask has its own controls.

| Setting | Default | Notes |
|---|---|---|
| **Model** | GPT-6 Luna | Or Claude Haiku 5.5. Your choice wins until `EASYDIGEST_MODEL` changes |
| **Reasoning effort** | Medium | Low, medium or high. New Ask and Debate chats also start at medium |
| **Fast first view** | Off | Writes the default view without reasoning, so it starts in about a second |
| **Priority processing** | Off | OpenAI only: about 40% faster, at a higher price |
| **Library access** | Full | What Debate may do with the local library. **Full** asks you before changes, **Read only** refuses changes, and **Off** turns Debate off |
| **Theme** | Match page | Or always light or dark |
| **API key** | Empty | Save, test, or remove the selected provider key in the extension Options page. Saved keys stay in this Chrome profile across restarts |
| **Clear cached digests** | | Removes all saved digests |
| **Delete past chats** | | Removes Ask and Debate chats for the active account in this Chrome profile. Saved debates stay in the local library |

## Troubleshooting

| What you see | What to do |
|---|---|
| "EasyDigest was updated or reloaded" | Refresh the page. A panel that was open during the reload is cut off from the extension |
| "…still partly running the old version" | Reload the extension in `chrome://extensions`, then refresh the page |
| "The EasyDigest server is not running" | Run `npm run server` and ask again |
| "…does not accept this extension's token" | Run `npm run build`, reload the extension and refresh the page |
| "Port 8765 is already in use" | The server already runs in another terminal. Use that one, or stop it first |
| The debate doesn't appear | Check that you are signed in with the account that saved it in this Chrome profile, then reopen My debates |
| "This page already has a debate on this question" | Open it under **My debates**, and add sources or delete it there |
| No suggested questions | The page takes no side on anything. Type your own question |
| A red **!** on the toolbar icon | Chrome doesn't allow extensions here (`chrome://` pages, the Web Store), or local file access is off |
| Old entries on the extension's **Errors** page | Click **Clear all**. Chrome keeps them until you do |
| Changes in `.env` have no effect | Run `npm run build` again, reload the extension and refresh the page |

## Project layout

| Folder | Contents |
|---|---|
| `src/background/` | Background worker: digest calls, agent loop, page and web tools, MCP client, prompts, schemas, storage |
| `src/background/llm/` | Model harness, with one translator each for OpenAI and Anthropic |
| `src/content/` | Page side: reading pages, PDFs and YouTube, squeezing the page, highlighting sources |
| `src/ui/` | The panel: Digest, Ask, Debate, Behind the scenes, settings |
| `src/options/` | The settings page |
| `src/shared/` | Types, messages, validation and other helpers |
| `server/` | Research MCP service and tests for local and hosted modes |
| `scripts/` | Build, benchmark, example runs, checks on real sites |
| `tests/` | Unit tests (Vitest) and browser tests (Playwright) |
| `logs/` | The example runs above, and the output of the contract tests |

`npm run watch` rebuilds on every save.

## Tests

| Command | What it does | API cost |
|---|---|---|
| `npm test` | Unit tests | None |
| `npm run server:test` | Contract tests for the hosted and standalone MCP servers, with simulated provider and data calls | None |
| `npm run test:e2e` | Drives the real extension in Chromium, with a research server on a separate port and a temporary Chrome profile | A few cents |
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
