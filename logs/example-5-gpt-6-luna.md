# gpt-6-luna · paulgraham.com

- Page: https://paulgraham.com/foundermode.html
- Selected text: (none)
- Question: Find 3 other sources on this topic, including ones that disagree with this page. Save the debate to my library and show it to me.
- Time: 31.2 s · model cost: $0.0031
- Tools used: read_page, list_debates, web_search, read_url, save_debate, show_debate, give_answer

## Reasoning chain

The first request carries the system prompt, the tools and the question. Later ones send only what is new: the provider
keeps the conversation (OpenAI `previous_response_id`, Anthropic message threads) and the model reads all of it.
The `.json` file next to this one has every request and response in full (`steps[].exchange`).

**Step 1 · model** (1.8 s)

<details><summary>Request: system prompt + 12 tools + 1 message(s) · 3225 tokens read</summary>

```json
{
  "type": "user",
  "content": {
    "question": "Find 3 other sources on this topic, including ones that disagree with this page. Save the debate to my library and show it to me.",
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


<details><summary>Response · 80 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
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
  → ok: {"total":0,"debates":[]}

**Step 2 · model** (3.4 s)

<details><summary>Request: 12 tools + 2 message(s) · continues from resp_0f58090… · 4574 tokens read</summary>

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


<details><summary>Response · 169 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "critique Paul Graham Founder Mode article CEO micromanagement delegation founder mode disagreement"
  }
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "research founder CEO company performance professional CEO organizational scaling study founder leadership"
  }
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "Harvard Business Review CEO delegation micromanagement scaling company founder mode criticism"
  }
}
```

</details>

