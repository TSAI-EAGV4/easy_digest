# claude-haiku-5-5 · paulgraham.com

- Page: https://paulgraham.com/foundermode.html
- Selected text: (none)
- Question: Add one more source to this debate, from someone who studies management.
- Time: 18.0 s · model cost: $0.0033
- Tools used: list_debates, get_debate, web_search, read_url, update_debate, give_answer

## Reasoning chain

The first request carries the system prompt, the tools and the question. Later ones send only what is new: the provider
keeps the conversation (OpenAI `previous_response_id`, Anthropic message threads) and the model reads all of it.
The `.json` file next to this one has every request and response in full (`steps[].exchange`).

**Step 1 · model** (1.8 s)

<details><summary>Request: system prompt + 12 tools + 1 message(s) · 6238 tokens read</summary>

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


<details><summary>Response · 133 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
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

- `list_debates` (MCP server) {"page_url":"https://paulgraham.com/foundermode.html"}
  → ok: {"total":1,"debates":[{"id":"D-1","question":"Should founders stay hands-on (founder mode) instead of delegating as their companies scale?","page_title":"Founder Mode","page_url":"https://paulgraham.com/foundermode.html","page_side":"for","sources":[{"title":"The Founder Mode Tradeoff - by Kent Beck…

**Step 2 · model** (1.0 s)

<details><summary>Request: 1 message(s) · continues from msg_011CiXoN… · 6739 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "total": 1,
      "debates": [
        {
          "id": "D-1",
          "question": "Should founders stay hands-on (founder mode) instead of delegating as their companies scale?",
          "page_title": "Founder Mode",
          "page_url": "https://paulgraham.com/foundermode.html",
          "page_side": "for",
          "sources": [
            {
              "title": "The Founder Mode Tradeoff - by Kent Beck",
              "url": "https://newsletter.kentbeck.com/p/the-founder-mode-tradeoff",
              "side": "mixed"
            },
            {
              "title": "Why Founder Mode Is Bad Management Advice - by Ben Saltiel",
              "url": "https://www.serviceableinsights.com/p/founder-mode-is-stupid",
              "side": "against"
            },
            {
              "title": "Are Founder CEOs Good Managers? (Bennett, Lawrence & Sadun, NBER)",
              "url": "https://www.nber.org/system/files/chapters/c13499/revisions/c13499.rev2.pdf",
              "side": "against"
            }
          ],
          "updated": "2026-12-30T11:04:35+00:00"
        }
      ]
    }
  }
}
```

</details>


<details><summary>Response · 53 tokens out</summary>

```json
{
  "type": "call",
  "name": "get_debate",
  "content": {
    "debate_id": "D-1"
  }
}
```

</details>

- `get_debate` (MCP server) {"debate_id":"D-1"}
  → ok: {"question":"Should founders stay hands-on (founder mode) instead of delegating as their companies scale?","page_title":"Founder Mode","page_url":"https://paulgraham.com/foundermode.html","page_side":"for","page_position":"Paul Graham argues that scaling startups should not switch to conventional \"…

**Step 3 · model** (2.0 s)

<details><summary>Request: 1 message(s) · continues from msg_011CiXoN… · 8548 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "question": "Should founders stay hands-on (founder mode) instead of delegating as their companies scale?",
      "page_title": "Founder Mode",
      "page_url": "https://paulgraham.com/foundermode.html",
      "page_side": "for",
      "page_position": "Paul Graham argues that scaling startups should not switch to conventional \"manager mode.\" Founders have abilities managers lack, and the standard advice to hire good people and give them room to do their jobs has damaged founders' companies.",
      "arguments": [
        {
          "number": 1,
          "text": "The standard advice to hire good people and give them room to do their jobs fails as companies grow, so founders should stay involved in the details."
        },
        {
          "number": 2,
          "text": "Founders can do things professional managers cannot, such as skip-level engagement, and doing so is right for them."
        },
        {
          "number": 3,
          "text": "Founders are being misled by VCs who were never founders and by C-level executives, so their own judgment should win over conventional advice."
        },
        {
          "number": 4,
          "text": "Founder mode is not yet defined or studied, and the essay offers examples rather than evidence."
        }
      ],
      "sources": [
        {
          "title": "The Founder Mode Tradeoff - by Kent Beck",
          "url": "https://newsletter.kentbe…
```

</details>


<details><summary>Response · 270 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "founder mode management professor essay delegation founder CEO scaling",
    "num_results": 5
  }
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "Noam Wasserman founder CEO delegation research startups",
    "num_results": 4
  }
}
```

</details>

- `web_search` (MCP server) {"query":"founder mode management professor essay delegation founder CEO scaling","num_results":5}
  → ok: {"query":"founder mode management professor essay delegation founder CEO scaling","results":[{"title":"Founder Mode","url":"https://paulgraham.com/foundermode.html","published":null,"extract":"Founder Mode | September 2024 At a YC event last week Brian Chesky gave a talk that everyone who was there …
- `web_search` (MCP server) {"query":"Noam Wasserman founder CEO delegation research startups","num_results":4}
  → ok: {"query":"Noam Wasserman founder CEO delegation research startups","results":[{"title":"The throne vs. the kingdom: Founder control and value creation in startups - Wasserman - 2017 - Strategic Management Journal - Wiley Online Library","url":"https://sms.onlinelibrary.wiley.com/doi/10.1002/smj.2478…

**Step 4 · model** (1.8 s)

<details><summary>Request: 1 message(s) · continues from msg_011CiXoN… · 12638 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "founder mode management professor essay delegation founder CEO scaling",
      "results": [
        {
          "title": "Founder Mode",
          "url": "https://paulgraham.com/foundermode.html",
          "published": null,
          "extract": "Founder Mode | September 2024 At a YC event last week Brian Chesky gave a talk that everyone who was there will remember. Most founders I talked to afterward said it was the best they'd ever heard. Ron Conway, for the first time in his life, forgot to take notes. I'm not going to try to reproduce it here. Instead I want to talk about a question it raised. The theme of Brian's talk was that the conventional wisdom about how to run larger companies is mistaken. As Airbnb grew, well-meaning people advised him that he had to run the company in a certain way for it to scale. Their advice could be optimistically summarized as \"hire good people and give them room to do their jobs.\" He followed this advice and the results were disastrous. So he had to figure out a better way on his own, which he did partly by studying how Steve Jobs ran Apple. So far it seems to be working. Airbnb's free cash f"
        },
        {
          "title": "How to let go of founder mode – and move to manager mode | Vlerick Business School",
          "url": "https://www.vlerick.com/en/insights/what-is-the-difference-between-founder-mode-and-manager-mode/",
          "published":…
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "Noam Wasserman founder CEO delegation research startups",
      "results": [
        {
          "title": "The throne vs. the kingdom: Founder control and value creation in startups - Wasserman - 2017 - Strategic Management Journal - Wiley Online Library",
          "url": "https://sms.onlinelibrary.wiley.com/doi/10.1002/smj.2478",
          "published": "2015-11-13",
          "extract": "The throne vs. the kingdom: Founder control and value creation in startups - Wasserman - 2017 - Strategic Management Journal - Wiley Online Library Volume 38, Issue 2 pp. 255-277 # The throne vs. the kingdom: Founder control and value creation in startups Noam Wasserman, Corresponding Author Noam Wasserman - nwasserman@mba1999.hbs.edu Harvard Business School, Boston, MA, U.S.A. University of Southern California, Los Angeles, California, U.S.A. Correspondence to: Noam Wasserman, 150 Eliot Street, Chestnut Hill, MA. E-mail: nwasserman@mba1999.hbs.edu Search for more papers by this author Noam Wasserman, Corresponding Author Noam Wasserman - nwasserman@mba1999.hbs.edu Harvard Business School, Boston, MA, U.S.A. University of Southern California, Los Angeles, California, U.S.A. Correspondence to: Noam Wasserman, 150 Eliot Street, Chestnut Hill, MA. E-mail: nwasserman@mba199"
        },
        {
          "title": "The Founder’s Dilemma",
          "url": "https://hbr.org/2008/02/the-founders-dilemma",
          …
```

