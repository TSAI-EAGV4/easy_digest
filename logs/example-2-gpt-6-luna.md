# gpt-6-luna · paulgraham.com

- Tab: Ask
- Page: https://paulgraham.com/greatwork.html
- Selected text: (none)
- Question: What does the essay say about curiosity? Quote the key line.
- Time: 4.8 s · model cost: $0.0002
- Tools used: search_page, give_answer

## Reasoning chain

The first request carries the system prompt, the tools and the question. Later ones send only what is new: the provider
keeps the conversation (OpenAI `previous_response_id`, Anthropic message threads) and the model reads all of it.
The `.json` file next to this one has every request and response in full (`steps[].exchange`).

**Step 1 · model** (1.7 s)

<details><summary>Request: system prompt + 6 tools + 1 message(s) · 1297 tokens read</summary>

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
    "max_results": 4
  }
}
```

</details>

- `search_page` (extension) {"query":"curiosity","max_results":4}
  → ok: {"page_title":"How to Do Great Work","matches":[{"passage":"There's a kind of excited curiosity that's both the engine and the rudder of great work. It will not only drive you, but if you let it have its way, will also show you what to work on.","where":"about 4% into the page"},{"passage":"The thre…

**Step 2 · model** (3.1 s)

<details><summary>Request: 6 tools + 1 message(s) · continues from resp_0882318… · 1634 tokens read</summary>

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


<details><summary>Response · 168 tokens out</summary>

```json
{
  "type": "call",
  "name": "give_answer",
  "content": {
    "title": "Curiosity in great work",
    "sections": [
      {
        "heading": "Key line",
        "body": "“There's a kind of excited curiosity that's both the engine and the rudder of great work. It will not only drive you, but if you let it have its way, will also show you what to work on.”"
      },
      {
        "heading": "In brief",
        "body": "The essay presents curiosity as both motivation and guidance: it propels your work and helps you choose what to pursue. It also calls curiosity a creative force that feeds originality."
      }
    ],
    "sources": [],
    "from_page": true,
    "follow_ups": [
      "How does the essay connect curiosity with originality?",
      "What other motives does the essay say drive great work?",
      "Why does the author recommend letting curiosity guide your work?"
    ]
  }
}
```

</details>

- `give_answer` (extension) {"title":"Curiosity in great work","sections":[{"heading":"Key line","body":"“There's a kind of excited curiosity that's both the engine and the rudder of great work. It will not only drive you, but i…
  → ok: {"shown_to_user":true}

## Answer

### Curiosity in great work

**Key line**

“There's a kind of excited curiosity that's both the engine and the rudder of great work. It will not only drive you, but if you let it have its way, will also show you what to work on.”

**In brief**

The essay presents curiosity as both motivation and guidance: it propels your work and helps you choose what to pursue. It also calls curiosity a creative force that feeds originality.

Follow-ups:
- How does the essay connect curiosity with originality?
- What other motives does the essay say drive great work?
- Why does the author recommend letting curiosity guide your work?