- `web_search` (MCP server) {"query":"critique Paul Graham Founder Mode article CEO micromanagement delegation founder mode disagreement"}
  → ok: {"query":"critique Paul Graham Founder Mode article CEO micromanagement delegation founder mode disagreement","results":[{"title":"The Founder Mode Tradeoff - by Kent Beck","url":"https://newsletter.kentbeck.com/p/the-founder-mode-tradeoff","published":"2024-09-05","extract":"The Founder Mode Tradeo…
- `web_search` (MCP server) {"query":"research founder CEO company performance professional CEO organizational scaling study founder leadership"}
  → ok: {"query":"research founder CEO company performance professional CEO organizational scaling study founder leadership","results":[{"title":"Professionalizing entrepreneurial firms: Managing the challenges and outcomes of founder‐CEO succession","url":"https://doi.org/10.1002/sej.1329","published":"201…
- `web_search` (MCP server) {"query":"Harvard Business Review CEO delegation micromanagement scaling company founder mode criticism"}
  → ok: {"query":"Harvard Business Review CEO delegation micromanagement scaling company founder mode criticism","results":[{"title":"Are You the Bottleneck in Your Organization?","url":"https://hbr.org/2009/12/are-you-the-bottleneck-in-your","published":"2009-12-08","extract":"Are You the Bottleneck in You…

**Step 3 · model** (4.4 s)

<details><summary>Request: 12 tools + 3 message(s) · continues from resp_0f58090… · 7796 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "critique Paul Graham Founder Mode article CEO micromanagement delegation founder mode disagreement",
      "results": [
        {
          "title": "The Founder Mode Tradeoff - by Kent Beck",
          "url": "https://newsletter.kentbeck.com/p/the-founder-mode-tradeoff",
          "published": "2024-09-05",
          "extract": "The Founder Mode Tradeoff - by Kent Beck # The Founder Mode Tradeoff Kent Beck Sep 05, 2024 Okay, everybody is weighing in but I have a thing to say I haven’t seen elsewhere so I’ll just say it. To recap, Paul Graham says that the orthodoxy for CEOs of “hire good people & let them do their jobs” is wrong. Founder Mode is the alternative—stay involved in all the details of the business. Micro-manage. Wander around. Talk to everybody. Circumvent all the channels. Correct the details. First, I think Paul is essentially right but that the way he expresses his idea is shallow, ineffective, & prone to cause unneeded suffering. (Before I go further, I’ll point out that my experience is as one of the led, not one of the leaders. The times I’ve been the leader—patterns, JUnit, TDD, XP—my constraints & incentives were very different from those of commercial CEOs. Apply grains of salt.) Purp"
        },
        {
          "title": "Apple with worms: why “founder mode” is a rebranding for micromanaging, top-down leaders",
          "url": "https://www.paolo.pm/post/apple-with-wor…
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "research founder CEO company performance professional CEO organizational scaling study founder leadership",
      "results": [
        {
          "title": "Professionalizing entrepreneurial firms: Managing the challenges and outcomes of founder‐CEO succession",
          "url": "https://doi.org/10.1002/sej.1329",
          "published": "2019-08-06",
          "extract": "# Professionalizing entrepreneurial firms: Managing the challenges and outcomes of founder‐CEO succession Strategic Entrepreneurship Journal. Published: 2019-08-06. 68 citations. ## Identifiers - DOI: https://doi.org/10.1002/sej.1329 ## Abstract Research summary The transition from a founder‐led start‐up to a professionally managed firm entails significant change in the firm's organizational design. This transition can constitute a critical juncture for the entrepreneurial firm, and there is a risk of losing key talent. We posit that limiting the disruptive effect of changing organizational structures requires organizational members to not only adopt new roles but also embrace new behavioral norms regarding how the firm operates. We use an inductive multicase study paired with exogenous data on company morale to explore outcome variation in such transitional processes and elicit man"
        },
        {
          "title": "New Firm Performance and the Replacement of Founder‐ CEOs",
          "url": "https://doi.org/10.1002/se…
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "Harvard Business Review CEO delegation micromanagement scaling company founder mode criticism",
      "results": [
        {
          "title": "Are You the Bottleneck in Your Organization?",
          "url": "https://hbr.org/2009/12/are-you-the-bottleneck-in-your",
          "published": "2009-12-08",
          "extract": "Are You the Bottleneck in Your Organization? # Are You the Bottleneck in Your Organization? by Brett Martin and Thanos Papadimitriou December 8, 2009 You may be the reason your company isn’t growing. You are micromanaging — and it’s stifling the organization you are trying to build. Brett Martin and Thanos Papadimitriou Brett Martin has been an investment banker, sailboat captain, and Fulbright Scholar. Currently, he is building a better way to find new restaurants at www.thedataowl.com. Thanos Papadimitriou is an academic and a serial entrepreneur. He teaches at SDA Bocconi in Milan. For more winning recipes from successful entrepreneurs, check out their blog at www.chefsnotbakers.com. Copyright ©2026 Harvard Business School Publishing. All rights reserved. Harvard Business Publishing is an affiliate of Harvard Business School."
        },
        {
          "title": "Entrepreneur, Fire Thyself",
          "url": "https://hbr.org/2013/10/entrepreneur-fire-thyself",
          "published": "2013-10-07",
          "extract": "Entrepreneur, Fire Thyself # Entrepreneur, Fire Th…
```

</details>


<details><summary>Response · 394 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "read_url",
  "content": {
    "url": "https://newsletter.kentbeck.com/p/the-founder-mode-tradeoff"
  }
}
{
  "type": "call",
  "name": "read_url",
  "content": {
    "url": "https://hbr.org/2009/12/are-you-the-bottleneck-in-your"
  }
}
{
  "type": "call",
  "name": "read_url",
  "content": {
    "url": "https://academic.oup.com/rfs/article/31/4/1532/4604800?guestAccessKey=c295e5d3-ff6e-4257-8dea-4d3167a9a7f5&login=false"
  }
}
{
  "type": "call",
  "name": "read_url",
  "content": {
    "url": "https://hbr.org/2013/10/entrepreneur-fire-thyself"
  }
}
```

</details>

- `read_url` (MCP server) {"url":"https://newsletter.kentbeck.com/p/the-founder-mode-tradeoff"}
  → ok: {"title":"The Founder Mode Tradeoff - by Kent Beck","url":"https://newsletter.kentbeck.com/p/the-founder-mode-tradeoff","text":"The Founder Mode Tradeoff - by Kent Beck\n\n# The Founder Mode Tradeoff\n\nKent Beck\n\nSep 05, 2024\n\nOkay, everybody is weighing in but I have a thing to say I haven’t s…
- `read_url` (MCP server) {"url":"https://hbr.org/2009/12/are-you-the-bottleneck-in-your"}
  → ok: {"title":"Are You the Bottleneck in Your Organization?","url":"https://hbr.org/2009/12/are-you-the-bottleneck-in-your","text":"Are You the Bottleneck in Your Organization?\n\n# Are You the Bottleneck in Your Organization?\n\n by Brett Martin and Thanos Papadimitriou\n\nDecember 8, 2009\n\nYou may be…
- `read_url` (MCP server) {"url":"https://academic.oup.com/rfs/article/31/4/1532/4604800?guestAccessKey=c295e5d3-ff6e-4257-8dea-4d3167a9a7f5&login=false"}
  → ok: {"title":"Founder Replacement and Startup Performance | The Review of Financial Studies | Oxford Academic","url":"https://academic.oup.com/rfs/article/31/4/1532/4604800?guestAccessKey=c295e5d3-ff6e-4257-8dea-4d3167a9a7f5&login=false","text":"Founder Replacement and Startup Performance | The Review o…
- `read_url` (MCP server) {"url":"https://hbr.org/2013/10/entrepreneur-fire-thyself"}
  → ok: {"title":"Entrepreneur, Fire Thyself","url":"https://hbr.org/2013/10/entrepreneur-fire-thyself","text":"Entrepreneur, Fire Thyself\n\n# Entrepreneur, Fire Thyself\n\n by Kerrie MacPherson\n\nOctober 7, 2013\n\nWhen entrepreneurs first start their businesses, they are usually involved in everything: …

**Step 4 · model** (10.8 s)

<details><summary>Request: 12 tools + 4 message(s) · continues from resp_0f58090… · 11489 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "title": "The Founder Mode Tradeoff - by Kent Beck",
      "url": "https://newsletter.kentbeck.com/p/the-founder-mode-tradeoff",
      "text": "The Founder Mode Tradeoff - by Kent Beck\n\n# The Founder Mode Tradeoff\n\nKent Beck\n\nSep 05, 2024\n\nOkay, everybody is weighing in but I have a thing to say I haven’t seen elsewhere so I’ll just say it.\n\nTo recap, Paul Graham says that the orthodoxy for CEOs of “hire good people & let them do their jobs” is wrong. Founder Mode is the alternative—stay involved in all the details of the business. Micro-manage. Wander around. Talk to everybody. Circumvent all the channels. Correct the details.\n\nFirst, I think Paul is essentially right but that the way he expresses his idea is shallow, ineffective, & prone to cause unneeded suffering. (Before I go further, I’ll point out that my experience is as one of the led, not one of the leaders. The times I’ve been the leader—patterns, JUnit, TDD, XP—my constraints & incentives were very different from those of commercial CEOs. Apply grains of salt.)\n\nPurpose: Survival\n\nFirst, the primary purpose of the kind of leadership Paul discusses is the continued existence of the business. Everything bows to survival. As I discussed previously, game over absorbs future winnings.\n\nSurvival is an asymmetrical game. There are many ways to die, a few ways to win. And those few ways are the result of long chains of not-dying dec…
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "title": "Are You the Bottleneck in Your Organization?",
      "url": "https://hbr.org/2009/12/are-you-the-bottleneck-in-your",
      "text": "Are You the Bottleneck in Your Organization?\n\n# Are You the Bottleneck in Your Organization?\n\n by Brett Martin and Thanos Papadimitriou\n\nDecember 8, 2009\n\nYou may be the reason your company isn’t growing. You are micromanaging — and it’s stifling the organization you are trying to build.\n\nBrett Martin and Thanos Papadimitriou Brett Martin has been an investment banker, sailboat captain, and Fulbright Scholar. Currently, he is building a better way to find new restaurants at www.thedataowl.com. Thanos Papadimitriou is an academic and a serial entrepreneur. He teaches at SDA Bocconi in Milan. For more winning recipes from successful entrepreneurs, check out their blog at www.chefsnotbakers.com.\n\nCopyright ©2026 Harvard Business School Publishing. All rights reserved. Harvard Business Publishing is an affiliate of Harvard Business School.",
      "truncated": false
    }
  }
}
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "title": "Founder Replacement and Startup Performance | The Review of Financial Studies | Oxford Academic",
      "url": "https://academic.oup.com/rfs/article/31/4/1532/4604800?guestAccessKey=c295e5d3-ff6e-4257-8dea-4d3167a9a7f5&login=false",
      "text": "Founder Replacement and Startup Performance | The Review of Financial Studies | Oxford Academic\n\n## Article Contents\n\n- Abstract \n- 1. Data \n- 2. Does Founder Replacement Affect Performance? \n- 3. Instrumental Variables \n- 4. Decomposing the Positive Impact of Replacement on Venture Outcomes \n- 5. Robustness and Identification Assumptions \n- 6. Discussion and Conclusion \n- Footnotes \n- References \n- Supplementary data \n\n# Founder Replacement and Startup Performance \n\nMichael Ewens⁠, \n\n Michael Ewens \n\nCalifornia Institute of Technology\n\nSend correspondence to Michael Ewens, California Institute of Technology D.H.S.S. (MC 228-77), 1200 East California Blvd., Pasadena, CA 91125; telephone 619-512-3820. E-mail: mewens@caltech.edu.\n\nMatt Marx\n\n Matt Marx \n\nBoston University\n\nThe Review of Financial Studies, Volume 31, Issue 4, April 2018, Pages 1532–1565, https://doi.org/10.1093/rfs/hhx130\n\nPublished: 08 November 2017\n\n## Abstract\n\nWe provide causal evidence that venture capitalists (VCs) improve the performance of their portfolio companies by replacing founders. Using a database of venture capital financings augmented…
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "title": "Entrepreneur, Fire Thyself",
      "url": "https://hbr.org/2013/10/entrepreneur-fire-thyself",
      "text": "Entrepreneur, Fire Thyself\n\n# Entrepreneur, Fire Thyself\n\n by Kerrie MacPherson\n\nOctober 7, 2013\n\nWhen entrepreneurs first start their businesses, they are usually involved in everything: running operations, keeping the books, and making sales calls. But as a company grows, one of the smartest things an owner can do is to fire herself from role after role. Letting go of anything critical to business outcomes is a challenge, but successful entrepreneurs have all learned to replace themselves – and serial entrepreneurs even develop it as a skill.\n\nKerrie MacPherson is a principal at Ernst & Young LLP and executive sponsor of its Entrepreneurial Winning Women program. She has served on EY’s Gender Equity Task Force, is an active leader in its Professional Women’s Network, and is the Diversity and Inclusiveness Champion in the Financial Services Office Advisory Practice.\n\nCopyright ©2026 Harvard Business School Publishing. All rights reserved. Harvard Business Publishing is an affiliate of Harvard Business School.",
      "truncated": false
    }
  }
}
```

</details>


<details><summary>Response · 1623 tokens out</summary>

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
  "type": "call",
  "name": "save_debate",
  "content": {
    "question": "Should scaling companies favor founder-style hands-on CEO leadership over delegation to professional managers?",
    "page_title": "Founder Mode",
    "page_url": "https://paulgraham.com/foundermode.html",
    "page_side": "for",
    "page_position": "Graham argues that conventional delegation can harm growing startups, while founders can run larger companies better by staying engaged beyond their direct reports and adjusting autonomy as the company matures.",
    "arguments": [
      "Conventional advice to hire good people and leave them alone can damage startups, so founders need an alternative to professional-manager mode.",
      "Founders should engage directly across organizational levels, including through skip-level meetings, to spot problems and keep the company connected to its important work.",
      "Founder-led companies still need delegation, but the boundaries of autonomy should be flexible and can vary as managers earn trust."
    ],
    "sources": [
      {
        "title": "The Founder Mode Tradeoff",
        "url": "https://newsletter.kentbeck.com/p/the-founder-mode-tradeoff",
        "side": "mixed",
        "position": "Beck agrees that founders can have distinctive advantages, but argues that intervening broadly has organizational costs. He favors targeted involvement when a founder is especially well placed to notice dangerous interactions.",
        "replies": [
          {
 …
```

</details>

- **Waits for approval:** `save_debate`
- `save_debate` (MCP server, approved by the user) {"question":"Should scaling companies favor founder-style hands-on CEO leadership over delegation to professional managers?","page_title":"Founder Mode","page_url":"https://paulgraham.com/foundermode.…
  → ok: {"saved":{"id":"D-1","question":"Should scaling companies favor founder-style hands-on CEO leadership over delegation to professional managers?","page_title":"Founder Mode","page_url":"https://paulgraham.com/foundermode.html","page_side":"for","sources":[{"title":"The Founder Mode Tradeoff","url":"h…

**Step 5 · model** (2.7 s)

<details><summary>Request: 12 tools + 1 message(s) · continues from resp_0f58090… · 13345 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "saved": {
        "id": "D-1",
        "question": "Should scaling companies favor founder-style hands-on CEO leadership over delegation to professional managers?",
        "page_title": "Founder Mode",
        "page_url": "https://paulgraham.com/foundermode.html",
        "page_side": "for",
        "sources": [
          {
            "title": "The Founder Mode Tradeoff",
            "url": "https://newsletter.kentbeck.com/p/the-founder-mode-tradeoff",
            "side": "mixed"
          },
          {
            "title": "Are You the Bottleneck in Your Organization?",
            "url": "https://hbr.org/2009/12/are-you-the-bottleneck-in-your",
            "side": "against"
          },
          {
            "title": "Founder Replacement and Startup Performance",
            "url": "https://academic.oup.com/rfs/article/31/4/1532/4604800?guestAccessKey=c295e5d3-ff6e-4257-8dea-4d3167a9a7f5&login=false",
            "side": "against"
          }
        ],
        "updated": "2026-12-30T11:03:00+00:00"
      }
    }
  }
}
```

</details>


<details><summary>Response · 34 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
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

**Step 6 · model** (4.5 s)

<details><summary>Request: 12 tools + 1 message(s) · continues from resp_0f58090… · 13411 tokens read</summary>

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


<details><summary>Response · 421 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "give_answer",
  "content": {
    "title": "Debate saved and shown",
    "sections": [
      {
        "heading": "What’s in it",
        "body": "I saved the debate to your library and opened it. It compares Graham’s case for founder-led, hands-on management with three counterpoints: Kent Beck’s caution about the costs of intervening too broadly, an HBR warning about micromanagement bottlenecks, and an academic study finding that founder replacement can improve performance in some ventures."
      },
      {
        "heading": "Important caveat",
        "body": "The academic study examines replacing founders, not “founder mode” practices such as skip-level meetings. None of these sources directly tests whether Graham’s proposed approach works better overall."
      }
    ],
    "sources": [
      {
        "title": "The Founder Mode Tradeoff",
        "url": "https://newsletter.kentbeck.com/p/the-founder-mode-tradeoff"
      },
      {
        "title": "Are You the Bottleneck in Your Organization?",
        "url": "https://hbr.org/2009/12/are-you-the-bottleneck-in-your"
      },
      {
        "title": "Founder Replacement and Startup Performance",
        "url": "https://academic.oup.com/rfs/article/31/4/1532/4604800?guestAccessKey=c295e5d3-ff6e-4257-8dea-4d3167a9a7f5&login=false"
      }
    ],
    "from_page": true,
    "follow_ups": [
      "What are the strongest arguments for founder mode?",
      "What does Kent Beck suggest founders sh…
```

</details>

- `give_answer` (extension) {"title":"Debate saved and shown","sections":[{"heading":"What’s in it","body":"I saved the debate to your library and opened it. It compares Graham’s case for founder-led, hands-on management with th…
  → ok: {"shown_to_user":true}

## Answer

### Debate saved and shown

**What’s in it**

I saved the debate to your library and opened it. It compares Graham’s case for founder-led, hands-on management with three counterpoints: Kent Beck’s caution about the costs of intervening too broadly, an HBR warning about micromanagement bottlenecks, and an academic study finding that founder replacement can improve performance in some ventures.

**Important caveat**

The academic study examines replacing founders, not “founder mode” practices such as skip-level meetings. None of these sources directly tests whether Graham’s proposed approach works better overall.

Sources:
- [The Founder Mode Tradeoff](https://newsletter.kentbeck.com/p/the-founder-mode-tradeoff)
- [Are You the Bottleneck in Your Organization?](https://hbr.org/2009/12/are-you-the-bottleneck-in-your)
- [Founder Replacement and Startup Performance](https://academic.oup.com/rfs/article/31/4/1532/4604800?guestAccessKey=c295e5d3-ff6e-4257-8dea-4d3167a9a7f5&login=false)

Follow-ups:
- What are the strongest arguments for founder mode?
- What does Kent Beck suggest founders should do instead of intervening everywhere?
- What did the founder-replacement study actually measure?
- Which parts of Graham’s essay lack direct evidence?

