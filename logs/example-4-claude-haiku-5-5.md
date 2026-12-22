# claude-haiku-5-5 · developer.mozilla.org

- Page: https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching
- Selected text: "stale-while-revalidate"
- Question: Is this supported in all major browsers today?
- Time: 10.7 s · model cost: $0.0024
- Tools used: search_page, web_search, read_url, give_answer

## Reasoning chain

Every request carries the system prompt, the tools and the whole conversation so far. Only what is new in each
request is listed here; the `.json` file next to this one has every request and response in full (`steps[].exchange`).

**Step 1 · model** (1.6 s)

<details><summary>Request: system prompt + 6 tools + 1 message(s), 1 new · 2252 tokens in</summary>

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


<details><summary>Response · 233 tokens out</summary>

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
    "query": "Cache-Control stale-while-revalidate browser support MDN compatibility table",
    "num_results": 5
  }
}
```

</details>

- `search_page` {"query":"stale-while-revalidate","max_results":5}
  → ok: {"page_title":"HTTP caching - HTTP | MDN","matches":[{"passage":"Stored HTTP responses have two states: fresh and stale. The fresh state usually indicates that the response is still valid and can be reused, while the stale state means that the cached response has already expired.","where":"about 14%…
- `web_search` {"query":"Cache-Control stale-while-revalidate browser support MDN compatibility table","num_results":5}
  → ok: {"query":"Cache-Control stale-while-revalidate browser support MDN compatibility table","results":[{"title":"headers HTTP header: Cache-Control: stale-while-revalidate | Can I use... Support tables for HTML5, CSS3, etc","url":"https://caniuse.com/mdn-http_headers_cache-control_stale-while-revalidate…

**Step 2 · model** (3.3 s)

<details><summary>Request: system prompt + 6 tools + 3 message(s), 2 new · 5240 tokens in</summary>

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
    "query": "Cache-Control stale-while-revalidate browser support MDN compatibility table",
    "num_results": 5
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
      "query": "Cache-Control stale-while-revalidate browser support MDN compatibility table",
      "results": [
        {
          "title": "headers HTTP header: Cache-Control: stale-while-revalidate | Can I use... Support tables for HTML5, CSS3, etc",
          "url": "https://caniuse.com/mdn-http_headers_cache-control_stale-while-revalidate",
          "published": null,
          "extract": "headers HTTP header: Cache-Control: stale-while-revalidate | Can I use... Support tables for HTML5, CSS3, etc ### headers HTTP header: Cache-Control: stale-while-revalidate - #### Global usage 95.48% + 0% = 95.48% #### IE 1. ❌ 6 - 10: Not supported 2. ❌ 11: Not supported #### Edge 1. ❌ 12 - 18: Not supported 2. ✅ 79 - 158: Supported 3. ✅ 159: Supported #### Firefox 1. ❌ 2 - 67: Not supported 2. ✅ 68 - 161: Supported 3. ✅ 162: Supported 4. ✅ 163 - 165: Supported #### Chrome 1. ❌ 4 - 74: Not supported 2. ✅ 75 - 158: Supported 3. ✅ 159: Supported 4. ✅ 160 - 162: Supported #### Safari 1. ❌ 3.1 - 13.1: Not supported 2. ✅ 14 - 27.2: Supported 3. ✅ 27.3: Supported 4. ✅ 27.4 - TP: Supported #### Opera 1. ❌ 10 - 141: Not supported 2. ❌ 142: Not supported #### Safari on iOS 1. ❌ 3.2 - 13.7: Not supported 2. ✅ 14 - 27.2: Supported 3. ✅ 27.3: Supported #### Opera Mini 1. ﹖ all: S"
        },
        {
          "title": "Cache-Control header - HTTP | MDN",
          "url": "https://developer.mozilla.org/en-US/docs/Web/HTTP/Refer…
```

</details>


<details><summary>Response · 628 tokens out</summary>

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