</details>


<details><summary>Response · 279 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "read_url",
  "content": {
    "url": "http://michael-roberto.blogspot.com/2024/09/founder-mode-should-entrepreneurs.html"
  }
}
{
  "type": "call",
  "name": "read_url",
  "content": {
    "url": "https://www.vlerick.com/en/insights/what-is-the-difference-between-founder-mode-and-manager-mode/"
  }
}
```

</details>

- `read_url` (MCP server) {"url":"http://michael-roberto.blogspot.com/2024/09/founder-mode-should-entrepreneurs.html"}
  → ok: {"title":"Professor Michael Roberto's Blog: Founder Mode:  Should Entrepreneurs Reject the Conventional Wisdom about How to Manage Their Companies?","url":"http://michael-roberto.blogspot.com/2024/09/founder-mode-should-entrepreneurs.html","text":"Professor Michael Roberto's Blog: Founder Mode: Shou…
- `read_url` (MCP server) {"url":"https://www.vlerick.com/en/insights/what-is-the-difference-between-founder-mode-and-manager-mode/"}
  → ok: {"title":"How to let go of founder mode – and move to manager mode | Vlerick Business School","url":"https://www.vlerick.com/en/insights/what-is-the-difference-between-founder-mode-and-manager-mode/","text":"How to let go of founder mode – and move to manager mode | Vlerick Business School\n\n# What…

**Step 5 · model** (5.4 s)

<details><summary>Request: 1 message(s) · continues from msg_011CiXoP… · 15561 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "title": "Professor Michael Roberto's Blog: Founder Mode:  Should Entrepreneurs Reject the Conventional Wisdom about How to Manage Their Companies?",
      "url": "http://michael-roberto.blogspot.com/2024/09/founder-mode-should-entrepreneurs.html",
      "text": "Professor Michael Roberto's Blog: Founder Mode: Should Entrepreneurs Reject the Conventional Wisdom about How to Manage Their Companies?\n\n## Monday, September 09, 2024\n\n### Founder Mode: Should Entrepreneurs Reject the Conventional Wisdom about How to Manage Their Companies? \n\n| Source: Y Combinator |\n| --- |\n\nY Combinator co-founder Paul Graham sparked a vibrant and wide-ranging discussion after posting a short essay titled, \"Founder Mode,\" on his website. He drafted his blog post as a reaction to a recent talk given by Airbnb founder Brian Chesky. Graham and Chesky propose that entrepreneurs ought to reject the conventional wisdom about how to scale a business. Graham writes:\n\nThe theme of Brian's talk was that the conventional wisdom about how to run larger companies is mistaken. As Airbnb grew, well-meaning people advised him that he had to run the company in a certain way for it to scale. Their advice could be optimistically summarized as \"hire good people and give them room to do their jobs.\" He followed this advice and the results were disastrous. So he had to figure out a better way on his own, which he did partly by study…
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "title": "How to let go of founder mode – and move to manager mode | Vlerick Business School",
      "url": "https://www.vlerick.com/en/insights/what-is-the-difference-between-founder-mode-and-manager-mode/",
      "text": "How to let go of founder mode – and move to manager mode | Vlerick Business School\n\n# What is the difference between founder mode and manager mode?\n\n## Why founder mode is not the holy grail for entrepreneurs growing their business\n\n### By Yannick Dillen\n\nProfessor of Management Practice\n\n19 November 2024\n\nA recent article by Paul Graham – entrepreneur, investor and founder of Y Combinator – sparked an important entrepreneurship discussion by highlighting the distinction between “founder mode” and “manager mode.” In the initial stages of a business, “founder mode” is characterised by creativity, rapid decision-making, and innovation. The founder focuses on product development, team building, and overcoming early challenges. As the business grows, “manager mode” becomes essential – and this requires structure, planning, and operational discipline. Professor of Entrepreneurship Yannick Dillen says founders who excel at breaking conventions and taking risks often struggle with the day-to-day management that a scaling business demands. This necessitates a shift from hands-on involvement to more structured leadership.\n\nWhy is it challenging for founders to transition to “mana…
```

