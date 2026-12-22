# gpt-6-luna · developer.mozilla.org

- Page: https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching
- Selected text: "stale-while-revalidate"
- Question: Is this supported in all major browsers today?
- Time: 14.8 s · model cost: $0.0008
- Tools used: search_page, web_search, read_url, give_answer

## Reasoning chain

The first request carries the system prompt, the tools and the question. Later ones send only what is new: the provider
keeps the conversation (OpenAI `previous_response_id`, Anthropic message threads) and the model reads all of it.
The `.json` file next to this one has every request and response in full (`steps[].exchange`).

**Step 1 · model** (2.0 s)

<details><summary>Request: system prompt + 5 tools + 1 message(s) · 1169 tokens read</summary>

```json
{
  "type": "user",
  "content": {
    "question": "Is this supported in all major browsers today?",
    "selected_text": "stale-while-revalidate",
    "page": {
      "title": "HTTP caching - HTTP | MDN",
      "url": "https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching",
      "site": "developer.mozilla.org",
      "words": 4546
    }
  }
}
```

</details>


<details><summary>Response · 28 tokens out</summary>

```json
{
  "type": "call",
  "name": "search_page",
  "content": {
    "query": "stale-while-revalidate",
    "max_results": 4
  }
}
```

</details>

- `search_page` {"query":"stale-while-revalidate","max_results":4}
  → ok: {"page_title":"HTTP caching - HTTP | MDN","matches":[{"passage":"Stored HTTP responses have two states: fresh and stale. The fresh state usually indicates that the response is still valid and can be reused, while the stale state means that the cached response has already expired.","where":"about 14%…

**Step 2 · model** (2.8 s)

<details><summary>Request: 5 tools + 1 message(s) · continues from resp_01010a4… · 1468 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "page_title": "HTTP caching - HTTP | MDN",
      "matches": [
        {
          "passage": "Stored HTTP responses have two states: fresh and stale. The fresh state usually indicates that the response is still valid and can be reused, while the stale state means that the cached response has already expired.",
          "where": "about 14% into the page"
        },
        {
          "passage": "max-age=0 means that the response is immediately stale, and must-revalidate means that it must not be reused without revalidation once it is stale — so, in combination, the semantics seem to be the same as no-cache.",
          "where": "about 46% into the page"
        },
        {
          "passage": "It is also possible to ignore the standard HTTP Caching spec protocols in favor of explicit manipulation. For example, the following can be specified to opt-out of a private cache or proxy cache, while using your own strategy to cache only in a managed cache.",
          "where": "about 9% into the page"
        },
        {
          "passage": "For example, Varnish Cache uses VCL (Varnish Configuration Language, a type of DSL) logic to handle cache storage, while service workers in combination with the Cache API allow you to create that logic in JavaScript.",
          "where": "about 9% into the page"
        }
      ]
    }
  }
}
```

</details>


<details><summary>Response · 65 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "stale-while-revalidate Cache-Control browser support Chrome Firefox Safari current compatibility browsers",
    "num_results": 5
  }
}
```

</details>

