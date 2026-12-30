# claude-haiku-5-5 · developer.mozilla.org

- Tab: Ask
- Page: https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching
- Selected text: "stale-while-revalidate"
- Question: Is this supported in all major browsers today?
- Time: 8.8 s · model cost: $0.0011
- Tools used: search_page, web_search, give_answer

## Reasoning chain

The first request carries the system prompt, the tools and the question. Later ones send only what is new: the provider
keeps the conversation (OpenAI `previous_response_id`, Anthropic message threads) and the model reads all of it.
The `.json` file next to this one has every request and response in full (`steps[].exchange`).

**Step 1 · model** (1.4 s)

<details><summary>Request: system prompt + 6 tools + 1 message(s) · 2725 tokens read</summary>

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
    },
    "server": "connected"
  }
}
```

</details>


<details><summary>Response · 198 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "search_page",
  "content": {
    "query": "stale-while-revalidate",
    "max_results": 5
  }
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "stale-while-revalidate Cache-Control browser compatibility MDN",
    "num_results": 3
  }
}
```

</details>

- `search_page` (extension) {"query":"stale-while-revalidate","max_results":5}
  → ok: {"page_title":"HTTP caching - HTTP | MDN","matches":[{"passage":"Stored HTTP responses have two states: fresh and stale. The fresh state usually indicates that the response is still valid and can be reused, while the stale state means that the cached response has already expired.","where":"about 14%…
- `web_search` (MCP server) {"query":"stale-while-revalidate Cache-Control browser compatibility MDN","num_results":3}
  → ok: {"query":"stale-while-revalidate Cache-Control browser compatibility MDN","results":[{"title":"headers HTTP header: Cache-Control: stale-while-revalidate | Can I use... Support tables for HTML5, CSS3, etc","url":"https://caniuse.com/mdn-http_headers_cache-control_stale-while-revalidate","published":…

**Step 2 · model** (6.9 s)

<details><summary>Request: 1 message(s) · continues from msg_011CiXvo… · 4746 tokens read</summary>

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
        },
        {
          "passage": "It is heuristically known that content which has not been updated …
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "stale-while-revalidate Cache-Control browser compatibility MDN",
      "results": [
        {
          "title": "headers HTTP header: Cache-Control: stale-while-revalidate | Can I use... Support tables for HTML5, CSS3, etc",
          "url": "https://caniuse.com/mdn-http_headers_cache-control_stale-while-revalidate",
          "published": null,
          "extract": "headers HTTP header: Cache-Control: stale-while-revalidate | Can I use... Support tables for HTML5, CSS3, etc ### headers HTTP header: Cache-Control: stale-while-revalidate Widely available across major browsers Usage - #### Global 95.48% Current aligned Usage relative Date relative #### Chrome 4 - 74 : Not supported 75 - 158 : Supported 159 : Supported 160 - 162 : Supported #### Edge * 12 - 18 : Not supported 79 - 158 : Supported 159 : Supported #### Safari 3.1 - 13.1 : Not supported 14 - 27.2 : Supported 27.3 : Supported 27.4 - TP : Supported #### Firefox 2 - 67 : Not supported 68 - 161 : Supported 162 : Supported 163 - 165 : Supported #### Opera 10 - 141 : Not supported 142 : Not supported #### IE ⚠️ * 6 - 10 : Not supported 11 : Not supported #### Chrome for Android 159 : Supported #### Safari on"
        },
        {
          "title": "Cache-Control header - HTTP | MDN",
          "url": "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cache-Control",
          "published": "2026-12-16",
          "extrac…
```

</details>


<details><summary>Response · 1406 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "give_answer",
  "content": {
    "title": "stale-while-revalidate browser support",
    "sections": [
      {
        "heading": "Short answer",
        "body": "Yes, in current versions of Chrome, Edge, Firefox and Safari. Opera is the exception in the one table I found, and that table looks inconsistent, so check it before relying on Opera. This is support for the Cache-Control directive, not for a JavaScript API."
      },
      {
        "heading": "What the page says",
        "body": "I searched the MDN page for \"stale-while-revalidate\" and found no match. It covers the fresh and stale states in general, but not this directive. So the support details below come from the web, not from the page."
      },
      {
        "heading": "Support by browser (from web sources)",
        "body": "- **Chrome:** from version 75 (the web.dev article says Chrome 75 is where it shipped).\n- **Firefox:** from version 68.\n- **Edge:** from version 79 (Chromium-based).\n- **Safari:** from version 14 (desktop Safari; the Can I use table lists Safari 14 to 27.2 as supported).\n- **Opera:** the Can I use table marks Opera 142 as not supported. Opera is Chromium-based, so this entry may be out of date. Check Opera's current release notes or the live table.\n- **Old browsers:** IE 6 to 11 and old Chrome, Firefox, Safari and Edge versions do not support it."
      },
      {
        "heading": "Overall",
        "body": "Can I use puts global support at about 9…
```

</details>

- `give_answer` (extension) {"title":"stale-while-revalidate browser support","sections":[{"heading":"Short answer","body":"Yes, in current versions of Chrome, Edge, Firefox and Safari. Opera is the exception in the one table I …
  → ok: {"shown_to_user":true}

## Answer

### stale-while-revalidate browser support

**Short answer**

Yes, in current versions of Chrome, Edge, Firefox and Safari. Opera is the exception in the one table I found, and that table looks inconsistent, so check it before relying on Opera. This is support for the Cache-Control directive, not for a JavaScript API.

**What the page says**

I searched the MDN page for "stale-while-revalidate" and found no match. It covers the fresh and stale states in general, but not this directive. So the support details below come from the web, not from the page.

**Support by browser (from web sources)**

- **Chrome:** from version 75 (the web.dev article says Chrome 75 is where it shipped).
- **Firefox:** from version 68.
- **Edge:** from version 79 (Chromium-based).
- **Safari:** from version 14 (desktop Safari; the Can I use table lists Safari 14 to 27.2 as supported).
- **Opera:** the Can I use table marks Opera 142 as not supported. Opera is Chromium-based, so this entry may be out of date. Check Opera's current release notes or the live table.
- **Old browsers:** IE 6 to 11 and old Chrome, Firefox, Safari and Edge versions do not support it.

**Overall**

Can I use puts global support at about 95% of users, labeled "widely available". The MDN Cache-Control page shows Baseline "Widely available" for the header since July 2015, but that badge covers the header overall, not this one directive. Browser versions in this answer come from search extracts and may have changed since they were written.

Sources:
- [Can I use: Cache-Control stale-while-revalidate](https://caniuse.com/mdn-http_headers_cache-control_stale-while-revalidate)
- [Keeping things fresh with stale-while-revalidate (web.dev)](https://web.dev/articles/stale-while-revalidate)
- [Cache-Control header - HTTP | MDN](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cache-Control)

Follow-ups:
- How do I set stale-while-revalidate alongside max-age in a Cache-Control header?
- What does Opera's support status look like in the current Can I use data?
- How does stale-while-revalidate compare with the service worker approach in the Cache API?

