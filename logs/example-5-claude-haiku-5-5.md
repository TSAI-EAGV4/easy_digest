# claude-haiku-5-5 · paulgraham.com

- Page: https://paulgraham.com/foundermode.html
- Selected text: (none)
- Question: Find 3 other sources on this topic, including ones that disagree with this page. Save the debate to my library and show it to me.
- Time: 30.9 s · model cost: $0.0064
- Tools used: read_page, list_debates, web_search, read_url, save_debate, show_debate, give_answer

## Reasoning chain

The first request carries the system prompt, the tools and the question. Later ones send only what is new: the provider
keeps the conversation (OpenAI `previous_response_id`, Anthropic message threads) and the model reads all of it.
The `.json` file next to this one has every request and response in full (`steps[].exchange`).

**Step 1 · model** (1.4 s)

<details><summary>Request: system prompt + 12 tools + 1 message(s) · 6676 tokens read</summary>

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


<details><summary>Response · 110 tokens out</summary>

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

**Step 2 · model** (3.7 s)

<details><summary>Request: 1 message(s) · continues from msg_011CiXqs… · 8623 tokens read</summary>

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


<details><summary>Response · 553 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "founder mode vs manager mode criticism Paul Graham essay",
    "num_results": 5
  }
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "Brian Chesky founder mode Airbnb Steve Jobs hands-on management",
    "num_results": 5
  }
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "research CEO micromanagement delegation company growth evidence study",
    "num_results": 5
  }
}
```

</details>

- `web_search` (MCP server) {"query":"founder mode vs manager mode criticism Paul Graham essay","num_results":5}
  → ok: {"query":"founder mode vs manager mode criticism Paul Graham essay","results":[{"title":"The Antidote to \"Manager Mode\" is Actual Management - Ed Batista","url":"https://edbatista.com/2024/09/the-antidote-to-manager-mode-is-actual-management.html","published":"2024-09-03","extract":"The Antidote t…
- `web_search` (MCP server) {"query":"Brian Chesky founder mode Airbnb Steve Jobs hands-on management","num_results":5}
  → ok: {"query":"Brian Chesky founder mode Airbnb Steve Jobs hands-on management","results":[{"title":"Airbnb CEO Brian Chesky on what ‘founder mode’ really means | The Verge","url":"https://www.theverge.com/24279570/airbnb-ceo-brian-chesky-founder-mode-apple-steve-jobs-management-decoder-podcast-2024","pu…
- `web_search` (MCP server) {"query":"research CEO micromanagement delegation company growth evidence study","num_results":5}
  → ok: {"query":"research CEO micromanagement delegation company growth evidence study","results":[{"title":"Letting Go to Grow-Empirical Findings on a Hearsay: JOURNAL OF SMALL BUSINESS MANAGEMENT","url":"https://doi.org/10.1111/j.1540-627x.2010.00308.x","published":"2010-09-28","extract":"# Letting Go to…

**Step 3 · model** (3.2 s)

<details><summary>Request: 1 message(s) · continues from msg_011CiXqs… · 15596 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "founder mode vs manager mode criticism Paul Graham essay",
      "results": [
        {
          "title": "The Antidote to \"Manager Mode\" is Actual Management - Ed Batista",
          "url": "https://edbatista.com/2024/09/the-antidote-to-manager-mode-is-actual-management.html",
          "published": "2024-09-03",
          "extract": "The Antidote to \"Manager Mode\" is Actual Management - Ed Batista ## The Antidote to \"Manager Mode\" is Actual Management - September 2, 2024 This is not the solution. Management as a concept seems to have fallen into disrepute. In a recent essay Paul Graham described \"manager mode\" as the unpalatable alternative to \"founder mode.\" But what is Graham really criticizing? He recounts a talk given by Airbnb CEO Brian Chesky: > The theme of Brian's talk was that the conventional wisdom about how to run larger companies is mistaken. As Airbnb grew, well-meaning people advised him that he had to run the company in a certain way for it to scale. Their advice could be optimistically summarized as \"hire good people and give them room to do their jobs.\" He followed this advice and the results were disastrous... > > The way managers are taught to run companies seems to be like modular design i"
        },
        {
          "title": "Founder Mode vs Manager Mode",
          "url": "https://www.productleadersjourney.com/blog/founder-mode-vs-manager-mode/",
      …
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "Brian Chesky founder mode Airbnb Steve Jobs hands-on management",
      "results": [
        {
          "title": "Airbnb CEO Brian Chesky on what ‘founder mode’ really means | The Verge",
          "url": "https://www.theverge.com/24279570/airbnb-ceo-brian-chesky-founder-mode-apple-steve-jobs-management-decoder-podcast-2024",
          "published": "2024-10-28",
          "extract": "Airbnb CEO Brian Chesky on what ‘founder mode’ really means | The Verge # Airbnb CEO Brian Chesky on the gospel of Steve Jobs and what founder mode really means The Airbnb cofounder discusses being ‘in the details’ and why traditional management is doing it wrong. by Nilay Patel Editor-in-Chief Oct 28, 2024, 2:00 PM UTC Photo illustration by The Verge / Photo: Airbnb The Airbnb cofounder discusses being ‘in the details’ and why traditional management is doing it wrong. is editor-in-chief of The Verge, host of the Decoder podcast, and co-host of The Vergecast. Today, I’m talking with Airbnb cofounder and CEO Brian Chesky, who is only the second person to be on Decoder three times — the other is Meta CEO Mark Zuckerberg. It’s rare company, and what made this one particularly good is that Brian and I were together in our New York studio for the first time; it’s pretty easy to hear"
        },
        {
          "title": "Airbnb’s CEO studied Steve Jobs’s playbook to slash bureaucracy and build his $84 billion empire…
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "research CEO micromanagement delegation company growth evidence study",
      "results": [
        {
          "title": "Letting Go to Grow-Empirical Findings on a Hearsay: JOURNAL OF SMALL BUSINESS MANAGEMENT",
          "url": "https://doi.org/10.1111/j.1540-627x.2010.00308.x",
          "published": "2010-09-28",
          "extract": "# Letting Go to Grow-Empirical Findings on a Hearsay: JOURNAL OF SMALL BUSINESS MANAGEMENT Journal of Small Business Management. Published: 2010-09-28. 24 citations. ## Identifiers - DOI: https://doi.org/10.1111/j.1540-627x.2010.00308.x ## Abstract Research to date has largely neglected the role of management style in new entrepreneurial ventures. We address this gap by investigating the impact of management style on company performance and how the impact is different contingent on the life cycle stage of new entrepreneurial ventures. By employing the concept of microinvolvement, our study demonstrates that management style significantly impacts company performance and that the merits of a highly involved management style are less in later-stage new entrepreneurial ventures. This finding provides support for the saying “letting go to grow” and raises important implications for manag"
        },
        {
          "title": "Strategy, Structure, CEO Personality and Performance in Small Firms",
          "url": "https://doi.org/10.1177/104225878501000305",
      …
```

