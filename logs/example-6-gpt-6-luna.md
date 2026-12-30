# gpt-6-luna · paulgraham.com

- Page: https://paulgraham.com/foundermode.html
- Selected text: (none)
- Question: Add one more source to this debate, from someone who studies management.
- Time: 21.6 s · model cost: $0.0020
- Tools used: read_page, list_debates, get_debate, web_search, read_url, update_debate, show_debate, give_answer

## Reasoning chain

The first request carries the system prompt, the tools and the question. Later ones send only what is new: the provider
keeps the conversation (OpenAI `previous_response_id`, Anthropic message threads) and the model reads all of it.
The `.json` file next to this one has every request and response in full (`steps[].exchange`).

**Step 1 · model** (1.6 s)

<details><summary>Request: system prompt + 12 tools + 1 message(s) · 3497 tokens read</summary>

```json
{
  "type": "user",
  "content": {
    "question": "Add one more source to this debate, from someone who studies management.",
    "selected_text": "",
    "page": {
      "title": "Founder Mode",
      "url": "https://paulgraham.com/foundermode.html",
      "site": "paulgraham.com",
      "words": 1057
    },
    "server": "connected"
  }
}
```

</details>


<details><summary>Response · 59 tokens out</summary>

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
    "page_url": "https://paulgraham.com/foundermode.html"
  }
}
```

</details>

- `read_page` (extension) {}
  → ok: {"page_title":"Founder Mode","text":"At a YC event last week Brian Chesky gave a talk that everyone who was there will remember. Most founders I talked to afterward said it was the best they'd ever heard. Ron Conway, for the first time in his life, forgot to take notes. I'm not going to try to repro…
- `list_debates` (MCP server) {"page_url":"https://paulgraham.com/foundermode.html"}
  → ok: {"total":1,"debates":[{"id":"D-1","question":"Should company founders stay deeply involved as their companies grow?","page_title":"Founder Mode","page_url":"https://paulgraham.com/foundermode.html","page_side":"for","sources":[{"title":"Founders Create Managers","url":"https://skamille.medium.com/fo…

**Step 2 · model** (3.0 s)

<details><summary>Request: 12 tools + 2 message(s) · continues from resp_0b754bf… · 5043 tokens read</summary>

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
      "total": 1,
      "debates": [
        {
          "id": "D-1",
          "question": "Should company founders stay deeply involved as their companies grow?",
          "page_title": "Founder Mode",
          "page_url": "https://paulgraham.com/foundermode.html",
          "page_side": "for",
          "sources": [
            {
              "title": "Founders Create Managers",
              "url": "https://skamille.medium.com/founders-create-managers-aba3c88981ba",
              "side": "against"
            },
            {
              "title": "Letting Go to Grow—Empirical Findings on a Hearsay",
              "url": "https://doi.org/10.1111/j.1540-627x.2010.00308.x",
              "side": "against"
            },
            {
              "title": "Airbnb CEO Brian Chesky on the gospel of Steve Jobs and what founder mode really means",
              "url": "https://www.theverge.com/24279570/airbnb-ceo-brian-chesky-founder-mode-apple-steve-jobs-management-decoder-podcast-2024",
              "side": "for"
            }
          ],
          "updated": "2026-12-30T11:37:48+00:00"
        }
      ]
    }
  }
}
```

</details>


