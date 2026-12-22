# claude-haiku-5-5 · www.anthropic.com

- Page: https://www.anthropic.com/engineering/building-effective-agents
- Selected text: (none)
- Question: Which links on this page are about tools or tool use? Read one and summarize what it adds.
- Time: 7.6 s · model cost: $0.0016
- Tools used: list_page_links, search_page, read_url, highlight_on_page, give_answer

## Reasoning chain

Every request carries the system prompt, the tools and the whole conversation so far. Only what is new in each
request is listed here; the `.json` file next to this one has every request and response in full (`steps[].exchange`).

**Step 1 · model** (1.1 s)

<details><summary>Request: system prompt + 6 tools + 1 message(s), 1 new · 2231 tokens in</summary>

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

**Step 2 · model** (0.9 s)

<details><summary>Request: system prompt + 6 tools + 3 message(s), 2 new · 3287 tokens in</summary>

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


<details><summary>Response · 101 tokens out</summary>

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

<details><summary>Request: system prompt + 6 tools + 5 message(s), 2 new · 5116 tokens in</summary>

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


<details><summary>Response · 889 tokens out</summary>

```json
{
  "type": "call",
  "name": "highlight_on_page",
  "content": {
    "quote": "The basic building block of agentic systems is an LLM enhanced with augmentations such as retrieval, tools, and memory."
  }
}
{
  "type": "call",
  "name": "give_answer",
  "content": {
    "title": "Tool-related links on this page",
    "sections": [
      {
        "heading": "Links about tools",
        "body": "Three links on the page point to tool topics:\n- **Tool use** → anthropic.com/search?topic=tool-use (a topic search page)\n- **Tools** → anthropic.com/news/tool-use-ga (the announcement post \"Claude can now use tools\")\n- **tool use block** → docs.anthropic.com tool-use documentation"
      },
      {
        "heading": "What the 'Tools' post adds",
        "body": "The announcement says tool use lets Claude interact with external tools and APIs, and is generally available across the Claude 3 family on the Anthropic Messages API, Amazon Bedrock, and Google Cloud Vertex AI. You define a toolset and make requests in natural language; Claude picks the right tool and, when appropriate, runs the action.\n- It lists use cases: extracting structured data from text, turning requests into API calls, answering questions by querying databases or web APIs, and automating simple software tasks.\n- It adds developer features: streaming tool use, forced tool selection, and tools working with image inputs.\n- It notes that Claude 3 models could not yet make parallel tool calls.\n- It includes customer examples (StudyFetch, Intuned, Hebbia)."
      },
      {
        "heading": "How it relates to this article",
        "body": "The 'Building effective agents' page treats tools as a core augmentation: th…
```

</details>

- `highlight_on_page` {"quote":"The basic building block of agentic systems is an LLM enhanced with augmentations such as retrieval, tools, and memory."}
  → ok: {"highlighted":true}
- `give_answer` {"title":"Tool-related links on this page","sections":[{"heading":"Links about tools","body":"Three links on the page point to tool topics:\n- **Tool use** → anthropic.com/search?topic=tool-use (a top…
  → ok: {"shown_to_user":true}

## Answer

### Tool-related links on this page

**Links about tools**

Three links on the page point to tool topics:
- **Tool use** → anthropic.com/search?topic=tool-use (a topic search page)
- **Tools** → anthropic.com/news/tool-use-ga (the announcement post "Claude can now use tools")
- **tool use block** → docs.anthropic.com tool-use documentation

**What the 'Tools' post adds**

The announcement says tool use lets Claude interact with external tools and APIs, and is generally available across the Claude 3 family on the Anthropic Messages API, Amazon Bedrock, and Google Cloud Vertex AI. You define a toolset and make requests in natural language; Claude picks the right tool and, when appropriate, runs the action.
- It lists use cases: extracting structured data from text, turning requests into API calls, answering questions by querying databases or web APIs, and automating simple software tasks.
- It adds developer features: streaming tool use, forced tool selection, and tools working with image inputs.
- It notes that Claude 3 models could not yet make parallel tool calls.
- It includes customer examples (StudyFetch, Intuned, Hebbia).

**How it relates to this article**

The 'Building effective agents' page treats tools as a core augmentation: the basic building block of agentic systems is an LLM enhanced with retrieval, tools, and memory. The page also says tool definitions deserve as much prompt-engineering care as the main prompts, and a short appendix covers this. The linked post is the product-level background; the article is about design patterns.

Sources:
- [Claude can now use tools | Claude by Anthropic](https://www.anthropic.com/news/tool-use-ga)

Follow-ups:
- What does the page's appendix say about prompt engineering tools?
- How does the Model Context Protocol mentioned on this page work?
- What is the difference between workflows and agents in this article?