</details>


<details><summary>Response · 644 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "read_url",
  "content": {
    "url": "https://www.cnn.com/2024/09/11/business/founder-mode-meaning-vs-manager-nightcap"
  }
}
{
  "type": "call",
  "name": "read_url",
  "content": {
    "url": "https://edbatista.com/2024/09/the-antidote-to-manager-mode-is-actual-management.html"
  }
}
{
  "type": "call",
  "name": "read_url",
  "content": {
    "url": "https://hbs.edu/faculty/Publication%20Files/14-090_9901a957-a740-47b2-abce-4f93070d21fe.pdf"
  }
}
{
  "type": "call",
  "name": "read_url",
  "content": {
    "url": "https://doi.org/10.1111/j.1540-627x.2010.00308.x"
  }
}
```

</details>

- `read_url` (MCP server) {"url":"https://www.cnn.com/2024/09/11/business/founder-mode-meaning-vs-manager-nightcap"}
  → ok: {"title":"What is ‘founder mode?’ The meaning behind the latest Silicon Valley buzzword | CNN Business","url":"https://www.cnn.com/2024/09/11/business/founder-mode-meaning-vs-manager-nightcap","text":"What is ‘founder mode?’ The meaning behind the latest Silicon Valley buzzword | CNN Business\n\n# ‘…
- `read_url` (MCP server) {"url":"https://edbatista.com/2024/09/the-antidote-to-manager-mode-is-actual-management.html"}
  → ok: {"title":"The Antidote to \"Manager Mode\" is Actual Management - Ed Batista","url":"https://edbatista.com/2024/09/the-antidote-to-manager-mode-is-actual-management.html","text":"The Antidote to \"Manager Mode\" is Actual Management - Ed Batista\n\n## The Antidote to \"Manager Mode\" is Actual Manag…
- `read_url` (MCP server) {"url":"https://hbs.edu/faculty/Publication%20Files/14-090_9901a957-a740-47b2-abce-4f93070d21fe.pdf"}
  → ok: {"title":"The Founder's Resource-Dependence Challenge","url":"https://hbs.edu/faculty/Publication%20Files/14-090_9901a957-a740-47b2-abce-4f93070d21fe.pdf","text":"# The Founder's Resource-Dependence Challenge\n\nPublished: 2014-03-20. 8 citations.\n\n## Abstract\n\nDoes the degree to which founders …
- `read_url` (MCP server) {"url":"https://doi.org/10.1111/j.1540-627x.2010.00308.x"}
  → ok: {"title":"Letting Go to Grow-Empirical Findings on a Hearsay: JOURNAL OF SMALL BUSINESS MANAGEMENT","url":"https://doi.org/10.1111/j.1540-627x.2010.00308.x","text":"# Letting Go to Grow-Empirical Findings on a Hearsay: JOURNAL OF SMALL BUSINESS MANAGEMENT\n\nJournal of Small Business Management. Pub…

**Step 4 · model** (13.4 s)

<details><summary>Request: 1 message(s) · continues from msg_011CiXqs… · 25834 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "title": "What is ‘founder mode?’ The meaning behind the latest Silicon Valley buzzword | CNN Business",
      "url": "https://www.cnn.com/2024/09/11/business/founder-mode-meaning-vs-manager-nightcap",
      "text": "What is ‘founder mode?’ The meaning behind the latest Silicon Valley buzzword | CNN Business\n\n# ‘Founder mode’ is the latest Silicon Valley buzzword telling toxic bosses they’re great \n\n Analysis by Allison Morrow \n\n Updated Sep 11, 2024, 5:00 AM ET Published Sep 11, 2024, 5:00 AM ET \n\nPUBLISHED Sep 11, 2024, 5:00 AM ET\n\n While tech bros love to glorify a founder, they often gloss over the realities of a boss so committed to the vision that they refuse to delegate. \n\npixelfit/E+/Getty Images\n\nNew York\n\n The battle over “founder mode” versus “manager mode” is one of those manufactured dramas that only a small segment of the world cares about — like going to Davos or Cannes or the Vanity Fair Oscar Party. \n\n But the debate raging within a tiny group of Extremely Online commentators speaks to broader questions about the way Corporate America has evolved to venerate the alleged visionary in the corner office. \n\n Here’s the deal: Last week, Paul Graham, the co-founder of startup incubator Y",
      "truncated": false
    }
  }
}
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "title": "The Antidote to \"Manager Mode\" is Actual Management - Ed Batista",
      "url": "https://edbatista.com/2024/09/the-antidote-to-manager-mode-is-actual-management.html",
      "text": "The Antidote to \"Manager Mode\" is Actual Management - Ed Batista\n\n## The Antidote to \"Manager Mode\" is Actual Management\n\n- September 2, 2024 \n\nThis is not the solution.\n\nManagement as a concept seems to have fallen into disrepute. In a recent essay Paul Graham described \"manager mode\" as the unpalatable alternative to \"founder mode.\" But what is Graham really criticizing? He recounts a talk given by Airbnb CEO Brian Chesky:\n\n> The theme of Brian's talk was that the conventional wisdom about how to run larger companies is mistaken. As Airbnb grew, well-meaning people advised him that he had to run the company in a certain way for it to scale. Their advice could be optimistically summarized as \"hire good people and give them room to do their jobs.\" He followed this advice and the results were disastrous...\n> \n> The way managers are taught to run companies seems to be like modular design in the sense that you treat subtrees of the org chart as black boxes. You tell your direct reports what to do, and it's up to them to figure out how. But you don't get involved in the details of what they do. That would be micromanaging them, which is bad.\n> \n> Hire good people and give them room to do their…
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "title": "The Founder's Resource-Dependence Challenge",
      "url": "https://hbs.edu/faculty/Publication%20Files/14-090_9901a957-a740-47b2-abce-4f93070d21fe.pdf",
      "text": "# The Founder's Resource-Dependence Challenge\n\nPublished: 2014-03-20. 8 citations.\n\n## Abstract\n\nDoes the degree to which founders keep control of their startups affect company value? I argue that founders face a “control dilemma” in which a startup’s resource dependence drives a wedge between the startup’s value and the founder’s ability to retain control of decision making. I develop hypotheses about this tradeoff and test the hypotheses on a unique dataset of 6,130 American startups. I find that startups in which the founder is still in control of the board of directors and/or the CEO position are significantly less valuable than those in which the founder has given up a degree of control. On average, each additional degree of founder control (i.e., controlling the board and/or the CEO position) reduces the value of the startup by 23.0%‐58.1%.\n\n## Authors\n\n- Noam Wasserman: h-index 10; corresponding author\n\n## Topics\n\n- Private Equity and Venture Capital\n- Entrepreneurship Studies and Influences\n- Corporate Finance and Governance\n\n---\n\n## Abstract\n\nDoes the degree to which founders keep control of their startups affect company value? I argue that founders face a \"control dilemma\" in which a startup's r…
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "title": "Letting Go to Grow-Empirical Findings on a Hearsay: JOURNAL OF SMALL BUSINESS MANAGEMENT",
      "url": "https://doi.org/10.1111/j.1540-627x.2010.00308.x",
      "text": "# Letting Go to Grow-Empirical Findings on a Hearsay: JOURNAL OF SMALL BUSINESS MANAGEMENT\n\nJournal of Small Business Management. Published: 2010-09-28. 24 citations.\n\n## Identifiers\n\n- DOI: https://doi.org/10.1111/j.1540-627x.2010.00308.x\n\n## Abstract\n\nResearch to date has largely neglected the role of management style in new entrepreneurial ventures. We address this gap by investigating the impact of management style on company performance and how the impact is different contingent on the life cycle stage of new entrepreneurial ventures. By employing the concept of microinvolvement, our study demonstrates that management style significantly impacts company performance and that the merits of a highly involved management style are less in later-stage new entrepreneurial ventures. This finding provides support for the saying “letting go to grow” and raises important implications for management.\n\n## Authors\n\n- Malte Brettel (RWTH Aachen University): h-index 64; corresponding author\n- Andreas Engélen (RWTH Aachen University): h-index 35\n- Ludwig Voll (RWTH Aachen University): h-index 1\n\n## Topics\n\n- Entrepreneurship Studies and Influences\n- Firm Innovation and Growth\n- Private Equity and Venture Capital\n\n#…
```

