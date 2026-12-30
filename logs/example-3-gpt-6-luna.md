# gpt-6-luna · www.anthropic.com

- Tab: Ask
- Page: https://www.anthropic.com/engineering/building-effective-agents
- Selected text: (none)
- Question: Which links on this page are about tools or tool use? Read one and summarize what it adds.
- Time: 17.8 s · model cost: $0.0015
- Tools used: read_page, list_page_links, read_url, search_page, give_answer

## Reasoning chain

The first request carries the system prompt, the tools and the question. Later ones send only what is new: the provider
keeps the conversation (OpenAI `previous_response_id`, Anthropic message threads) and the model reads all of it.
The `.json` file next to this one has every request and response in full (`steps[].exchange`).

**Step 1 · model** (1.6 s)

<details><summary>Request: system prompt + 6 tools + 1 message(s) · 1303 tokens read</summary>

```json
{
  "type": "user",
  "content": {
    "question": "Which links on this page are about tools or tool use? Read one and summarize what it adds.",
    "selected_text": "",
    "page": {
      "title": "Building effective agents",
      "url": "https://www.anthropic.com/research/building-effective-agents",
      "site": "anthropic.com",
      "words": 2698
    }
  }
}
```

</details>


<details><summary>Response · 28 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "read_page",
  "content": {}
}
```

</details>

- `read_page` (extension) {}
  → ok: {"page_title":"Building effective agents","text":"Note: Much of the tooling landscape described in this post has changed since December 2024. For our current approach, see how we built Claude Managed Agents and the Managed Agents documentation.\nOver the past year, we've worked with dozens of teams …

**Step 2 · model** (3.0 s)

<details><summary>Request: 6 tools + 1 message(s) · continues from resp_0bba8a6… · 4194 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "page_title": "Building effective agents",
      "text": "Note: Much of the tooling landscape described in this post has changed since December 2024. For our current approach, see how we built Claude Managed Agents and the Managed Agents documentation.\nOver the past year, we've worked with dozens of teams building large language model (LLM) agents across industries. Consistently, the most successful implementations weren't using complex frameworks or specialized libraries. Instead, they were building with simple, composable patterns.\nIn this post, we share what we’ve learned from working with our customers and building agents ourselves, and give practical advice for developers on building effective agents.\n\n## What are agents?\n\"Agent\" can be defined in several ways. Some customers define agents as fully autonomous systems that operate independently over extended periods, using various tools to accomplish complex tasks. Others use the term to describe more prescriptive implementations that follow predefined workflows. At Anthropic, we categorize all these variations as agentic systems, but draw an important architectural distinction between workflows and agents:\n- Workflows are systems where LLMs and tools are orchestrated through predefined code paths.\n- Agents, on the other hand, are systems where LLMs dynamically direct their own processes and tool usage, maintaining control over how they acco…
```

</details>


<details><summary>Response · 74 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "list_page_links",
  "content": {
    "filter": "tool"
  }
}
{
  "type": "call",
  "name": "list_page_links",
  "content": {
    "filter": "agent"
  }
}
```

</details>

- `list_page_links` (extension) {"filter":"tool"}
  → ok: {"total":3,"links":[{"text":"Tool use","url":"https://www.anthropic.com/search?topic=tool-use"},{"text":"Tools","url":"https://www.anthropic.com/news/tool-use-ga"},{"text":"tool use block","url":"https://docs.anthropic.com/en/docs/build-with-claude/tool-use"}]}
- `list_page_links` (extension) {"filter":"agent"}
  → ok: {"total":7,"links":[{"text":"Skip to main content","url":"https://www.anthropic.com/research/building-effective-agents"},{"text":"Agents","url":"https://www.anthropic.com/search?topic=agents"},{"text":"how we built Claude Managed Agents","url":"https://www.anthropic.com/engineering/managed-agents"},…

**Step 3 · model** (2.9 s)

<details><summary>Request: 6 tools + 2 message(s) · continues from resp_0bba8a6… · 4547 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "total": 3,
      "links": [
        {
          "text": "Tool use",
          "url": "https://www.anthropic.com/search?topic=tool-use"
        },
        {
          "text": "Tools",
          "url": "https://www.anthropic.com/news/tool-use-ga"
        },
        {
          "text": "tool use block",
          "url": "https://docs.anthropic.com/en/docs/build-with-claude/tool-use"
        }
      ]
    }
  }
}
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "total": 7,
      "links": [
        {
          "text": "Skip to main content",
          "url": "https://www.anthropic.com/research/building-effective-agents"
        },
        {
          "text": "Agents",
          "url": "https://www.anthropic.com/search?topic=agents"
        },
        {
          "text": "how we built Claude Managed Agents",
          "url": "https://www.anthropic.com/engineering/managed-agents"
        },
        {
          "text": "Managed Agents documentation.",
          "url": "https://platform.claude.com/docs/en/managed-agents/overview"
        },
        {
          "text": "Claude Agent SDK",
          "url": "https://platform.claude.com/docs/en/agent-sdk/overview"
        },
        {
          "text": "Strands Agents SDK by AWS",
          "url": "https://strandsagents.com/latest/"
        },
        {
          "text": "cookbook",
          "url": "https://platform.claude.com/cookbook/patterns-agents-basic-workflows"
        }
      ]
    }
  }
}
```