</details>


<details><summary>Response · 1239 tokens out</summary>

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
        "title": "Professor Michael Roberto's Blog: Founder Mode: Should Entrepreneurs Reject the Conventional Wisdom about How to Manage Their Companies?",
        "url": "http://michael-roberto.blogspot.com/2024/09/founder-mode-should-entrepreneurs.html",
        "side": "mixed",
        "position": "Management professor Michael Roberto says the real question is when founders should delegate and when to take a deep dive, not whether to delegate more or less. He warns that founder-mode advice could do more harm than good without guidance on how and when to intervene.",
        "replies": [
          {
            "argument": 1,
            "stance": "partly",
            "reason": "Roberto accepts that founders may need to dive deeper than consultants recommend, but he says the key issue is timing, not whether to delegate.",
            "quote": "The key issue is WHEN one should delegate and when it is appropriate and effective to take a deep dive on critical issues."
          },
          {
            "argument": 4,
            "stance": "agrees",
            "reason": "Roberto says the term is unclear and asks what founder mode actually means.",
            "quote": "\"Founder mode\" sounds interesting, but what exactly does that mean?"
          }
        ]
      }
    ]
  }
}
```

</details>

- **Waits for approval:** `update_debate`
- `update_debate` (MCP server, approved by the user) {"debate_id":"D-1","add_sources":[{"title":"Professor Michael Roberto's Blog: Founder Mode: Should Entrepreneurs Reject the Conventional Wisdom about How to Manage Their Companies?","url":"http://mich…
  → ok: {"updated":{"id":"D-1","question":"Should founders stay hands-on (founder mode) instead of delegating as their companies scale?","page_title":"Founder Mode","page_url":"https://paulgraham.com/foundermode.html","page_side":"for","sources":[{"title":"The Founder Mode Tradeoff - by Kent Beck","url":"ht…

**Step 6 · model** (3.8 s)

<details><summary>Request: 1 message(s) · continues from msg_011CiXoP… · 17285 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "updated": {
        "id": "D-1",
        "question": "Should founders stay hands-on (founder mode) instead of delegating as their companies scale?",
        "page_title": "Founder Mode",
        "page_url": "https://paulgraham.com/foundermode.html",
        "page_side": "for",
        "sources": [
          {
            "title": "The Founder Mode Tradeoff - by Kent Beck",
            "url": "https://newsletter.kentbeck.com/p/the-founder-mode-tradeoff",
            "side": "mixed"
          },
          {
            "title": "Why Founder Mode Is Bad Management Advice - by Ben Saltiel",
            "url": "https://www.serviceableinsights.com/p/founder-mode-is-stupid",
            "side": "against"
          },
          {
            "title": "Are Founder CEOs Good Managers? (Bennett, Lawrence & Sadun, NBER)",
            "url": "https://www.nber.org/system/files/chapters/c13499/revisions/c13499.rev2.pdf",
            "side": "against"
          },
          {
            "title": "Professor Michael Roberto's Blog: Founder Mode: Should Entrepreneurs Reject the Conventional Wisdom about How to Manage Their Companies?",
            "url": "http://michael-roberto.blogspot.com/2024/09/founder-mode-should-entrepreneurs.html",
            "side": "mixed"
          }
        ],
        "updated": "2026-12-30T11:04:58+00:00"
      }
    }
  }
}
```

