# gpt-6-luna · paulgraham.com

- Page: https://paulgraham.com/foundermode.html
- Selected text: (none)
- Question: Find 3 other sources on this topic, including ones that disagree with this page. Save the debate to my library and show it to me.
- Time: 25.7 s · model cost: $0.0031
- Tools used: read_page, list_debates, web_search, read_url, save_debate, show_debate, give_answer

## Reasoning chain

The first request carries the system prompt, the tools and the question. Later ones send only what is new: the provider
keeps the conversation (OpenAI `previous_response_id`, Anthropic message threads) and the model reads all of it.
The `.json` file next to this one has every request and response in full (`steps[].exchange`).

**Step 1 · model** (1.7 s)

<details><summary>Request: system prompt + 12 tools + 1 message(s) · 3512 tokens read</summary>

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
  → ok: {"total":0,"debates":[]}

**Step 2 · model** (3.0 s)

<details><summary>Request: 12 tools + 2 message(s) · continues from resp_01689c4… · 4840 tokens read</summary>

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


<details><summary>Response · 148 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "criticism Paul Graham Founder Mode management micromanagement founders delegation leadership 2024",
    "num_results": 5
  }
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "research CEO founder involvement skip level management delegation company performance evidence",
    "num_results": 5
  }
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "Brian Chesky founder mode criticism management Airbnb founder mode risks executives",
    "num_results": 5
  }
}
```

</details>

- `web_search` (MCP server) {"query":"criticism Paul Graham Founder Mode management micromanagement founders delegation leadership 2024","num_results":5}
  → ok: {"query":"criticism Paul Graham Founder Mode management micromanagement founders delegation leadership 2024","results":[{"title":"Apple with worms: why “founder mode” is a rebranding for micromanaging, top-down leaders","url":"https://www.paolo.pm/post/apple-with-worms-why-founder-mode-is-a-rebrandi…
- `web_search` (MCP server) {"query":"research CEO founder involvement skip level management delegation company performance evidence","num_results":5}
  → ok: {"query":"research CEO founder involvement skip level management delegation company performance evidence","results":[{"title":"Letting Go to Grow-Empirical Findings on a Hearsay: JOURNAL OF SMALL BUSINESS MANAGEMENT","url":"https://doi.org/10.1111/j.1540-627x.2010.00308.x","published":"2010-09-28","…
- `web_search` (MCP server) {"query":"Brian Chesky founder mode criticism management Airbnb founder mode risks executives","num_results":5}
  → ok: {"query":"Brian Chesky founder mode criticism management Airbnb founder mode risks executives","results":[{"title":"Airbnb CEO Brian Chesky says almost his entire executive team left after ‘founder mode’ shift | Fortune","url":"https://fortune.com/2026/11/04/airbnb-brian-chesky-founder-mode-executiv…

**Step 3 · model** (3.3 s)

<details><summary>Request: 12 tools + 3 message(s) · continues from resp_01689c4… · 8723 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "criticism Paul Graham Founder Mode management micromanagement founders delegation leadership 2024",
      "results": [
        {
          "title": "Apple with worms: why “founder mode” is a rebranding for micromanaging, top-down leaders",
          "url": "https://www.paolo.pm/post/apple-with-worms-why-founder-mode-is-a-rebranding-for-micromanaging-top-down-leaders",
          "published": "2024-09-07",
          "extract": "Apple with worms: why “founder mode” is a rebranding for micromanaging, top-down leaders # Apple with worms: why “founder mode” is a rebranding for micromanaging, top-down leaders Paolo Lacche Sep 8, 2024 Updated: Sep 15, 2024 Expand image We’ve all been following the drama over the past few months: product management has been in the eye of the storm, beginning with Airbnb CEO introducing his new playbook without PMs, and culminating with a Paul Graham essay that glorifies this approach as the new “founder mode” paradigm, a valid alternative to “skillful liars” managers. My recent post on the topic questioning the approach received polarized reactions, with PMs and company leaders unsurprisingly in favour of more empowerment, and a few founders (the minority, to be fair) raising more or less legitimate objections. Here are the top ones: - You cannot label founder mode as microman"
        },
        {
          "title": "Founder mode embodies the tech crisis",
          "u…
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "research CEO founder involvement skip level management delegation company performance evidence",
      "results": [
        {
          "title": "Letting Go to Grow-Empirical Findings on a Hearsay: JOURNAL OF SMALL BUSINESS MANAGEMENT",
          "url": "https://doi.org/10.1111/j.1540-627x.2010.00308.x",
          "published": "2010-09-28",
          "extract": "# Letting Go to Grow-Empirical Findings on a Hearsay: JOURNAL OF SMALL BUSINESS MANAGEMENT Journal of Small Business Management. Published: 2010-09-28. 24 citations. ## Identifiers - DOI: https://doi.org/10.1111/j.1540-627x.2010.00308.x ## Abstract Research to date has largely neglected the role of management style in new entrepreneurial ventures. We address this gap by investigating the impact of management style on company performance and how the impact is different contingent on the life cycle stage of new entrepreneurial ventures. By employing the concept of microinvolvement, our study demonstrates that management style significantly impacts company performance and that the merits of a highly involved management style are less in later-stage new entrepreneurial ventures. This finding provides support for the saying “letting go to grow” and raises important implications for manag"
        },
        {
          "title": "Entrepreneurial leadership, strategic flexibility, and venture performance: Does founders' span of control matter?…
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "Brian Chesky founder mode criticism management Airbnb founder mode risks executives",
      "results": [
        {
          "title": "Airbnb CEO Brian Chesky says almost his entire executive team left after ‘founder mode’ shift | Fortune",
          "url": "https://fortune.com/2026/11/04/airbnb-brian-chesky-founder-mode-executive-team/",
          "published": "2026-11-04",
          "extract": "Airbnb CEO Brian Chesky says almost his entire executive team left after ‘founder mode’ shift | Fortune # Airbnb CEO Brian Chesky says ‘founder mode’ cost him almost his entire executive team: ‘They left or they didn’t want to work for me’ By Tatiana Sataua Tatiana Sataua News Fellow By November 4, 2026, 1:38 PM ET Airbnb CEO Brian Chesky says almost his entire executive team eventually left as he adopted a more hands-on leadership style. Photo by Gerald Matzka/Getty Images for Airbnb Long before he cofounded Airbnb—the now-$105 billion short-term rental platform—in 2008, Brian Chesky was practicing being a founder as a kid—designing things, disassembling Christmas toys, and persuading friends to buy what he was selling. By the time he started a company, he figured he’d been preparing for the job his whole life, with 20 years of founder experience under his belt. Stepping into"
        },
        {
          "title": "Founder Mode",
          "url": "https://paulgraham.com/foundermode.html",
          …
```

