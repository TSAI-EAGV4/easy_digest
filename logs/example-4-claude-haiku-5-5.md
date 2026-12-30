# claude-haiku-5-5 · developer.mozilla.org

- Page: https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching
- Selected text: "stale-while-revalidate"
- Question: Is this supported in all major browsers today?
- Time: 8.5 s · model cost: $0.0012
- Tools used: search_page, web_search, give_answer

## Reasoning chain

The first request carries the system prompt, the tools and the question. Later ones send only what is new: the provider
keeps the conversation (OpenAI `previous_response_id`, Anthropic message threads) and the model reads all of it.
The `.json` file next to this one has every request and response in full (`steps[].exchange`).

**Step 1 · model** (1.8 s)

<details><summary>Request: system prompt + 12 tools + 1 message(s) · 6669 tokens read</summary>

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


<details><summary>Response · 216 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "search_page",
  "content": {
    "query": "stale-while-revalidate browser support",
    "max_results": 5
  }
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "stale-while-revalidate Cache-Control browser compatibility Chrome Firefox Safari",
    "num_results": 4
  }
}
```

</details>

- `search_page` (extension) {"query":"stale-while-revalidate browser support","max_results":5}
  → ok: {"page_title":"HTTP caching - HTTP | MDN","matches":[{"passage":"Stored HTTP responses have two states: fresh and stale. The fresh state usually indicates that the response is still valid and can be reused, while the stale state means that the cached response has already expired.","where":"about 14%…
- `web_search` (MCP server) {"query":"stale-while-revalidate Cache-Control browser compatibility Chrome Firefox Safari","num_results":4}
  → ok: {"query":"stale-while-revalidate Cache-Control browser compatibility Chrome Firefox Safari","results":[{"title":"headers HTTP header: Cache-Control: stale-while-revalidate | Can I use... Support tables for HTML5, CSS3, etc","url":"https://caniuse.com/mdn-http_headers_cache-control_stale-while-revali…

**Step 2 · model** (6.2 s)

<details><summary>Request: 1 message(s) · continues from msg_011CiXqe… · 9305 tokens read</summary>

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
          "passage": "Note: The no-cache directive (or equivalent, such as max-age=0, must-revalidate) does not guarantee revalidation for history navigations — such as those made using the Back button. If the back/forward cache (bfcache) is used, the browser restores a snapshot of the page without revalidating. Even when bfcache is not used, the browser may still serve the cached response without revalidating. This is allowed by the specification because history navigations are usually treated as restoring a snapshot of a historical session and not a new request for a previously visited page.",
          "where": "about 45% into the page"
        },
        {
          "passage": "max-age=0 means that the response is immediately stale, and must-revalidate means that it must not be reused without revalidation once it is stale — so, in combination, the semantics seem to be the same as no-cache.",
          "where": "about 46% into the page"
        },
        {
          "passage": "A private cache is a cache tied to a specific client…
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "stale-while-revalidate Cache-Control browser compatibility Chrome Firefox Safari",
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
          "published": "2019-07-18…
```

</details>


<details><summary>Response · 1220 tokens out</summary>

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
        "body": "Yes, for current versions. Chrome, Edge, Firefox and Safari have supported `stale-while-revalidate` in `Cache-Control` for several years. The MDN page doesn't list browser versions for it, as far as my search of the page showed, so this comes from the web sources below."
      },
      {
        "heading": "Version details",
        "body": "- **Chrome:** supported from version 75.\n- **Edge:** supported from version 79.\n- **Firefox:** supported from version 68.\n- **Safari:** supported from version 14 (not in 13.1 and older).\n- **Chrome for Android:** supported in current versions.\n\nBaseWatch lists the feature as newly available across major browsers since January 1, 2026, with full support from about version 120–123 in all tracked browsers."
      },
      {
        "heading": "Caveats",
        "body": "The sources disagree on Opera. Can I Use lists Opera 142 as not supported, while BaseWatch lists Opera as fully supported from version 120. Old browsers such as Internet Explorer and pre-2020 Safari never supported it, so a fallback is needed if you must serve them."
      }
    ],
    "sources": [
      {
        "title": "Cache-Control: stale-while-revalidate | Can I use",
        "url": "https://caniuse.com/mdn-http_headers_cache-control_stale-while-revalidate"
      },
 …
```

</details>

- `give_answer` (extension) {"title":"stale-while-revalidate browser support today","sections":[{"heading":"Short answer","body":"Yes, for current versions. Chrome, Edge, Firefox and Safari have supported `stale-while-revalidate…
  → ok: {"shown_to_user":true}

## Answer

### stale-while-revalidate browser support today

**Short answer**

Yes, for current versions. Chrome, Edge, Firefox and Safari have supported `stale-while-revalidate` in `Cache-Control` for several years. The MDN page doesn't list browser versions for it, as far as my search of the page showed, so this comes from the web sources below.

**Version details**

- **Chrome:** supported from version 75.
- **Edge:** supported from version 79.
- **Firefox:** supported from version 68.
- **Safari:** supported from version 14 (not in 13.1 and older).
- **Chrome for Android:** supported in current versions.

BaseWatch lists the feature as newly available across major browsers since January 1, 2026, with full support from about version 120–123 in all tracked browsers.

**Caveats**

The sources disagree on Opera. Can I Use lists Opera 142 as not supported, while BaseWatch lists Opera as fully supported from version 120. Old browsers such as Internet Explorer and pre-2020 Safari never supported it, so a fallback is needed if you must serve them.

Sources:
- [Cache-Control: stale-while-revalidate | Can I use](https://caniuse.com/mdn-http_headers_cache-control_stale-while-revalidate)
- [Cache Control Stale While Revalidate browser support | BaseWatch](https://basewatch.dev/feature/mdn-http_headers_Cache-Control_stale-while-revalidate)
- [Keeping things fresh with stale-while-revalidate | web.dev](https://web.dev/articles/stale-while-revalidate)

Follow-ups:
- How do I set stale-while-revalidate alongside max-age in a Cache-Control header?
- What does the page say about stale-while-revalidate and the fresh/stale states?
- Which fallback should I use for browsers that don't support stale-while-revalidate?

