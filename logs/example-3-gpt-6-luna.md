# gpt-6-luna · www.anthropic.com

- Page: https://www.anthropic.com/engineering/building-effective-agents
- Selected text: (none)
- Question: Which links on this page are about tools or tool use? Read one and summarize what it adds.
- Time: 12.0 s · model cost: $0.0011
- Tools used: read_page, list_page_links, read_url, give_answer

## Reasoning chain

The first request carries the system prompt, the tools and the question. Later ones send only what is new: the provider
keeps the conversation (OpenAI `previous_response_id`, Anthropic message threads) and the model reads all of it.
The `.json` file next to this one has every request and response in full (`steps[].exchange`).

**Step 1 · model** (1.7 s)

<details><summary>Request: system prompt + 12 tools + 1 message(s) · 3487 tokens read</summary>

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


<details><summary>Response · 14 tokens out</summary>

```json
{
  "type": "call",
  "name": "read_page",
  "content": {}
}
```

</details>

- `read_page` (extension) {}
  → ok: {"page_title":"Building effective agents","text":"Note: Much of the tooling landscape described in this post has changed since December 2024. For our current approach, see how we built Claude Managed Agents and the Managed Agents documentation.\nOver the past year, we've worked with dozens of teams …

**Step 2 · model** (2.4 s)

<details><summary>Request: 12 tools + 1 message(s) · continues from resp_0f8109b… · 6364 tokens read</summary>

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

**Step 3 · model** (2.6 s)

<details><summary>Request: 12 tools + 1 message(s) · continues from resp_0f8109b… · 6475 tokens read</summary>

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


<details><summary>Response · 92 tokens out</summary>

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

**Step 4 · model** (3.8 s)

<details><summary>Request: 12 tools + 1 message(s) · continues from resp_0f8109b… · 8961 tokens read</summary>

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


<details><summary>Response · 345 tokens out</summary>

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
        "body": "The page links to three tool-related resources: **Tool use** (Anthropic’s tool-use topic page), **Tools** (an announcement about tool use), and **tool use block** (Claude Platform documentation)."
      },
      {
        "heading": "What the docs add",
        "body": "I read the **tool use block** documentation. It adds the implementation details behind the article’s higher-level advice: Claude chooses a tool from its description, sends a structured call, and either your app runs it (client tool) or Anthropic runs it (server tool). For client tools, your app returns the result to Claude in a `tool_result` so it can finish answering."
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
      "How does the article recommend designing tool descriptions?",
      "What’s the difference between workflows and agents here?",
      "Which tools does Anthropic run as server tools?"
    ]
  }
}
```

</details>

- `give_answer` (extension) {"title":"Tool-related links","sections":[{"heading":"Links on this page","body":"The page links to three tool-related resources: **Tool use** (Anthropic’s tool-use topic page), **Tools** (an announce…
  → ok: {"shown_to_user":true}

## Answer

### Tool-related links

**Links on this page**

The page links to three tool-related resources: **Tool use** (Anthropic’s tool-use topic page), **Tools** (an announcement about tool use), and **tool use block** (Claude Platform documentation).

**What the docs add**

I read the **tool use block** documentation. It adds the implementation details behind the article’s higher-level advice: Claude chooses a tool from its description, sends a structured call, and either your app runs it (client tool) or Anthropic runs it (server tool). For client tools, your app returns the result to Claude in a `tool_result` so it can finish answering.

Sources:
- [Building effective agents](https://www.anthropic.com/research/building-effective-agents)
- [Tool use with Claude - Claude Platform Docs](https://docs.anthropic.com/en/docs/build-with-claude/tool-use)

Follow-ups:
- How does the article recommend designing tool descriptions?
- What’s the difference between workflows and agents here?
- Which tools does Anthropic run as server tools?

