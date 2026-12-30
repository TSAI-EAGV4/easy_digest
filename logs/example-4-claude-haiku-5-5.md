# claude-haiku-5-5 · developer.mozilla.org

- Page: https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching
- Selected text: "stale-while-revalidate"
- Question: Is this supported in all major browsers today?
- Time: 9.9 s · model cost: $0.0013
- Tools used: search_page, web_search, give_answer

## Reasoning chain

The first request carries the system prompt, the tools and the question. Later ones send only what is new: the provider
keeps the conversation (OpenAI `previous_response_id`, Anthropic message threads) and the model reads all of it.
The `.json` file next to this one has every request and response in full (`steps[].exchange`).

**Step 1 · model** (1.8 s)

<details><summary>Request: system prompt + 12 tools + 1 message(s) · 6251 tokens read</summary>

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


<details><summary>Response · 209 tokens out</summary>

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
    "query": "stale-while-revalidate Cache-Control browser compatibility MDN caniuse",
    "num_results": 4
  }
}
```

</details>

- `search_page` (extension) {"query":"stale-while-revalidate","max_results":5}
  → ok: {"page_title":"HTTP caching - HTTP | MDN","matches":[{"passage":"Stored HTTP responses have two states: fresh and stale. The fresh state usually indicates that the response is still valid and can be reused, while the stale state means that the cached response has already expired.","where":"about 14%…
- `web_search` (MCP server) {"query":"stale-while-revalidate Cache-Control browser compatibility MDN caniuse","num_results":4}
  → ok: {"query":"stale-while-revalidate Cache-Control browser compatibility MDN caniuse","results":[{"title":"headers HTTP header: Cache-Control: stale-while-revalidate | Can I use... Support tables for HTML5, CSS3, etc","url":"https://caniuse.com/mdn-http_headers_cache-control_stale-while-revalidate","pub…

**Step 2 · model** (7.5 s)

<details><summary>Request: 1 message(s) · continues from msg_011CiXo8… · 8738 tokens read</summary>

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
      "query": "stale-while-revalidate Cache-Control browser compatibility MDN caniuse",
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


<details><summary>Response · 1552 tokens out</summary>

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
        "body": "Mostly yes, but not literally all. Current versions of Chrome, Edge, Firefox and Safari support the `stale-while-revalidate` Cache-Control directive. The main exception in the latest Can I use data is Opera 142, which is listed as not supported. Internet Explorer never supported it."
      },
      {
        "heading": "Support by browser",
        "body": "- **Chrome:** supported from 75 onward, including 160 to 162 in the table.\n- **Edge:** supported from 79 onward.\n- **Firefox:** supported from 68 onward, including 163 to 165.\n- **Safari:** supported from 14 onward (Safari 14 to 27.2 in the table, plus 27.4 Technology Preview).\n- **Opera:** listed as not supported in 10 to 142.\n- **IE 6 to 11:** not supported."
      },
      {
        "heading": "What the MDN page says",
        "body": "The page you are reading does not seem to describe this directive by name; my search of it found no match for the phrase. The MDN Cache-Control page shows \"Baseline: Widely available\", but that applies to the header as a whole (since July 2015), not to this individual directive. The Can I use data is the better guide here."
      },
      {
        "heading": "Caveats",
        "body": "Support data changes often, and the Can I use snapshot I read has no clear date. Check the Can I use …
```

</details>

- `give_answer` (extension) {"title":"stale-while-revalidate browser support today","sections":[{"heading":"Short answer","body":"Mostly yes, but not literally all. Current versions of Chrome, Edge, Firefox and Safari support th…
  → ok: {"shown_to_user":true}

## Answer

### stale-while-revalidate browser support today

**Short answer**

Mostly yes, but not literally all. Current versions of Chrome, Edge, Firefox and Safari support the `stale-while-revalidate` Cache-Control directive. The main exception in the latest Can I use data is Opera 142, which is listed as not supported. Internet Explorer never supported it.

**Support by browser**

- **Chrome:** supported from 75 onward, including 160 to 162 in the table.
- **Edge:** supported from 79 onward.
- **Firefox:** supported from 68 onward, including 163 to 165.
- **Safari:** supported from 14 onward (Safari 14 to 27.2 in the table, plus 27.4 Technology Preview).
- **Opera:** listed as not supported in 10 to 142.
- **IE 6 to 11:** not supported.

**What the MDN page says**

The page you are reading does not seem to describe this directive by name; my search of it found no match for the phrase. The MDN Cache-Control page shows "Baseline: Widely available", but that applies to the header as a whole (since July 2015), not to this individual directive. The Can I use data is the better guide here.

**Caveats**

Support data changes often, and the Can I use snapshot I read has no clear date. Check the Can I use page before relying on it. Also, the directive is a response header that the browser's HTTP cache acts on, so the server or CDN must send it. CDNs support it more widely than browsers do, according to an MDN data discussion.

Sources:
- [Cache-Control: stale-while-revalidate | Can I use](https://caniuse.com/mdn-http_headers_cache-control_stale-while-revalidate)
- [Keeping things fresh with stale-while-revalidate | web.dev](https://web.dev/articles/stale-while-revalidate)
- [HTTP Cache-Control stale-while-revalidate is standard | mdn/browser-compat-data PR #26895](https://github.com/mdn/browser-compat-data/pull/26895)
- [Cache-Control header | MDN](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cache-Control)

Follow-ups:
- How do I set stale-while-revalidate alongside max-age on my server or CDN?
- What does stale-if-error do, and is it supported by browsers?
- How does a service worker with the Cache API compare to this directive?

