# gpt-6-luna · paulgraham.com

- Tab: Ask
- Page: https://paulgraham.com/greatwork.html
- Selected text: (none)
- Question: What does the essay say about curiosity? Quote the key line.
- Time: 5.0 s · model cost: $0.0002
- Tools used: read_page, give_answer

## Reasoning chain

The first request carries the system prompt, the tools and the question. Later ones send only what is new: the provider
keeps the conversation (OpenAI `previous_response_id`, Anthropic message threads) and the model reads all of it.
The `.json` file next to this one has every request and response in full (`steps[].exchange`).

**Step 1 · model** (1.5 s)

<details><summary>Request: system prompt + 6 tools + 1 message(s) · 1382 tokens read</summary>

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


<details><summary>Response · 14 tokens out</summary>

```json
{
  "type": "call",
  "name": "read_page",
  "content": {}
}
```

</details>

- `read_page` (extension) {}
  → ok: {"page_title":"How to Do Great Work","text":"If you collected lists of techniques for doing great work in a lot of different fields, what would the intersection look like? I decided to find out by making it.\nPartly my goal was to create a guide that could be used by someone working in any field. Bu…

**Step 2 · model** (3.4 s)

<details><summary>Request: 6 tools + 1 message(s) · continues from resp_0d9d21b… · 4565 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "page_title": "How to Do Great Work",
      "text": "If you collected lists of techniques for doing great work in a lot of different fields, what would the intersection look like? I decided to find out by making it.\nPartly my goal was to create a guide that could be used by someone working in any field. But I was also curious about the shape of the intersection. And one thing this exercise shows is that it does have a definite shape; it's not just a point labelled \"work hard.\"\nThe following recipe assumes you're very ambitious.\nThe first step is to decide what to work on. The work you choose needs to have three qualities: it has to be something you have a natural aptitude for, that you have a deep interest in, and that offers scope to do great work.\nIn practice you don't have to worry much about the third criterion. Ambitious people are if anything already too conservative about it. So all you need to do is find something you have an aptitude for and great interest in.\nThat sounds straightforward, but it's often quite difficult. When you're young you don't know what you're good at or what different kinds of work are like. Some kinds of work you end up doing may not even exist yet. So while some people know what they want to do at 14, most have to figure it out.\nThe way to figure out what to work on is by working. If you're not sure what to work on, guess. But pick something and get going. You'll …
```

</details>


<details><summary>Response · 206 tokens out</summary>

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
        "heading": "What Graham means",
        "body": "Curiosity both motivates you and guides you toward what to work on. He says to look for what you’re “excessively curious about”—even if it would bore most other people—and to follow that interest toward unanswered questions."
      }
    ],
    "sources": [],
    "from_page": true,
    "follow_ups": [
      "How does curiosity help you choose a field?",
      "What does the essay mean by “the frontier of knowledge”?",
      "Why does Graham say to follow unusual interests?"
    ]
  }
}
```

</details>

- `give_answer` (extension) {"title":"Curiosity in the essay","sections":[{"heading":"Key line","body":"“There's a kind of excited curiosity that's both the engine and the rudder of great work.”"},{"heading":"What Graham means",…
  → ok: {"shown_to_user":true}

## Answer

### Curiosity in the essay

**Key line**

“There's a kind of excited curiosity that's both the engine and the rudder of great work.”

**What Graham means**

Curiosity both motivates you and guides you toward what to work on. He says to look for what you’re “excessively curious about”—even if it would bore most other people—and to follow that interest toward unanswered questions.

Follow-ups:
- How does curiosity help you choose a field?
- What does the essay mean by “the frontier of knowledge”?
- Why does Graham say to follow unusual interests?