- `web_search` {"query":"stale-while-revalidate Cache-Control browser support Chrome Firefox Safari current compatibility browsers","num_results":5}
  → ok: {"query":"stale-while-revalidate Cache-Control browser support Chrome Firefox Safari current compatibility browsers","results":[{"title":"headers HTTP header: Cache-Control: stale-while-revalidate | Can I use... Support tables for HTML5, CSS3, etc","url":"https://caniuse.com/mdn-http_headers_cache-c…

**Step 3 · model** (3.4 s)

<details><summary>Request: 5 tools + 1 message(s) · continues from resp_01010a4… · 2986 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "stale-while-revalidate Cache-Control browser support Chrome Firefox Safari current compatibility browsers",
      "results": [
        {
          "title": "headers HTTP header: Cache-Control: stale-while-revalidate | Can I use... Support tables for HTML5, CSS3, etc",
          "url": "https://caniuse.com/mdn-http_headers_cache-control_stale-while-revalidate",
          "published": null,
          "extract": "headers HTTP header: Cache-Control: stale-while-revalidate | Can I use... Support tables for HTML5, CSS3, etc ### headers HTTP header: Cache-Control: stale-while-revalidate - #### Global usage 95.48% + 0% = 95.48% #### IE 1. ❌ 6 - 10: Not supported 2. ❌ 11: Not supported #### Edge 1. ❌ 12 - 18: Not supported 2. ✅ 79 - 158: Supported 3. ✅ 159: Supported #### Firefox 1. ❌ 2 - 67: Not supported 2. ✅ 68 - 161: Supported 3. ✅ 162: Supported 4. ✅ 163 - 165: Supported #### Chrome 1. ❌ 4 - 74: Not supported 2. ✅ 75 - 158: Supported 3. ✅ 159: Supported 4. ✅ 160 - 162: Supported #### Safari 1. ❌ 3.1 - 13.1: Not supported 2. ✅ 14 - 27.2: Supported 3. ✅ 27.3: Supported 4. ✅ 27.4 - TP: Supported #### Opera 1. ❌ 10 - 141: Not supported 2. ❌ 142: Not supported #### Safari on iOS 1. ❌ 3.2 - 13.7: Not supported 2. ✅ 14 - 27.2: Supported 3. ✅ 27.3: Supported #### Opera Mini 1. ﹖ all: S"
        },
        {
          "title": "Cache Control Stale While Revalidate browser support at 94.8% | BaseWatch",
    …
```

</details>


<details><summary>Response · 143 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "read_url",
  "content": {
    "url": "https://caniuse.com/mdn-http_headers_cache-control_stale-while-revalidate"
  }
}
```

</details>

- `read_url` {"url":"https://caniuse.com/mdn-http_headers_cache-control_stale-while-revalidate"}
  → ok: {"title":"headers HTTP header: Cache-Control: stale-while-revalidate | Can I use... Support tables for HTML5, CSS3, etc","url":"https://caniuse.com/mdn-http_headers_cache-control_stale-while-revalidate","text":"headers HTTP header: Cache-Control: stale-while-revalidate | Can I use... Support tables …

**Step 4 · model** (5.9 s)

<details><summary>Request: 5 tools + 1 message(s) · continues from resp_01010a4… · 3838 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "title": "headers HTTP header: Cache-Control: stale-while-revalidate | Can I use... Support tables for HTML5, CSS3, etc",
      "url": "https://caniuse.com/mdn-http_headers_cache-control_stale-while-revalidate",
      "text": "headers HTTP header: Cache-Control: stale-while-revalidate | Can I use... Support tables for HTML5, CSS3, etc\n\n### headers HTTP header: Cache-Control: stale-while-revalidate \n\n- #### Global usage\n\n95.48% + 0% = 95.48%\n\n#### IE\n\n1. ❌ 6 - 10: Not supported\n2. ❌ 11: Not supported\n\n#### Edge\n\n1. ❌ 12 - 18: Not supported\n2. ✅ 79 - 158: Supported\n3. ✅ 159: Supported\n\n#### Firefox\n\n1. ❌ 2 - 67: Not supported\n2. ✅ 68 - 161: Supported\n3. ✅ 162: Supported\n4. ✅ 163 - 165: Supported\n\n#### Chrome\n\n1. ❌ 4 - 74: Not supported\n2. ✅ 75 - 158: Supported\n3. ✅ 159: Supported\n4. ✅ 160 - 162: Supported\n\n#### Safari\n\n1. ❌ 3.1 - 13.1: Not supported\n2. ✅ 14 - 27.2: Supported\n3. ✅ 27.3: Supported\n4. ✅ 27.4 - TP: Supported\n\n#### Opera\n\n1. ❌ 10 - 141: Not supported\n2. ❌ 142: Not supported\n\n#### Safari on iOS\n\n1. ❌ 3.2 - 13.7: Not supported\n2. ✅ 14 - 27.2: Supported\n3. ✅ 27.3: Supported\n\n#### Opera Mini\n\n1. ﹖ all: Support unknown\n\n#### Android Browser\n\n1. ❌ 2.1 - 4.4.4: Not supported\n2. ✅ 159: Supported\n\n#### Opera Mobile\n\n1. ❌ 12 - 12.1: Not supported\n2. ❌ 80: Not supported\n\n#### Chrome for Android\n\n1. ✅ 159: Supported\n\n#### Firefox for Andr…
```

</details>


<details><summary>Response · 465 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "give_answer",
  "content": {
    "title": "Browser support today",
    "sections": [
      {
        "heading": "Short answer",
        "body": "**Almost, but not literally all.** Current compatibility data lists support in Chrome 75+, Firefox 68+, Safari 14+, and Edge 79+. It lists Opera as unsupported, and older browser versions—including Internet Explorer—also lack support."
      },
      {
        "heading": "Practical takeaway",
        "body": "For the major browsers most sites target, `stale-while-revalidate` is broadly usable; compatibility data estimates about **95.5% global usage**. If Opera or older browsers matter to your audience, don’t rely on it as the only caching behavior."
      }
    ],
    "sources": [
      {
        "title": "headers HTTP header: Cache-Control: stale-while-revalidate | Can I use…",
        "url": "https://caniuse.com/mdn-http_headers_cache-control_stale-while-revalidate"
      }
    ],
    "from_page": true,
    "follow_ups": [
      "What does `stale-while-revalidate` do in practice?",
      "What happens in browsers that don’t support it?",
      "How does browser caching differ from a service worker cache?"
    ]
  }
}
```

</details>

- `give_answer` {"title":"Browser support today","sections":[{"heading":"Short answer","body":"**Almost, but not literally all.** Current compatibility data lists support in Chrome 75+, Firefox 68+, Safari 14+, and E…
  → ok: {"shown_to_user":true}

## Answer

### Browser support today

**Short answer**

**Almost, but not literally all.** Current compatibility data lists support in Chrome 75+, Firefox 68+, Safari 14+, and Edge 79+. It lists Opera as unsupported, and older browser versions—including Internet Explorer—also lack support.

**Practical takeaway**

For the major browsers most sites target, `stale-while-revalidate` is broadly usable; compatibility data estimates about **95.5% global usage**. If Opera or older browsers matter to your audience, don’t rely on it as the only caching behavior.

Sources:
- [headers HTTP header: Cache-Control: stale-while-revalidate | Can I use…](https://caniuse.com/mdn-http_headers_cache-control_stale-while-revalidate)

Follow-ups:
- What does `stale-while-revalidate` do in practice?
- What happens in browsers that don’t support it?
- How does browser caching differ from a service worker cache?

