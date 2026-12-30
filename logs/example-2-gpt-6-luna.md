# gpt-6-luna · paulgraham.com

- Page: https://paulgraham.com/greatwork.html
- Selected text: (none)
- Question: What does the essay say about curiosity? Quote the key line.
- Time: 8.2 s · model cost: $0.0003
- Tools used: search_page, give_answer

## Reasoning chain

The first request carries the system prompt, the tools and the question. Later ones send only what is new: the provider
keeps the conversation (OpenAI `previous_response_id`, Anthropic message threads) and the model reads all of it.
The `.json` file next to this one has every request and response in full (`steps[].exchange`).

**Step 1 · model** (1.5 s)

<details><summary>Request: system prompt + 11 tools + 1 message(s) · 2405 tokens read</summary>

```json
{
  "type": "user",
  "content": {
    "question": "What does the essay say about curiosity? Quote the key line.",
    "selected_text": "",
    "page": {
      "title": "How to Do Great Work",
      "url": "https://paulgraham.com/greatwork.html",
      "site": "paulgraham.com",
      "words": 10536
    },
    "server": "connected"
  }
}
```

</details>


<details><summary>Response · 25 tokens out</summary>

```json
{
  "type": "call",
  "name": "search_page",
  "content": {
    "query": "curiosity curious",
    "max_results": 4
  }
}
```

</details>

- `search_page` (extension) {"query":"curiosity curious","max_results":4}
  → ok: {"page_title":"How to Do Great Work","matches":[{"passage":"That doesn't translate directly to advice. It's not enough just to be curious, and you can't command curiosity anyway. But you can nurture it and let it drive you.","where":"about 82% into the page"},{"passage":"Partly my goal was to create…

**Step 2 · model** (3.1 s)

<details><summary>Request: 11 tools + 1 message(s) · continues from resp_051ef64… · 2672 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "page_title": "How to Do Great Work",
      "matches": [
        {
          "passage": "That doesn't translate directly to advice. It's not enough just to be curious, and you can't command curiosity anyway. But you can nurture it and let it drive you.",
          "where": "about 82% into the page"
        },
        {
          "passage": "Partly my goal was to create a guide that could be used by someone working in any field. But I was also curious about the shape of the intersection. And one thing this exercise shows is that it does have a definite shape; it's not just a point labelled \"work hard.\"",
          "where": "about 0% into the page"
        },
        {
          "passage": "There's a kind of excited curiosity that's both the engine and the rudder of great work. It will not only drive you, but if you let it have its way, will also show you what to work on.",
          "where": "about 4% into the page"
        },
        {
          "passage": "What are you excessively curious about — curious to a degree that would bore most other people? That's what you're looking for.",
          "where": "about 4% into the page"
        }
      ]
    }
  }
}
```

</details>


<details><summary>Response · 165 tokens out</summary>

```json
{
  "type": "text",
  "content": {
    "title": "Curiosity in the essay",
    "sections": [
      {
        "heading": "Key idea",
        "body": "The essay presents curiosity as both the force that drives great work and a guide to what you should work on. Its key line is: **“There's a kind of excited curiosity that's both the engine and the rudder of great work.”**"
      },
      {
        "heading": "Practical takeaway",
        "body": "Graham suggests noticing what you’re unusually curious about: “What are you excessively curious about — curious to a degree that would bore most other people? That's what you're looking for.”"
      }
    ],
    "sources": [],
    "from_page": true,
    "follow_ups": [
      "What does the essay say about choosing what to work on?",
      "How does the essay connect curiosity with hard work?",
      "What does Graham recommend doing when curiosity fades?"
    ]
  }
}
```

</details>


**Step 3 · model** (3.5 s)

<details><summary>Request: 11 tools + 1 message(s) · continues from resp_051ef64… · 2861 tokens read</summary>

```json
{
  "type": "user",
  "content": {
    "note": "Reply by calling the give_answer tool; do not write plain text."
  }
}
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
  "name": "give_answer",
  "content": {
    "title": "Curiosity in the essay",
    "sections": [
      {
        "heading": "Key line",
        "body": "“There's a kind of excited curiosity that's both the engine and the rudder of great work.”"
      },
      {
        "heading": "Meaning",
        "body": "Graham says curiosity can both motivate your work and point you toward what to work on. He adds: “What are you excessively curious about — curious to a degree that would bore most other people? That's what you're looking for.”"
      }
    ],
    "sources": [],
    "from_page": true,
    "follow_ups": [
      "What does the essay say about choosing what to work on?",
      "How does curiosity guide great work?",
      "What does Graham say about nurturing curiosity?"
    ]
  }
}
```

</details>

- `give_answer` (extension) {"title":"Curiosity in the essay","sections":[{"heading":"Key line","body":"“There's a kind of excited curiosity that's both the engine and the rudder of great work.”"},{"heading":"Meaning","body":"Gr…
  → ok: {"shown_to_user":true}

## Answer

### Curiosity in the essay

**Key line**

“There's a kind of excited curiosity that's both the engine and the rudder of great work.”

**Meaning**

Graham says curiosity can both motivate your work and point you toward what to work on. He adds: “What are you excessively curious about — curious to a degree that would bore most other people? That's what you're looking for.”

Follow-ups:
- What does the essay say about choosing what to work on?
- How does curiosity guide great work?
- What does Graham say about nurturing curiosity?

