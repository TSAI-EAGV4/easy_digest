# claude-haiku-5-5 · www.anthropic.com

- Tab: Ask
- Page: https://www.anthropic.com/engineering/building-effective-agents
- Selected text: (none)
- Question: Which links on this page are about tools or tool use? Read one and summarize what it adds.
- Time: 10.1 s · model cost: $0.0013
- Tools used: list_page_links, read_url, search_page, give_answer

## Reasoning chain

The first request carries the system prompt, the tools and the question. Later ones send only what is new: the provider
keeps the conversation (OpenAI `previous_response_id`, Anthropic message threads) and the model reads all of it.
The `.json` file next to this one has every request and response in full (`steps[].exchange`).

**Step 1 · model** (1.0 s)

<details><summary>Request: system prompt + 6 tools + 1 message(s) · 2601 tokens read</summary>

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


<details><summary>Response · 62 tokens out</summary>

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

**Step 2 · model** (1.9 s)

<details><summary>Request: 1 message(s) · continues from msg_011CiXxF… · 3610 tokens read</summary>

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


<details><summary>Response · 310 tokens out</summary>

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
  "type": "call",
  "name": "search_page",
  "content": {
    "query": "tool use tools",
    "max_results": 3
  }
}
```

</details>

- `read_url` (extension) {"url":"https://www.anthropic.com/news/tool-use-ga"}
  → ok: {"title":"Claude can now use tools | Claude by Anthropic","url":"https://www.anthropic.com/news/tool-use-ga","text":"Claude can now use tools | Claude by Anthropic\n\n# Claude can now use tools\n\nClaude now connects with external tools and APIs to perform tasks, manipulate data, and deliver more ac…
- `search_page` (extension) {"query":"tool use tools","max_results":3}
  → ok: {"page_title":"Building effective agents","matches":[{"passage":"\"Agent\" can be defined in several ways. Some customers define agents as fully autonomous systems that operate independently over extended periods, using various tools to accomplish complex tasks. Others use the term to describe more …

**Step 3 · model** (5.5 s)

<details><summary>Request: 1 message(s) · continues from msg_011CiXxF… · 6117 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "title": "Claude can now use tools | Claude by Anthropic",
      "url": "https://www.anthropic.com/news/tool-use-ga",
      "text": "Claude can now use tools | Claude by Anthropic\n\n# Claude can now use tools\n\nClaude now connects with external tools and APIs to perform tasks, manipulate data, and deliver more accurate responses.\n\nTool use, which enables Claude to interact with external tools and APIs, is now generally available across the entire Claude 3 model family on the Anthropic Messages API, Amazon Bedrock, and Google Cloud's Vertex AI. With tool use, Claude can perform tasks, manipulate data, and provide more dynamic—and accurate—responses.\n\n## Tool use\n\nDefine a toolset for Claude and specify your request in natural language. Claude will then select the appropriate tool to fulfill the task and, when appropriate, execute the corresponding action:\n\n- Extract structured data from unstructured text: Pull names, dates, and amounts from invoices to reduce manual data entry.\n- Convert natural language requests into structured API calls: Enable teams to self-serve common actions (e.g., \"cancel subscription\") with simple commands.\n- Answer questions by searching databases or using web APIs: Provide instant, accurate responses to customer inquiries in support chatbots.\n- Automate simple tasks through software APIs: Save time and minimize errors in data entry or file management.\n- Orchestra…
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


<details><summary>Response · 1154 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "give_answer",
  "content": {
    "title": "Tool-related links on this page",
    "sections": [
      {
        "heading": "Links about tools or tool use",
        "body": "- **Tool use** (topic link, anthropic.com/search?topic=tool-use) and **Tools** (anthropic.com/news/tool-use-ga): the most direct ones.\n- **tool use block** (docs.anthropic.com tool-use docs): API documentation.\n- **Model Context Protocol** (anthropic.com/news/model-context-protocol) and its **client implementation** tutorial (modelcontextprotocol.io): a standard for connecting LLMs to third-party tools.\n- **\"computer use\" reference implementation** (GitHub anthropics/anthropic-quickstarts): an agent that operates a computer.\n- **Claude Agent SDK** and **Managed Agents documentation**: agent frameworks, which likely involve tools, but the page doesn't say so directly."
      },
      {
        "heading": "What the 'Tools' article adds",
        "body": "The linked post, \"Claude can now use tools,\" says tool use lets Claude connect to external tools and APIs. You define a toolset and describe the request in natural language, and Claude picks the right tool and, when appropriate, runs it. Examples include extracting data from invoices, turning requests like \"cancel subscription\" into API calls, and searching databases.\n\nIt also covers developer controls: streaming tool use, forced tool use (you choose which tool Claude must use), and tools that work with image inputs.…
```

</details>

- `give_answer` (extension) {"title":"Tool-related links on this page","sections":[{"heading":"Links about tools or tool use","body":"- **Tool use** (topic link, anthropic.com/search?topic=tool-use) and **Tools** (anthropic.com/…
  → ok: {"shown_to_user":true}

## Answer

### Tool-related links on this page

**Links about tools or tool use**

- **Tool use** (topic link, anthropic.com/search?topic=tool-use) and **Tools** (anthropic.com/news/tool-use-ga): the most direct ones.
- **tool use block** (docs.anthropic.com tool-use docs): API documentation.
- **Model Context Protocol** (anthropic.com/news/model-context-protocol) and its **client implementation** tutorial (modelcontextprotocol.io): a standard for connecting LLMs to third-party tools.
- **"computer use" reference implementation** (GitHub anthropics/anthropic-quickstarts): an agent that operates a computer.
- **Claude Agent SDK** and **Managed Agents documentation**: agent frameworks, which likely involve tools, but the page doesn't say so directly.

**What the 'Tools' article adds**

The linked post, "Claude can now use tools," says tool use lets Claude connect to external tools and APIs. You define a toolset and describe the request in natural language, and Claude picks the right tool and, when appropriate, runs it. Examples include extracting data from invoices, turning requests like "cancel subscription" into API calls, and searching databases.

It also covers developer controls: streaming tool use, forced tool use (you choose which tool Claude must use), and tools that work with image inputs. It notes that Claude 3 models could not yet make parallel tool calls.

This adds practical detail to the page's brief point that an LLM 'augmented' with retrieval, tools and memory is the basic building block of agentic systems. The post is from the Claude 3 era, so its model and feature details are dated.

**Where the page itself discusses tools**

The main article says agents 'using various tools' are one definition, and it recommends a clear, well-documented tool interface for the LLM. Its tool-related claims are the main point; the linked post gives implementation details.

Sources:
- [Claude can now use tools | Claude by Anthropic](https://www.anthropic.com/news/tool-use-ga)

Follow-ups:
- How does the Model Context Protocol link relate to the tool interface this page recommends?
- What is the difference between workflows and agents in this article?
- What does the 'computer use' reference implementation show about agents using tools?

