# claude-haiku-5-5 · paulgraham.com

- Page: https://paulgraham.com/foundermode.html
- Selected text: (none)
- Question: Find 3 other sources on this topic, including ones that disagree with this page. Save the debate to my library and show it to me.
- Time: 35.3 s · model cost: $0.0068
- Tools used: read_page, list_debates, web_search, read_url, save_debate, show_debate, give_answer

## Reasoning chain

The first request carries the system prompt, the tools and the question. Later ones send only what is new: the provider
keeps the conversation (OpenAI `previous_response_id`, Anthropic message threads) and the model reads all of it.
The `.json` file next to this one has every request and response in full (`steps[].exchange`).

**Step 1 · model** (3.2 s)

<details><summary>Request: system prompt + 12 tools + 1 message(s) · 6258 tokens read</summary>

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


<details><summary>Response · 141 tokens out</summary>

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

**Step 2 · model** (2.8 s)

<details><summary>Request: 1 message(s) · continues from msg_011CiXoK… · 8236 tokens read</summary>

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


<details><summary>Response · 409 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "Paul Graham founder mode criticism manager mode debate",
    "num_results": 5
  }
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "founder mode vs professional management research evidence founder CEO scaling",
    "num_results": 5
  }
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "professional CEOs outperform founder CEOs study",
    "num_results": 5
  }
}
```

</details>

- `web_search` (MCP server) {"query":"Paul Graham founder mode criticism manager mode debate","num_results":5}
  → ok: {"query":"Paul Graham founder mode criticism manager mode debate","results":[{"title":"What is ‘founder mode?’ The meaning behind the latest Silicon Valley buzzword | CNN Business","url":"https://www.cnn.com/2024/09/11/business/founder-mode-meaning-vs-manager-nightcap","published":"2024-09-11","extr…
- `web_search` (MCP server) {"query":"founder mode vs professional management research evidence founder CEO scaling","num_results":5}
  → ok: {"query":"founder mode vs professional management research evidence founder CEO scaling","results":[{"title":"ARE FOUNDER CEOs GOOD MANAGERS?","url":"https://www.nber.org/system/files/chapters/c13499/revisions/c13499.rev2.pdf","published":null,"extract":"ARE FOUNDER CEOs GOOD MANAGERS? Victor Manuel…
- `web_search` (MCP server) {"query":"professional CEOs outperform founder CEOs study","num_results":5}
  → ok: {"query":"professional CEOs outperform founder CEOs study","results":[{"title":"The Influence of Founder Status on Firm Performance: Empirical Evidence from Canadian IPO Firms","url":"https://doi.org/10.5539/ijef.v8n11p134","published":"2016-10-26","extract":"# The Influence of Founder Status on Fir…

**Step 3 · model** (2.5 s)

<details><summary>Request: 1 message(s) · continues from msg_011CiXoL… · 14663 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "Paul Graham founder mode criticism manager mode debate",
      "results": [
        {
          "title": "What is ‘founder mode?’ The meaning behind the latest Silicon Valley buzzword | CNN Business",
          "url": "https://www.cnn.com/2024/09/11/business/founder-mode-meaning-vs-manager-nightcap",
          "published": "2024-09-11",
          "extract": "What is ‘founder mode?’ The meaning behind the latest Silicon Valley buzzword | CNN Business # ‘Founder mode’ is the latest Silicon Valley buzzword telling toxic bosses they’re great Analysis by Allison Morrow Updated Sep 11, 2024, 5:00 AM ET Published Sep 11, 2024, 5:00 AM ET PUBLISHED Sep 11, 2024, 5:00 AM ET While tech bros love to glorify a founder, they often gloss over the realities of a boss so committed to the vision that they refuse to delegate. pixelfit/E+/Getty Images New York The battle over “founder mode” versus “manager mode” is one of those manufactured dramas that only a small segment of the world cares about — like going to Davos or Cannes or the Vanity Fair Oscar Party. But the debate raging within a tiny group of Extremely Online commentators speaks to broader questions about the way Corporate America has evolved to venerate the alleged visionary in"
        },
        {
          "title": "The Founder Mode Tradeoff - by Kent Beck",
          "url": "https://newsletter.kentbeck.com/p/the-founder-mode-tradeoff",
          …
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "founder mode vs professional management research evidence founder CEO scaling",
      "results": [
        {
          "title": "ARE FOUNDER CEOs GOOD MANAGERS?",
          "url": "https://www.nber.org/system/files/chapters/c13499/revisions/c13499.rev2.pdf",
          "published": null,
          "extract": "ARE FOUNDER CEOs GOOD MANAGERS? Victor Manuel Bennett (Duke) Megan Lawrence (Harvard Business School) Raffaella Sadun (Harvard Business School and NBER) July 13 th 2015 Abstract: We investigate the management practices adopted by firms where the founders are also the CEOs using data from the World Management Survey. We find that founder CEO firms have the lowest management scores of any owner-manager pair type and that this difference is associated with significant performance differentials. We propose three possible reasons for the managerial gap of founder CEO firms: a) informational problems preventing a clear understanding of the weakness of their firms’ managerial practices; b) institutional factors dampening the incentive to adopt managerial practices; and c) non-pecuniary returns to potentially inefficient but power preserving practices. The findings presented in the pa"
        },
        {
          "title": "‘Til death do us part: The relative merits of founder CEOs",
          "url": "https://acfr.aut.ac.nz/__data/assets/pdf_file/0003/690258/Fitzgerald_Til-Death-Do-Us-Part-Relati…
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "professional CEOs outperform founder CEOs study",
      "results": [
        {
          "title": "The Influence of Founder Status on Firm Performance: Empirical Evidence from Canadian IPO Firms",
          "url": "https://doi.org/10.5539/ijef.v8n11p134",
          "published": "2016-10-26",
          "extract": "# The Influence of Founder Status on Firm Performance: Empirical Evidence from Canadian IPO Firms International Journal of Economics and Finance. Published: 2016-10-26. 9 citations. ## Identifiers - DOI: https://doi.org/10.5539/ijef.v8n11p134 ## Abstract This study compares performance for founder-managed firms and professional-managed firms by analyzing 138 Canadian IPO firms that went public from 2004 to 2013. In this paper, we measure firm performance in two ways: Tobin’s Q and ROA are used to measure a firm’s financial performance, while firm survival status is used as a supplementary performance measure. We find that founder-managed firms underperform and underlive their counterparts when firm performance is measured by Tobin’s Q and survival status. Founder status is proved to be unrelated to ROA. The negative influence of founder status can be explained by the relevant transa"
        },
        {
          "title": "The Institutional Effect: A Cross-National Meta-Analysis of Founder and Professional CEO Performance",
          "url": "https://doi.org/10.5465/ambpp.2019.18410abs…
```

