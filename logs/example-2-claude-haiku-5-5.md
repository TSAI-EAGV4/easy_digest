# claude-haiku-5-5 · paulgraham.com

- Page: https://paulgraham.com/greatwork.html
- Selected text: (none)
- Question: What does the essay say about curiosity? Show me the key line on the page.
- Time: 3.5 s · model cost: $0.0008
- Tools used: search_page, highlight_on_page, give_answer

## Reasoning chain

Every request carries the system prompt, the tools and the whole conversation so far. Only what is new in each
request is listed here; the `.json` file next to this one has every request and response in full (`steps[].exchange`).

**Step 1 · model** (0.9 s)

<details><summary>Request: system prompt + 6 tools + 1 message(s), 1 new · 2225 tokens in</summary>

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


<details><summary>Response · 73 tokens out</summary>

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

**Step 2 · model** (2.6 s)

<details><summary>Request: system prompt + 6 tools + 3 message(s), 2 new · 2879 tokens in</summary>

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


<details><summary>Response · 604 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "highlight_on_page",
  "content": {
    "quote": "There's a kind of excited curiosity that's both the engine and the rudder of great work."
  }
}
{
  "type": "call",
  "name": "give_answer",
  "content": {
    "title": "What the essay says about curiosity",
    "sections": [
      {
        "heading": "Short answer",
        "body": "Graham treats curiosity as the main driver of great work. He calls it \"both the engine and the rudder\": it pushes you forward and also points you toward what to work on."
      },
      {
        "heading": "Key line",
        "body": "\"There's a kind of excited curiosity that's both the engine and the rudder of great work. It will not only drive you, but if you let it have its way, will also show you what to work on.\""
      },
      {
        "heading": "Other points on curiosity",
        "body": "- Curiosity is one of the three most powerful motives, along with delight and the desire to do something impressive.\n- Curiosity and originality are closely related: curiosity feeds originality, and is \"roughly to questions what originality is to answers.\"\n- To find overlooked problems, you let your curiosity have its way and ignore the voice that says you should only work on \"important\" problems."
      }
    ],
    "sources": [],
    "from_page": true,
    "follow_ups": [
      "How does curiosity relate to originality in this essay?",
      "What does Graham say about finding overlooked problems?",
      "What are the three most powerful motives he lists?"
    ]
  }
}
```

</details>

- `highlight_on_page` {"quote":"There's a kind of excited curiosity that's both the engine and the rudder of great work."}
  → ok: {"highlighted":true}
- `give_answer` {"title":"What the essay says about curiosity","sections":[{"heading":"Short answer","body":"Graham treats curiosity as the main driver of great work. He calls it \"both the engine and the rudder\": i…
  → ok: {"shown_to_user":true}

## Answer

### What the essay says about curiosity

**Short answer**

Graham treats curiosity as the main driver of great work. He calls it "both the engine and the rudder": it pushes you forward and also points you toward what to work on.

**Key line**

"There's a kind of excited curiosity that's both the engine and the rudder of great work. It will not only drive you, but if you let it have its way, will also show you what to work on."

**Other points on curiosity**

- Curiosity is one of the three most powerful motives, along with delight and the desire to do something impressive.
- Curiosity and originality are closely related: curiosity feeds originality, and is "roughly to questions what originality is to answers."
- To find overlooked problems, you let your curiosity have its way and ignore the voice that says you should only work on "important" problems.

Follow-ups:
- How does curiosity relate to originality in this essay?
- What does Graham say about finding overlooked problems?
- What are the three most powerful motives he lists?