<details><summary>Response · 161 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "get_debate",
  "content": {
    "debate_id": "D-1"
  }
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "management professor founder mode management scholar founder involvement scaling companies Paul Graham"
  }
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "management scholar founder-led companies delegation founder involvement research management professor"
  }
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "management professor Brian Chesky founder mode critique management research"
  }
}
```

</details>

- `get_debate` (MCP server) {"debate_id":"D-1"}
  → ok: {"question":"Should company founders stay deeply involved as their companies grow?","page_title":"Founder Mode","page_url":"https://paulgraham.com/foundermode.html","page_side":"for","page_position":"Graham argues founders should stay hands-on because standard delegation can damage growing companies…
- `web_search` (MCP server) {"query":"management professor founder mode management scholar founder involvement scaling companies Paul Graham"}
  → ok: {"query":"management professor founder mode management scholar founder involvement scaling companies Paul Graham","results":[{"title":"How to let go of founder mode – and move to manager mode | Vlerick Business School","url":"https://www.vlerick.com/en/insights/what-is-the-difference-between-founder…
- `web_search` (MCP server) {"query":"management scholar founder-led companies delegation founder involvement research management professor"}
  → ok: {"query":"management scholar founder-led companies delegation founder involvement research management professor","results":[{"title":"How much do top management teams matter in founder‐led firms? - Hendricks - 2019 - Strategic Management Journal - Wiley Online Library","url":"https://sms.onlinelibra…
- `web_search` (MCP server) {"query":"management professor Brian Chesky founder mode critique management research"}
  → ok: {"query":"management professor Brian Chesky founder mode critique management research","results":[{"title":"Business Case Studies & Business Publications - Darden Business Publishing","url":"https://store.darden.virginia.edu/founder-mode-versus-manager-mode-the-airbnb-growth-challenge","published":"…

**Step 3 · model** (3.0 s)

<details><summary>Request: 12 tools + 4 message(s) · continues from resp_0b754bf… · 8807 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "question": "Should company founders stay deeply involved as their companies grow?",
      "page_title": "Founder Mode",
      "page_url": "https://paulgraham.com/foundermode.html",
      "page_side": "for",
      "page_position": "Graham argues founders should stay hands-on because standard delegation can damage growing companies.",
      "arguments": [
        {
          "number": 1,
          "text": "Manager-style leadership treats teams as black boxes and keeps the CEO out of their details."
        },
        {
          "number": 2,
          "text": "Founders should break the direct-report-only rule and engage with important people and work across the company."
        },
        {
          "number": 3,
          "text": "Founder mode is more complex than manager mode, but Graham says it works better."
        }
      ],
      "sources": [
        {
          "name": "Camille Fournier",
          "title": "Founders Create Managers",
          "url": "https://skamille.medium.com/founders-create-managers-aba3c88981ba",
          "side": "against",
          "position": "Fournier warns that founders who micromanage can develop blind spots and be manipulated by executives.",
          "replies": [
            {
              "argument": 2,
              "stance": "disagrees",
              "reason": "Being involved in every detail can create information bubbles and make founders easier to manipulat…
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "management professor founder mode management scholar founder involvement scaling companies Paul Graham",
      "results": [
        {
          "title": "How to let go of founder mode – and move to manager mode | Vlerick Business School",
          "url": "https://www.vlerick.com/en/insights/what-is-the-difference-between-founder-mode-and-manager-mode/",
          "published": "2024-11-19",
          "extract": "How to let go of founder mode – and move to manager mode | Vlerick Business School # What is the difference between founder mode and manager mode? ## Why founder mode is not the holy grail for entrepreneurs growing their business ### By Yannick Dillen Professor of Management Practice 19 November 2024 A recent article by Paul Graham – entrepreneur, investor and founder of Y Combinator – sparked an important entrepreneurship discussion by highlighting the distinction between “founder mode” and “manager mode.” In the initial stages of a business, “founder mode” is characterised by creativity, rapid decision-making, and innovation. The founder focuses on product development, team building, and overcoming early challenges. As the business grows, “manager mode” becomes essential – and this requires structure, planning, and operational discipline. Professor of Entrepreneurship Yannick Dil"
        },
        {
          "title": "Management Professor Weighs In on Paul Graham’s ‘Founder Mode’ |…
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "management scholar founder-led companies delegation founder involvement research management professor",
      "results": [
        {
          "title": "How much do top management teams matter in founder‐led firms? - Hendricks - 2019 - Strategic Management Journal - Wiley Online Library",
          "url": "https://sms.onlinelibrary.wiley.com/doi/10.1002/smj.3006",
          "published": "2019-01-29",
          "extract": "How much do top management teams matter in founder‐led firms? - Hendricks - 2019 - Strategic Management Journal - Wiley Online Library # How much do top management teams matter in founder-led firms? Bradley Hendricks, Corresponding Author Bradley Hendricks - bradley_hendricks@kenan-flagler.unc.edu University of North Carolina at Chapel Hill, Kenan-Flagler Business School, Chapel Hill, North Carolina Correspondence Bradley Hendricks, Kenan-Flagler Business School, University of North Carolina at Chapel Hill, Chapel Hill, NC 27599. Email: bradley_hendricks@kenan-flagler.unc.edu Travis Howell, Travis Howell University of North Carolina at Chapel Hill, Kenan-Flagler Business School, Chapel Hill, North Carolina Christopher Bingham, Christopher Bingham University of North Carolina at Chapel Hill, Kenan-Flagler Business School, Chapel Hill, North Carolina Bradley Hendricks,"
        },
        {
          "title": "Evolution of the Founder: Shifts in Delegation",
          "url": "ht…
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "management professor Brian Chesky founder mode critique management research",
      "results": [
        {
          "title": "Business Case Studies & Business Publications - Darden Business Publishing",
          "url": "https://store.darden.virginia.edu/founder-mode-versus-manager-mode-the-airbnb-growth-challenge",
          "published": "2025-04-25",
          "extract": "Business Case Studies & Business Publications - Darden Business Publishing Founder Mode Versus Manager Mode: The Ai... Martin, Sean;Kalog... Case ### Founder Mode Versus Manager Mode: The Airbnb Growth Challenge Martin, Sean; Kalogeropoulos, Demitri ENT-0241 | Published April 25, 2025 | 8 pages Case Collection: Darden School of Business In September 2024, Airbnb, Inc. (Airbnb), CEO Brian Chesky unintentionally ignited a fierce debate in management circles when he explained how he had shifted his leadership approach to what he called “founder mode.” In contrast to the more traditional “manager mode,” this method required a founder’s deeper involvement in the business, eschewing the delegation that had been commonly recommended to leaders of large, growing companies. This case explores the controversy Chesky sparked, along with the potential benefits and weaknesses of adop"
        },
        {
          "title": "Do Founder CEOs Tune Out Their Teams?",
          "url": "https://sloanreview.mit.edu/article/do-founder-ceos-tun…
```

