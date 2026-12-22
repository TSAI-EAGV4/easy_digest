# gpt-6-luna · www.anthropic.com

- Page: https://www.anthropic.com/engineering/building-effective-agents
- Selected text: (none)
- Question: Which links on this page are about tools or tool use? Read one and summarize what it adds.
- Time: 5.9 s · model cost: $0.0008
- Tools used: search_page, list_page_links, read_url, highlight_on_page, give_answer

## Reasoning chain

Every request carries the system prompt, the tools and the whole conversation so far. Only what is new in each
request is listed here; the `.json` file next to this one has every request and response in full (`steps[].exchange`).

**Step 1 · model** (0.5 s)

<details><summary>Request: system prompt + 6 tools + 1 message(s), 1 new · 1014 tokens in</summary>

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


<details><summary>Response · 30 tokens out</summary>

```json
{
  "type": "call",
  "name": "search_page",
  "content": {
    "query": "tools tool use links tools agent tool calls",
    "max_results": 5
  }
}
```

</details>

- `search_page` {"query":"tools tool use links tools agent tool calls","max_results":5}
  → ok: {"page_title":"Building effective agents","matches":[{"passage":"\"Agent\" can be defined in several ways. Some customers define agents as fully autonomous systems that operate independently over extended periods, using various tools to accomplish complex tasks. Others use the term to describe more …

**Step 2 · model** (0.5 s)

<details><summary>Request: system prompt + 6 tools + 3 message(s), 2 new · 1512 tokens in</summary>

```json
{
  "type": "call",
  "name": "search_page",
  "content": {
    "query": "tools tool use links tools agent tool calls",
    "max_results": 5
  }
}
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "page_title": "Building effective agents",
      "matches": [
        {
          "passage": "\"Agent\" can be defined in several ways. Some customers define agents as fully autonomous systems that operate independently over extended periods, using various tools to accomplish complex tasks. Others use the term to describe more prescriptive implementations that follow predefined workflows. At Anthropic, we categorize all these variations as agentic systems, but draw an important architectural distinction between workflows and agents:",
          "where": "about 4% into the page"
        },
        {
          "passage": "The basic building block of agentic systems is an LLM enhanced with augmentations such as retrieval, tools, and memory. Our current models can actively use these capabilities—generating their own search queries, selecting appropriate tools, and determining what information to retain.",
          "where": "about 21% into the page"
        },
        {
          "passage": "Agents are emerging in production as LLMs mature in key capabilities—understanding complex inputs, engaging in reasoning and planning, using tools reliably, and recovering from errors. Agents begin their work with either a command from, or interactive discussion with, the human user. Once the task is clear, agents plan and operate independently, potentially returning to the human for further information or judgement.",
 …
```

</details>


<details><summary>Response · 38 tokens out</summary>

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
```

</details>

- `list_page_links` {"filter":"tool"}
  → ok: {"total":3,"links":[{"text":"Tool use","url":"https://www.anthropic.com/search?topic=tool-use"},{"text":"Tools","url":"https://www.anthropic.com/news/tool-use-ga"},{"text":"tool use block","url":"https://docs.anthropic.com/en/docs/build-with-claude/tool-use"}]}

**Step 3 · model** (0.6 s)

<details><summary>Request: system prompt + 6 tools + 6 message(s), 3 new · 1642 tokens in</summary>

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
```

</details>


<details><summary>Response · 51 tokens out</summary>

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

- `read_url` {"url":"https://docs.anthropic.com/en/docs/build-with-claude/tool-use"}
  → ok: {"title":"Tool use with Claude - Claude Platform Docs","url":"https://docs.anthropic.com/en/docs/build-with-claude/tool-use","text":"Tool use with Claude - Claude Platform Docs\n\n# Tool use with Claude\n\nConnect Claude to external tools and APIs. See where tools run, when Claude calls them, and wh…

**Step 4 · model** (1.2 s)

<details><summary>Request: system prompt + 6 tools + 9 message(s), 3 new · 3505 tokens in</summary>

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
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "title": "Tool use with Claude - Claude Platform Docs",
      "url": "https://docs.anthropic.com/en/docs/build-with-claude/tool-use",
      "text": "Tool use with Claude - Claude Platform Docs\n\n# Tool use with Claude\n\nConnect Claude to external tools and APIs. See where tools run, when Claude calls them, and which tool fits your task.\n\nTool use (also called function calling) lets Claude call functions that you define or that Anthropic provides. Claude determines when to call a tool based on the user’s request and the tool’s description. It then returns a structured call that your application runs (client tools) or that Anthropic runs (server tools).\n\nHere’s a minimal example using a server tool, the Web search tool, which Anthropic runs for you:\n\n```\ncurl https://api.anthropic.com/v1/messages \\\n  -H \"x-api-key: $ANTHROPIC_API_KEY\" \\\n  -H \"anthropic-version: 2026-10-21\" \\\n  -H \"content-type: application/json\" \\\n  -d '{\n    \"model\": \"claude-opus-5-6\",\n    \"max_tokens\": 4096,\n    \"tools\": [{\"type\": \"web_search_20260209\", \"name\": \"web_search\"}],\n    \"messages\": [{\"role\": \"user\", \"content\": \"What is the latest on the Mars rover?\"}]\n  }'\n```\n\n```\nant messages create \\\n  --model claude-opus-5-6 \\\n  --max-tokens 4096 \\\n  --tool '{type: web_search_20260209, name: web_search}' \\\n  --message '{role: user, content: \"What is the latest on the Mars r…
```

</details>


<details><summary>Response · 155 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "highlight_on_page",
  "content": {
    "quote": "Tools enable Claude to interact with external services and APIs by specifying their exact structure and definition in our API."
  }
}
```

</details>

- `highlight_on_page` {"quote":"Tools enable Claude to interact with external services and APIs by specifying their exact structure and definition in our API."}
  → ok: {"highlighted":true}

**Step 5 · model** (1.4 s)

<details><summary>Request: system prompt + 6 tools + 12 message(s), 3 new · 3684 tokens in</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "highlight_on_page",
  "content": {
    "quote": "Tools enable Claude to interact with external services and APIs by specifying their exact structure and definition in our API."
  }
}
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "highlighted": true
    }
  }
}
```

</details>


<details><summary>Response · 225 tokens out</summary>

```json
{
  "type": "call",
  "name": "give_answer",
  "content": {
    "title": "Tool-related links",
    "sections": [
      {
        "heading": "Links on this page",
        "body": "- **Tool use** — Anthropic’s tool-use topic page: https://www.anthropic.com/search?topic=tool-use\n- **Tools** — an announcement about tool use being generally available: https://www.anthropic.com/news/tool-use-ga\n- **Tool use block** — Claude Platform documentation on tool use: https://docs.anthropic.com/en/docs/build-with-claude/tool-use"
      },
      {
        "heading": "What the documentation adds",
        "body": "The documentation explains the practical call cycle: Claude chooses a tool and returns a structured call; your application runs client tools and sends back the result, while Anthropic runs server tools. It also provides code examples and explains how to define tools with an input schema."
      }
    ],
    "sources": [
      {
        "title": "Tool use with Claude - Claude Platform Docs",
        "url": "https://docs.anthropic.com/en/docs/build-with-claude/tool-use"
      }
    ],
    "from_page": true,
    "follow_ups": []
  }
}
```

</details>

- `give_answer` {"title":"Tool-related links","sections":[{"heading":"Links on this page","body":"- **Tool use** — Anthropic’s tool-use topic page: https://www.anthropic.com/search?topic=tool-use\n- **Tools** — an an…
  → ok: {"shown_to_user":true}

## Answer

### Tool-related links

**Links on this page**

- **Tool use** — Anthropic’s tool-use topic page: https://www.anthropic.com/search?topic=tool-use
- **Tools** — an announcement about tool use being generally available: https://www.anthropic.com/news/tool-use-ga
- **Tool use block** — Claude Platform documentation on tool use: https://docs.anthropic.com/en/docs/build-with-claude/tool-use

**What the documentation adds**

The documentation explains the practical call cycle: Claude chooses a tool and returns a structured call; your application runs client tools and sends back the result, while Anthropic runs server tools. It also provides code examples and explains how to define tools with an input schema.

Sources:
- [Tool use with Claude - Claude Platform Docs](https://docs.anthropic.com/en/docs/build-with-claude/tool-use)