</details>


<details><summary>Response · 3013 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "save_debate",
  "content": {
    "question": "Should founders stay hands-on as their companies grow?",
    "page_title": "Founder Mode",
    "page_url": "https://paulgraham.com/foundermode.html",
    "page_side": "for",
    "page_position": "Paul Graham argues founders should stay involved, because manager mode fails them and the advice to delegate often backfires.",
    "arguments": [
      "Founders who switch to manager mode as their company grows lose something important.",
      "The advice to hire good people and give them room often damages companies run by founders.",
      "Founder mode means skip-level meetings and CEOs reaching past their direct reports.",
      "Founder mode is still poorly understood, so it needs far more study."
    ],
    "sources": [
      {
        "name": "Ed Batista",
        "title": "The Antidote to \"Manager Mode\" is Actual Management",
        "url": "https://edbatista.com/2024/09/the-antidote-to-manager-mode-is-actual-management.html",
        "side": "mixed",
        "position": "A leadership coach says management is needed, but warns founder mode can become an excuse for not delegating.",
        "replies": [
          {
            "argument": 2,
            "stance": "partly",
            "reason": "Agrees the advice is often misapplied, but says the real problem is too little management, not too much delegation.",
            "quote": "So Graham isn't criticizing actual management. He's criticizing …
```

</details>

- **Waits for approval:** `save_debate`
- `save_debate` (MCP server, approved by the user) {"question":"Should founders stay hands-on as their companies grow?","page_title":"Founder Mode","page_url":"https://paulgraham.com/foundermode.html","page_side":"for","page_position":"Paul Graham arg…
  → ok: {"saved":{"id":"D-1","question":"Should founders stay hands-on as their companies grow?","page_title":"Founder Mode","page_url":"https://paulgraham.com/foundermode.html","page_side":"for","sources":[{"title":"The Antidote to \"Manager Mode\" is Actual Management","url":"https://edbatista.com/2024/09…

**Step 5 · model** (1.4 s)

<details><summary>Request: 1 message(s) · continues from msg_011CiXqt… · 29230 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "saved": {
        "id": "D-1",
        "question": "Should founders stay hands-on as their companies grow?",
        "page_title": "Founder Mode",
        "page_url": "https://paulgraham.com/foundermode.html",
        "page_side": "for",
        "sources": [
          {
            "title": "The Antidote to \"Manager Mode\" is Actual Management",
            "url": "https://edbatista.com/2024/09/the-antidote-to-manager-mode-is-actual-management.html",
            "side": "mixed"
          },
          {
            "title": "What is 'founder mode?' The meaning behind the latest Silicon Valley buzzword",
            "url": "https://www.cnn.com/2024/09/11/business/founder-mode-meaning-vs-manager-nightcap",
            "side": "against"
          },
          {
            "title": "Letting Go to Grow-Empirical Findings on a Hearsay",
            "url": "https://doi.org/10.1111/j.1540-627x.2010.00308.x",
            "side": "against"
          }
        ],
        "updated": "2026-12-30T11:37:54+00:00"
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

**Step 6 · model** (4.3 s)

<details><summary>Request: 1 message(s) · continues from msg_011CiXqu… · 29320 tokens read</summary>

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


<details><summary>Response · 859 tokens out</summary>

```json
{
  "type": "call",
  "name": "give_answer",
  "content": {
    "title": "Founder mode: three other views",
    "sections": [
      {
        "heading": "Short answer",
        "body": "The page says founders should stay hands-on as companies grow. The other sources split: one leadership coach agrees that management is needed but warns that \"founder mode\" can become an excuse, a CNN analysis says it flatters bosses who won't delegate, and a 2010 study finds heavy involvement helps less as companies mature."
      },
      {
        "heading": "Where they disagree",
        "body": "- **CNN Business:** the idea covers \"toxic bosses\" who \"refuse to delegate.\"\n- **Brettel, Engelen and Voll (2010):** \"the merits of a highly involved management style are less in later-stage\" ventures. Their sample is small firms, not Airbnb-sized companies.\n- **Ed Batista:** says the real problem is too little management, and that Graham's idea will be misused."
      },
      {
        "heading": "Where they agree",
        "body": "Everyone agrees leaders must be involved at some stages. Batista says some issues stay under the leader's close eye, and the study says early involvement has value."
      },
      {
        "heading": "Not included",
        "body": "A study of 6,130 US startups (Wasserman, HBS) found that founders who kept control of the board or CEO job had less valuable companies. It measures control, not day-to-day involvement, so I didn't count it as a direct answer."
…
```

</details>

- `give_answer` (extension) {"title":"Founder mode: three other views","sections":[{"heading":"Short answer","body":"The page says founders should stay hands-on as companies grow. The other sources split: one leadership coach ag…
  → ok: {"shown_to_user":true}

## Answer

### Founder mode: three other views

**Short answer**

The page says founders should stay hands-on as companies grow. The other sources split: one leadership coach agrees that management is needed but warns that "founder mode" can become an excuse, a CNN analysis says it flatters bosses who won't delegate, and a 2010 study finds heavy involvement helps less as companies mature.

**Where they disagree**

- **CNN Business:** the idea covers "toxic bosses" who "refuse to delegate."
- **Brettel, Engelen and Voll (2010):** "the merits of a highly involved management style are less in later-stage" ventures. Their sample is small firms, not Airbnb-sized companies.
- **Ed Batista:** says the real problem is too little management, and that Graham's idea will be misused.

**Where they agree**

Everyone agrees leaders must be involved at some stages. Batista says some issues stay under the leader's close eye, and the study says early involvement has value.

**Not included**

A study of 6,130 US startups (Wasserman, HBS) found that founders who kept control of the board or CEO job had less valuable companies. It measures control, not day-to-day involvement, so I didn't count it as a direct answer.

Sources:
- [The Antidote to "Manager Mode" is Actual Management](https://edbatista.com/2024/09/the-antidote-to-manager-mode-is-actual-management.html)
- [What is 'founder mode?' The meaning behind the latest Silicon Valley buzzword](https://www.cnn.com/2024/09/11/business/founder-mode-meaning-vs-manager-nightcap)
- [Letting Go to Grow-Empirical Findings on a Hearsay](https://doi.org/10.1111/j.1540-627x.2010.00308.x)

Follow-ups:
- What does the Wasserman study say about founder control and company value?
- What did Brian Chesky say in 2025 about still being in founder mode?
- How can a founder tell when hands-on involvement has become micromanaging?