</details>


<details><summary>Response · 183 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "read_url",
  "content": {
    "url": "https://www.vlerick.com/en/insights/what-is-the-difference-between-founder-mode-and-manager-mode/"
  }
}
{
  "type": "call",
  "name": "read_url",
  "content": {
    "url": "http://michael-roberto.blogspot.com/2024/09/founder-mode-should-entrepreneurs.html"
  }
}
```

</details>

- `read_url` (MCP server) {"url":"https://www.vlerick.com/en/insights/what-is-the-difference-between-founder-mode-and-manager-mode/"}
  → ok: {"title":"How to let go of founder mode – and move to manager mode | Vlerick Business School","url":"https://www.vlerick.com/en/insights/what-is-the-difference-between-founder-mode-and-manager-mode/","text":"How to let go of founder mode – and move to manager mode | Vlerick Business School\n\n# What…
- `read_url` (MCP server) {"url":"http://michael-roberto.blogspot.com/2024/09/founder-mode-should-entrepreneurs.html"}
  → ok: {"title":"Professor Michael Roberto's Blog: Founder Mode:  Should Entrepreneurs Reject the Conventional Wisdom about How to Manage Their Companies?","url":"http://michael-roberto.blogspot.com/2024/09/founder-mode-should-entrepreneurs.html","text":"Professor Michael Roberto's Blog: Founder Mode: Shou…

**Step 4 · model** (4.4 s)

<details><summary>Request: 12 tools + 2 message(s) · continues from resp_0b754bf… · 10574 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "title": "How to let go of founder mode – and move to manager mode | Vlerick Business School",
      "url": "https://www.vlerick.com/en/insights/what-is-the-difference-between-founder-mode-and-manager-mode/",
      "text": "How to let go of founder mode – and move to manager mode | Vlerick Business School\n\n# What is the difference between founder mode and manager mode?\n\n## Why founder mode is not the holy grail for entrepreneurs growing their business\n\n### By Yannick Dillen\n\nProfessor of Management Practice\n\n19 November 2024\n\nA recent article by Paul Graham – entrepreneur, investor and founder of Y Combinator – sparked an important entrepreneurship discussion by highlighting the distinction between “founder mode” and “manager mode.” In the initial stages of a business, “founder mode” is characterised by creativity, rapid decision-making, and innovation. The founder focuses on product development, team building, and overcoming early challenges. As the business grows, “manager mode” becomes essential – and this requires structure, planning, and operational discipline. Professor of Entrepreneurship Yannick Dillen says founders who excel at breaking conventions and taking risks often struggle with the day-to-day management that a scaling business demands. This necessitates a shift from hands-on involvement to more structured leadership.\n\nWhy is it challenging for founders to transition to “mana…
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "title": "Professor Michael Roberto's Blog: Founder Mode:  Should Entrepreneurs Reject the Conventional Wisdom about How to Manage Their Companies?",
      "url": "http://michael-roberto.blogspot.com/2024/09/founder-mode-should-entrepreneurs.html",
      "text": "Professor Michael Roberto's Blog: Founder Mode: Should Entrepreneurs Reject the Conventional Wisdom about How to Manage Their Companies?\n\n## Monday, September 09, 2024\n\n### Founder Mode: Should Entrepreneurs Reject the Conventional Wisdom about How to Manage Their Companies? \n\n| Source: Y Combinator |\n| --- |\n\nY Combinator co-founder Paul Graham sparked a vibrant and wide-ranging discussion after posting a short essay titled, \"Founder Mode,\" on his website. He drafted his blog post as a reaction to a recent talk given by Airbnb founder Brian Chesky. Graham and Chesky propose that entrepreneurs ought to reject the conventional wisdom about how to scale a business. Graham writes:\n\nThe theme of Brian's talk was that the conventional wisdom about how to run larger companies is mistaken. As Airbnb grew, well-meaning people advised him that he had to run the company in a certain way for it to scale. Their advice could be optimistically summarized as \"hire good people and give them room to do their jobs.\" He followed this advice and the results were disastrous. So he had to figure out a better way on his own, which he did partly by study…
```