</details>


<details><summary>Response · 705 tokens out</summary>

```json
{
  "type": "call",
  "name": "give_answer",
  "content": {
    "title": "Added a management professor to the Founder Mode debate",
    "sections": [
      {
        "heading": "What I added",
        "body": "I added Professor Michael Roberto's blog post on founder mode to debate D-1. The debate now has four sources. The update is saved.\n- **Side:** mixed. Roberto doesn't take a clear side on whether founders should delegate less.\n- **Main point:** the real question is *when* to delegate and when to take a deep dive, not whether to delegate more or less."
      },
      {
        "heading": "Where he agrees and differs",
        "body": "- He partly agrees with Graham's first argument. He says founders may need to dive deeper than consultants suggest, but the key issue is timing.\n- He agrees with the debate's point that \"founder mode\" is undefined. He asks, \"what exactly does that mean?\"\n- He warns that founder-mode advice could do more harm than good unless it explains how and when to step in. He notes that some entrepreneurs meddle too much, alienate people, and burn out their teams."
      },
      {
        "heading": "What the page leaves out",
        "body": "The debate's existing sources already cover the data side (the NBER study) and the critique of the essay's view of investors. Roberto's post adds a practical question the essay doesn't address: how a founder decides when to intervene."
      }
    ],
    "sources": [
      {
        "title": "Professor Mi…
```

</details>

- `give_answer` (extension) {"title":"Added a management professor to the Founder Mode debate","sections":[{"heading":"What I added","body":"I added Professor Michael Roberto's blog post on founder mode to debate D-1. The debate…
  → ok: {"shown_to_user":true}

## Answer

### Added a management professor to the Founder Mode debate

**What I added**

I added Professor Michael Roberto's blog post on founder mode to debate D-1. The debate now has four sources. The update is saved.
- **Side:** mixed. Roberto doesn't take a clear side on whether founders should delegate less.
- **Main point:** the real question is *when* to delegate and when to take a deep dive, not whether to delegate more or less.

**Where he agrees and differs**

- He partly agrees with Graham's first argument. He says founders may need to dive deeper than consultants suggest, but the key issue is timing.
- He agrees with the debate's point that "founder mode" is undefined. He asks, "what exactly does that mean?"
- He warns that founder-mode advice could do more harm than good unless it explains how and when to step in. He notes that some entrepreneurs meddle too much, alienate people, and burn out their teams.

**What the page leaves out**

The debate's existing sources already cover the data side (the NBER study) and the critique of the essay's view of investors. Roberto's post adds a practical question the essay doesn't address: how a founder decides when to intervene.

Sources:
- [Professor Michael Roberto's Blog: Founder Mode](http://michael-roberto.blogspot.com/2024/09/founder-mode-should-entrepreneurs.html)

Follow-ups:
- What does the NBER study actually measure about founder-led firms?
- How does Kent Beck's view differ from Michael Roberto's on when to intervene?
- What are the main criticisms of Ben Saltiel's argument against founder mode?

