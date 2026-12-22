# gpt-6-luna · www.anthropic.com

- Page: https://www.anthropic.com/engineering/building-effective-agents
- Selected text: (none)
- Question: Which links on this page are about tools or tool use? Read one and summarize what it adds.
- Time: 10.4 s · model cost: $0.0011
- Tools used: search_page, list_page_links, read_url, highlight_on_page, give_answer

## Reasoning chain

**Step 1 · model** (0.6 s)
- `search_page` {"query":"tool use tools","max_results":5}
  → ok: {"page_title":"Building effective agents","matches":[{"passage":"\"Agent\" can be defined in several ways. Some customers define agents as fully autonomous systems that operate independently over extended periods, using various tools to accomplish complex tasks. Others use the term to describe more …

**Step 2 · model** (0.6 s)
- `list_page_links` {"filter":"tool"}
  → ok: {"total":3,"links":[{"text":"Tool use","url":"https://www.anthropic.com/search?topic=tool-use"},{"text":"Tools","url":"https://www.anthropic.com/news/tool-use-ga"},{"text":"tool use block","url":"https://docs.anthropic.com/en/docs/build-with-claude/tool-use"}]}

**Step 3 · model** (0.8 s)
- `list_page_links` {"filter":""}
  → ok: {"total":25,"links":[{"text":"Skip to main content","url":"https://www.anthropic.com/research/building-effective-agents"},{"text":"News","url":"https://www.anthropic.com/news"},{"text":"Engineering","url":"https://www.anthropic.com/engineering"},{"text":"Agents","url":"https://www.anthropic.com/sear…

**Step 4 · model** (0.8 s)
- `read_url` {"url":"https://docs.anthropic.com/en/docs/build-with-claude/tool-use"}
  → ok: {"title":"Tool use with Claude - Claude Platform Docs","url":"https://docs.anthropic.com/en/docs/build-with-claude/tool-use","text":"Tool use with Claude - Claude Platform Docs\n\n# Tool use with Claude\n\nConnect Claude to external tools and APIs. See where tools run, when Claude calls them, and wh…

**Step 5 · model** (2.0 s)
- `highlight_on_page` {"quote":"No matter which agentic system you're building, tools will likely be an important part of your agent."}
  → ok: {"highlighted":true}

**Step 6 · model** (1.8 s): {"title":"Links about tools","sections":[{"heading":"Relevant links","body":"The page’s tool-focused links are **Tool use** (Anthropic’s topic page), **Tools** (a tool-use announcement), and **tool use block** (the Claude tool-use documentation). Related links include **Model Context Protocol**, **c…

**Step 7 · model** (2.1 s)
- `give_answer` {"title":"Tool-related links","sections":[{"heading":"Links on the page","body":"Tool-focused links: **Tool use**, **Tools**, and **tool use block**. Closely related links: **Model Context Protocol**,…
  → ok: {"shown_to_user":true}

## Answer

### Tool-related links

**Links on the page**

Tool-focused links: **Tool use**, **Tools**, and **tool use block**. Closely related links: **Model Context Protocol**, **client implementation**, and the **“computer use” reference implementation**.

**What the docs add**

The **tool use block** documentation explains that Claude returns structured tool calls. Your application runs client tools and returns their results; Anthropic runs server tools such as web search. It also provides API examples.

Sources:
- [Tool use with Claude - Claude Platform Docs](https://docs.anthropic.com/en/docs/build-with-claude/tool-use)

