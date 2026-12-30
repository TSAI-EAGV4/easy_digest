# claude-haiku-5-5 · paulgraham.com

- Page: https://paulgraham.com/greatwork.html
- Selected text: (none)
- Question: What does the essay say about curiosity? Quote the key line.
- Time: 3.4 s · model cost: $0.0005
- Tools used: search_page, give_answer

## Reasoning chain

The first request carries the system prompt, the tools and the question. Later ones send only what is new: the provider
keeps the conversation (OpenAI `previous_response_id`, Anthropic message threads) and the model reads all of it.
The `.json` file next to this one has every request and response in full (`steps[].exchange`).

**Step 1 · model** (0.8 s)

<details><summary>Request: system prompt + 11 tools + 1 message(s) · 4781 tokens read</summary>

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

- `search_page` (extension) {"query":"curiosity","max_results":5}
  → ok: {"page_title":"How to Do Great Work","matches":[{"passage":"There's a kind of excited curiosity that's both the engine and the rudder of great work. It will not only drive you, but if you let it have its way, will also show you what to work on.","where":"about 4% into the page"},{"passage":"The thre…

**Step 2 · model** (2.6 s)

<details><summary>Request: 1 message(s) · continues from msg_011CiXjb… · 5435 tokens read</summary>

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


<details><summary>Response · 561 tokens out</summary>

```json
{
  "type": "call",
  "name": "give_answer",
  "content": {
    "title": "What the essay says about curiosity",
    "sections": [
      {
        "heading": "Key line",
        "body": "The central line is: \"There's a kind of excited curiosity that's both the engine and the rudder of great work. It will not only drive you, but if you let it have its way, will also show you what to work on.\""
      },
      {
        "heading": "Other main points",
        "body": "- Curiosity is one of the three most powerful motives, with delight and the desire to do something impressive. (\"The three most powerful motives are curiosity, delight, and the desire to do something impressive.\")\n- Curiosity is a form of originality: \"Curiosity is itself a kind of originality; it's roughly to questions what originality is to answers.\"\n- It finds overlooked problems: you find them \"by letting your curiosity have its way, and tuning out, at least temporarily, the little voice in your head that says you should only be working on 'important' problems.\"\n- Young people can use free time for curiosity, e.g. learning something \"just out of curiosity.\""
      }
    ],
    "sources": [
      {
        "title": "How to Do Great Work",
        "url": "https://paulgraham.com/greatwork.html"
      }
    ],
    "from_page": true,
    "follow_ups": [
      "How does the essay connect curiosity to finding overlooked problems?",
      "What does the essay say about the 'little voice' that says to work o…
```

</details>

- `give_answer` (extension) {"title":"What the essay says about curiosity","sections":[{"heading":"Key line","body":"The central line is: \"There's a kind of excited curiosity that's both the engine and the rudder of great work.…
  → ok: {"shown_to_user":true}

## Answer

### What the essay says about curiosity

**Key line**

The central line is: "There's a kind of excited curiosity that's both the engine and the rudder of great work. It will not only drive you, but if you let it have its way, will also show you what to work on."

**Other main points**

- Curiosity is one of the three most powerful motives, with delight and the desire to do something impressive. ("The three most powerful motives are curiosity, delight, and the desire to do something impressive.")
- Curiosity is a form of originality: "Curiosity is itself a kind of originality; it's roughly to questions what originality is to answers."
- It finds overlooked problems: you find them "by letting your curiosity have its way, and tuning out, at least temporarily, the little voice in your head that says you should only be working on 'important' problems."
- Young people can use free time for curiosity, e.g. learning something "just out of curiosity."

Sources:
- [How to Do Great Work](https://paulgraham.com/greatwork.html)

Follow-ups:
- How does the essay connect curiosity to finding overlooked problems?
- What does the essay say about the 'little voice' that says to work only on important problems?
- How does the essay describe the advantages the young have over the old?

