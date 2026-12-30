# gpt-6-luna · www.anthropic.com

- Page: https://www.anthropic.com/engineering/building-effective-agents
- Selected text: (none)
- Question: Which links on this page are about tools or tool use? Read one and summarize what it adds.
- Time: 12.3 s · model cost: $0.0006
- Tools used: search_page, list_page_links, read_url, give_answer

## Reasoning chain

The first request carries the system prompt, the tools and the question. Later ones send only what is new: the provider
keeps the conversation (OpenAI `previous_response_id`, Anthropic message threads) and the model reads all of it.
The `.json` file next to this one has every request and response in full (`steps[].exchange`).

**Step 1 · model** (1.6 s)

<details><summary>Request: system prompt + 11 tools + 1 message(s) · 2411 tokens read</summary>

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


<details><summary>Response · 25 tokens out</summary>

```json
{
  "type": "call",
  "name": "search_page",
  "content": {
    "query": "tools tool use",
    "max_results": 5
  }
}
```

</details>

- `search_page` (extension) {"query":"tools tool use","max_results":5}
  → ok: {"page_title":"Building effective agents","matches":[{"passage":"\"Agent\" can be defined in several ways. Some customers define agents as fully autonomous systems that operate independently over extended periods, using various tools to accomplish complex tasks. Others use the term to describe more …

**Step 2 · model** (2.4 s)

<details><summary>Request: 11 tools + 1 message(s) · continues from resp_09ee4e1… · 2905 tokens read</summary>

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


<details><summary>Response · 19 tokens out</summary>

```json
{
  "type": "call",
  "name": "list_page_links",
  "content": {
    "filter": "tool"
  }
}
```

</details>

- `list_page_links` (extension) {"filter":"tool"}
  → ok: {"total":3,"links":[{"text":"Tool use","url":"https://www.anthropic.com/search?topic=tool-use"},{"text":"Tools","url":"https://www.anthropic.com/news/tool-use-ga"},{"text":"tool use block","url":"https://docs.anthropic.com/en/docs/build-with-claude/tool-use"}]}

**Step 3 · model** (2.5 s)

<details><summary>Request: 11 tools + 1 message(s) · continues from resp_09ee4e1… · 3016 tokens read</summary>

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
```

</details>


<details><summary>Response · 33 tokens out</summary>

```json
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

**Step 4 · model** (4.0 s)

<details><summary>Request: 11 tools + 1 message(s) · continues from resp_09ee4e1… · 4861 tokens read</summary>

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


<details><summary>Response · 333 tokens out</summary>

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
        "heading": "Links on this page",
        "body": "Three links are tool-related: **Tool use** (Anthropic’s tool-use topic page), **Tools** (a news link about tool use), and **tool use block** (Claude’s tool-use documentation)."
      },
      {
        "heading": "What the documentation adds",
        "body": "The **tool use block** documentation explains the mechanics: Claude chooses a tool based on the request and tool description, then returns a structured call. Your app runs client tools and returns their results; Anthropic runs server tools such as web search and provides the results. This gives practical implementation detail beyond the page’s advice to make tools well-defined and easy for an LLM to use."
      }
    ],
    "sources": [
      {
        "title": "Building effective agents",
        "url": "https://www.anthropic.com/research/building-effective-agents"
      },
      {
        "title": "Tool use with Claude - Claude Platform Docs",
        "url": "https://docs.anthropic.com/en/docs/build-with-claude/tool-use"
      }
    ],
    "from_page": true,
    "follow_ups": [
      "What does the page recommend when designing tool definitions?",
      "What is the difference between workflows and agents in this article?",
      "How does a client-tool call-and-result round trip work?"
    ]
  }
}
```

</details>

- `give_answer` (extension) {"title":"Tool-related links","sections":[{"heading":"Links on this page","body":"Three links are tool-related: **Tool use** (Anthropic’s tool-use topic page), **Tools** (a news link about tool use), …
  → ok: {"shown_to_user":true}

## Answer

### Tool-related links

**Links on this page**

Three links are tool-related: **Tool use** (Anthropic’s tool-use topic page), **Tools** (a news link about tool use), and **tool use block** (Claude’s tool-use documentation).

**What the documentation adds**

The **tool use block** documentation explains the mechanics: Claude chooses a tool based on the request and tool description, then returns a structured call. Your app runs client tools and returns their results; Anthropic runs server tools such as web search and provides the results. This gives practical implementation detail beyond the page’s advice to make tools well-defined and easy for an LLM to use.

Sources:
- [Building effective agents](https://www.anthropic.com/research/building-effective-agents)
- [Tool use with Claude - Claude Platform Docs](https://docs.anthropic.com/en/docs/build-with-claude/tool-use)

Follow-ups:
- What does the page recommend when designing tool definitions?
- What is the difference between workflows and agents in this article?
- How does a client-tool call-and-result round trip work?

