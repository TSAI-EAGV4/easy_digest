# claude-haiku-5-5 · developer.mozilla.org

- Page: https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching
- Selected text: "stale-while-revalidate"
- Question: Is this supported in all major browsers today?
- Time: 9.7 s · model cost: $0.0012
- Tools used: search_page, web_search, give_answer

## Reasoning chain

The first request carries the system prompt, the tools and the question. Later ones send only what is new: the provider
keeps the conversation (OpenAI `previous_response_id`, Anthropic message threads) and the model reads all of it.
The `.json` file next to this one has every request and response in full (`steps[].exchange`).

**Step 1 · model** (1.4 s)

<details><summary>Request: system prompt + 11 tools + 1 message(s) · 4811 tokens read</summary>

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


<details><summary>Response · 206 tokens out</summary>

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
    "query": "Cache-Control stale-while-revalidate browser support MDN compatibility",
    "num_results": 4
  }
}
```

</details>

- `search_page` (extension) {"query":"stale-while-revalidate","max_results":5}
  → ok: {"page_title":"HTTP caching - HTTP | MDN","matches":[{"passage":"Stored HTTP responses have two states: fresh and stale. The fresh state usually indicates that the response is still valid and can be reused, while the stale state means that the cached response has already expired.","where":"about 14%…
- `web_search` (MCP server) {"query":"Cache-Control stale-while-revalidate browser support MDN compatibility","num_results":4}
  → ok: {"query":"Cache-Control stale-while-revalidate browser support MDN compatibility","results":[{"title":"headers HTTP header: Cache-Control: stale-while-revalidate | Can I use... Support tables for HTML5, CSS3, etc","url":"https://caniuse.com/mdn-http_headers_cache-control_stale-while-revalidate","pub…

**Step 2 · model** (6.8 s)

<details><summary>Request: 1 message(s) · continues from msg_011CiXjc… · 7292 tokens read</summary>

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
      "query": "Cache-Control stale-while-revalidate browser support MDN compatibility",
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
         …
```

</details>


<details><summary>Response · 1334 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "give_answer",
  "content": {
    "title": "stale-while-revalidate browser support today",
    "sections": [
      {
        "heading": "Short answer",
        "body": "Mostly yes, but not literally every browser. Caniuse lists the `stale-while-revalidate` Cache-Control directive as supported in current Chrome, Edge, Firefox and Safari. Its data marks Opera as not supported, which is probably out of date for a Chromium-based browser, so I could not confirm Opera either way."
      },
      {
        "heading": "Current versions (per Can I use)",
        "body": "- **Chrome:** supported from 75 onward.\n- **Edge:** supported from 79 onward.\n- **Firefox:** supported from 68 onward.\n- **Safari:** supported from 14 onward.\n- **Opera:** listed as not supported, including version 142. This looks like a data lag, so check Opera directly.\n- **Internet Explorer:** not supported (6 to 11)."
      },
      {
        "heading": "What the page says",
        "body": "The MDN caching guide does not give a browser support table for this directive. Its search hits only cover the fresh and stale states and the `max-age` and `must-revalidate` directives. The 'Baseline: Widely available' badge on MDN's Cache-Control reference applies to the header as a whole, not to this one directive."
      },
      {
        "heading": "Caveats",
        "body": "- Support here means the browser's own HTTP cache honours the directive. CDNs and proxies support it more widely,…
```

</details>

- `give_answer` (extension) {"title":"stale-while-revalidate browser support today","sections":[{"heading":"Short answer","body":"Mostly yes, but not literally every browser. Caniuse lists the `stale-while-revalidate` Cache-Cont…
  → ok: {"shown_to_user":true}

## Answer

### stale-while-revalidate browser support today

**Short answer**

Mostly yes, but not literally every browser. Caniuse lists the `stale-while-revalidate` Cache-Control directive as supported in current Chrome, Edge, Firefox and Safari. Its data marks Opera as not supported, which is probably out of date for a Chromium-based browser, so I could not confirm Opera either way.

**Current versions (per Can I use)**

- **Chrome:** supported from 75 onward.
- **Edge:** supported from 79 onward.
- **Firefox:** supported from 68 onward.
- **Safari:** supported from 14 onward.
- **Opera:** listed as not supported, including version 142. This looks like a data lag, so check Opera directly.
- **Internet Explorer:** not supported (6 to 11).

**What the page says**

The MDN caching guide does not give a browser support table for this directive. Its search hits only cover the fresh and stale states and the `max-age` and `must-revalidate` directives. The 'Baseline: Widely available' badge on MDN's Cache-Control reference applies to the header as a whole, not to this one directive.

**Caveats**

- Support here means the browser's own HTTP cache honours the directive. CDNs and proxies support it more widely, and MDN's browser-compat-data notes that `stale-if-error` has little browser support.
- The Can I use table is a snapshot and was not checked against live browser releases.

Sources:
- [headers HTTP header: Cache-Control: stale-while-revalidate | Can I use](https://caniuse.com/mdn-http_headers_cache-control_stale-while-revalidate)
- [Keeping things fresh with stale-while-revalidate | web.dev](https://web.dev/articles/stale-while-revalidate)
- [HTTP Cache-Control stale-while-revalidate is standard (mdn/browser-compat-data #26895)](https://github.com/mdn/browser-compat-data/pull/26895)
- [Cache-Control header - HTTP | MDN](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cache-Control)

Follow-ups:
- How do I set stale-while-revalidate alongside max-age in a response?
- Does stale-while-revalidate also work with service worker caching or the Cache API?
- What does stale-if-error do, and which browsers support it?