</details>


<details><summary>Response · 452 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "update_debate",
  "content": {
    "debate_id": "D-1",
    "add_sources": [
      {
        "name": "Michael Roberto",
        "title": "Founder Mode: Should Entrepreneurs Reject the Conventional Wisdom about How to Manage Their Companies?",
        "url": "http://michael-roberto.blogspot.com/2024/09/founder-mode-should-entrepreneurs.html",
        "side": "mixed",
        "position": "Roberto says hands-on leadership can help, but founders need clear judgment about when to step in and when to delegate.",
        "replies": [
          {
            "argument": 2,
            "stance": "partly",
            "reason": "He supports selective deep dives but cautions that founders must know when intervention is appropriate.",
            "quote": "The key issue is WHEN one should delegate and when it is appropriate and effective to take a deep dive on critical issues."
          },
          {
            "argument": 3,
            "stance": "disagrees",
            "reason": "He warns that promoting founder mode without guidance can encourage meddling, hurt trust, and burn out employees.",
            "quote": "Advising entrepreneurs to embrace \"founder mode\" might do more harm than good unless we help them understand how and when to engage in those deep dives."
          }
        ]
      }
    ],
    "common_ground": "Growing companies need founders to stay connected to important work, while also trusting capable leaders with real responsibilit…
```

</details>

- **Waits for approval:** `update_debate`
- `update_debate` (MCP server, approved by the user) {"debate_id":"D-1","add_sources":[{"name":"Michael Roberto","title":"Founder Mode: Should Entrepreneurs Reject the Conventional Wisdom about How to Manage Their Companies?","url":"http://michael-rober…
  → ok: {"updated":{"id":"D-1","question":"Should company founders stay deeply involved as their companies grow?","page_title":"Founder Mode","page_url":"https://paulgraham.com/foundermode.html","page_side":"for","sources":[{"title":"Founders Create Managers","url":"https://skamille.medium.com/founders-crea…

**Step 5 · model** (2.4 s)

<details><summary>Request: 12 tools + 1 message(s) · continues from resp_0b754bf… · 11313 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "updated": {
        "id": "D-1",
        "question": "Should company founders stay deeply involved as their companies grow?",
        "page_title": "Founder Mode",
        "page_url": "https://paulgraham.com/foundermode.html",
        "page_side": "for",
        "sources": [
          {
            "title": "Founders Create Managers",
            "url": "https://skamille.medium.com/founders-create-managers-aba3c88981ba",
            "side": "against"
          },
          {
            "title": "Letting Go to Grow—Empirical Findings on a Hearsay",
            "url": "https://doi.org/10.1111/j.1540-627x.2010.00308.x",
            "side": "against"
          },
          {
            "title": "Airbnb CEO Brian Chesky on the gospel of Steve Jobs and what founder mode really means",
            "url": "https://www.theverge.com/24279570/airbnb-ceo-brian-chesky-founder-mode-apple-steve-jobs-management-decoder-podcast-2024",
            "side": "for"
          },
          {
            "title": "Founder Mode: Should Entrepreneurs Reject the Conventional Wisdom about How to Manage Their Companies?",
            "url": "http://michael-roberto.blogspot.com/2024/09/founder-mode-should-entrepreneurs.html",
            "side": "mixed"
          }
        ],
        "updated": "2026-12-30T11:38:12+00:00"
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

<details><summary>Request: 12 tools + 1 message(s) · continues from resp_0b754bf… · 11368 tokens read</summary>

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


<details><summary>Response · 219 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "give_answer",
  "content": {
    "title": "Added a management professor",
    "sections": [
      {
        "heading": "Debate updated",
        "body": "I added Michael Roberto, a management professor, as a mixed perspective. He says the key question is when founders should step in versus delegate, and warns that hands-on leadership without clear limits can become meddling. The updated debate is now displayed."
      }
    ],
    "sources": [
      {
        "title": "Founder Mode: Should Entrepreneurs Reject the Conventional Wisdom about How to Manage Their Companies?",
        "url": "http://michael-roberto.blogspot.com/2024/09/founder-mode-should-entrepreneurs.html"
      }
    ],
    "from_page": false,
    "follow_ups": [
      "What are Roberto’s main cautions about founder mode?",
      "How does this source compare with the research study already in the debate?",
      "Can you show me the debate’s points of agreement?"
    ]
  }
}
```

</details>

- `give_answer` (extension) {"title":"Added a management professor","sections":[{"heading":"Debate updated","body":"I added Michael Roberto, a management professor, as a mixed perspective. He says the key question is when founde…
  → ok: {"shown_to_user":true}

## Answer

### Added a management professor

**Debate updated**

I added Michael Roberto, a management professor, as a mixed perspective. He says the key question is when founders should step in versus delegate, and warns that hands-on leadership without clear limits can become meddling. The updated debate is now displayed.

Sources:
- [Founder Mode: Should Entrepreneurs Reject the Conventional Wisdom about How to Manage Their Companies?](http://michael-roberto.blogspot.com/2024/09/founder-mode-should-entrepreneurs.html)

Follow-ups:
- What are Roberto’s main cautions about founder mode?
- How does this source compare with the research study already in the debate?
- Can you show me the debate’s points of agreement?

