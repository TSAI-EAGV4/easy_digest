# claude-haiku-5-5 · www.anthropic.com

- Page: https://www.anthropic.com/engineering/building-effective-agents
- Selected text: (none)
- Question: Which links on this page are about tools or tool use? Read one and summarize what it adds.
- Time: 8.4 s · model cost: $0.0016
- Tools used: list_page_links, search_page, read_url, highlight_on_page, give_answer

## Reasoning chain

**Step 1 · model** (1.2 s)
- `list_page_links` {"filter":"tool"}
  → ok: {"total":3,"links":[{"text":"Tool use","url":"https://www.anthropic.com/search?topic=tool-use"},{"text":"Tools","url":"https://www.anthropic.com/news/tool-use-ga"},{"text":"tool use block","url":"https://docs.anthropic.com/en/docs/build-with-claude/tool-use"}]}
- `search_page` {"query":"tools","max_results":5}
  → ok: {"page_title":"Building effective agents","matches":[{"passage":"\"Agent\" can be defined in several ways. Some customers define agents as fully autonomous systems that operate independently over extended periods, using various tools to accomplish complex tasks. Others use the term to describe more …

**Step 2 · model** (1.0 s)
- `read_url` {"url":"https://www.anthropic.com/news/tool-use-ga"}
  → ok: {"title":"Claude can now use tools | Claude by Anthropic","url":"https://www.anthropic.com/news/tool-use-ga","text":"Claude can now use tools | Claude by Anthropic\n\n# Claude can now use tools\n\nClaude now connects with external tools and APIs to perform tasks, manipulate data, and deliver more ac…

**Step 3 · model** (4.7 s)
- `highlight_on_page` {"quote":"The basic building block of agentic systems is an LLM enhanced with augmentations such as retrieval, tools, and memory."}
  → ok: {"highlighted":true}
- `give_answer` {"title":"Tool-related links on this page","sections":[{"heading":"Three links are about tools","body":"- **\"Tool use\"** → anthropic.com/search?topic=tool-use: a topic search page listing Anthropic'…
  → ok: {"shown_to_user":true}

## Answer

### Tool-related links on this page

**Three links are about tools**

- **"Tool use"** → anthropic.com/search?topic=tool-use: a topic search page listing Anthropic's tool-use content.
- **"Tools"** → anthropic.com/news/tool-use-ga: the announcement that tool use is generally available.
- **"tool use block"** → docs.anthropic.com tool-use docs: the developer documentation. I did not open this one or the search page.

**What the "Tools" announcement adds**

The post says Claude can connect to external tools and APIs. You define a toolset and describe the request in natural language, and Claude picks the right tool and, when appropriate, runs the action. It is generally available on the Claude 3 model family via the Anthropic Messages API, Amazon Bedrock and Google Cloud Vertex AI.
- Example uses include extracting data from invoices, turning requests like "cancel subscription" into API calls, and answering questions by querying databases or web APIs.
- Developer features include streaming tool use, forced tool use (you can require a specific tool or let Claude choose), and tools working with image inputs.
- Limitation noted: the Claude 3 models could not make parallel tool calls at the time.

**How it relates to this page**

This essay mentions tools as one of three building blocks of an agentic system, alongside retrieval and memory. It says models can select appropriate tools and recommends the Model Context Protocol for connecting to third-party tools. The announcement covers the product-level API side of that same idea.

Sources:
- [Claude can now use tools | Claude by Anthropic](https://www.anthropic.com/news/tool-use-ga)

Follow-ups:
- What is the Model Context Protocol mentioned on this page?
- How do workflows differ from agents in this essay?
- Which Claude models support parallel tool calls now?

