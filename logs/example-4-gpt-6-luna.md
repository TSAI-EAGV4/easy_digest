# gpt-6-luna · developer.mozilla.org

- Tab: Ask
- Page: https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching
- Selected text: "stale-while-revalidate"
- Question: Is this supported in all major browsers today?
- Time: 17.1 s · model cost: $0.0011
- Tools used: search_page, web_search, read_url, give_answer

## Reasoning chain

The first request carries the system prompt, the tools and the question. Later ones send only what is new: the provider
keeps the conversation (OpenAI `previous_response_id`, Anthropic message threads) and the model reads all of it.
The `.json` file next to this one has every request and response in full (`steps[].exchange`).

**Step 1 · model** (1.6 s)

<details><summary>Request: system prompt + 6 tools + 1 message(s) · 1391 tokens read</summary>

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

**Step 2 · model** (2.8 s)

<details><summary>Request: 6 tools + 1 message(s) · continues from resp_00def87… · 1690 tokens read</summary>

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


<details><summary>Response · 111 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "search_page",
  "content": {
    "query": "Cache-Control extensions",
    "max_results": 5
  }
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "stale-while-revalidate Cache-Control browser support Chrome Firefox Safari support browsers directive",
    "num_results": 5
  }
}
```

</details>

- `search_page` (extension) {"query":"Cache-Control extensions","max_results":5}
  → ok: {"page_title":"HTTP caching - HTTP | MDN","matches":[{"passage":"In addition to the function of access control, some proxies implement caching to reduce traffic out of the network. This is usually not managed by the service developer, so it must be controlled by appropriate HTTP headers and so on. H…
- `web_search` (MCP server) {"query":"stale-while-revalidate Cache-Control browser support Chrome Firefox Safari support browsers directive","num_results":5}
  → ok: {"query":"stale-while-revalidate Cache-Control browser support Chrome Firefox Safari support browsers directive","results":[{"title":"headers HTTP header: Cache-Control: stale-while-revalidate | Can I use... Support tables for HTML5, CSS3, etc","url":"https://caniuse.com/mdn-http_headers_cache-contr…

**Step 3 · model** (2.8 s)

<details><summary>Request: 6 tools + 2 message(s) · continues from resp_00def87… · 3544 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "page_title": "HTTP caching - HTTP | MDN",
      "matches": [
        {
          "passage": "In addition to the function of access control, some proxies implement caching to reduce traffic out of the network. This is usually not managed by the service developer, so it must be controlled by appropriate HTTP headers and so on. However, in the past, outdated proxy-cache implementations — such as implementations that do not properly understand the HTTP Caching standard — have often caused problems for developers.",
          "where": "about 5% into the page"
        },
        {
          "passage": "On the other hand, if a TLS bridge proxy decrypts all communications in a person-in-the-middle manner by installing a certificate from a CA (certificate authority) managed by the organization on the PC, and performs access control, etc. — it is possible to see the contents of the response and cache it.",
          "where": "about 6% into the page"
        },
        {
          "passage": "However, since CT (certificate transparency) has become widespread in recent years, and some browsers only allow certificates issued with an SCT (signed certificate timestamp), this method requires the application of an enterprise policy. In such a controlled environment, there is no need to worry about the proxy cache being \"out of date and not updated\".",
          "where": "about 7% into the page"
        },
        {
  …
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "stale-while-revalidate Cache-Control browser support Chrome Firefox Safari support browsers directive",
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
          "pu…
```

</details>


<details><summary>Response · 96 tokens out</summary>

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

