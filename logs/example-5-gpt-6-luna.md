# gpt-6-luna · paulgraham.com

- Tab: Debate
- Page: https://paulgraham.com/foundermode.html
- Selected text: (none)
- Question: Debate this question: "Should founders stay hands-on as their company grows?" Find 3 other sources, including ones that disagree with this page. Save the debate to my library and show it to me.
- Time: 30.7 s · model cost: $0.0035
- Tools used: read_page, list_debates, web_search, read_url, save_debate, show_debate, give_answer

## Reasoning chain

The first request carries the system prompt, the tools and the question. Later ones send only what is new: the provider
keeps the conversation (OpenAI `previous_response_id`, Anthropic message threads) and the model reads all of it.
The `.json` file next to this one has every request and response in full (`steps[].exchange`).

**Step 1 · model** (1.7 s)

<details><summary>Request: system prompt + 12 tools + 1 message(s) · 3477 tokens read</summary>

```json
{
  "type": "user",
  "content": {
    "question": "Debate this question: \"Should founders stay hands-on as their company grows?\" Find 3 other sources, including ones that disagree with this page. Save the debate to my library and show it to me.",
    "page": {
      "title": "Founder Mode",
      "url": "https://paulgraham.com/foundermode.html",
      "site": "paulgraham.com",
      "words": 1057
    },
    "debate": null,
    "server": "connected"
  }
}
```

</details>


<details><summary>Response · 63 tokens out</summary>

```json
{
  "type": "call",
  "name": "read_page",
  "content": {}
}
{
  "type": "call",
  "name": "list_debates",
  "content": {
    "page_url": "https://paulgraham.com/foundermode.html",
    "limit": 200
  }
}
```

</details>

