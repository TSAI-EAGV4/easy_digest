# claude-haiku-5-5 · www.anthropic.com

- Page: https://www.anthropic.com/engineering/building-effective-agents
- Selected text: (none)
- Question: Which links on this page are about tools or tool use? Read one and summarize what it adds.
- Time: 7.3 s · model cost: $0.0011
- Tools used: list_page_links, search_page, read_url, give_answer

## Reasoning chain

The first request carries the system prompt, the tools and the question. Later ones send only what is new: the provider
keeps the conversation (OpenAI `previous_response_id`, Anthropic message threads) and the model reads all of it.
The `.json` file next to this one has every request and response in full (`steps[].exchange`).

**Step 1 · model** (1.9 s)

<details><summary>Request: system prompt + 12 tools + 1 message(s) · 6230 tokens read</summary>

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


<details><summary>Response · 139 tokens out</summary>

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
  "name": "search_page",
  "content": {
    "query": "tools",
    "max_results": 5
  }
}
```

</details>

- `list_page_links` (extension) {"filter":"tool"}
  → ok: {"total":3,"links":[{"text":"Tool use","url":"https://www.anthropic.com/search?topic=tool-use"},{"text":"Tools","url":"https://www.anthropic.com/news/tool-use-ga"},{"text":"tool use block","url":"https://docs.anthropic.com/en/docs/build-with-claude/tool-use"}]}
- `search_page` (extension) {"query":"tools","max_results":5}
  → ok: {"page_title":"Building effective agents","matches":[{"passage":"\"Agent\" can be defined in several ways. Some customers define agents as fully autonomous systems that operate independently over extended periods, using various tools to accomplish complex tasks. Others use the term to describe more …

**Step 2 · model** (1.2 s)

<details><summary>Request: 1 message(s) · continues from msg_011CiXo8… · 7393 tokens read</summary>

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
      "page_title": "Building effective agents",
      "matches": [
        {
          "passage": "\"Agent\" can be defined in several ways. Some customers define agents as fully autonomous systems that operate independently over extended periods, using various tools to accomplish complex tasks. Others use the term to describe more prescriptive implementations that follow predefined workflows. At Anthropic, we categorize all these variations as agentic systems, but draw an important architectural distinction between workflows and agents:",
          "where": "about 4% into the page"
        },
        {
          "passage": "- Workflows are systems where LLMs and tools are orchestrated through predefined code paths.",
          "followed_by": "- Agents, on the other hand, are systems where LLMs dynamically direct their own processes and tool usage, maintaining control over how they accomplish tasks.\nBelow, we will explore both types of agentic systems in detail. In Appendix 1 (“Agents in Practice”), we describe two domains where customers have found particular value in using these kinds of systems.\nWhen (and when not) to use agents\nWhen building applications with LLMs, we recommend finding the simplest solution possible, and only increasing complexity when needed. This might mean not building agentic systems at all. Agentic systems often trade latency and cost for better task performance, and you should co…
```

</details>


<details><summary>Response · 103 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "read_url",
  "content": {
    "url": "https://www.anthropic.com/news/tool-use-ga"
  }
}
```

</details>

- `read_url` (MCP server) {"url":"https://www.anthropic.com/news/tool-use-ga"}
  → ok: {"title":"Claude can now use tools | Claude by Anthropic","url":"https://www.anthropic.com/news/tool-use-ga","text":"Claude can now use tools | Claude by Anthropic\n\n# Claude can now use tools\n\nClaude now connects with external tools and APIs to perform tasks, manipulate data, and deliver more ac…

**Step 3 · model** (3.9 s)

<details><summary>Request: 1 message(s) · continues from msg_011CiXo8… · 9224 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "title": "Claude can now use tools | Claude by Anthropic",
      "url": "https://www.anthropic.com/news/tool-use-ga",
      "text": "Claude can now use tools | Claude by Anthropic\n\n# Claude can now use tools\n\nClaude now connects with external tools and APIs to perform tasks, manipulate data, and deliver more accurate responses.\n\nTool use, which enables Claude to interact with external tools and APIs, is now generally available across the entire Claude 3 model family on the Anthropic Messages API, Amazon Bedrock, and Google Cloud's Vertex AI. With tool use, Claude can perform tasks, manipulate data, and provide more dynamic—and accurate—responses.\n\n## Tool use\n\nDefine a toolset for Claude and specify your request in natural language. Claude will then select the appropriate tool to fulfill the task and, when appropriate, execute the corresponding action:\n\n- Extract structured data from unstructured text: Pull names, dates, and amounts from invoices to reduce manual data entry.\n- Convert natural language requests into structured API calls: Enable teams to self-serve common actions (e.g., \"cancel subscription\") with simple commands.\n- Answer questions by searching databases or using web APIs: Provide instant, accurate responses to customer inquiries in support chatbots.\n- Automate simple tasks through software APIs: Save time and minimize errors in data entry or file management.\n- Orchestra…
```