**Step 3 · model** (5.1 s)

<details><summary>Request: system prompt + 6 tools + 5 message(s), 2 new · 7038 tokens in</summary>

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


<details><summary>Response · 1130 tokens out</summary>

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
        "body": "Mostly yes, but not literally all. Chrome, Edge, Firefox, and Safari (including iOS Safari) support it in current versions. Opera is the notable exception in the Can I use data I checked, which conflicts with Opera being Chromium-based, so treat that part as unverified."
      },
      {
        "heading": "What the data shows",
        "body": "- **Chrome / Chrome for Android:** supported from 75 (and on current versions).\n- **Firefox / Firefox for Android:** supported from 68.\n- **Safari / iOS Safari:** supported from 14.\n- **Edge:** supported from 79 (the old EdgeHTML versions 12–18 did not).\n- **Samsung Internet, Android Browser, UC, QQ, KaiOS 3+:** supported in recent versions.\n- **Opera / Opera Mobile:** Can I use lists it as not supported through version 142. That looks suspicious for a Chromium-based browser, so check it yourself before relying on it.\n- **Internet Explorer:** not supported.\n\nCan I use reports about 95% global usage coverage for the header."
      },
      {
        "heading": "Important nuance",
        "body": "This is a Cache-Control directive. Browsers mostly use it through the HTTP cache and CDNs, so 'support' here means the browser honours the directive in its HTTP cache. Support depends on the directive being handled by the browser rather than on t…
```

</details>

- `give_answer` {"title":"stale-while-revalidate browser support","sections":[{"heading":"Short answer","body":"Mostly yes, but not literally all. Chrome, Edge, Firefox, and Safari (including iOS Safari) support it i…
  → ok: {"shown_to_user":true}

## Answer

### stale-while-revalidate browser support

**Short answer**

Mostly yes, but not literally all. Chrome, Edge, Firefox, and Safari (including iOS Safari) support it in current versions. Opera is the notable exception in the Can I use data I checked, which conflicts with Opera being Chromium-based, so treat that part as unverified.

**What the data shows**

- **Chrome / Chrome for Android:** supported from 75 (and on current versions).
- **Firefox / Firefox for Android:** supported from 68.
- **Safari / iOS Safari:** supported from 14.
- **Edge:** supported from 79 (the old EdgeHTML versions 12–18 did not).
- **Samsung Internet, Android Browser, UC, QQ, KaiOS 3+:** supported in recent versions.
- **Opera / Opera Mobile:** Can I use lists it as not supported through version 142. That looks suspicious for a Chromium-based browser, so check it yourself before relying on it.
- **Internet Explorer:** not supported.

Can I use reports about 95% global usage coverage for the header.

**Important nuance**

This is a Cache-Control directive. Browsers mostly use it through the HTTP cache and CDNs, so 'support' here means the browser honours the directive in its HTTP cache. Support depends on the directive being handled by the browser rather than on the header being parsed. MDN's browser-compat data notes that the directive is defined in RFC 5861, not in the main HTTP caching spec, and that CDNs support it more widely than browsers do. The MDN page you're reading doesn't include a support table for this directive, so the answer above comes from external sources.

Sources:
- [headers HTTP header: Cache-Control: stale-while-revalidate | Can I use](https://caniuse.com/mdn-http_headers_cache-control_stale-while-revalidate)
- [Cache Control Stale While Revalidate browser support | BaseWatch](https://basewatch.dev/feature/mdn-http_headers_Cache-Control_stale-while-revalidate)
- [HTTP Cache-Control stale-while-revalidate is standard · mdn/browser-compat-data #26895](https://github.com/mdn/browser-compat-data/pull/26895)

Follow-ups:
- How do I set stale-while-revalidate in a Cache-Control header?
- What is the difference between stale-while-revalidate and stale-if-error?
- Does a service worker with the Cache API handle this instead?