</details>


<details><summary>Response · 119 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "read_url",
  "content": {
    "url": "https://docs.anthropic.com/en/docs/build-with-claude/tool-use"
  }
}
{
  "type": "call",
  "name": "search_page",
  "content": {
    "query": "Prompt engineering tools",
    "max_results": 4
  }
}
```

</details>

- `read_url` (extension) {"url":"https://docs.anthropic.com/en/docs/build-with-claude/tool-use"}
  → ok: {"title":"Tool use with Claude - Claude Platform Docs","url":"https://docs.anthropic.com/en/docs/build-with-claude/tool-use","text":"Tool use with Claude - Claude Platform Docs\n\n# Tool use with Claude\n\nConnect Claude to external tools and APIs. See where tools run, when Claude calls them, and wh…
- `search_page` (extension) {"query":"Prompt engineering tools","max_results":4}
  → ok: {"page_title":"Building effective agents","matches":[{"passage":"Agents can handle sophisticated tasks, but their implementation is often straightforward. They are typically just LLMs using tools based on environmental feedback in a loop. It is therefore crucial to design toolsets and their document…

**Step 4 · model** (3.0 s)

<details><summary>Request: 6 tools + 2 message(s) · continues from resp_0bba8a6… · 6958 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "title": "Tool use with Claude - Claude Platform Docs",
      "url": "https://docs.anthropic.com/en/docs/build-with-claude/tool-use",
      "text": "Tool use with Claude - Claude Platform Docs\n\n# Tool use with Claude\n\nConnect Claude to external tools and APIs. See where tools run, when Claude calls them, and which tool fits your task.\n\nTool use (also called function calling) lets Claude call functions that you define or that Anthropic provides. Claude determines when to call a tool based on the user’s request and the tool’s description. It then returns a structured call that your application runs (client tools) or that Anthropic runs (server tools).\n\nHere’s a minimal example using a server tool, the Web search tool, which Anthropic runs for you:\n\n```\ncurl https://api.anthropic.com/v1/messages \\\n  -H \"x-api-key: $ANTHROPIC_API_KEY\" \\\n  -H \"anthropic-version: 2026-10-21\" \\\n  -H \"content-type: application/json\" \\\n  -d '{\n    \"model\": \"claude-opus-5-6\",\n    \"max_tokens\": 4096,\n    \"tools\": [{\"type\": \"web_search_20260209\", \"name\": \"web_search\"}],\n    \"messages\": [{\"role\": \"user\", \"content\": \"What is the latest on the Mars rover?\"}]\n  }'\n```\n\n```\nant messages create \\\n  --model claude-opus-5-6 \\\n  --max-tokens 4096 \\\n  --tool '{type: web_search_20260209, name: web_search}' \\\n  --message '{role: user, content: \"What is the latest on the Mars r…
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "page_title": "Building effective agents",
      "matches": [
        {
          "passage": "Agents can handle sophisticated tasks, but their implementation is often straightforward. They are typically just LLMs using tools based on environmental feedback in a loop. It is therefore crucial to design toolsets and their documentation clearly and thoughtfully. We expand on best practices for tool development in Appendix 2 (\"Prompt Engineering your Tools\").",
          "where": "about 58% into the page"
        },
        {
          "passage": "Appendix 2: Prompt engineering your tools",
          "followed_by": "No matter which agentic system you're building, tools will likely be an important part of your agent. Tools enable Claude to interact with external services and APIs by specifying their exact structure and definition in our API. When Claude responds, it will include a tool use block in the API response if it plans to invoke a tool. Tool definitions and specifications should be given just as much prompt engineering attention as your overall prompts. In this brief appendix, we describe how to prompt engineer your tools.\nThere are often several ways to specify the same action. For instance, you can specify a file edit by writing a diff, or by rewriting the entire file. For structured output, you can return code inside markdown or inside JSON. In software engineering, differences like these ar…",
 …
```

</details>


<details><summary>Response · 137 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "list_page_links",
  "content": {
    "filter": ""
  }
}
```

</details>

- `list_page_links` (extension) {"filter":""}
  → ok: {"total":25,"links":[{"text":"Skip to main content","url":"https://www.anthropic.com/research/building-effective-agents"},{"text":"News","url":"https://www.anthropic.com/news"},{"text":"Engineering","url":"https://www.anthropic.com/engineering"},{"text":"Agents","url":"https://www.anthropic.com/sear…

**Step 5 · model** (5.5 s)

<details><summary>Request: 6 tools + 1 message(s) · continues from resp_0bba8a6… · 7654 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "total": 25,
      "links": [
        {
          "text": "Skip to main content",
          "url": "https://www.anthropic.com/research/building-effective-agents"
        },
        {
          "text": "News",
          "url": "https://www.anthropic.com/news"
        },
        {
          "text": "Engineering",
          "url": "https://www.anthropic.com/engineering"
        },
        {
          "text": "Agents",
          "url": "https://www.anthropic.com/search?topic=agents"
        },
        {
          "text": "Tool use",
          "url": "https://www.anthropic.com/search?topic=tool-use"
        },
        {
          "text": "Claude Developer Platform",
          "url": "https://www.anthropic.com/search?topic=claude-developer-platform"
        },
        {
          "text": "Coding",
          "url": "https://www.anthropic.com/search?topic=coding"
        },
        {
          "text": "Migrating our Messages API to Rust",
          "url": "https://www.anthropic.com/research/migrating-api-to-rust"
        },
        {
          "text": "how we built Claude Managed Agents",
          "url": "https://www.anthropic.com/engineering/managed-agents"
        },
        {
          "text": "Managed Agents documentation.",
          "url": "https://platform.claude.com/docs/en/managed-agents/overview"
        },
        {
          "text": "Claude Agent SDK",
          "url": "https://platform.claude.com/d…
```

</details>


<details><summary>Response · 634 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "give_answer",
  "content": {
    "title": "Tool-related links",
    "sections": [
      {
        "heading": "Direct tool links",
        "body": "The page has three links explicitly about tools/tool use: **Tool use** (Anthropic’s tool-use topic listing), **Tools** (a news link at `/news/tool-use-ga`), and **tool use block** (the Claude Platform tool-use documentation). The page also links to the **Model Context Protocol** and its **client implementation** tutorial, both relevant to connecting Claude with tools."
      },
      {
        "heading": "What the docs add",
        "body": "I read the **tool use block** documentation. It explains the request-and-response cycle: Claude chooses a tool and returns a structured call; your app executes client-side tools and sends the result back, while Anthropic runs server-side tools. It also provides implementation examples and guidance on choosing between tool types. The article itself stresses clear tool definitions and documentation; it notes that its tooling landscape description has changed since December 2024."
      }
    ],
    "sources": [
      {
        "title": "Tool use with Claude — Claude Platform Docs",
        "url": "https://docs.anthropic.com/en/docs/build-with-claude/tool-use"
      }
    ],
    "from_page": true,
    "follow_ups": [
      "What tool-design advice does the article give in Appendix 2?",
      "How does the article distinguish workflows from autonomous agents?",
      …
```

</details>

- `give_answer` (extension) {"title":"Tool-related links","sections":[{"heading":"Direct tool links","body":"The page has three links explicitly about tools/tool use: **Tool use** (Anthropic’s tool-use topic listing), **Tools** …
  → ok: {"shown_to_user":true}

## Answer

### Tool-related links

**Direct tool links**

The page has three links explicitly about tools/tool use: **Tool use** (Anthropic’s tool-use topic listing), **Tools** (a news link at `/news/tool-use-ga`), and **tool use block** (the Claude Platform tool-use documentation). The page also links to the **Model Context Protocol** and its **client implementation** tutorial, both relevant to connecting Claude with tools.

**What the docs add**

I read the **tool use block** documentation. It explains the request-and-response cycle: Claude chooses a tool and returns a structured call; your app executes client-side tools and sends the result back, while Anthropic runs server-side tools. It also provides implementation examples and guidance on choosing between tool types. The article itself stresses clear tool definitions and documentation; it notes that its tooling landscape description has changed since December 2024.

Sources:
- [Tool use with Claude — Claude Platform Docs](https://docs.anthropic.com/en/docs/build-with-claude/tool-use)

Follow-ups:
- What tool-design advice does the article give in Appendix 2?
- How does the article distinguish workflows from autonomous agents?
- What does the Model Context Protocol link add?
- Which tool-related links point to code examples or SDKs?