- `read_page` (extension) {}
  → ok: {"page_title":"Founder Mode","text":"At a YC event last week Brian Chesky gave a talk that everyone who was there will remember. Most founders I talked to afterward said it was the best they'd ever heard. Ron Conway, for the first time in his life, forgot to take notes. I'm not going to try to repro…
- `list_debates` (MCP server) {"page_url":"https://paulgraham.com/foundermode.html","limit":200}
  → ok: {"total":0,"debates":[]}

**Step 2 · model** (3.0 s)

<details><summary>Request: 12 tools + 2 message(s) · continues from resp_0758799… · 4809 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "page_title": "Founder Mode",
      "text": "At a YC event last week Brian Chesky gave a talk that everyone who was there will remember. Most founders I talked to afterward said it was the best they'd ever heard. Ron Conway, for the first time in his life, forgot to take notes. I'm not going to try to reproduce it here. Instead I want to talk about a question it raised.\nThe theme of Brian's talk was that the conventional wisdom about how to run larger companies is mistaken. As Airbnb grew, well-meaning people advised him that he had to run the company in a certain way for it to scale. Their advice could be optimistically summarized as \"hire good people and give them room to do their jobs.\" He followed this advice and the results were disastrous. So he had to figure out a better way on his own, which he did partly by studying how Steve Jobs ran Apple. So far it seems to be working. Airbnb's free cash flow margin is now among the best in Silicon Valley.\nThe audience at this event included a lot of the most successful founders we've funded, and one after another said that the same thing had happened to them. They'd been given the same advice about how to run their companies as they grew, but instead of helping their companies, it had damaged them.\nWhy was everyone telling these founders the wrong thing? That was the big mystery to me. And after mulling it over for a bit I figured out the answer: what t…
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "total": 0,
      "debates": []
    }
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
  "name": "web_search",
  "content": {
    "query": "founder CEO scaling company delegation micromanagement founders should delegate management research evidence"
  }
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "founder mode criticism hands-on CEO scaling delegation leadership article"
  }
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "academic study founder CEO company growth delegation professional management founder transition performance"
  }
}
```

</details>

- `web_search` (MCP server) {"query":"founder CEO scaling company delegation micromanagement founders should delegate management research evidence"}
  → ok: {"query":"founder CEO scaling company delegation micromanagement founders should delegate management research evidence","results":[{"title":"Letting Go to Grow-Empirical Findings on a Hearsay: JOURNAL OF SMALL BUSINESS MANAGEMENT","url":"https://doi.org/10.1111/j.1540-627x.2010.00308.x","published":…
- `web_search` (MCP server) {"query":"founder mode criticism hands-on CEO scaling delegation leadership article"}
  → ok: {"query":"founder mode criticism hands-on CEO scaling delegation leadership article","results":[{"title":"Founder Mode","url":"https://paulgraham.com/foundermode.html","published":null,"extract":"Founder Mode | September 2024 At a YC event last week Brian Chesky gave a talk that everyone who was the…
- `web_search` (MCP server) {"query":"academic study founder CEO company growth delegation professional management founder transition performance"}
  → ok: {"query":"academic study founder CEO company growth delegation professional management founder transition performance","results":[{"title":"New Firm Performance and the Replacement of Founder‐ CEOs","url":"https://doi.org/10.1002/sej.1203","published":"2015-07-16","extract":"# New Firm Performance a…

**Step 3 · model** (3.6 s)

<details><summary>Request: 12 tools + 3 message(s) · continues from resp_0758799… · 7776 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "founder CEO scaling company delegation micromanagement founders should delegate management research evidence",
      "results": [
        {
          "title": "Letting Go to Grow-Empirical Findings on a Hearsay: JOURNAL OF SMALL BUSINESS MANAGEMENT",
          "url": "https://doi.org/10.1111/j.1540-627x.2010.00308.x",
          "published": "2010-09-28",
          "extract": "# Letting Go to Grow-Empirical Findings on a Hearsay: JOURNAL OF SMALL BUSINESS MANAGEMENT Journal of Small Business Management. Published: 2010-09-28. 24 citations. ## Identifiers - DOI: https://doi.org/10.1111/j.1540-627x.2010.00308.x ## Abstract Research to date has largely neglected the role of management style in new entrepreneurial ventures. We address this gap by investigating the impact of management style on company performance and how the impact is different contingent on the life cycle stage of new entrepreneurial ventures. By employing the concept of microinvolvement, our study demonstrates that management style significantly impacts company performance and that the merits of a highly involved management style are less in later-stage new entrepreneurial ventures. This finding provides support for the saying “letting go to grow” and raises important implications for manag"
        },
        {
          "title": "Evolution of the Founder: Shifts in Delegation | Intersect: The Stanford Journal of Science, Technol…
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "founder mode criticism hands-on CEO scaling delegation leadership article",
      "results": [
        {
          "title": "Founder Mode",
          "url": "https://paulgraham.com/foundermode.html",
          "published": null,
          "extract": "Founder Mode | September 2024 At a YC event last week Brian Chesky gave a talk that everyone who was there will remember. Most founders I talked to afterward said it was the best they'd ever heard. Ron Conway, for the first time in his life, forgot to take notes. I'm not going to try to reproduce it here. Instead I want to talk about a question it raised. The theme of Brian's talk was that the conventional wisdom about how to run larger companies is mistaken. As Airbnb grew, well-meaning people advised him that he had to run the company in a certain way for it to scale. Their advice could be optimistically summarized as \"hire good people and give them room to do their jobs.\" He followed this advice and the results were disastrous. So he had to figure out a better way on his own, which he did partly by studying how Steve Jobs ran Apple. So far it seems to be working. Airbnb's free cash f"
        },
        {
          "title": "Why Founder Mode Is Bad Management Advice - by Ben Saltiel",
          "url": "https://www.serviceableinsights.com/p/founder-mode-is-stupid",
          "published": "2024-09-10",
          "extract": "Why Founder Mode Is B…
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "academic study founder CEO company growth delegation professional management founder transition performance",
      "results": [
        {
          "title": "New Firm Performance and the Replacement of Founder‐ CEOs",
          "url": "https://doi.org/10.1002/sej.1203",
          "published": "2015-07-16",
          "extract": "# New Firm Performance and the Replacement of Founder‐ CEOs Strategic Entrepreneurship Journal. Published: 2015-07-16. 38 citations. ## Identifiers - DOI: https://doi.org/10.1002/sej.1203 ## Abstract We study the causes and consequences of the replacement of founder‐ CEOs in a sample of 4,172 Danish start‐ups. We propose that founder‐ CEO replacement is driven in part by mismatches between business quality and founder ability. Our framework suggests that replacements are more likely among the worst‐ and best‐performing firms, with low (high)‐ability founders replaced by manager with higher (lower) ability. Replacement is not unambiguously associated with better subsequent performance. Firms that replaced the founder were much more likely to fail, but the surviving firms among them grew considerably faster. Our empirical results are consistent with these proposed predictions. Copyrig"
        },
        {
          "title": "Professionalizing entrepreneurial firms: Managing the challenges and outcomes of founder‐CEO succession",
          "url": "https://doi.org/10.1002/…
```

