# claude-haiku-5-5 · paulgraham.com

- Page: https://paulgraham.com/greatwork.html
- Selected text: (none)
- Question: What does the essay say about curiosity? Quote the key line.
- Time: 3.6 s · model cost: $0.0008
- Tools used: search_page, give_answer

## Reasoning chain

The first request carries the system prompt, the tools and the question. Later ones send only what is new: the provider
keeps the conversation (OpenAI `previous_response_id`, Anthropic message threads) and the model reads all of it.
The `.json` file next to this one has every request and response in full (`steps[].exchange`).

**Step 1 · model** (0.8 s)

<details><summary>Request: system prompt + 5 tools + 1 message(s) · 2059 tokens read</summary>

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

**Step 2 · model** (2.8 s)

<details><summary>Request: 1 message(s) · continues from msg_011CiGh3… · 2728 tokens read</summary>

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


<details><summary>Response · 543 tokens out</summary>

```json
{
  "type": "call",
  "name": "give_answer",
  "content": {
    "title": "What the essay says about curiosity",
    "sections": [
      {
        "heading": "Key line",
        "body": "The essay's central statement is: \"There's a kind of excited curiosity that's both the engine and the rudder of great work. It will not only drive you, but if you let it have its way, will also show you what to work on.\" (about 4% into the page)"
      },
      {
        "heading": "Main points",
        "body": "- Curiosity is one of the three most powerful motives, along with delight and the desire to do something impressive.\n- Curiosity and originality are closely related: \"Curiosity is itself a kind of originality; it's roughly to questions what originality is to answers.\" (about 41%)\n- To find overlooked problems, you find them by \"letting your curiosity have its way\" and tuning out the voice that says you should only work on \"important\" problems. (about 50%)\n- Young people can use their free time for curiosity-driven learning, \"just out of curiosity.\" (about 61%)"
      },
      {
        "heading": "Summary",
        "body": "Graham treats curiosity as the main driver of great work, a source of originality, and a guide to which problems are worth pursuing."
      }
    ],
    "sources": [],
    "from_page": true,
    "follow_ups": [
      "What does the essay say about originality?",
      "How does the essay describe finding overlooked problems?",
      "What advice does t…
```

</details>

- `give_answer` {"title":"What the essay says about curiosity","sections":[{"heading":"Key line","body":"The essay's central statement is: \"There's a kind of excited curiosity that's both the engine and the rudder o…
  → ok: {"shown_to_user":true}

## Answer

### What the essay says about curiosity

**Key line**

The essay's central statement is: "There's a kind of excited curiosity that's both the engine and the rudder of great work. It will not only drive you, but if you let it have its way, will also show you what to work on." (about 4% into the page)

**Main points**

- Curiosity is one of the three most powerful motives, along with delight and the desire to do something impressive.
- Curiosity and originality are closely related: "Curiosity is itself a kind of originality; it's roughly to questions what originality is to answers." (about 41%)
- To find overlooked problems, you find them by "letting your curiosity have its way" and tuning out the voice that says you should only work on "important" problems. (about 50%)
- Young people can use their free time for curiosity-driven learning, "just out of curiosity." (about 61%)

**Summary**

Graham treats curiosity as the main driver of great work, a source of originality, and a guide to which problems are worth pursuing.

Follow-ups:
- What does the essay say about originality?
- How does the essay describe finding overlooked problems?
- What advice does the essay give to young people?