</details>


<details><summary>Response · 795 tokens out</summary>

```json
{
  "type": "call",
  "name": "give_answer",
  "content": {
    "title": "Tool-related links on this page",
    "sections": [
      {
        "heading": "Three links are about tools",
        "body": "- **Tool use** (anthropic.com/search?topic=tool-use): a topic search page listing Anthropic's tool-use content.\n- **Tools** (anthropic.com/news/tool-use-ga): the announcement \"Claude can now use tools\".\n- **tool use block** (docs.anthropic.com/en/docs/build-with-claude/tool-use): the developer documentation for tool use."
      },
      {
        "heading": "What the \"Tools\" announcement adds",
        "body": "The page is about Claude's tool use being generally available across the Claude 3 model family on the Anthropic Messages API, Amazon Bedrock and Google Cloud's Vertex AI. You define a toolset and describe the task in plain language; Claude picks the right tool and can run the action.\n\n- Example uses: pulling names, dates and amounts from invoices, turning requests like \"cancel subscription\" into API calls, and searching databases to answer support questions.\n- Developer features: streaming tool use, forced tool use (you can choose which tool Claude must call), and tool use with images.\n- Limits: the Claude 3 models could not yet make parallel tool calls.\n- Customer examples: StudyFetch, Intuned and Hebbia."
      },
      {
        "heading": "How it relates to the article",
        "body": "The article you are reading treats tools as one of the basic augment…
```

</details>

- `give_answer` (extension) {"title":"Tool-related links on this page","sections":[{"heading":"Three links are about tools","body":"- **Tool use** (anthropic.com/search?topic=tool-use): a topic search page listing Anthropic's to…
  → ok: {"shown_to_user":true}

## Answer

### Tool-related links on this page

**Three links are about tools**

- **Tool use** (anthropic.com/search?topic=tool-use): a topic search page listing Anthropic's tool-use content.
- **Tools** (anthropic.com/news/tool-use-ga): the announcement "Claude can now use tools".
- **tool use block** (docs.anthropic.com/en/docs/build-with-claude/tool-use): the developer documentation for tool use.

**What the "Tools" announcement adds**

The page is about Claude's tool use being generally available across the Claude 3 model family on the Anthropic Messages API, Amazon Bedrock and Google Cloud's Vertex AI. You define a toolset and describe the task in plain language; Claude picks the right tool and can run the action.

- Example uses: pulling names, dates and amounts from invoices, turning requests like "cancel subscription" into API calls, and searching databases to answer support questions.
- Developer features: streaming tool use, forced tool use (you can choose which tool Claude must call), and tool use with images.
- Limits: the Claude 3 models could not yet make parallel tool calls.
- Customer examples: StudyFetch, Intuned and Hebbia.

**How it relates to the article**

The article you are reading treats tools as one of the basic augmentations of an agent (with retrieval and memory). It names tools as something the LLM selects and uses, and mentions the Model Context Protocol as one way to connect third-party tools. The announcement gives the product-side view of that same capability, while the docs link gives the implementation details.

Sources:
- [Claude can now use tools | Claude by Anthropic](https://www.anthropic.com/news/tool-use-ga)

Follow-ups:
- What does the article say about the Model Context Protocol?
- How do the tool-use docs describe defining a tool?
- When does the article recommend not building an agent?

