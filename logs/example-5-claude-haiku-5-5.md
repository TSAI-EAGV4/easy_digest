# claude-haiku-5-5 · paulgraham.com

- Tab: Debate
- Page: https://paulgraham.com/foundermode.html
- Selected text: (none)
- Question: Debate this question: "Should founders stay hands-on as their company grows?" Find 3 other sources, including ones that disagree with this page. Save the debate to my library and show it to me.
- Time: 25.2 s · model cost: $0.0056
- Tools used: read_page, list_debates, web_search, read_url, save_debate, show_debate, give_answer

## Reasoning chain

The first request carries the system prompt, the tools and the question. Later ones send only what is new: the provider
keeps the conversation (OpenAI `previous_response_id`, Anthropic message threads) and the model reads all of it.
The `.json` file next to this one has every request and response in full (`steps[].exchange`).

**Step 1 · model** (1.4 s)

<details><summary>Request: system prompt + 12 tools + 1 message(s) · 6641 tokens read</summary>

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


<details><summary>Response · 107 tokens out</summary>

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

**Step 2 · model** (1.9 s)

<details><summary>Request: 1 message(s) · continues from msg_011CiXvp… · 8585 tokens read</summary>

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


<details><summary>Response · 309 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "founder mode criticism CEO should delegate as company grows",
    "num_results": 4
  }
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "founder CEO stepping back hands-on research startup growth performance study",
    "num_results": 4
  }
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "Brian Chesky founder mode Airbnb hands-on management",
    "num_results": 4
  }
}
```

</details>

- `web_search` (MCP server) {"query":"founder mode criticism CEO should delegate as company grows","num_results":4}
  → ok: {"query":"founder mode criticism CEO should delegate as company grows","results":[{"title":"What is ‘founder mode?’ The meaning behind the latest Silicon Valley buzzword | CNN Business","url":"https://www.cnn.com/2024/09/11/business/founder-mode-meaning-vs-manager-nightcap","published":"2024-09-11",…
- `web_search` (MCP server) {"query":"founder CEO stepping back hands-on research startup growth performance study","num_results":4}
  → ok: {"query":"founder CEO stepping back hands-on research startup growth performance study","results":[{"title":"The throne vs. the kingdom: Founder control and value creation in startups","url":"https://doi.org/10.1002/smj.2478","published":"2016-01-08","extract":"# The throne vs. the kingdom: Founder …
- `web_search` (MCP server) {"query":"Brian Chesky founder mode Airbnb hands-on management","num_results":4}
  → ok: {"query":"Brian Chesky founder mode Airbnb hands-on management","results":[{"title":"Airbnb CEO Brian Chesky on what ‘founder mode’ really means | The Verge","url":"https://www.theverge.com/24279570/airbnb-ceo-brian-chesky-founder-mode-apple-steve-jobs-management-decoder-podcast-2024","published":"2…

**Step 3 · model** (4.2 s)

<details><summary>Request: 1 message(s) · continues from msg_011CiXvp… · 13935 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "founder mode criticism CEO should delegate as company grows",
      "results": [
        {
          "title": "What is ‘founder mode?’ The meaning behind the latest Silicon Valley buzzword | CNN Business",
          "url": "https://www.cnn.com/2024/09/11/business/founder-mode-meaning-vs-manager-nightcap",
          "published": "2024-09-11",
          "extract": "What is ‘founder mode?’ The meaning behind the latest Silicon Valley buzzword | CNN Business # ‘Founder mode’ is the latest Silicon Valley buzzword telling toxic bosses they’re great Analysis by Allison Morrow Updated Sep 11, 2024, 5:00 AM ET Published Sep 11, 2024, 5:00 AM ET PUBLISHED Sep 11, 2024, 5:00 AM ET While tech bros love to glorify a founder, they often gloss over the realities of a boss so committed to the vision that they refuse to delegate. pixelfit/E+/Getty Images New York The battle over “founder mode” versus “manager mode” is one of those manufactured dramas that only a small segment of the world cares about — like going to Davos or Cannes or the Vanity Fair Oscar Party. But the debate raging within a tiny group of Extremely Online commentators speaks to broader questions about the way Corporate America has evolved to venerate the alleged visionary in"
        },
        {
          "title": "Founder Mode",
          "url": "https://paulgraham.com/foundermode.html",
          "published": null,
          "extract": "Fo…
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "founder CEO stepping back hands-on research startup growth performance study",
      "results": [
        {
          "title": "The throne vs. the kingdom: Founder control and value creation in startups",
          "url": "https://doi.org/10.1002/smj.2478",
          "published": "2016-01-08",
          "extract": "# The throne vs. the kingdom: Founder control and value creation in startups Strategic Management Journal. Published: 2016-01-08. 353 citations. ## Identifiers - DOI: https://doi.org/10.1002/smj.2478 ## Abstract Research summary: Does the degree to which founders keep control of their startups affect company value? I argue that founders face a “control dilemma” in which a startup's resource dependence drives a wedge between the startup's value and the founder's ability to retain control of decision making. I develop hypotheses about this tradeoff and test the hypotheses on a unique dataset of 6,130 American startups. I find that startups in which the founder is still in control of the board of directors and/or the CEO position are significantly less valuable than those in which the founder has given up control. On average, each additional level of founder control (i.e., controlling"
        },
        {
          "title": "Letting Go to Grow-Empirical Findings on a Hearsay: JOURNAL OF SMALL BUSINESS MANAGEMENT",
          "url": "https://doi.org/10.1111/j.1540-627x.2010.00308.x",
   …
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "Brian Chesky founder mode Airbnb hands-on management",
      "results": [
        {
          "title": "Airbnb CEO Brian Chesky on what ‘founder mode’ really means | The Verge",
          "url": "https://www.theverge.com/24279570/airbnb-ceo-brian-chesky-founder-mode-apple-steve-jobs-management-decoder-podcast-2024",
          "published": "2024-10-28",
          "extract": "Airbnb CEO Brian Chesky on what ‘founder mode’ really means | The Verge # Airbnb CEO Brian Chesky on the gospel of Steve Jobs and what founder mode really means The Airbnb cofounder discusses being ‘in the details’ and why traditional management is doing it wrong. by Nilay Patel Editor-in-Chief Oct 28, 2024, 2:00 PM UTC Photo illustration by The Verge / Photo: Airbnb The Airbnb cofounder discusses being ‘in the details’ and why traditional management is doing it wrong. is editor-in-chief of The Verge, host of the Decoder podcast, and co-host of The Vergecast. Today, I’m talking with Airbnb cofounder and CEO Brian Chesky, who is only the second person to be on Decoder three times — the other is Meta CEO Mark Zuckerberg. It’s rare company, and what made this one particularly good is that Brian and I were together in our New York studio for the first time; it’s pretty easy to hear"
        },
        {
          "title": "Brian Chesky",
          "url": "https://www.cnbc.com/brian-chesky-leaders-playbook/",
          "published…
```

