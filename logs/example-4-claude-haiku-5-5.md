# claude-haiku-5-5 · developer.mozilla.org

- Page: https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching
- Selected text: "stale-while-revalidate"
- Question: Is this supported in all major browsers today?
- Time: 8.0 s · model cost: $0.0012
- Tools used: search_page, web_search, give_answer

## Reasoning chain

The first request carries the system prompt, the tools and the question. Later ones send only what is new: the provider
keeps the conversation (OpenAI `previous_response_id`, Anthropic message threads) and the model reads all of it.
The `.json` file next to this one has every request and response in full (`steps[].exchange`).

**Step 1 · model** (1.2 s)

<details><summary>Request: system prompt + 5 tools + 1 message(s) · 2382 tokens read</summary>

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
    "query": "Cache-Control stale-while-revalidate browser support caniuse MDN",
    "num_results": 4
  }
}
```

</details>

- `search_page` {"query":"stale-while-revalidate","max_results":5}
  → ok: {"page_title":"HTTP caching - HTTP | MDN","matches":[{"passage":"Stored HTTP responses have two states: fresh and stale. The fresh state usually indicates that the response is still valid and can be reused, while the stale state means that the cached response has already expired.","where":"about 14%…
- `web_search` {"query":"Cache-Control stale-while-revalidate browser support caniuse MDN","num_results":4}
  → ok: {"query":"Cache-Control stale-while-revalidate browser support caniuse MDN","results":[{"title":"headers HTTP header: Cache-Control: stale-while-revalidate | Can I use... Support tables for HTML5, CSS3, etc","url":"https://caniuse.com/mdn-http_headers_cache-control_stale-while-revalidate","published…

**Step 2 · model** (6.2 s)

<details><summary>Request: 1 message(s) · continues from msg_011CiGjz… · 4997 tokens read</summary>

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
      "query": "Cache-Control stale-while-revalidate browser support caniuse MDN",
      "results": [
        {
          "title": "headers HTTP header: Cache-Control: stale-while-revalidate | Can I use... Support tables for HTML5, CSS3, etc",
          "url": "https://caniuse.com/mdn-http_headers_cache-control_stale-while-revalidate",
          "published": null,
          "extract": "headers HTTP header: Cache-Control: stale-while-revalidate | Can I use... Support tables for HTML5, CSS3, etc ### headers HTTP header: Cache-Control: stale-while-revalidate - #### Global usage 95.48% + 0% = 95.48% #### IE 1. ❌ 6 - 10: Not supported 2. ❌ 11: Not supported #### Edge 1. ❌ 12 - 18: Not supported 2. ✅ 79 - 158: Supported 3. ✅ 159: Supported #### Firefox 1. ❌ 2 - 67: Not supported 2. ✅ 68 - 161: Supported 3. ✅ 162: Supported 4. ✅ 163 - 165: Supported #### Chrome 1. ❌ 4 - 74: Not supported 2. ✅ 75 - 158: Supported 3. ✅ 159: Supported 4. ✅ 160 - 162: Supported #### Safari 1. ❌ 3.1 - 13.1: Not supported 2. ✅ 14 - 27.2: Supported 3. ✅ 27.3: Supported 4. ✅ 27.4 - TP: Supported #### Opera 1. ❌ 10 - 141: Not supported 2. ❌ 142: Not supported #### Safari on iOS 1. ❌ 3.2 - 13.7: Not supported 2. ✅ 14 - 27.2: Supported 3. ✅ 27.3: Supported #### Opera Mini 1. ﹖ all: S"
        },
        {
          "title": "Keeping things fresh with stale-while-revalidate  |  Articles  |  web.dev",
          "url": "https://web.dev/articles/st…
```

</details>


<details><summary>Response · 1355 tokens out</summary>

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
        "body": "Yes, for all major browsers except possibly Opera, where the sources disagree. The page itself doesn't cover browser support for this directive, so this comes from web sources, not the MDN page."
      },
      {
        "heading": "Support by browser (from web sources)",
        "body": "- **Chrome:** from 75\n- **Firefox:** from 68\n- **Safari** (including iOS Safari): from 14\n- **Edge:** from 79 (Chromium-based)\n- **Opera:** Can I Use lists it as unsupported, and BaseWatch says \"No support yet.\" Opera is Chromium-based, so it probably does support it, but I couldn't confirm this.\n- Can I Use puts global usage at about 95.5%."
      },
      {
        "heading": "What the page says",
        "body": "The MDN page explains the fresh and stale states of cached responses, but the search didn't find the directive itself. Its \"Baseline: Widely available\" badge is on the Cache-Control header in general, not on stale-while-revalidate specifically."
      }
    ],
    "sources": [
      {
        "title": "Cache Control Stale While Revalidate browser support - Can I use",
        "url": "https://caniuse.com/mdn-http_headers_cache-control_stale-while-revalidate"
      },
      {
        "title": "Cache Control Stale While Revalidate browser support at 94.8% | BaseWatch",
        "url": …
```

</details>

- `give_answer` {"title":"stale-while-revalidate browser support","sections":[{"heading":"Short answer","body":"Yes, for all major browsers except possibly Opera, where the sources disagree. The page itself doesn't c…
  → ok: {"shown_to_user":true}

## Answer

### stale-while-revalidate browser support

**Short answer**

Yes, for all major browsers except possibly Opera, where the sources disagree. The page itself doesn't cover browser support for this directive, so this comes from web sources, not the MDN page.

**Support by browser (from web sources)**

- **Chrome:** from 75
- **Firefox:** from 68
- **Safari** (including iOS Safari): from 14
- **Edge:** from 79 (Chromium-based)
- **Opera:** Can I Use lists it as unsupported, and BaseWatch says "No support yet." Opera is Chromium-based, so it probably does support it, but I couldn't confirm this.
- Can I Use puts global usage at about 95.5%.

**What the page says**

The MDN page explains the fresh and stale states of cached responses, but the search didn't find the directive itself. Its "Baseline: Widely available" badge is on the Cache-Control header in general, not on stale-while-revalidate specifically.

Sources:
- [Cache Control Stale While Revalidate browser support - Can I use](https://caniuse.com/mdn-http_headers_cache-control_stale-while-revalidate)
- [Cache Control Stale While Revalidate browser support at 94.8% | BaseWatch](https://basewatch.dev/feature/mdn-http_headers_Cache-Control_stale-while-revalidate)
- [Keeping things fresh with stale-while-revalidate | web.dev](https://web.dev/articles/stale-while-revalidate)
- [Cache-Control header - HTTP | MDN](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cache-Control)

Follow-ups:
- Which Opera versions actually support Cache-Control: stale-while-revalidate?
- How do I set stale-while-revalidate alongside max-age on my server or CDN?
- How does stale-while-revalidate interact with service worker caching?
- What does the MDN caching page say about the fresh and stale states?