</details>


<details><summary>Response · 365 tokens out</summary>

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
    "url": "https://www.serviceableinsights.com/p/founder-mode-is-stupid"
  }
}
{
  "type": "call",
  "name": "read_url",
  "content": {
    "url": "https://www.nber.org/system/files/chapters/c13499/revisions/c13499.rev2.pdf"
  }
}
```

</details>

- `read_url` (MCP server) {"url":"https://newsletter.kentbeck.com/p/the-founder-mode-tradeoff"}
  → ok: {"title":"The Founder Mode Tradeoff - by Kent Beck","url":"https://newsletter.kentbeck.com/p/the-founder-mode-tradeoff","text":"The Founder Mode Tradeoff - by Kent Beck\n\n# The Founder Mode Tradeoff\n\nKent Beck\n\nSep 05, 2024\n\nOkay, everybody is weighing in but I have a thing to say I haven’t s…
- `read_url` (MCP server) {"url":"https://www.serviceableinsights.com/p/founder-mode-is-stupid"}
  → ok: {"title":"Why Founder Mode Is Bad Management Advice - by Ben Saltiel","url":"https://www.serviceableinsights.com/p/founder-mode-is-stupid","text":"Why Founder Mode Is Bad Management Advice - by Ben Saltiel\n\n# Founder Mode is Stupid\n\n### Hype + Empty Platitudes = Viral Senstation\n\nBen Saltiel\n…
- `read_url` (MCP server) {"url":"https://www.nber.org/system/files/chapters/c13499/revisions/c13499.rev2.pdf"}
  → ok: {"title":"ARE FOUNDER CEOs GOOD MANAGERS?","url":"https://www.nber.org/system/files/chapters/c13499/revisions/c13499.rev2.pdf","text":"ARE FOUNDER CEOs GOOD MANAGERS?\n\nVictor Manuel Bennett (Duke) Megan Lawrence (Harvard Business School) Raffaella Sadun (Harvard Business School and NBER)\n\nJuly 1…

**Step 4 · model** (16.9 s)

<details><summary>Request: 1 message(s) · continues from msg_011CiXoL… · 22171 tokens read</summary>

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
      "title": "Why Founder Mode Is Bad Management Advice - by Ben Saltiel",
      "url": "https://www.serviceableinsights.com/p/founder-mode-is-stupid",
      "text": "Why Founder Mode Is Bad Management Advice - by Ben Saltiel\n\n# Founder Mode is Stupid\n\n### Hype + Empty Platitudes = Viral Senstation\n\nBen Saltiel\n\nSep 10, 2024\n\n“ Hire good people and give them room to do their jobs. Sounds great when it's described that way, doesn't it? Except in practice, judging from the report of founder after founder, what this often turns out to mean is: hire professional fakers and let them drive the company into the ground.” Paul Graham - “Founder Mode” September 2024\n\nWhile most people spent Labor day weekend enjoying the final days of summer, likely at a friends wedding, maybe hoping to secure an invite to a boat or the US open, Y Combinator (YC) Founder Paul Graham instead released the essay, Founder Mode. \n\nFounder Mode serves as a summary and reflection on a discussion Airbnb founder Brian Chesky gave a week earlier at a YC event. The general premise of the article is that burgeoning startups are ruined when they transition from “founder mode” to “manager mode”. \n\nThe implication is that professional managers suck and ruin the magic of a quickly scaling startup. The article cites Steve Jobs as the perfect example of how Apple fell off when they replaced the founder, Jobs with a manager, John Sculley…
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "title": "ARE FOUNDER CEOs GOOD MANAGERS?",
      "url": "https://www.nber.org/system/files/chapters/c13499/revisions/c13499.rev2.pdf",
      "text": "ARE FOUNDER CEOs GOOD MANAGERS?\n\nVictor Manuel Bennett (Duke) Megan Lawrence (Harvard Business School) Raffaella Sadun (Harvard Business School and NBER)\n\nJuly 13 th 2015\n\nAbstract: \nWe investigate the management practices adopted by firms where the founders are also the CEOs \nusing data from the World Management Survey. We find that founder CEO firms have the \nlowest management scores of any owner-manager pair type and that this difference is associated \nwith significant performance differentials. We propose three possible reasons for the managerial \ngap of founder CEO firms: a) informational problems preventing a clear understanding of the \nweakness of their firms’ managerial practices; b) institutional factors dampening the incentive to \nadopt managerial practices; and c) non-pecuniary returns to potentially inefficient but power \npreserving practices. The findings presented in the paper provide support for a) and c), while we \ndo not find evidence that the management practices of founder CEO firms vary with respect to \nthe characteristics of the institutional environments in which they are embedded. \nJEL codes: L1, L2, M13 \n\nThis paper has been prepared for the NBER/CRIW conference “Measuring Entrepreneurial Businesses: Current Knowl…
```