</details>


<details><summary>Response · 226 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "read_url",
  "content": {
    "url": "https://skamille.medium.com/founders-create-managers-aba3c88981ba"
  }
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
    "url": "https://www.theverge.com/24279570/airbnb-ceo-brian-chesky-founder-mode-apple-steve-jobs-management-decoder-podcast-2024"
  }
}
```

</details>

- `read_url` (MCP server) {"url":"https://skamille.medium.com/founders-create-managers-aba3c88981ba"}
  → ok: {"title":"Medium","url":"https://skamille.medium.com/founders-create-managers-aba3c88981ba","text":"Medium\n\n# Founders Create Managers\n\nCamille Fournier\n\nSep 2, 2024\n\nThere’s a new pg article making the rounds called “ Founder Mode”. The biggest surprise to me is how, despite saying almost n…
- `read_url` (MCP server) {"url":"https://doi.org/10.1111/j.1540-627x.2010.00308.x"}
  → ok: {"title":"Letting Go to Grow-Empirical Findings on a Hearsay: JOURNAL OF SMALL BUSINESS MANAGEMENT","url":"https://doi.org/10.1111/j.1540-627x.2010.00308.x","text":"# Letting Go to Grow-Empirical Findings on a Hearsay: JOURNAL OF SMALL BUSINESS MANAGEMENT\n\nJournal of Small Business Management. Pub…
- `read_url` (MCP server) {"url":"https://www.theverge.com/24279570/airbnb-ceo-brian-chesky-founder-mode-apple-steve-jobs-management-decoder-podcast-2024"}
  → ok: {"title":"Airbnb CEO Brian Chesky on what ‘founder mode’ really means | The Verge","url":"https://www.theverge.com/24279570/airbnb-ceo-brian-chesky-founder-mode-apple-steve-jobs-management-decoder-podcast-2024","text":"Airbnb CEO Brian Chesky on what ‘founder mode’ really means | The Verge\n\n# Airb…

**Step 4 · model** (8.1 s)

<details><summary>Request: 12 tools + 3 message(s) · continues from resp_01689c4… · 14061 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "title": "Medium",
      "url": "https://skamille.medium.com/founders-create-managers-aba3c88981ba",
      "text": "Medium\n\n# Founders Create Managers\n\nCamille Fournier\n\nSep 2, 2024\n\nThere’s a new pg article making the rounds called “ Founder Mode”. The biggest surprise to me is how, despite saying almost nothing, it has attracted wide attention; possibly because people love to be given new ways to separate and stereotype one another, especially if this reinforces their belief about themselves as good and virtuous.\n\nThe article goes to pains to create a straw man of nefarious manager culture: these managers are “taught” (by whom? Is the idea this happens in business school? Do we need to explain to SV people that there has been a huge amount of writing and research on building and running good companies that goes far beyond Taylorism?) to turn the company into black boxes that you manage via outcomes. But when you do this, all that happens is that the black boxes are run by “professional fakers” who drive the company into the ground. To avoid this trap, you must run your company through some nebulous method called “founder mode.” (What is it? No one can say! But it’s definitely not “hire smart people and get out of their way”, even though that’s basically what Jobs claims to have done).\n\nMy assertion is that “founder mode”, naively applied, creates the very conditions that lead to those nefar…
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
      "title": "Airbnb CEO Brian Chesky on what ‘founder mode’ really means | The Verge",
      "url": "https://www.theverge.com/24279570/airbnb-ceo-brian-chesky-founder-mode-apple-steve-jobs-management-decoder-podcast-2024",
      "text": "Airbnb CEO Brian Chesky on what ‘founder mode’ really means | The Verge\n\n# Airbnb CEO Brian Chesky on the gospel of Steve Jobs and what founder mode really means\n\nThe Airbnb cofounder discusses being ‘in the details’ and why traditional management is doing it wrong.\n\nby Nilay Patel\n\nEditor-in-Chief\n\nOct 28, 2024, 2:00 PM UTC\n\n Photo illustration by The Verge / Photo: Airbnb\n\nThe Airbnb cofounder discusses being ‘in the details’ and why traditional management is doing it wrong.\n\nis editor-in-chief of The Verge, host of the Decoder podcast, and co-host of The Vergecast.\n\nToday, I’m talking with Airbnb cofounder and CEO Brian Chesky, who is only the second person to be on Decoder three times — the other is Meta CEO Mark Zuckerberg. It’s rare company, and what made this one particularly good is that Brian and I were together in our New York studio for the first time; it’s pretty easy to hear how much looser and more fun the conversation was because we were in the same room.\n\nBrian made a lot of waves earlier this year when he started talking about something called “founder mode” — or at least, when well-known investor Paul Graham wrote a blog post about Bria…
```