- `read_url` (MCP server) {"url":"https://caniuse.com/mdn-http_headers_cache-control_stale-while-revalidate"}
  → ok: {"title":"headers HTTP header: Cache-Control: stale-while-revalidate | Can I use... Support tables for HTML5, CSS3, etc","url":"https://caniuse.com/mdn-http_headers_cache-control_stale-while-revalidate","text":"headers HTTP header: Cache-Control: stale-while-revalidate | Can I use... Support tables …

**Step 4 · model** (3.8 s)

<details><summary>Request: 6 tools + 1 message(s) · continues from resp_00def87… · 4281 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "title": "headers HTTP header: Cache-Control: stale-while-revalidate | Can I use... Support tables for HTML5, CSS3, etc",
      "url": "https://caniuse.com/mdn-http_headers_cache-control_stale-while-revalidate",
      "text": "headers HTTP header: Cache-Control: stale-while-revalidate | Can I use... Support tables for HTML5, CSS3, etc\n\n### headers HTTP header: Cache-Control: stale-while-revalidate\n\nWidely available across major browsers\n\n Usage \n\n- #### Global \n\n 95.48% \n\n Current aligned Usage relative Date relative \n\n#### Chrome \n\n 4 - 74 : Not supported \n\n 75 - 158 : Supported \n\n 159 : Supported \n\n 160 - 162 : Supported \n\n#### Edge * \n\n 12 - 18 : Not supported \n\n 79 - 158 : Supported \n\n 159 : Supported \n\n#### Safari \n\n 3.1 - 13.1 : Not supported \n\n 14 - 27.2 : Supported \n\n 27.3 : Supported \n\n 27.4 - TP : Supported \n\n#### Firefox \n\n 2 - 67 : Not supported \n\n 68 - 161 : Supported \n\n 162 : Supported \n\n 163 - 165 : Supported \n\n#### Opera \n\n 10 - 141 : Not supported \n\n 142 : Not supported \n\n#### IE ⚠️ * \n\n 6 - 10 : Not supported \n\n 11 : Not supported \n\n#### Chrome for Android \n\n 159 : Supported \n\n#### Safari on iOS * \n\n 3.2 - 13.7 : Not supported \n\n 14 - 27.2 : Supported \n\n 27.3 : Supported \n\n#### Samsung Internet \n\n 4 - 10.1 : Not supported \n\n 11.1 - 30 : Supported \n\n 31 : Supported \n\n#### Opera Mobile \n\n 12 - 12.1 : Not…
```

</details>


<details><summary>Response · 282 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "site:webkit.org stale-while-revalidate Safari 14 Cache-Control browser support 2020"
  }
}
```

</details>

- `web_search` (MCP server) {"query":"site:webkit.org stale-while-revalidate Safari 14 Cache-Control browser support 2020"}
  → ok: {"query":"site:webkit.org stale-while-revalidate Safari 14 Cache-Control browser support 2020","results":[{"title":"213286 – Enable stale-while-revalidate support by default","url":"https://bugs.webkit.org/show_bug.cgi?id=213286","published":"2020-06-17","extract":"213286 – Enable stale-while-revali…

**Step 5 · model** (4.4 s)

<details><summary>Request: 6 tools + 1 message(s) · continues from resp_00def87… · 5835 tokens read</summary>

```json
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "site:webkit.org stale-while-revalidate Safari 14 Cache-Control browser support 2020",
      "results": [
        {
          "title": "213286 – Enable stale-while-revalidate support by default",
          "url": "https://bugs.webkit.org/show_bug.cgi?id=213286",
          "published": "2020-06-17",
          "extract": "213286 – Enable stale-while-revalidate support by default RESOLVED FIXED 213286 Enable stale-while-revalidate support by default ``` https://bugs.webkit.org/show_bug.cgi?id=213286 ``` Summary Enable stale-while-revalidate support by default Rob Buis Reported 2020-06-17 01:14:27 PDT Enable stale-while-revalidate support by default by removing the build flag. | Attachments | | | | --- | --- | --- | | Patch (55.95 KB, patch) 2020-06-17 01:52 PDT, Rob Buis | no flags | Details Formatted Diff Diff | | Patch (1.62 KB, patch) 2020-06-17 04:21 PDT, Rob Buis | no flags | Details Formatted Diff Diff | | Show Obsolete (1) View All Add attachment proposed patch, testcase, etc. | | | Rob Buis Comment 1 2020-06-17 01:52:33 PDT Created attachment 402093 [details] Patch youenn fablet Comment 2 2020-06-17 02:48:18 PDT This seems ok to remove the build flag. Should we also contemplat"
        },
        {
          "title": "Changeset 263269\n        – WebKit",
          "url": "https://trac.webkit.org/changeset/263269/webkit",
          "published": null,
          "extract": "Changeset 263269 – …
```

</details>


<details><summary>Response · 417 tokens out</summary>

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
        "body": "**Yes for current Chrome, Edge, Firefox, and Safari—but not literally every browser or old version.** Can I Use reports about **95.5% global usage coverage**; its table lists support from Chrome 75, Edge 79, Firefox 68, and Safari 14 onward. It currently marks Opera as unsupported, so don’t treat it as universal."
      },
      {
        "heading": "Practical caveat",
        "body": "`stale-while-revalidate` is a cache directive: unsupported caches can ignore it, so it should be an enhancement rather than a requirement for correctness. The MDN page you’re reading explains HTTP caching, but doesn’t provide a browser-compatibility table for this directive."
      }
    ],
    "sources": [
      {
        "title": "Can I Use: Cache-Control stale-while-revalidate",
        "url": "https://caniuse.com/mdn-http_headers_cache-control_stale-while-revalidate"
      }
    ],
    "from_page": true,
    "follow_ups": [
      "What does stale-while-revalidate do when a cache supports it?",
      "What happens if a browser or proxy ignores this directive?",
      "How should I combine it with max-age?",
      "How can I check support in my target browsers?"
    ]
  }
}
```

</details>

- `give_answer` (extension) {"title":"Browser support","sections":[{"heading":"Short answer","body":"**Yes for current Chrome, Edge, Firefox, and Safari—but not literally every browser or old version.** Can I Use reports about *…
  → ok: {"shown_to_user":true}

## Answer

### Browser support

**Short answer**

**Yes for current Chrome, Edge, Firefox, and Safari—but not literally every browser or old version.** Can I Use reports about **95.5% global usage coverage**; its table lists support from Chrome 75, Edge 79, Firefox 68, and Safari 14 onward. It currently marks Opera as unsupported, so don’t treat it as universal.

**Practical caveat**

`stale-while-revalidate` is a cache directive: unsupported caches can ignore it, so it should be an enhancement rather than a requirement for correctness. The MDN page you’re reading explains HTTP caching, but doesn’t provide a browser-compatibility table for this directive.

Sources:
- [Can I Use: Cache-Control stale-while-revalidate](https://caniuse.com/mdn-http_headers_cache-control_stale-while-revalidate)

Follow-ups:
- What does stale-while-revalidate do when a cache supports it?
- What happens if a browser or proxy ignores this directive?
- How should I combine it with max-age?
- How can I check support in my target browsers?

