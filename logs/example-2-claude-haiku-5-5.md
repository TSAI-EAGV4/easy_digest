# claude-haiku-5-5 · paulgraham.com

- Page: https://paulgraham.com/greatwork.html
- Selected text: (none)
- Question: What does the essay say about curiosity? Quote the key line.
- Time: 4.8 s · model cost: $0.0006
- Tools used: search_page, give_answer

## Reasoning chain

The first request carries the system prompt, the tools and the question. Later ones send only what is new: the provider
keeps the conversation (OpenAI `previous_response_id`, Anthropic message threads) and the model reads all of it.
The `.json` file next to this one has every request and response in full (`steps[].exchange`).

**Step 1 · model** (1.6 s)

<details><summary>Request: system prompt + 12 tools + 1 message(s) · 6639 tokens read</summary>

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


<details><summary>Response · 110 tokens out</summary>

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

- `search_page` (extension) {"query":"curiosity","max_results":6}
  → ok: {"page_title":"How to Do Great Work","matches":[{"passage":"There's a kind of excited curiosity that's both the engine and the rudder of great work. It will not only drive you, but if you let it have its way, will also show you what to work on.","where":"about 4% into the page"},{"passage":"The thre…

**Step 2 · model** (3.1 s)

<details><summary>Request: 1 message(s) · continues from msg_011CiXqd… · 7389 tokens read</summary>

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


<details><summary>Response · 509 tokens out</summary>

```json
{
  "type": "call",
  "name": "give_answer",
  "content": {
    "title": "What the essay says about curiosity",
    "sections": [
      {
        "heading": "Short answer",
        "body": "Graham treats curiosity as the main engine of great work. It drives you, and it also tells you what to work on. The key line is: **\"Curiosity is the best guide. Your curiosity never lies, and it knows more than you do about what's worth paying attention to.\"**"
      },
      {
        "heading": "Other points the essay makes",
        "body": "- Curiosity is one of three powerful motives, along with delight and the desire to do something impressive.\n- It feeds originality. Graham says curiosity \"is itself a kind of originality; it's roughly to questions what originality is to answers.\"\n- It helps you find overlooked problems. You find them by \"letting your curiosity have its way\" and tuning out the voice that says you should only work on \"important\" problems.\n- Young people can use their spare time on curiosity-driven projects, such as learning something \"just out of curiosity.\""
      }
    ],
    "sources": [],
    "from_page": true,
    "follow_ups": [
      "How does the essay connect curiosity to finding overlooked problems?",
      "What does Graham mean by saying the young have a lot of time?",
      "Which other motives does the essay compare with curiosity?"
    ]
  }
}
```

</details>

- `give_answer` (extension) {"title":"What the essay says about curiosity","sections":[{"heading":"Short answer","body":"Graham treats curiosity as the main engine of great work. It drives you, and it also tells you what to work…
  → ok: {"shown_to_user":true}

## Answer

### What the essay says about curiosity

**Short answer**

Graham treats curiosity as the main engine of great work. It drives you, and it also tells you what to work on. The key line is: **"Curiosity is the best guide. Your curiosity never lies, and it knows more than you do about what's worth paying attention to."**

**Other points the essay makes**

- Curiosity is one of three powerful motives, along with delight and the desire to do something impressive.
- It feeds originality. Graham says curiosity "is itself a kind of originality; it's roughly to questions what originality is to answers."
- It helps you find overlooked problems. You find them by "letting your curiosity have its way" and tuning out the voice that says you should only work on "important" problems.
- Young people can use their spare time on curiosity-driven projects, such as learning something "just out of curiosity."

Follow-ups:
- How does the essay connect curiosity to finding overlooked problems?
- What does Graham mean by saying the young have a lot of time?
- Which other motives does the essay compare with curiosity?

