# claude-haiku-5-5 · paulgraham.com

- Page: https://paulgraham.com/greatwork.html
- Selected text: (none)
- Question: What does the essay say about curiosity? Quote the key line.
- Time: 3.8 s · model cost: $0.0008
- Tools used: search_page, give_answer

## Reasoning chain

Every request carries the system prompt, the tools and the whole conversation so far. Only what is new in each
request is listed here; the `.json` file next to this one has every request and response in full (`steps[].exchange`).

**Step 1 · model** (1.0 s)

<details><summary>Request: system prompt + 5 tools + 1 message(s), 1 new · 2059 tokens in</summary>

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


<details><summary>Response · 88 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "search_page",
  "content": {
    "query": "curiosity",
    "max_results": 6
  }
}
```

</details>

- `search_page` {"query":"curiosity","max_results":6}
  → ok: {"page_title":"How to Do Great Work","matches":[{"passage":"There's a kind of excited curiosity that's both the engine and the rudder of great work. It will not only drive you, but if you let it have its way, will also show you what to work on.","where":"about 4% into the page"},{"passage":"The thre…

**Step 2 · model** (2.8 s)

<details><summary>Request: system prompt + 5 tools + 3 message(s), 2 new · 2787 tokens in</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "search_page",
  "content": {
    "query": "curiosity",
    "max_results": 6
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


<details><summary>Response · 524 tokens out</summary>

```json
{
  "type": "call",
  "name": "give_answer",
  "content": {
    "title": "What the essay says about curiosity",
    "sections": [
      {
        "heading": "Short answer",
        "body": "Graham treats curiosity as the main engine of great work. It drives you and can also point you toward what to work on. The key line is: \"Curiosity is the best guide. Your curiosity never lies, and it knows more than you do about what's worth paying attention to.\""
      },
      {
        "heading": "Other points the essay makes",
        "body": "- Curiosity is \"both the engine and the rudder of great work\" (about 4% into the page).\n- It is one of the three most powerful motives, along with delight and the desire to do something impressive (about 7%).\n- Curiosity is \"roughly to questions what originality is to answers,\" and it feeds originality by giving it new things to work on (about 41%).\n- To find overlooked problems, you should let your curiosity have its way and tune out the voice that says you should only work on \"important\" problems (about 50%).\n- The young can use their time on things they don't strictly need, \"just out of curiosity\" (about 61%)."
      }
    ],
    "sources": [],
    "from_page": true,
    "follow_ups": [
      "How does the essay define great work?",
      "What does Graham mean by being self-indulgent when choosing problems?",
      "How does the essay connect curiosity and originality?"
    ]
  }
}
```

</details>

- `give_answer` {"title":"What the essay says about curiosity","sections":[{"heading":"Short answer","body":"Graham treats curiosity as the main engine of great work. It drives you and can also point you toward what …
  → ok: {"shown_to_user":true}

## Answer

### What the essay says about curiosity

**Short answer**

Graham treats curiosity as the main engine of great work. It drives you and can also point you toward what to work on. The key line is: "Curiosity is the best guide. Your curiosity never lies, and it knows more than you do about what's worth paying attention to."

**Other points the essay makes**

- Curiosity is "both the engine and the rudder of great work" (about 4% into the page).
- It is one of the three most powerful motives, along with delight and the desire to do something impressive (about 7%).
- Curiosity is "roughly to questions what originality is to answers," and it feeds originality by giving it new things to work on (about 41%).
- To find overlooked problems, you should let your curiosity have its way and tune out the voice that says you should only work on "important" problems (about 50%).
- The young can use their time on things they don't strictly need, "just out of curiosity" (about 61%).

Follow-ups:
- How does the essay define great work?
- What does Graham mean by being self-indulgent when choosing problems?
- How does the essay connect curiosity and originality?

