# gpt-6-luna · www.anthropic.com

- Page: https://www.anthropic.com/engineering/building-effective-agents
- Selected text: (none)
- Question: Which links on this page are about tools or tool use? Read one and summarize what it adds.
- Time: 9.6 s · model cost: $0.0011
- Tools used: read_page, list_page_links, read_url, give_answer

## Reasoning chain

The first request carries the system prompt, the tools and the question. Later ones send only what is new: the provider
keeps the conversation (OpenAI `previous_response_id`, Anthropic message threads) and the model reads all of it.
The `.json` file next to this one has every request and response in full (`steps[].exchange`).

**Step 1 · model** (1.8 s)

<details><summary>Request: system prompt + 12 tools + 1 message(s) · 3217 tokens read</summary>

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
    },
    "server": "connected"
  }
}
```

</details>


<details><summary>Response · 76 tokens out</summary>

```json
{
  "type": "call",
  "name": "read_page",
  "content": {}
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
    "filter": "computer"
  }
}
{
  "type": "call",
  "name": "list_page_links",
  "content": {
    "filter": "engineering"
  }
}
```

</details>

- `read_page` (extension) {}
  → ok: {"page_title":"Building effective agents","text":"Note: Much of the tooling landscape described in this post has changed since December 2024. For our current approach, see how we built Claude Managed Agents and the Managed Agents documentation.\nOver the past year, we've worked with dozens of teams …
- `list_page_links` (extension) {"filter":"tool"}
  → ok: {"total":3,"links":[{"text":"Tool use","url":"https://www.anthropic.com/search?topic=tool-use"},{"text":"Tools","url":"https://www.anthropic.com/news/tool-use-ga"},{"text":"tool use block","url":"https://docs.anthropic.com/en/docs/build-with-claude/tool-use"}]}
- `list_page_links` (extension) {"filter":"computer"}
  → ok: {"total":1,"links":[{"text":"“computer use” reference implementation","url":"https://github.com/anthropics/anthropic-quickstarts/tree/main/computer-use-demo"}]}
- `list_page_links` (extension) {"filter":"engineering"}
  → ok: {"total":2,"links":[{"text":"Engineering","url":"https://www.anthropic.com/engineering"},{"text":"how we built Claude Managed Agents","url":"https://www.anthropic.com/engineering/managed-agents"}]}

**Step 2 · model** (3.0 s)

<details><summary>Request: 12 tools + 4 message(s) · continues from resp_064ba24… · 6371 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "page_title": "Building effective agents",
      "text": "Note: Much of the tooling landscape described in this post has changed since December 2024. For our current approach, see how we built Claude Managed Agents and the Managed Agents documentation.\nOver the past year, we've worked with dozens of teams building large language model (LLM) agents across industries. Consistently, the most successful implementations weren't using complex frameworks or specialized libraries. Instead, they were building with simple, composable patterns.\nIn this post, we share what we’ve learned from working with our customers and building agents ourselves, and give practical advice for developers on building effective agents.\n\n## What are agents?\n\"Agent\" can be defined in several ways. Some customers define agents as fully autonomous systems that operate independently over extended periods, using various tools to accomplish complex tasks. Others use the term to describe more prescriptive implementations that follow predefined workflows. At Anthropic, we categorize all these variations as agentic systems, but draw an important architectural distinction between workflows and agents:\n- Workflows are systems where LLMs and tools are orchestrated through predefined code paths.\n- Agents, on the other hand, are systems where LLMs dynamically direct their own processes and tool usage, maintaining control over how they acco…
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
      "total": 1,
      "links": [
        {
          "text": "“computer use” reference implementation",
          "url": "https://github.com/anthropics/anthropic-quickstarts/tree/main/computer-use-demo"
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
      "total": 2,
      "links": [
        {
          "text": "Engineering",
          "url": "https://www.anthropic.com/engineering"
        },
        {
          "text": "how we built Claude Managed Agents",
          "url": "https://www.anthropic.com/engineering/managed-agents"
        }
      ]
    }
  }
}
```

</details>


