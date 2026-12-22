# claude-haiku-5-5 · developer.mozilla.org

- Page: https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching
- Selected text: "stale-while-revalidate"
- Question: Is this supported in all major browsers today?
- Time: 9.0 s · model cost: $0.0020
- Tools used: search_page, web_search, read_url, give_answer

## Reasoning chain

Every request carries the system prompt, the tools and the whole conversation so far. Only what is new in each
request is listed here; the `.json` file next to this one has every request and response in full (`steps[].exchange`).

**Step 1 · model** (1.2 s)

<details><summary>Request: system prompt + 5 tools + 1 message(s), 1 new · 2089 tokens in</summary>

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

- `search_page` {"query":"stale-while-revalidate","max_results":5}
  → ok: {"page_title":"HTTP caching - HTTP | MDN","matches":[{"passage":"Stored HTTP responses have two states: fresh and stale. The fresh state usually indicates that the response is still valid and can be reused, while the stale state means that the cached response has already expired.","where":"about 14%…
- `web_search` {"query":"stale-while-revalidate Cache-Control browser compatibility MDN","num_results":3}
  → ok: {"query":"stale-while-revalidate Cache-Control browser compatibility MDN","results":[{"title":"headers HTTP header: Cache-Control: stale-while-revalidate | Can I use... Support tables for HTML5, CSS3, etc","url":"https://caniuse.com/mdn-http_headers_cache-control_stale-while-revalidate","published":…

**Step 2 · model** (2.5 s)

<details><summary>Request: system prompt + 5 tools + 3 message(s), 2 new · 4269 tokens in</summary>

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
          "extract": "headers HTTP header: Cache-Control: stale-while-revalidate | Can I use... Support tables for HTML5, CSS3, etc ### headers HTTP header: Cache-Control: stale-while-revalidate - #### Global usage 95.48% + 0% = 95.48% #### IE 1. ❌ 6 - 10: Not supported 2. ❌ 11: Not supported #### Edge 1. ❌ 12 - 18: Not supported 2. ✅ 79 - 158: Supported 3. ✅ 159: Supported #### Firefox 1. ❌ 2 - 67: Not supported 2. ✅ 68 - 161: Supported 3. ✅ 162: Supported 4. ✅ 163 - 165: Supported #### Chrome 1. ❌ 4 - 74: Not supported 2. ✅ 75 - 158: Supported 3. ✅ 159: Supported 4. ✅ 160 - 162: Supported #### Safari 1. ❌ 3.1 - 13.1: Not supported 2. ✅ 14 - 27.2: Supported 3. ✅ 27.3: Supported 4. ✅ 27.4 - TP: Supported #### Opera 1. ❌ 10 - 141: Not supported 2. ❌ 142: Not supported #### Safari on iOS 1. ❌ 3.2 - 13.7: Not supported 2. ✅ 14 - 27.2: Supported 3. ✅ 27.3: Supported #### Opera Mini 1. ﹖ all: S"
        },
        {
          "title": "Cache-Control header - HTTP | MDN",
          "url": "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/C…
```

</details>


<details><summary>Response · 332 tokens out</summary>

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

**Step 3 · model** (4.6 s)

<details><summary>Request: system prompt + 5 tools + 5 message(s), 2 new · 5771 tokens in</summary>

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
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "title": "headers HTTP header: Cache-Control: stale-while-revalidate | Can I use... Support tables for HTML5, CSS3, etc",
      "url": "https://caniuse.com/mdn-http_headers_cache-control_stale-while-revalidate",
      "text": "headers HTTP header: Cache-Control: stale-while-revalidate | Can I use... Support tables for HTML5, CSS3, etc\n\n### headers HTTP header: Cache-Control: stale-while-revalidate \n\n- #### Global usage\n\n95.48% + 0% = 95.48%\n\n#### IE\n\n1. ❌ 6 - 10: Not supported\n2. ❌ 11: Not supported\n\n#### Edge\n\n1. ❌ 12 - 18: Not supported\n2. ✅ 79 - 158: Supported\n3. ✅ 159: Supported\n\n#### Firefox\n\n1. ❌ 2 - 67: Not supported\n2. ✅ 68 - 161: Supported\n3. ✅ 162: Supported\n4. ✅ 163 - 165: Supported\n\n#### Chrome\n\n1. ❌ 4 - 74: Not supported\n2. ✅ 75 - 158: Supported\n3. ✅ 159: Supported\n4. ✅ 160 - 162: Supported\n\n#### Safari\n\n1. ❌ 3.1 - 13.1: Not supported\n2. ✅ 14 - 27.2: Supported\n3. ✅ 27.3: Supported\n4. ✅ 27.4 - TP: Supported\n\n#### Opera\n\n1. ❌ 10 - 141: Not supported\n2. ❌ 142: Not supported\n\n#### Safari on iOS\n\n1. ❌ 3.2 - 13.7: Not supported\n2. ✅ 14 - 27.2: Supported\n3. ✅ 27.3: Supported\n\n#### Opera Mini\n\n1. ﹖ all: Support unknown\n\n#### Android Browser\n\n1. ❌ 2.1 - 4.4.4: Not supported\n2. ✅ 159: Supported\n\n#### Opera Mobile\n\n1. ❌ 12 - 12.1: Not supported\n2. ❌ 80: Not supported\n\n#### Chrome for Android\n\n1. ✅ 159: Supported\n\n#### Firefox for Andr…
```

</details>


<details><summary>Response · 993 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "give_answer",
  "content": {
    "title": "stale-while-revalidate: browser support today",
    "sections": [
      {
        "heading": "Short answer",
        "body": "Yes for the main browsers. Per Can I use, Chrome (75+), Edge (79+, Chromium-based), Firefox (68+) and Safari (14+, including iOS Safari) all support `Cache-Control: stale-while-revalidate`. The page you're reading doesn't cover browser support, so this comes from the outside source below."
      },
      {
        "heading": "Caveat on Opera",
        "body": "Can I use lists Opera (desktop) and Opera Mobile as not supported. That conflicts with Opera being Chromium-based, since Chrome has supported the directive since 75. I think this is likely a data error, but I couldn't confirm it, so check Opera directly before relying on it."
      },
      {
        "heading": "What the page says",
        "body": "The MDN caching guide explains the fresh and stale states but doesn't document this directive's browser support. MDN's Cache-Control header page is marked Baseline, but that covers the header in general, not this specific directive."
      },
      {
        "heading": "Practical note",
        "body": "Support here means the browser's HTTP cache honors the directive. Shared caches and CDNs may still handle it differently, so test your actual setup."
      }
    ],
    "sources": [
      {
        "title": "headers HTTP header: Cache-Control: stale-while-revalidate | Can I use",…
```

</details>

- `give_answer` {"title":"stale-while-revalidate: browser support today","sections":[{"heading":"Short answer","body":"Yes for the main browsers. Per Can I use, Chrome (75+), Edge (79+, Chromium-based), Firefox (68+)…
  → ok: {"shown_to_user":true}

## Answer

### stale-while-revalidate: browser support today

**Short answer**

Yes for the main browsers. Per Can I use, Chrome (75+), Edge (79+, Chromium-based), Firefox (68+) and Safari (14+, including iOS Safari) all support `Cache-Control: stale-while-revalidate`. The page you're reading doesn't cover browser support, so this comes from the outside source below.

**Caveat on Opera**

Can I use lists Opera (desktop) and Opera Mobile as not supported. That conflicts with Opera being Chromium-based, since Chrome has supported the directive since 75. I think this is likely a data error, but I couldn't confirm it, so check Opera directly before relying on it.

**What the page says**

The MDN caching guide explains the fresh and stale states but doesn't document this directive's browser support. MDN's Cache-Control header page is marked Baseline, but that covers the header in general, not this specific directive.

**Practical note**

Support here means the browser's HTTP cache honors the directive. Shared caches and CDNs may still handle it differently, so test your actual setup.

Sources:
- [headers HTTP header: Cache-Control: stale-while-revalidate | Can I use](https://caniuse.com/mdn-http_headers_cache-control_stale-while-revalidate)
- [Keeping things fresh with stale-while-revalidate | web.dev](https://web.dev/articles/stale-while-revalidate)

Follow-ups:
- How do I set stale-while-revalidate alongside max-age?
- Does stale-while-revalidate work with CDNs like Cloudflare or Fastly?
- What is the difference between stale-while-revalidate and stale-if-error?