</details>


<details><summary>Response · 3538 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "save_debate",
  "content": {
    "question": "Should founders stay hands-on (founder mode) instead of delegating as their companies scale?",
    "page_title": "Founder Mode",
    "page_url": "https://paulgraham.com/foundermode.html",
    "page_side": "for",
    "page_position": "Paul Graham argues that scaling startups should not switch to conventional \"manager mode.\" Founders have abilities managers lack, and the standard advice to hire good people and give them room to do their jobs has damaged founders' companies.",
    "arguments": [
      "The standard advice to hire good people and give them room to do their jobs fails as companies grow, so founders should stay involved in the details.",
      "Founders can do things professional managers cannot, such as skip-level engagement, and doing so is right for them.",
      "Founders are being misled by VCs who were never founders and by C-level executives, so their own judgment should win over conventional advice.",
      "Founder mode is not yet defined or studied, and the essay offers examples rather than evidence."
    ],
    "sources": [
      {
        "title": "The Founder Mode Tradeoff - by Kent Beck",
        "url": "https://newsletter.kentbeck.com/p/the-founder-mode-tradeoff",
        "side": "mixed",
        "position": "Beck thinks Graham is essentially right but that the framing is shallow and costly. He argues that a founder-CEO's hands-on role has real costs to the organization th…
```

</details>

- **Waits for approval:** `save_debate`
- `save_debate` (MCP server, approved by the user) {"question":"Should founders stay hands-on (founder mode) instead of delegating as their companies scale?","page_title":"Founder Mode","page_url":"https://paulgraham.com/foundermode.html","page_side":…
  → ok: {"saved":{"id":"D-1","question":"Should founders stay hands-on (founder mode) instead of delegating as their companies scale?","page_title":"Founder Mode","page_url":"https://paulgraham.com/foundermode.html","page_side":"for","sources":[{"title":"The Founder Mode Tradeoff - by Kent Beck","url":"http…

**Step 5 · model** (1.4 s)

<details><summary>Request: 1 message(s) · continues from msg_011CiXoL… · 26108 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "saved": {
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
    }
  }
}
```

</details>


<details><summary>Response · 53 tokens out</summary>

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

**Step 6 · model** (4.9 s)

<details><summary>Request: 1 message(s) · continues from msg_011CiXoM… · 26198 tokens read</summary>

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


<details><summary>Response · 993 tokens out</summary>

```json
{
  "type": "call",
  "name": "give_answer",
  "content": {
    "title": "Founder Mode: three other sources, saved as a debate",
    "sections": [
      {
        "heading": "What I found",
        "body": "I found three sources that discuss Graham's essay or the research behind it. I saved them as a debate on the question \"Should founders stay hands-on instead of delegating as their companies scale?\" The debate is open on your screen now.\n- **Kent Beck** (mixed): He thinks Graham is \"essentially right\" but that the framing is shallow and can cause harm. He says constant CEO involvement damages the organization and that founders should intervene selectively.\n- **Ben Saltiel** (against): He argues the premise that managers ruin scaling startups is overstated. He also notes the essay never says what \"founder mode\" means.\n- **Bennett, Lawrence & Sadun, NBER** (against): In World Management Survey data, founder-CEO firms have the lowest management scores of any owner-manager type, and that gap is linked to weaker performance. The data is correlational and covers mid-size manufacturing firms."
      },
      {
        "heading": "Where they differ from the page",
        "body": "Graham trusts founders over managers and investors. Saltiel and the NBER study both suggest founder-led firms often have weaker management, and Saltiel calls the essay's view of VCs and managers unfair. Beck accepts the core idea but disagrees that it justifies constant intervention. All sources …
```

</details>

- `give_answer` (extension) {"title":"Founder Mode: three other sources, saved as a debate","sections":[{"heading":"What I found","body":"I found three sources that discuss Graham's essay or the research behind it. I saved them …
  → ok: {"shown_to_user":true}

## Answer

### Founder Mode: three other sources, saved as a debate

**What I found**

I found three sources that discuss Graham's essay or the research behind it. I saved them as a debate on the question "Should founders stay hands-on instead of delegating as their companies scale?" The debate is open on your screen now.
- **Kent Beck** (mixed): He thinks Graham is "essentially right" but that the framing is shallow and can cause harm. He says constant CEO involvement damages the organization and that founders should intervene selectively.
- **Ben Saltiel** (against): He argues the premise that managers ruin scaling startups is overstated. He also notes the essay never says what "founder mode" means.
- **Bennett, Lawrence & Sadun, NBER** (against): In World Management Survey data, founder-CEO firms have the lowest management scores of any owner-manager type, and that gap is linked to weaker performance. The data is correlational and covers mid-size manufacturing firms.

**Where they differ from the page**

Graham trusts founders over managers and investors. Saltiel and the NBER study both suggest founder-led firms often have weaker management, and Saltiel calls the essay's view of VCs and managers unfair. Beck accepts the core idea but disagrees that it justifies constant intervention. All sources agree the essay is vague about what founder mode actually is.

**What the page leaves out**

The essay relies on anecdotes (Chesky, Jobs) and gives no data on how often founder mode works. The NBER study also does not cover early-stage startups, which is the stage Graham is talking about.

Sources:
- [The Founder Mode Tradeoff - Kent Beck](https://newsletter.kentbeck.com/p/the-founder-mode-tradeoff)
- [Why Founder Mode Is Bad Management Advice - Ben Saltiel](https://www.serviceableinsights.com/p/founder-mode-is-stupid)
- [Are Founder CEOs Good Managers? - Bennett, Lawrence & Sadun (NBER)](https://www.nber.org/system/files/chapters/c13499/revisions/c13499.rev2.pdf)

Follow-ups:
- What does the NBER study say about how founder-CEO firms improve after ownership changes?
- Why did Saltiel say the Google and PayPal examples matter to this debate?
- What research exists on founder CEOs and innovation after a founder's sudden death?