</details>


<details><summary>Response · 1255 tokens out</summary>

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
    "question": "Should company founders stay deeply involved as their companies grow?",
    "page_title": "Founder Mode",
    "page_url": "https://paulgraham.com/foundermode.html",
    "page_side": "for",
    "page_position": "Graham argues founders should stay hands-on because standard delegation can damage growing companies.",
    "arguments": [
      "Manager-style leadership treats teams as black boxes and keeps the CEO out of their details.",
      "Founders should break the direct-report-only rule and engage with important people and work across the company.",
      "Founder mode is more complex than manager mode, but Graham says it works better."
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
            "reason": "Being involved in every detail can create information bubbles and make founders easier to manipulate.",
            "quote": "This information bubble, combined with the belief that their own judgment will win out in the long run, sets this type of founder leader up for manipulation."
          },
          {…
```

</details>

- **Waits for approval:** `save_debate`
- `save_debate` (MCP server, approved by the user) {"question":"Should company founders stay deeply involved as their companies grow?","page_title":"Founder Mode","page_url":"https://paulgraham.com/foundermode.html","page_side":"for","page_position":"…
  → ok: {"saved":{"id":"D-1","question":"Should company founders stay deeply involved as their companies grow?","page_title":"Founder Mode","page_url":"https://paulgraham.com/foundermode.html","page_side":"for","sources":[{"title":"Founders Create Managers","url":"https://skamille.medium.com/founders-create…

**Step 5 · model** (2.4 s)

<details><summary>Request: 12 tools + 1 message(s) · continues from resp_01689c4… · 15554 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "saved": {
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

<details><summary>Request: 12 tools + 1 message(s) · continues from resp_01689c4… · 15609 tokens read</summary>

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


<details><summary>Response · 353 tokens out</summary>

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
        "heading": "The debate",
        "body": "Saved and displayed a debate on whether founders should stay deeply involved as companies grow. It includes three other sources: one supporting Chesky’s hands-on approach, and two cautioning that involvement can backfire or become less useful as companies mature."
      },
      {
        "heading": "Main difference",
        "body": "Graham argues founder involvement can outperform standard delegation. The critics warn about micromanagement and information blind spots; the research adds that the value of high involvement may decline in later-stage ventures."
      }
    ],
    "sources": [
      {
        "title": "Founders Create Managers",
        "url": "https://skamille.medium.com/founders-create-managers-aba3c88981ba"
      },
      {
        "title": "Letting Go to Grow—Empirical Findings on a Hearsay",
        "url": "https://doi.org/10.1111/j.1540-627x.2010.00308.x"
      },
      {
        "title": "Airbnb CEO Brian Chesky on the gospel of Steve Jobs and what founder mode really means",
        "url": "https://www.theverge.com/24279570/airbnb-ceo-brian-chesky-founder-mode-apple-steve-jobs-management-decoder-podcast-2024"
      }
    ],
    "from_page": true,
    "follow_ups": [
      "Which source makes the strongest case against founder mode?",
      "What does the research say about leadershi…
```

</details>

- `give_answer` (extension) {"title":"Debate saved and shown","sections":[{"heading":"The debate","body":"Saved and displayed a debate on whether founders should stay deeply involved as companies grow. It includes three other so…
  → ok: {"shown_to_user":true}

## Answer

### Debate saved and shown

**The debate**

Saved and displayed a debate on whether founders should stay deeply involved as companies grow. It includes three other sources: one supporting Chesky’s hands-on approach, and two cautioning that involvement can backfire or become less useful as companies mature.

**Main difference**

Graham argues founder involvement can outperform standard delegation. The critics warn about micromanagement and information blind spots; the research adds that the value of high involvement may decline in later-stage ventures.

Sources:
- [Founders Create Managers](https://skamille.medium.com/founders-create-managers-aba3c88981ba)
- [Letting Go to Grow—Empirical Findings on a Hearsay](https://doi.org/10.1111/j.1540-627x.2010.00308.x)
- [Airbnb CEO Brian Chesky on the gospel of Steve Jobs and what founder mode really means](https://www.theverge.com/24279570/airbnb-ceo-brian-chesky-founder-mode-apple-steve-jobs-management-decoder-podcast-2024)

Follow-ups:
- Which source makes the strongest case against founder mode?
- What does the research say about leadership as startups mature?
- How does Brian Chesky define founder mode in practice?

