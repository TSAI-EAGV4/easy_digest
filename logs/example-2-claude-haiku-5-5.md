# claude-haiku-5-5 · paulgraham.com

- Page: https://paulgraham.com/greatwork.html
- Selected text: (none)
- Question: What does the essay say about curiosity? Quote the key line.
- Time: 3.9 s · model cost: $0.0005
- Tools used: search_page, give_answer

## Reasoning chain

The first request carries the system prompt, the tools and the question. Later ones send only what is new: the provider
keeps the conversation (OpenAI `previous_response_id`, Anthropic message threads) and the model reads all of it.
The `.json` file next to this one has every request and response in full (`steps[].exchange`).

**Step 1 · model** (0.9 s)

<details><summary>Request: system prompt + 5 tools + 1 message(s) · 2352 tokens read</summary>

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
    "max_results": 5
  }
}
```

</details>

- `search_page` {"query":"curiosity","max_results":5}
  → ok: {"page_title":"How to Do Great Work","matches":[{"passage":"There's a kind of excited curiosity that's both the engine and the rudder of great work. It will not only drive you, but if you let it have its way, will also show you what to work on.","where":"about 4% into the page"},{"passage":"The thre…

**Step 2 · model** (3.0 s)

<details><summary>Request: 1 message(s) · continues from msg_011CiGjz… · 3021 tokens read</summary>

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


<details><summary>Response · 619 tokens out</summary>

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
        "heading": "Main points",
        "body": "- Curiosity is one of the three most powerful motives, along with delight and the desire to do something impressive (\"The three most powerful motives are curiosity, delight, and the desire to do something impressive.\").\n- Curiosity and originality are linked: \"Curiosity is itself a kind of originality; it's roughly to questions what originality is to answers.\" It also \"feeds originality by giving it new things to work on.\"\n- To find overlooked problems, you find them by \"letting your curiosity have its way\" and tuning out the voice that says you should only work on \"important\" problems.\n- Young people can use their time on curiosity-driven things, e.g. \"to learn about something you don't need to know about, just out of curiosity.\""
      },
      {
        "heading": "Source",
        "body": "All of this comes from the page itself (found by searching it, so the exact passages are quoted from the text)."
      }
    ],
    "sources": [
      {
        "title": "How to Do Great Work",
        "url": "https…
```

</details>

- `give_answer` {"title":"What the essay says about curiosity","sections":[{"heading":"Key line","body":"The central line is: \"There's a kind of excited curiosity that's both the engine and the rudder of great work.…
  → ok: {"shown_to_user":true}

## Answer

### What the essay says about curiosity

**Key line**

The central line is: "There's a kind of excited curiosity that's both the engine and the rudder of great work. It will not only drive you, but if you let it have its way, will also show you what to work on."

**Main points**

- Curiosity is one of the three most powerful motives, along with delight and the desire to do something impressive ("The three most powerful motives are curiosity, delight, and the desire to do something impressive.").
- Curiosity and originality are linked: "Curiosity is itself a kind of originality; it's roughly to questions what originality is to answers." It also "feeds originality by giving it new things to work on."
- To find overlooked problems, you find them by "letting your curiosity have its way" and tuning out the voice that says you should only work on "important" problems.
- Young people can use their time on curiosity-driven things, e.g. "to learn about something you don't need to know about, just out of curiosity."

**Source**

All of this comes from the page itself (found by searching it, so the exact passages are quoted from the text).

Sources:
- [How to Do Great Work](https://paulgraham.com/greatwork.html)

Follow-ups:
- How does the essay connect curiosity to finding overlooked problems?
- What does the essay say about delight as a motive for great work?
- What does the essay say about the advantages young people have, like time?

