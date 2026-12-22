# gpt-6-luna · paulgraham.com

- Page: https://paulgraham.com/greatwork.html
- Selected text: (none)
- Question: What does the essay say about curiosity? Quote the key line.
- Time: 8.3 s · model cost: $0.0003
- Tools used: search_page, give_answer

## Reasoning chain

The first request carries the system prompt, the tools and the question. Later ones send only what is new: the provider
keeps the conversation (OpenAI `previous_response_id`, Anthropic message threads) and the model reads all of it.
The `.json` file next to this one has every request and response in full (`steps[].exchange`).

**Step 1 · model** (1.7 s)

<details><summary>Request: system prompt + 5 tools + 1 message(s) · 1160 tokens read</summary>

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
    }
  }
}
```

</details>


<details><summary>Response · 24 tokens out</summary>

```json
{
  "type": "call",
  "name": "search_page",
  "content": {
    "query": "curiosity",
    "max_results": 5
  }
}
```

</details>

- `search_page` {"query":"curiosity","max_results":5}
  → ok: {"page_title":"How to Do Great Work","matches":[{"passage":"There's a kind of excited curiosity that's both the engine and the rudder of great work. It will not only drive you, but if you let it have its way, will also show you what to work on.","where":"about 4% into the page"},{"passage":"The thre…

**Step 2 · model** (3.4 s)

<details><summary>Request: 5 tools + 1 message(s) · continues from resp_03b492d… · 1606 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "page_title": "How to Do Great Work",
      "matches": [
        {
          "passage": "There's a kind of excited curiosity that's both the engine and the rudder of great work. It will not only drive you, but if you let it have its way, will also show you what to work on.",
          "where": "about 4% into the page"
        },
        {
          "passage": "The three most powerful motives are curiosity, delight, and the desire to do something impressive. Sometimes they converge, and that combination is the most powerful of all.",
          "where": "about 7% into the page"
        },
        {
          "passage": "Curiosity and originality are closely related. Curiosity feeds originality by giving it new things to work on. But the relationship is closer than that. Curiosity is itself a kind of originality; it's roughly to questions what originality is to answers. And since questions at their best are a big component of answers, curiosity at its best is a creative force.",
          "where": "about 41% into the page"
        },
        {
          "passage": "But the most common type of overlooked problem is not explicitly unfashionable in the sense of being out of fashion. It just doesn't seem to matter as much as it actually does. How do you find these? By being self-indulgent — by letting your curiosity have its way, and tuning out, at least temporarily, the little voice in your head that says you …
```

</details>


<details><summary>Response · 148 tokens out</summary>

```json
{
  "type": "text",
  "content": {
    "title": "Curiosity in the essay",
    "sections": [
      {
        "heading": "Key line",
        "body": "“There's a kind of excited curiosity that's both the engine and the rudder of great work. It will not only drive you, but if you let it have its way, will also show you what to work on.”"
      },
      {
        "heading": "What it means",
        "body": "Graham presents curiosity as both motivation and guidance: it energizes your work and helps reveal what’s worth pursuing."
      }
    ],
    "sources": [],
    "from_page": true,
    "follow_ups": [
      "How does the essay connect curiosity to originality?",
      "What are the other powerful motives for doing great work?",
      "Why does Graham say to let curiosity have its way?"
    ]
  }
}
```

</details>


**Step 3 · model** (3.2 s)

<details><summary>Request: 5 tools + 1 message(s) · continues from resp_03b492d… · 1778 tokens read</summary>

```json
{
  "type": "user",
  "content": {
    "note": "Reply by calling the give_answer tool; do not write plain text."
  }
}
```

</details>


<details><summary>Response · 175 tokens out</summary>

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
        "body": "“There's a kind of excited curiosity that's both the engine and the rudder of great work. It will not only drive you, but if you let it have its way, will also show you what to work on.”"
      },
      {
        "heading": "What it means",
        "body": "Graham presents curiosity as both motivation and guidance: it energizes your work and helps reveal what’s worth pursuing."
      }
    ],
    "sources": [],
    "from_page": true,
    "follow_ups": [
      "How does the essay connect curiosity to originality?",
      "What are the other powerful motives for doing great work?",
      "Why does Graham say to let curiosity have its way?"
    ]
  }
}
```

</details>

- `give_answer` {"title":"Curiosity in the essay","sections":[{"heading":"Key line","body":"“There's a kind of excited curiosity that's both the engine and the rudder of great work. It will not only drive you, but if…
  → ok: {"shown_to_user":true}

## Answer

### Curiosity in the essay

**Key line**

“There's a kind of excited curiosity that's both the engine and the rudder of great work. It will not only drive you, but if you let it have its way, will also show you what to work on.”

**What it means**

Graham presents curiosity as both motivation and guidance: it energizes your work and helps reveal what’s worth pursuing.

Follow-ups:
- How does the essay connect curiosity to originality?
- What are the other powerful motives for doing great work?
- Why does Graham say to let curiosity have its way?

