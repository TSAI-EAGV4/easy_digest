# claude-haiku-5-5 · www.anthropic.com

- Page: https://www.anthropic.com/engineering/building-effective-agents
- Selected text: (none)
- Question: Which links on this page are about tools or tool use? Read one and summarize what it adds.
- Time: 7.6 s · model cost: $0.0015
- Tools used: list_page_links, search_page, read_url, give_answer

## Reasoning chain

Every request carries the system prompt, the tools and the whole conversation so far. Only what is new in each
request is listed here; the `.json` file next to this one has every request and response in full (`steps[].exchange`).

**Step 1 · model** (1.0 s)

<details><summary>Request: system prompt + 5 tools + 1 message(s), 1 new · 2068 tokens in</summary>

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


<details><summary>Response · 142 tokens out</summary>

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
    "query": "tool use",
    "max_results": 5
  }
}
```

</details>

- `list_page_links` {"filter":"tool"}
  → ok: {"total":3,"links":[{"text":"Tool use","url":"https://www.anthropic.com/search?topic=tool-use"},{"text":"Tools","url":"https://www.anthropic.com/news/tool-use-ga"},{"text":"tool use block","url":"https://docs.anthropic.com/en/docs/build-with-claude/tool-use"}]}
- `search_page` {"query":"tool use","max_results":5}
  → ok: {"page_title":"Building effective agents","matches":[{"passage":"No matter which agentic system you're building, tools will likely be an important part of your agent. Tools enable Claude to interact with external services and APIs by specifying their exact structure and definition in our API. When C…

**Step 2 · model** (1.1 s)

<details><summary>Request: system prompt + 5 tools + 3 message(s), 2 new · 3124 tokens in</summary>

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
    "query": "tool use",
    "max_results": 5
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
          "passage": "\"Agent\" can be defined in several ways. Some customers define agents as fully autonomous systems that operate independently over extended periods, using various tools to accomplish complex tasks. Others use the term to describe more prescriptive implementations that follow predefined workflows. At Anthropic, we categorize all these variations as agentic systems, but draw an important architectural distinction between workflows and agents:",
          "where": "about 4% into the page"
        },
        {
          "passage": "The basic building block of agentic systems is an LLM enhanced with augmentations such as retrieval, tools, and memory. Our current models can actively use these capabilities—generating…
```

</details>


<details><summary>Response · 99 tokens out</summary>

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

- `read_url` {"url":"https://www.anthropic.com/news/tool-use-ga"}
  → ok: {"title":"Claude can now use tools | Claude by Anthropic","url":"https://www.anthropic.com/news/tool-use-ga","text":"Claude can now use tools | Claude by Anthropic\n\n# Claude can now use tools\n\nClaude now connects with external tools and APIs to perform tasks, manipulate data, and deliver more ac…

**Step 3 · model** (3.9 s)

<details><summary>Request: system prompt + 5 tools + 5 message(s), 2 new · 4951 tokens in</summary>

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


<details><summary>Response · 819 tokens out</summary>

```json
{
  "type": "call",
  "name": "give_answer",
  "content": {
    "title": "Tool-related links on this page",
    "sections": [
      {
        "heading": "Links about tools",
        "body": "Three links on the page point to tool-related material:\n- **Tool use** → anthropic.com/search?topic=tool-use (a topic search page)\n- **Tools** → anthropic.com/news/tool-use-ga (\"Claude can now use tools\")\n- **tool use block** → docs.anthropic.com tool-use documentation\n\nThe page itself also discusses tools in its augmentations section and in a short appendix on prompt engineering tool definitions."
      },
      {
        "heading": "What the 'Tools' post adds",
        "body": "The linked announcement says tool use (Claude connecting to external tools and APIs) became generally available across the Claude 3 model family on the Anthropic Messages API, Amazon Bedrock and Google Cloud Vertex AI. You define a toolset and describe the request in natural language; Claude picks the right tool and, when appropriate, runs the action.\n- Example uses: extracting data from invoices, turning requests like \"cancel subscription\" into API calls, answering questions by querying databases or web APIs, and orchestrating subagents.\n- Developer features: streaming tool use, forced tool selection, and tool use with images.\n- Limitation noted at the time: Claude 3 models could not yet make parallel tool calls.\n\nIn short, it is the product-level companion to this essay: the essay treats tools as …
```

</details>

- `give_answer` {"title":"Tool-related links on this page","sections":[{"heading":"Links about tools","body":"Three links on the page point to tool-related material:\n- **Tool use** → anthropic.com/search?topic=tool-…
  → ok: {"shown_to_user":true}

## Answer

### Tool-related links on this page

**Links about tools**

Three links on the page point to tool-related material:
- **Tool use** → anthropic.com/search?topic=tool-use (a topic search page)
- **Tools** → anthropic.com/news/tool-use-ga ("Claude can now use tools")
- **tool use block** → docs.anthropic.com tool-use documentation

The page itself also discusses tools in its augmentations section and in a short appendix on prompt engineering tool definitions.

**What the 'Tools' post adds**

The linked announcement says tool use (Claude connecting to external tools and APIs) became generally available across the Claude 3 model family on the Anthropic Messages API, Amazon Bedrock and Google Cloud Vertex AI. You define a toolset and describe the request in natural language; Claude picks the right tool and, when appropriate, runs the action.
- Example uses: extracting data from invoices, turning requests like "cancel subscription" into API calls, answering questions by querying databases or web APIs, and orchestrating subagents.
- Developer features: streaming tool use, forced tool selection, and tool use with images.
- Limitation noted at the time: Claude 3 models could not yet make parallel tool calls.

In short, it is the product-level companion to this essay: the essay treats tools as a core building block of agents, while the announcement shows how the API exposes them.

**Note**

I didn't open the other two links (the search page and the docs), so I can't say what they contain beyond their link text. The announcement is from an earlier Claude 3 era, so details like the parallel-call limitation may be outdated.

Sources:
- [Claude can now use tools | Claude by Anthropic](https://www.anthropic.com/news/tool-use-ga)

Follow-ups:
- How does the page say to prompt engineer tool definitions?
- What is the difference between workflows and agents on this page?
- What is the Model Context Protocol mentioned on this page?

