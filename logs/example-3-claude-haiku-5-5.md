# claude-haiku-5-5 · www.anthropic.com

- Page: https://www.anthropic.com/engineering/building-effective-agents
- Selected text: (none)
- Question: Which links on this page are about tools or tool use? Read one and summarize what it adds.
- Time: 8.7 s · model cost: $0.0011
- Tools used: list_page_links, search_page, read_url, give_answer

## Reasoning chain

The first request carries the system prompt, the tools and the question. Later ones send only what is new: the provider
keeps the conversation (OpenAI `previous_response_id`, Anthropic message threads) and the model reads all of it.
The `.json` file next to this one has every request and response in full (`steps[].exchange`).

**Step 1 · model** (2.0 s)

<details><summary>Request: system prompt + 12 tools + 1 message(s) · 6648 tokens read</summary>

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


<details><summary>Response · 214 tokens out</summary>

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

- `list_page_links` (extension) {"filter":"tool"}
  → ok: {"total":3,"links":[{"text":"Tool use","url":"https://www.anthropic.com/search?topic=tool-use"},{"text":"Tools","url":"https://www.anthropic.com/news/tool-use-ga"},{"text":"tool use block","url":"https://docs.anthropic.com/en/docs/build-with-claude/tool-use"}]}
- `search_page` (extension) {"query":"tool use","max_results":5}
  → ok: {"page_title":"Building effective agents","matches":[{"passage":"No matter which agentic system you're building, tools will likely be an important part of your agent. Tools enable Claude to interact with external services and APIs by specifying their exact structure and definition in our API. When C…

**Step 2 · model** (1.2 s)

<details><summary>Request: 1 message(s) · continues from msg_011CiXqe… · 7776 tokens read</summary>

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


<details><summary>Response · 127 tokens out</summary>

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

<details><summary>Request: 1 message(s) · continues from msg_011CiXqe… · 9631 tokens read</summary>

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


<details><summary>Response · 697 tokens out</summary>

```json
{
  "type": "call",
  "name": "give_answer",
  "content": {
    "title": "Tool-related links on this page",
    "sections": [
      {
        "heading": "Three links are about tools",
        "body": "- **\"Tool use\"** → anthropic.com/search?topic=tool-use (a search page listing Anthropic's tool-use content)\n- **\"Tools\"** → anthropic.com/news/tool-use-ga (the announcement \"Claude can now use tools\")\n- **\"tool use block\"** → docs.anthropic.com, the developer docs on tool use"
      },
      {
        "heading": "What the announcement adds",
        "body": "I read the \"Tools\" link. It says tool use lets Claude connect to external tools and APIs, and that you define a toolset and describe the task in plain language. Claude picks the right tool and can run the action. It gives examples such as pulling names and amounts from invoices, turning requests like \"cancel subscription\" into API calls, and searching databases for support answers.\n- It also adds developer features: streaming, forced tool use (you choose which tool Claude must use), and tools that work with images.\n- It notes that Claude 3 models could not yet make parallel tool calls.\n- The page is from the Claude 3 era, so its details may be out of date."
      },
      {
        "heading": "How it relates to the article",
        "body": "The article says tools are a basic building block of agents. It also says tool definitions deserve as much prompt-engineering care as the main prompts. The announcement …
```

</details>

- `give_answer` (extension) {"title":"Tool-related links on this page","sections":[{"heading":"Three links are about tools","body":"- **\"Tool use\"** → anthropic.com/search?topic=tool-use (a search page listing Anthropic's tool…
  → ok: {"shown_to_user":true}

## Answer

### Tool-related links on this page

**Three links are about tools**

- **"Tool use"** → anthropic.com/search?topic=tool-use (a search page listing Anthropic's tool-use content)
- **"Tools"** → anthropic.com/news/tool-use-ga (the announcement "Claude can now use tools")
- **"tool use block"** → docs.anthropic.com, the developer docs on tool use

**What the announcement adds**

I read the "Tools" link. It says tool use lets Claude connect to external tools and APIs, and that you define a toolset and describe the task in plain language. Claude picks the right tool and can run the action. It gives examples such as pulling names and amounts from invoices, turning requests like "cancel subscription" into API calls, and searching databases for support answers.
- It also adds developer features: streaming, forced tool use (you choose which tool Claude must use), and tools that work with images.
- It notes that Claude 3 models could not yet make parallel tool calls.
- The page is from the Claude 3 era, so its details may be out of date.

**How it relates to the article**

The article says tools are a basic building block of agents. It also says tool definitions deserve as much prompt-engineering care as the main prompts. The announcement shows what that looks like in practice.

Sources:
- [Claude can now use tools | Claude by Anthropic](https://www.anthropic.com/news/tool-use-ga)

Follow-ups:
- How does the article say to write good tool definitions?
- What is the Model Context Protocol the article mentions?
- What is the difference between workflows and agents in this article?