<details><summary>Response · 131 tokens out</summary>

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
```

</details>

- `read_url` (MCP server) {"url":"https://docs.anthropic.com/en/docs/build-with-claude/tool-use"}
  → ok: {"title":"Tool use with Claude - Claude Platform Docs","url":"https://docs.anthropic.com/en/docs/build-with-claude/tool-use","text":"Tool use with Claude - Claude Platform Docs\n\n# Tool use with Claude\n\nConnect Claude to external tools and APIs. See where tools run, when Claude calls them, and wh…

**Step 3 · model** (4.4 s)

<details><summary>Request: 12 tools + 1 message(s) · continues from resp_064ba24… · 8896 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "title": "Tool use with Claude - Claude Platform Docs",
      "url": "https://docs.anthropic.com/en/docs/build-with-claude/tool-use",
      "text": "Tool use with Claude - Claude Platform Docs\n\n# Tool use with Claude\n\nConnect Claude to external tools and APIs. See where tools run, when Claude calls them, and which tool fits your task.\n\nTool use (also called function calling) lets Claude call functions that you define or that Anthropic provides. Claude determines when to call a tool based on the user’s request and the tool’s description. It then returns a structured call that your application runs (client tools) or that Anthropic runs (server tools).\n\nHere’s a minimal example using a server tool, the Web search tool, which Anthropic runs for you:\n\n```\ncurl https://api.anthropic.com/v1/messages \\\n  -H \"x-api-key: $ANTHROPIC_API_KEY\" \\\n  -H \"anthropic-version: 2026-10-21\" \\\n  -H \"content-type: application/json\" \\\n  -d '{\n    \"model\": \"claude-opus-5-6\",\n    \"max_tokens\": 4096,\n    \"tools\": [{\"type\": \"web_search_20260209\", \"name\": \"web_search\"}],\n    \"messages\": [{\"role\": \"user\", \"content\": \"What is the latest on the Mars rover?\"}]\n  }'\n```\n\n```\nant messages create \\\n  --model claude-opus-5-6 \\\n  --max-tokens 4096 \\\n  --tool '{type: web_search_20260209, name: web_search}' \\\n  --message '{role: user, content: \"What is the latest on the Mars r…
```

</details>


<details><summary>Response · 384 tokens out</summary>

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
        "heading": "Links on the page",
        "body": "The links about tools or tool use are **Tool use** (Anthropic’s tool-use topic page), **Tools** (Anthropic’s tool-use announcement), and **tool use block** (the Claude Platform documentation). A closely related link is the **“computer use” reference implementation**, showing Claude operating a computer."
      },
      {
        "heading": "What the docs add",
        "body": "I read the **tool use block** documentation. It explains the implementation loop: Claude chooses a tool and returns a structured call; your app runs client-side tools and sends the result back, while Anthropic runs server-side tools. It also gives code examples and distinguishes the two execution models—details that expand on this article’s higher-level advice to design tools and their documentation carefully."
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
      "What does the page recommend for writing tool descriptions?",
      "How does computer use differ from ordinary tool use?",
      "Which agent workflow is best for a multi-step research task?"
    ]
  }
}
```

</details>

- `give_answer` (extension) {"title":"Tool-related links","sections":[{"heading":"Links on the page","body":"The links about tools or tool use are **Tool use** (Anthropic’s tool-use topic page), **Tools** (Anthropic’s tool-use a…
  → ok: {"shown_to_user":true}

## Answer

### Tool-related links

**Links on the page**

The links about tools or tool use are **Tool use** (Anthropic’s tool-use topic page), **Tools** (Anthropic’s tool-use announcement), and **tool use block** (the Claude Platform documentation). A closely related link is the **“computer use” reference implementation**, showing Claude operating a computer.

**What the docs add**

I read the **tool use block** documentation. It explains the implementation loop: Claude chooses a tool and returns a structured call; your app runs client-side tools and sends the result back, while Anthropic runs server-side tools. It also gives code examples and distinguishes the two execution models—details that expand on this article’s higher-level advice to design tools and their documentation carefully.

Sources:
- [Tool use with Claude — Claude Platform Docs](https://docs.anthropic.com/en/docs/build-with-claude/tool-use)

Follow-ups:
- What does the page recommend for writing tool descriptions?
- How does computer use differ from ordinary tool use?
- Which agent workflow is best for a multi-step research task?