</details>


<details><summary>Response · 758 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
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

- `read_url` (MCP server) {"url":"https://www.serviceableinsights.com/p/founder-mode-is-stupid"}
  → ok: {"title":"Why Founder Mode Is Bad Management Advice - by Ben Saltiel","url":"https://www.serviceableinsights.com/p/founder-mode-is-stupid","text":"Why Founder Mode Is Bad Management Advice - by Ben Saltiel\n\n# Founder Mode is Stupid\n\n### Hype + Empty Platitudes = Viral Senstation\n\nBen Saltiel\n…
- `read_url` (MCP server) {"url":"https://doi.org/10.1111/j.1540-627x.2010.00308.x"}
  → ok: {"title":"Letting Go to Grow-Empirical Findings on a Hearsay: JOURNAL OF SMALL BUSINESS MANAGEMENT","url":"https://doi.org/10.1111/j.1540-627x.2010.00308.x","text":"# Letting Go to Grow-Empirical Findings on a Hearsay: JOURNAL OF SMALL BUSINESS MANAGEMENT\n\nJournal of Small Business Management. Pub…
- `read_url` (MCP server) {"url":"https://www.theverge.com/24279570/airbnb-ceo-brian-chesky-founder-mode-apple-steve-jobs-management-decoder-podcast-2024"}
  → ok: {"title":"Airbnb CEO Brian Chesky on what ‘founder mode’ really means | The Verge","url":"https://www.theverge.com/24279570/airbnb-ceo-brian-chesky-founder-mode-apple-steve-jobs-management-decoder-podcast-2024","text":"Airbnb CEO Brian Chesky on what ‘founder mode’ really means | The Verge\n\n# Airb…

**Step 4 · model** (10.8 s)

<details><summary>Request: 1 message(s) · continues from msg_011CiXvp… · 24059 tokens read</summary>

```json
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


<details><summary>Response · 2463 tokens out</summary>

```json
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
    "page_position": "Paul Graham says founders should stay involved, because the usual manager advice to step back hurt their companies.",
    "arguments": [
      "Standard manager advice to step back and give people room often hurts founders' companies as they grow.",
      "Founders can do things professional managers can't, so staying involved is a real advantage.",
      "Founders should go past the org chart, for example by holding skip-level meetings.",
      "Some delegation is always needed as a company grows, but founder mode is about finding the right balance."
    ],
    "sources": [
      {
        "name": "Ben Saltiel",
        "title": "Why Founder Mode Is Bad Management Advice",
        "url": "https://www.serviceableinsights.com/p/founder-mode-is-stupid",
        "side": "depends",
        "position": "Saltiel says the essay's premise is hype, since many founders left alone still wreck their companies.",
        "replies": [
          {
            "argument": 1,
            "stance": "disagrees",
            "reason": "He says leaving founders alone has often failed too, so the essay picks only the wins.",
            "quote": "for every Google and PayPal story, there are many more instances where the founders a…
```

</details>

- **Waits for approval:** `save_debate`
- `save_debate` (MCP server, approved by the user) {"question":"Should founders stay hands-on as their company grows?","page_title":"Founder Mode","page_url":"https://paulgraham.com/foundermode.html","page_side":"yes","page_position":"Paul Graham says…
  → ok: {"saved":{"id":"D-1","question":"Should founders stay hands-on as their company grows?","page_title":"Founder Mode","page_url":"https://paulgraham.com/foundermode.html","page_side":"yes","sources":[{"title":"Why Founder Mode Is Bad Management Advice","url":"https://www.serviceableinsights.com/p/foun…

**Step 5 · model** (1.0 s)

<details><summary>Request: 1 message(s) · continues from msg_011CiXvq… · 26931 tokens read</summary>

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
            "title": "Why Founder Mode Is Bad Management Advice",
            "url": "https://www.serviceableinsights.com/p/founder-mode-is-stupid",
            "side": "depends"
          },
          {
            "title": "Letting Go to Grow: Empirical Findings on a Hearsay",
            "url": "https://doi.org/10.1111/j.1540-627x.2010.00308.x",
            "side": "no"
          },
          {
            "title": "Airbnb CEO Brian Chesky on what ‘founder mode’ really means",
            "url": "https://www.theverge.com/24279570/airbnb-ceo-brian-chesky-founder-mode-apple-steve-jobs-management-decoder-podcast-2024",
            "side": "yes"
          }
        ],
        "updated": "2026-12-30T12:42:44+00:00"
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

**Step 6 · model** (2.9 s)

<details><summary>Request: 1 message(s) · continues from msg_011CiXvr… · 27021 tokens read</summary>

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


<details><summary>Response · 633 tokens out</summary>

```json
{
  "type": "call",
  "name": "give_answer",
  "content": {
    "title": "Should founders stay hands-on as their company grows?",
    "sections": [
      {
        "heading": "Short answer",
        "body": "Paul Graham says yes, but the sources split on how much. The debate is saved to your library as D-1 and shown below."
      },
      {
        "heading": "The main difference",
        "body": "Graham's view is that founders should stay involved, and the Airbnb CEO agrees. The 2010 study says heavy involvement helps less as a company matures, so it leans toward stepping back. Saltiel says the whole idea is hype and that hands-off founders also wreck companies."
      }
    ],
    "sources": [
      {
        "title": "Founder Mode",
        "url": "https://paulgraham.com/foundermode.html"
      },
      {
        "title": "Why Founder Mode Is Bad Management Advice",
        "url": "https://www.serviceableinsights.com/p/founder-mode-is-stupid"
      },
      {
        "title": "Letting Go to Grow: Empirical Findings on a Hearsay",
        "url": "https://doi.org/10.1111/j.1540-627x.2010.00308.x"
      },
      {
        "title": "Airbnb CEO Brian Chesky on what 'founder mode' really means",
        "url": "https://www.theverge.com/24279570/airbnb-ceo-brian-chesky-founder-mode-apple-steve-jobs-management-decoder-podcast-2024"
      }
    ],
    "from_page": true,
    "follow_ups": [
      "What does the 2010 study on letting go actually measure?",
      "Did Apple struggle …
```

</details>

- `give_answer` (extension) {"title":"Should founders stay hands-on as their company grows?","sections":[{"heading":"Short answer","body":"Paul Graham says yes, but the sources split on how much. The debate is saved to your libr…
  → ok: {"shown_to_user":true}

## Answer

### Should founders stay hands-on as their company grows?

**Short answer**

Paul Graham says yes, but the sources split on how much. The debate is saved to your library as D-1 and shown below.

**The main difference**

Graham's view is that founders should stay involved, and the Airbnb CEO agrees. The 2010 study says heavy involvement helps less as a company matures, so it leans toward stepping back. Saltiel says the whole idea is hype and that hands-off founders also wreck companies.

Sources:
- [Founder Mode](https://paulgraham.com/foundermode.html)
- [Why Founder Mode Is Bad Management Advice](https://www.serviceableinsights.com/p/founder-mode-is-stupid)
- [Letting Go to Grow: Empirical Findings on a Hearsay](https://doi.org/10.1111/j.1540-627x.2010.00308.x)
- [Airbnb CEO Brian Chesky on what 'founder mode' really means](https://www.theverge.com/24279570/airbnb-ceo-brian-chesky-founder-mode-apple-steve-jobs-management-decoder-podcast-2024)

Follow-ups:
- What does the 2010 study on letting go actually measure?
- Did Apple struggle after Steve Jobs stepped back, as Graham claims?
- How do founders decide which decisions to keep and which to delegate?