</details>


<details><summary>Response · 187 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "read_url",
  "content": {
    "url": "https://doi.org/10.1111/j.1540-627x.2010.00308.x"
  }
}
{
  "type": "call",
  "name": "read_url",
  "content": {
    "url": "https://www.serviceableinsights.com/p/founder-mode-is-stupid"
  }
}
{
  "type": "call",
  "name": "read_url",
  "content": {
    "url": "https://melissaperri.substack.com/p/my-thoughts-on-founder-mode-and-why"
  }
}
```

</details>

- `read_url` (MCP server) {"url":"https://doi.org/10.1111/j.1540-627x.2010.00308.x"}
  → ok: {"title":"Letting Go to Grow-Empirical Findings on a Hearsay: JOURNAL OF SMALL BUSINESS MANAGEMENT","url":"https://doi.org/10.1111/j.1540-627x.2010.00308.x","text":"# Letting Go to Grow-Empirical Findings on a Hearsay: JOURNAL OF SMALL BUSINESS MANAGEMENT\n\nJournal of Small Business Management. Pub…
- `read_url` (MCP server) {"url":"https://www.serviceableinsights.com/p/founder-mode-is-stupid"}
  → ok: {"title":"Why Founder Mode Is Bad Management Advice - by Ben Saltiel","url":"https://www.serviceableinsights.com/p/founder-mode-is-stupid","text":"Why Founder Mode Is Bad Management Advice - by Ben Saltiel\n\n# Founder Mode is Stupid\n\n### Hype + Empty Platitudes = Viral Senstation\n\nBen Saltiel\n…
- `read_url` (MCP server) {"url":"https://melissaperri.substack.com/p/my-thoughts-on-founder-mode-and-why"}
  → ok: {"title":"My Thoughts on Founder Mode... and Why It's Dangerous","url":"https://melissaperri.substack.com/p/my-thoughts-on-founder-mode-and-why","text":"My Thoughts on Founder Mode... and Why It's Dangerous\n\n# My Thoughts on Founder Mode... and Why It's Dangerous\n\n### Just because you made it fr…

**Step 4 · model** (12.5 s)

<details><summary>Request: 12 tools + 3 message(s) · continues from resp_0758799… · 13690 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "title": "Letting Go to Grow-Empirical Findings on a Hearsay: JOURNAL OF SMALL BUSINESS MANAGEMENT",
      "url": "https://doi.org/10.1111/j.1540-627x.2010.00308.x",
      "text": "# Letting Go to Grow-Empirical Findings on a Hearsay: JOURNAL OF SMALL BUSINESS MANAGEMENT\n\nJournal of Small Business Management. Published: 2010-09-28. 24 citations.\n\n## Identifiers\n\n- DOI: https://doi.org/10.1111/j.1540-627x.2010.00308.x\n\n## Abstract\n\nResearch to date has largely neglected the role of management style in new entrepreneurial ventures. We address this gap by investigating the impact of management style on company performance and how the impact is different contingent on the life cycle stage of new entrepreneurial ventures. By employing the concept of microinvolvement, our study demonstrates that management style significantly impacts company performance and that the merits of a highly involved management style are less in later-stage new entrepreneurial ventures. This finding provides support for the saying “letting go to grow” and raises important implications for management.\n\n## Authors\n\n- Malte Brettel (RWTH Aachen University): h-index 64; corresponding author\n- Andreas Engélen (RWTH Aachen University): h-index 35\n- Ludwig Voll (RWTH Aachen University): h-index 1\n\n## Topics\n\n- Entrepreneurship Studies and Influences\n- Firm Innovation and Growth\n- Private Equity and Venture Capital\n\n#…
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "title": "Why Founder Mode Is Bad Management Advice - by Ben Saltiel",
      "url": "https://www.serviceableinsights.com/p/founder-mode-is-stupid",
      "text": "Why Founder Mode Is Bad Management Advice - by Ben Saltiel\n\n# Founder Mode is Stupid\n\n### Hype + Empty Platitudes = Viral Senstation\n\nBen Saltiel\n\nSep 10, 2024\n\n“ Hire good people and give them room to do their jobs. Sounds great when it's described that way, doesn't it? Except in practice, judging from the report of founder after founder, what this often turns out to mean is: hire professional fakers and let them drive the company into the ground.” Paul Graham - “Founder Mode” September 2024\n\nWhile most people spent Labor day weekend enjoying the final days of summer, likely at a friends wedding, maybe hoping to secure an invite to a boat or the US open, Y Combinator (YC) Founder Paul Graham instead released the essay, Founder Mode. \n\nFounder Mode serves as a summary and reflection on a discussion Airbnb founder Brian Chesky gave a week earlier at a YC event. The general premise of the article is that burgeoning startups are ruined when they transition from “founder mode” to “manager mode”. \n\nThe implication is that professional managers suck and ruin the magic of a quickly scaling startup. The article cites Steve Jobs as the perfect example of how Apple fell off when they replaced the founder, Jobs with a manager, John Sculley…
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "title": "My Thoughts on Founder Mode... and Why It's Dangerous",
      "url": "https://melissaperri.substack.com/p/my-thoughts-on-founder-mode-and-why",
      "text": "My Thoughts on Founder Mode... and Why It's Dangerous\n\n# My Thoughts on Founder Mode... and Why It's Dangerous\n\n### Just because you made it from 0 to 1 doesn't mean you inherently know how to scale.\n\nMelissa Perri\n\nSep 23, 2024\n\nAs you can imagine, Paul Graham's article on \"Founder Mode\" has sparked much discussion in the tech community. I had dinner with a few Product Leaders in Berlin the other night that turned into a discussion on how they can work better with founder CEOs. This has always been a tense subject, and I’ve seen a lot of friction firsthand between these two groups. Now, I’m worried this article is going to make it worse.\n\nGraham's insights on founder CEOs' strengths are valuable. But, it overlooks key aspects of scaling a business. It may also undermine non-founder leaders' contributions. As someone who has worked extensively with founder CEOs through board work and consulting, I'd like to offer a different perspective.\n\nThe journey from startup to scale-up is not an easy or straight path. I’ve seen it topple even the most promising companies. Founder CEOs, praised for their vision and drive in the early stages, often struggle to adapt as their organizations grow. The focus on customer problems, product-m…
```

