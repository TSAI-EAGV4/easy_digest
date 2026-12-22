# gpt-6-luna · www.anthropic.com

- Page: https://www.anthropic.com/engineering/building-effective-agents
- Selected text: (none)
- Question: Which links on this page are about tools or tool use? Read one and summarize what it adds.
- Time: 11.5 s · model cost: $0.0007
- Tools used: search_page, list_page_links, read_url, give_answer

## Reasoning chain

The first request carries the system prompt, the tools and the question. Later ones send only what is new: the provider
keeps the conversation (OpenAI `previous_response_id`, Anthropic message threads) and the model reads all of it.
The `.json` file next to this one has every request and response in full (`steps[].exchange`).

**Step 1 · model** (1.6 s)

<details><summary>Request: system prompt + 5 tools + 1 message(s) · 943 tokens read</summary>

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


<details><summary>Response · 26 tokens out</summary>

```json
{
  "type": "call",
  "name": "search_page",
  "content": {
    "query": "tools tool use links",
    "max_results": 5
  }
}
```

</details>

- `search_page` {"query":"tools tool use links","max_results":5}
  → ok: {"page_title":"Building effective agents","matches":[{"passage":"\"Agent\" can be defined in several ways. Some customers define agents as fully autonomous systems that operate independently over extended periods, using various tools to accomplish complex tasks. Others use the term to describe more …

**Step 2 · model** (2.8 s)

<details><summary>Request: 5 tools + 1 message(s) · continues from resp_0c6aedc… · 1438 tokens read</summary>

```json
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
          "passage": "We recommend focusing on two key aspects of the implementation: tailoring these capabilities to your specific use case and ensuring they provide an easy, well-documented interface for your LLM. While there are many ways to implement these augmentations, one approach is through our recently released Model Context Protocol, which allows developers to integrate with a growing ecosystem of third-party tools with a simple cli…
```

</details>


<details><summary>Response · 92 tokens out</summary>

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
    "filter": "context protocol"
  }
}
```

</details>

- `list_page_links` {"filter":"tool"}
  → ok: {"total":3,"links":[{"text":"Tool use","url":"https://www.anthropic.com/search?topic=tool-use"},{"text":"Tools","url":"https://www.anthropic.com/news/tool-use-ga"},{"text":"tool use block","url":"https://docs.anthropic.com/en/docs/build-with-claude/tool-use"}]}
- `list_page_links` {"filter":"context protocol"}
  → ok: {"total":1,"links":[{"text":"Model Context Protocol","url":"https://www.anthropic.com/news/model-context-protocol"}]}

**Step 3 · model** (3.1 s)

<details><summary>Request: 5 tools + 2 message(s) · continues from resp_0c6aedc… · 1669 tokens read</summary>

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
      "total": 1,
      "links": [
        {
          "text": "Model Context Protocol",
          "url": "https://www.anthropic.com/news/model-context-protocol"
        }
      ]
    }
  }
}
```

</details>


<details><summary>Response · 147 tokens out</summary>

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
    "query": "tool prompt engineering appendix linked tool use tools",
    "max_results": 5
  }
}
```

</details>

- `read_url` {"url":"https://docs.anthropic.com/en/docs/build-with-claude/tool-use"}
  → ok: {"title":"Tool use with Claude - Claude Platform Docs","url":"https://docs.anthropic.com/en/docs/build-with-claude/tool-use","text":"Tool use with Claude - Claude Platform Docs\n\n# Tool use with Claude\n\nConnect Claude to external tools and APIs. See where tools run, when Claude calls them, and wh…
- `search_page` {"query":"tool prompt engineering appendix linked tool use tools","max_results":5}
  → ok: {"page_title":"Building effective agents","matches":[{"passage":"No matter which agentic system you're building, tools will likely be an important part of your agent. Tools enable Claude to interact with external services and APIs by specifying their exact structure and definition in our API. When C…

**Step 4 · model** (3.8 s)

<details><summary>Request: 5 tools + 2 message(s) · continues from resp_0c6aedc… · 4042 tokens read</summary>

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
          "passage": "No matter which agentic system you're building, tools will likely be an important part of your agent. Tools enable Claude to interact with external services and APIs by specifying their exact structure and definition in our API. When Claude responds, it will include a tool use block in the API response if it plans to invoke a tool. Tool definitions and specifications should be given just as much prompt engineering attention as your overall prompts. In this brief appendix, we describe how to prompt engineer your tools.",
          "where": "about 88% into the page"
        },
        {
          "passage": "Agents can handle sophisticated tasks, but their implementation is often straightforward. They are typically just LLMs using tools based on environmental feedback in a loop. It is therefore crucial to design toolsets and their documentation clearly and thoughtfully. We expand on best practices for tool development in Appendix 2 (\"Prompt Engineering your Tools\").",
          "where": "about 58% into the page"
        },
        {
          "passage": "Appendix 2: Prompt engineering your tools",
          "where": "about 87% into the page"
        },
        {
          "passage": "While building our agent for SWE-bench, we actually spent more time optimizing our tools than the overall prompt. For example, we …
```

</details>


<details><summary>Response · 299 tokens out</summary>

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
        "body": "The tool-related links I found are **Tool use** (Anthropic’s tool-use topic page), **Tools** (the tool-use GA announcement), **tool use block** (tool-use documentation), and **Model Context Protocol** (MCP announcement)."
      },
      {
        "heading": "What the docs add",
        "body": "I read the **tool use block** documentation. It explains the tool-call cycle: Claude returns a structured tool request; for client tools, your application runs it and sends back a result, while server tools run on Anthropic’s infrastructure. It also covers defining tools with schemas and handling `tool_use` and `tool_result` blocks."
      }
    ],
    "sources": [
      {
        "title": "Tool use with Claude — Claude Platform Docs",
        "url": "https://docs.anthropic.com/en/docs/build-with-claude/tool-use"
      }
    ],
    "from_page": true,
    "follow_ups": []
  }
}
```

</details>

- `give_answer` {"title":"Tool-related links","sections":[{"heading":"Links on the page","body":"The tool-related links I found are **Tool use** (Anthropic’s tool-use topic page), **Tools** (the tool-use GA announcem…
  → ok: {"shown_to_user":true}

## Answer

### Tool-related links

**Links on the page**

The tool-related links I found are **Tool use** (Anthropic’s tool-use topic page), **Tools** (the tool-use GA announcement), **tool use block** (tool-use documentation), and **Model Context Protocol** (MCP announcement).

**What the docs add**

I read the **tool use block** documentation. It explains the tool-call cycle: Claude returns a structured tool request; for client tools, your application runs it and sends back a result, while server tools run on Anthropic’s infrastructure. It also covers defining tools with schemas and handling `tool_use` and `tool_result` blocks.

Sources:
- [Tool use with Claude — Claude Platform Docs](https://docs.anthropic.com/en/docs/build-with-claude/tool-use)

