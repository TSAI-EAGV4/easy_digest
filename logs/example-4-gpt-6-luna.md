# gpt-6-luna · developer.mozilla.org

- Page: https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching
- Selected text: "stale-while-revalidate"
- Question: Is this supported in all major browsers today?
- Time: 6.6 s · model cost: $0.0008
- Tools used: search_page, web_search, give_answer

## Reasoning chain

Every request carries the system prompt, the tools and the whole conversation so far. Only what is new in each
request is listed here; the `.json` file next to this one has every request and response in full (`steps[].exchange`).

**Step 1 · model** (0.4 s)

<details><summary>Request: system prompt + 6 tools + 1 message(s), 1 new · 1017 tokens in</summary>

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


<details><summary>Response · 32 tokens out</summary>

```json
{
  "type": "call",
  "name": "search_page",
  "content": {
    "query": "stale-while-revalidate browser support supported browsers",
    "max_results": 5
  }
}
```

</details>

- `search_page` {"query":"stale-while-revalidate browser support supported browsers","max_results":5}
  → ok: {"page_title":"HTTP caching - HTTP | MDN","matches":[{"passage":"However, since CT (certificate transparency) has become widespread in recent years, and some browsers only allow certificates issued with an SCT (signed certificate timestamp), this method requires the application of an enterprise poli…

**Step 2 · model** (1.5 s)

<details><summary>Request: system prompt + 6 tools + 3 message(s), 2 new · 1454 tokens in</summary>

```json
{
  "type": "call",
  "name": "search_page",
  "content": {
    "query": "stale-while-revalidate browser support supported browsers",
    "max_results": 5
  }
}
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "page_title": "HTTP caching - HTTP | MDN",
      "matches": [
        {
          "passage": "However, since CT (certificate transparency) has become widespread in recent years, and some browsers only allow certificates issued with an SCT (signed certificate timestamp), this method requires the application of an enterprise policy. In such a controlled environment, there is no need to worry about the proxy cache being \"out of date and not updated\".",
          "where": "about 7% into the page"
        },
        {
          "passage": "Stored HTTP responses have two states: fresh and stale. The fresh state usually indicates that the response is still valid and can be reused, while the stale state means that the cached response has already expired.",
          "where": "about 14% into the page"
        },
        {
          "passage": "Note: The no-cache directive (or equivalent, such as max-age=0, must-revalidate) does not guarantee revalidation for history navigations — such as those made using the Back button. If the back/forward cache (bfcache) is used, the browser restores a snapshot of the page without revalidating. Even when bfcache is not used, the browser may still serve the cached response without revalidating. This is allowed by the specification because history navigations are usually treated as restoring a snapshot of a historical session and not a new request for a previously visited page.…
```

</details>


<details><summary>Response · 80 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "stale-while-revalidate HTTP Cache-Control browser support Chrome Firefox Safari support 2025",
    "num_results": 5
  }
}
```

</details>

- `web_search` {"query":"stale-while-revalidate HTTP Cache-Control browser support Chrome Firefox Safari support 2025","num_results":5}
  → ok: {"query":"stale-while-revalidate HTTP Cache-Control browser support Chrome Firefox Safari support 2025","results":[{"title":"headers HTTP header: Cache-Control: stale-while-revalidate | Can I use... Support tables for HTML5, CSS3, etc","url":"https://caniuse.com/mdn-http_headers_cache-control_stale-…

**Step 3 · model** (1.5 s)

<details><summary>Request: system prompt + 6 tools + 6 message(s), 3 new · 3010 tokens in</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "stale-while-revalidate HTTP Cache-Control browser support Chrome Firefox Safari support 2025",
    "num_results": 5
  }
}
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "stale-while-revalidate HTTP Cache-Control browser support Chrome Firefox Safari support 2025",
      "results": [
        {
          "title": "headers HTTP header: Cache-Control: stale-while-revalidate | Can I use... Support tables for HTML5, CSS3, etc",
          "url": "https://caniuse.com/mdn-http_headers_cache-control_stale-while-revalidate",
          "published": null,
          "extract": "headers HTTP header: Cache-Control: stale-while-revalidate | Can I use... Support tables for HTML5, CSS3, etc ### headers HTTP header: Cache-Control: stale-while-revalidate - #### Global usage 95.48% + 0% = 95.48% #### IE 1. ❌ 6 - 10: Not supported 2. ❌ 11: Not supported #### Edge 1. ❌ 12 - 18: Not supported 2. ✅ 79 - 158: Supported 3. ✅ 159: Supported #### Firefox 1. ❌ 2 - 67: Not supported 2. ✅ 68 - 161: Supported 3. ✅ 162: Supported 4. ✅ 163 - 165: Supported #### Chrome 1. ❌ 4 - 74: Not supported 2. ✅ 75 - 158: Supported 3. ✅ 159: Supported 4. ✅ 160 - 162: Supported #### Safari 1. ❌ 3.1 - 13.1: Not supported 2. ✅ 14 - 27.2: Supported 3. ✅ 27.3: Supported 4. ✅ 27.4 - TP: Supported #### Opera 1. ❌ 10 - 141: Not supported 2. ❌ 142: Not supported #### Safari on iOS 1. ❌ 3.2 - 13.7: Not supported 2. ✅ 14 - 27.2: Supported 3. ✅ 27.3: Supported #### Opera Mini 1. ﹖ all: S"
        },
        {
          "title": "Keeping things fresh with stale-while-revalidate  |  Articles  |  web.dev",
          "url": …
```

</details>


<details><summary>Response · 200 tokens out</summary>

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
    "max_results": 4
  }
}
```

</details>

- `search_page` {"query":"stale-while-revalidate","max_results":4}
  → ok: {"page_title":"HTTP caching - HTTP | MDN","matches":[{"passage":"Stored HTTP responses have two states: fresh and stale. The fresh state usually indicates that the response is still valid and can be reused, while the stale state means that the cached response has already expired.","where":"about 14%…

**Step 4 · model** (2.6 s)

<details><summary>Request: system prompt + 6 tools + 9 message(s), 3 new · 3481 tokens in</summary>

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
    "max_results": 4
  }
}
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


<details><summary>Response · 341 tokens out</summary>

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
        "body": "**Nearly all major browsers support it, but not literally all.** Current compatibility data lists support in Chrome, Firefox, Safari, Edge, and iOS Safari. Opera is listed as unsupported, and older browser versions lack support."
      },
      {
        "heading": "Practical takeaway",
        "body": "For broad coverage, `stale-while-revalidate` is generally usable in modern browsers; if Opera or older clients matter, test your target audience and consider a fallback caching strategy. This refers to the `Cache-Control` HTTP directive."
      }
    ],
    "sources": [
      {
        "title": "Can I use: Cache-Control stale-while-revalidate",
        "url": "https://caniuse.com/mdn-http_headers_cache-control_stale-while-revalidate"
      }
    ],
    "from_page": false,
    "follow_ups": []
  }
}
```

</details>

- `give_answer` {"title":"Browser support","sections":[{"heading":"Short answer","body":"**Nearly all major browsers support it, but not literally all.** Current compatibility data lists support in Chrome, Firefox, S…
  → ok: {"shown_to_user":true}

## Answer

### Browser support

**Short answer**

**Nearly all major browsers support it, but not literally all.** Current compatibility data lists support in Chrome, Firefox, Safari, Edge, and iOS Safari. Opera is listed as unsupported, and older browser versions lack support.

**Practical takeaway**

For broad coverage, `stale-while-revalidate` is generally usable in modern browsers; if Opera or older clients matter, test your target audience and consider a fallback caching strategy. This refers to the `Cache-Control` HTTP directive.

Sources:
- [Can I use: Cache-Control stale-while-revalidate](https://caniuse.com/mdn-http_headers_cache-control_stale-while-revalidate)

