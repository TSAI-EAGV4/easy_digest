# gpt-6-luna · developer.mozilla.org

- Tab: Ask
- Page: https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching
- Selected text: "stale-while-revalidate"
- Question: Is this supported in all major browsers today?
- Time: 14.6 s · model cost: $0.0011
- Tools used: search_page, web_search, read_url, give_answer

## Reasoning chain

The first request carries the system prompt, the tools and the question. Later ones send only what is new: the provider
keeps the conversation (OpenAI `previous_response_id`, Anthropic message threads) and the model reads all of it.
The `.json` file next to this one has every request and response in full (`steps[].exchange`).

**Step 1 · model** (1.7 s)

<details><summary>Request: system prompt + 6 tools + 1 message(s) · 1306 tokens read</summary>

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

- `search_page` (extension) {"query":"stale-while-revalidate","max_results":4}
  → ok: {"page_title":"HTTP caching - HTTP | MDN","matches":[{"passage":"Stored HTTP responses have two states: fresh and stale. The fresh state usually indicates that the response is still valid and can be reused, while the stale state means that the cached response has already expired.","where":"about 14%…

**Step 2 · model** (2.9 s)

<details><summary>Request: 6 tools + 1 message(s) · continues from resp_030f738… · 1605 tokens read</summary>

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


<details><summary>Response · 123 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "stale-while-revalidate Cache-Control browser support Chrome Firefox Safari support compatibility 2025 MDN caniuse",
    "num_results": 5
  }
}
```

</details>

- `web_search` (extension) {"query":"stale-while-revalidate Cache-Control browser support Chrome Firefox Safari support compatibility 2025 MDN caniuse","num_results":5}
  → ok: {"query":"stale-while-revalidate Cache-Control browser support Chrome Firefox Safari support compatibility 2025 MDN caniuse","results":[{"title":"headers HTTP header: Cache-Control: stale-while-revalidate | Can I use... Support tables for HTML5, CSS3, etc","url":"https://caniuse.com/mdn-http_headers…

**Step 3 · model** (3.5 s)

<details><summary>Request: 6 tools + 1 message(s) · continues from resp_030f738… · 3219 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "stale-while-revalidate Cache-Control browser support Chrome Firefox Safari support compatibility 2025 MDN caniuse",
      "results": [
        {
          "title": "headers HTTP header: Cache-Control: stale-while-revalidate | Can I use... Support tables for HTML5, CSS3, etc",
          "url": "https://caniuse.com/mdn-http_headers_cache-control_stale-while-revalidate",
          "published": null,
          "extract": "headers HTTP header: Cache-Control: stale-while-revalidate | Can I use... Support tables for HTML5, CSS3, etc ### headers HTTP header: Cache-Control: stale-while-revalidate Widely available across major browsers Usage - #### Global 95.48% Current aligned Usage relative Date relative #### Chrome 4 - 74 : Not supported 75 - 158 : Supported 159 : Supported 160 - 162 : Supported #### Edge * 12 - 18 : Not supported 79 - 158 : Supported 159 : Supported #### Safari 3.1 - 13.1 : Not supported 14 - 27.2 : Supported 27.3 : Supported 27.4 - TP : Supported #### Firefox 2 - 67 : Not supported 68 - 161 : Supported 162 : Supported 163 - 165 : Supported #### Opera 10 - 141 : Not supported 142 : Not supported #### IE ⚠️ * 6 - 10 : Not supported 11 : Not supported #### Chrome for Android 159 : Supported #### Safari on"
        },
        {
          "title": "Keeping things fresh with stale-while-revalidate | Articles | web.dev",
          "url": "https://web.dev/articles/stale-while-revalidate",
 …
```

</details>


<details><summary>Response · 233 tokens out</summary>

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
{
  "type": "call",
  "name": "read_url",
  "content": {
    "url": "https://web.dev/articles/stale-while-revalidate"
  }
}
```

</details>

- `read_url` (extension) {"url":"https://caniuse.com/mdn-http_headers_cache-control_stale-while-revalidate"}
  → ok: {"title":"headers HTTP header: Cache-Control: stale-while-revalidate | Can I use... Support tables for HTML5, CSS3, etc","url":"https://caniuse.com/mdn-http_headers_cache-control_stale-while-revalidate","text":"headers HTTP header: Cache-Control: stale-while-revalidate | Can I use... Support tables …
- `read_url` (extension) {"url":"https://web.dev/articles/stale-while-revalidate"}
  → ok: {"title":"Keeping things fresh with stale-while-revalidate | Articles | web.dev","url":"https://web.dev/articles/stale-while-revalidate","text":"Keeping things fresh with stale-while-revalidate | Articles | web.dev\n\n Keeping things fresh with stale-while-revalidate\n\nAn additional tool to help yo…

**Step 4 · model** (5.2 s)

<details><summary>Request: 6 tools + 2 message(s) · continues from resp_030f738… · 5470 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "title": "headers HTTP header: Cache-Control: stale-while-revalidate | Can I use... Support tables for HTML5, CSS3, etc",
      "url": "https://caniuse.com/mdn-http_headers_cache-control_stale-while-revalidate",
      "text": "headers HTTP header: Cache-Control: stale-while-revalidate | Can I use... Support tables for HTML5, CSS3, etc\n\n### headers HTTP header: Cache-Control: stale-while-revalidate\n\nWidely available across major browsers\n\n Usage \n\n- #### Global \n\n 95.48% \n\n Current aligned Usage relative Date relative \n\n#### Chrome \n\n 4 - 74 : Not supported \n\n 75 - 158 : Supported \n\n 159 : Supported \n\n 160 - 162 : Supported \n\n#### Edge * \n\n 12 - 18 : Not supported \n\n 79 - 158 : Supported \n\n 159 : Supported \n\n#### Safari \n\n 3.1 - 13.1 : Not supported \n\n 14 - 27.2 : Supported \n\n 27.3 : Supported \n\n 27.4 - TP : Supported \n\n#### Firefox \n\n 2 - 67 : Not supported \n\n 68 - 161 : Supported \n\n 162 : Supported \n\n 163 - 165 : Supported \n\n#### Opera \n\n 10 - 141 : Not supported \n\n 142 : Not supported \n\n#### IE ⚠️ * \n\n 6 - 10 : Not supported \n\n 11 : Not supported \n\n#### Chrome for Android \n\n 159 : Supported \n\n#### Safari on iOS * \n\n 3.2 - 13.7 : Not supported \n\n 14 - 27.2 : Supported \n\n 27.3 : Supported \n\n#### Samsung Internet \n\n 4 - 10.1 : Not supported \n\n 11.1 - 30 : Supported \n\n 31 : Supported \n\n#### Opera Mobile \n\n 12 - 12.1 : Not…
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "title": "Keeping things fresh with stale-while-revalidate | Articles | web.dev",
      "url": "https://web.dev/articles/stale-while-revalidate",
      "text": "Keeping things fresh with stale-while-revalidate | Articles | web.dev\n\n Keeping things fresh with stale-while-revalidate\n\nAn additional tool to help you balance immediacy and freshness when serving your web app.\n\n Jeff Posnick \n\nCaution: One or more demos on this page no longer work, as Glitch has ended hosting.\n\n## What shipped?\n\n`stale-while-revalidate` helps developers balance between immediacy— loading cached content right away—and freshness— ensuring updates to the cached content are used in the future. If you maintain a third-party web service or library that updates on a regular schedule, or your first-party assets tend to have short lifetimes, then `stale-while-revalidate` may be a useful addition to your existing caching policies.\n\nSupport for setting `stale-while-revalidate` alongside `max-age` in your `Cache-Control` response header is available in Chrome 75 and Firefox 68.\n\nBrowsers that don't support `stale-while-revalidate` will silently ignore that configuration value, and use `max-age`, as I'll explain shortly…\n\n## What's it mean?\n\nLet's break down `stale-while-revalidate` into two parts: the idea that a cached response might be stale, and the process of revalidation.\n\nFirst, how does the browser know whether…
```

</details>


<details><summary>Response · 533 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "give_answer",
  "content": {
    "title": "Browser support",
    "sections": [
      {
        "heading": "Short answer",
        "body": "**Yes—among the major current browsers, broadly.** Compatibility data lists support in Chrome 75+, Firefox 68+, Safari 14+, and Edge 79+. Older versions may not support it, and support is less consistent in some less-common browsers."
      },
      {
        "heading": "Practical fallback",
        "body": "If a browser doesn’t recognize `stale-while-revalidate`, it can ignore that directive and still use the `max-age` part of the `Cache-Control` header; it just won’t get the stale-response/background-revalidation behavior. This is about the HTTP `Cache-Control` directive, not a custom service-worker strategy."
      }
    ],
    "sources": [
      {
        "title": "Can I use: Cache-Control: stale-while-revalidate",
        "url": "https://caniuse.com/mdn-http_headers_cache-control_stale-while-revalidate"
      },
      {
        "title": "web.dev: Keeping things fresh with stale-while-revalidate",
        "url": "https://web.dev/articles/stale-while-revalidate"
      }
    ],
    "from_page": false,
    "follow_ups": [
      "What does `stale-while-revalidate` do in practice?",
      "What `Cache-Control` header would be a safe starting point?",
      "How does this differ from the service-worker strategy with the same name?"
    ]
  }
}
```

</details>

- `give_answer` (extension) {"title":"Browser support","sections":[{"heading":"Short answer","body":"**Yes—among the major current browsers, broadly.** Compatibility data lists support in Chrome 75+, Firefox 68+, Safari 14+, and…
  → ok: {"shown_to_user":true}

## Answer

### Browser support

**Short answer**

**Yes—among the major current browsers, broadly.** Compatibility data lists support in Chrome 75+, Firefox 68+, Safari 14+, and Edge 79+. Older versions may not support it, and support is less consistent in some less-common browsers.

**Practical fallback**

If a browser doesn’t recognize `stale-while-revalidate`, it can ignore that directive and still use the `max-age` part of the `Cache-Control` header; it just won’t get the stale-response/background-revalidation behavior. This is about the HTTP `Cache-Control` directive, not a custom service-worker strategy.

Sources:
- [Can I use: Cache-Control: stale-while-revalidate](https://caniuse.com/mdn-http_headers_cache-control_stale-while-revalidate)
- [web.dev: Keeping things fresh with stale-while-revalidate](https://web.dev/articles/stale-while-revalidate)

Follow-ups:
- What does `stale-while-revalidate` do in practice?
- What `Cache-Control` header would be a safe starting point?
- How does this differ from the service-worker strategy with the same name?

