# gpt-6-luna · paulgraham.com

- Page: https://paulgraham.com/greatwork.html
- Selected text: (none)
- Question: What does the essay say about curiosity? Show me the key line on the page.
- Time: 1.9 s · model cost: $0.0004
- Tools used: search_page, highlight_on_page, give_answer

## Reasoning chain

Every request carries the system prompt, the tools and the whole conversation so far. Only what is new in each
request is listed here; the `.json` file next to this one has every request and response in full (`steps[].exchange`).

**Step 1 · model** (0.4 s)

<details><summary>Request: system prompt + 6 tools + 1 message(s), 1 new · 1012 tokens in</summary>

```json
{
  "type": "user",
  "content": {
    "question": "What does the essay say about curiosity? Show me the key line on the page.",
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

**Step 2 · model** (0.5 s)

<details><summary>Request: system prompt + 6 tools + 3 message(s), 2 new · 1458 tokens in</summary>

```json
{
  "type": "call",
  "name": "search_page",
  "content": {
    "query": "curiosity",
    "max_results": 5
  }
}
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


<details><summary>Response · 36 tokens out</summary>

```json
{
  "type": "call",
  "name": "highlight_on_page",
  "content": {
    "quote": "There's a kind of excited curiosity that's both the engine and the rudder of great work."
  }
}
```

</details>

- `highlight_on_page` {"quote":"There's a kind of excited curiosity that's both the engine and the rudder of great work."}
  → ok: {"highlighted":true}

**Step 3 · model** (1.0 s)

<details><summary>Request: system prompt + 6 tools + 5 message(s), 2 new · 1518 tokens in</summary>

```json
{
  "type": "call",
  "name": "highlight_on_page",
  "content": {
    "quote": "There's a kind of excited curiosity that's both the engine and the rudder of great work."
  }
}
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "highlighted": true
    }
  }
}
```

</details>


<details><summary>Response · 123 tokens out</summary>

```json
{
  "type": "call",
  "name": "give_answer",
  "content": {
    "title": "Curiosity in the essay",
    "sections": [
      {
        "heading": "Key idea",
        "body": "The essay presents curiosity as both the **motivation** for great work and a **guide** to what you should work on. Its key line is: “There's a kind of excited curiosity that's both the engine and the rudder of great work. It will not only drive you, but if you let it have its way, will also show you what to work on.”"
      }
    ],
    "sources": [],
    "from_page": true,
    "follow_ups": []
  }
}
```

</details>

- `give_answer` {"title":"Curiosity in the essay","sections":[{"heading":"Key idea","body":"The essay presents curiosity as both the **motivation** for great work and a **guide** to what you should work on. Its key l…
  → ok: {"shown_to_user":true}

## Answer

### Curiosity in the essay

**Key idea**

The essay presents curiosity as both the **motivation** for great work and a **guide** to what you should work on. Its key line is: “There's a kind of excited curiosity that's both the engine and the rudder of great work. It will not only drive you, but if you let it have its way, will also show you what to work on.”