</details>


<details><summary>Response · 2065 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "save_debate",
  "content": {
    "question": "Should founders stay hands-on as their company grows?",
    "page_title": "Founder Mode",
    "page_url": "https://paulgraham.com/foundermode.html",
    "page_side": "yes",
    "page_position": "Founders should stay closely involved as their companies grow, while adjusting how much they delegate.",
    "arguments": [
      "The usual advice to hire capable managers and leave them alone can hurt companies by shutting founders out of important work.",
      "Founders can add value by reaching beyond direct reports and staying close to important people and decisions.",
      "Founders still need to delegate, and the right limits on team autonomy can change as the company grows."
    ],
    "sources": [
      {
        "name": "Brettel et al.",
        "title": "Letting Go to Grow-Empirical Findings on a Hearsay",
        "url": "https://doi.org/10.1111/j.1540-627x.2010.00308.x",
        "side": "no",
        "position": "The study finds that heavy founder involvement brings less benefit at later stages, supporting more delegation as ventures mature.",
        "replies": [
          {
            "argument": 3,
            "stance": "disagrees",
            "reason": "The study finds close involvement is less useful in later-stage ventures, so founders may need to step back as they grow.",
            "quote": "the merits of a highly involved management style are less in later-stage new entrepreneurial v…
```

</details>

- **Waits for approval:** `save_debate`
- `save_debate` (MCP server, approved by the user) {"question":"Should founders stay hands-on as their company grows?","page_title":"Founder Mode","page_url":"https://paulgraham.com/foundermode.html","page_side":"yes","page_position":"Founders should …
  → ok: {"saved":{"id":"D-1","question":"Should founders stay hands-on as their company grows?","page_title":"Founder Mode","page_url":"https://paulgraham.com/foundermode.html","page_side":"yes","sources":[{"title":"Letting Go to Grow-Empirical Findings on a Hearsay","url":"https://doi.org/10.1111/j.1540-62…

**Step 5 · model** (2.7 s)

<details><summary>Request: 12 tools + 1 message(s) · continues from resp_0758799… · 15966 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "saved": {
        "id": "D-1",
        "question": "Should founders stay hands-on as their company grows?",
        "page_title": "Founder Mode",
        "page_url": "https://paulgraham.com/foundermode.html",
        "page_side": "yes",
        "sources": [
          {
            "title": "Letting Go to Grow-Empirical Findings on a Hearsay",
            "url": "https://doi.org/10.1111/j.1540-627x.2010.00308.x",
            "side": "no"
          },
          {
            "title": "My Thoughts on Founder Mode... and Why It's Dangerous",
            "url": "https://melissaperri.substack.com/p/my-thoughts-on-founder-mode-and-why",
            "side": "depends"
          },
          {
            "title": "Why Founder Mode Is Bad Management Advice",
            "url": "https://www.serviceableinsights.com/p/founder-mode-is-stupid",
            "side": "depends"
          }
        ],
        "updated": "2026-12-30T12:42:56+00:00"
      }
    }
  }
}
```

</details>


<details><summary>Response · 23 tokens out</summary>

```json
{
  "type": "call",
  "name": "show_debate",
  "content": {
    "debate_id": "D-1"
  }
}
```

</details>

- `show_debate` (MCP server) {"debate_id":"D-1"}
  → ok: {"shown_to_user":true,"showing":"D-1"}

**Step 6 · model** (3.9 s)

<details><summary>Request: 12 tools + 1 message(s) · continues from resp_0758799… · 16021 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "shown_to_user": true,
      "showing": "D-1"
    }
  }
}
```

</details>


<details><summary>Response · 327 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "give_answer",
  "content": {
    "title": "Founder Mode: debate saved",
    "sections": [
      {
        "heading": "Main difference",
        "body": "The page says founders should remain unusually involved, while the other sources favor more delegation or a careful balance as companies mature. The debate is saved to your library and shown below."
      }
    ],
    "sources": [
      {
        "title": "Letting Go to Grow-Empirical Findings on a Hearsay",
        "url": "https://doi.org/10.1111/j.1540-627x.2010.00308.x"
      },
      {
        "title": "My Thoughts on Founder Mode... and Why It's Dangerous",
        "url": "https://melissaperri.substack.com/p/my-thoughts-on-founder-mode-and-why"
      },
      {
        "title": "Why Founder Mode Is Bad Management Advice",
        "url": "https://www.serviceableinsights.com/p/founder-mode-is-stupid"
      }
    ],
    "from_page": true,
    "follow_ups": [
      "What does the research say about founders handing over the CEO role?",
      "How can founders stay involved without micromanaging?",
      "What examples support Brian Chesky’s approach at Airbnb?"
    ]
  }
}
```

</details>

- `give_answer` (extension) {"title":"Founder Mode: debate saved","sections":[{"heading":"Main difference","body":"The page says founders should remain unusually involved, while the other sources favor more delegation or a caref…
  → ok: {"shown_to_user":true}

## Answer

### Founder Mode: debate saved

**Main difference**

The page says founders should remain unusually involved, while the other sources favor more delegation or a careful balance as companies mature. The debate is saved to your library and shown below.

Sources:
- [Letting Go to Grow-Empirical Findings on a Hearsay](https://doi.org/10.1111/j.1540-627x.2010.00308.x)
- [My Thoughts on Founder Mode... and Why It's Dangerous](https://melissaperri.substack.com/p/my-thoughts-on-founder-mode-and-why)
- [Why Founder Mode Is Bad Management Advice](https://www.serviceableinsights.com/p/founder-mode-is-stupid)

Follow-ups:
- What does the research say about founders handing over the CEO role?
- How can founders stay involved without micromanaging?
- What examples support Brian Chesky’s approach at Airbnb?

