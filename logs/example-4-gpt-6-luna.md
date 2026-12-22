# gpt-6-luna · developer.mozilla.org

- Page: https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching
- Selected text: "stale-while-revalidate"
- Question: Is this supported in all major browsers today?
- Time: 6.6 s · model cost: $0.0008
- Tools used: search_page, web_search, read_url, give_answer

## Reasoning chain

Every request carries the system prompt, the tools and the whole conversation so far. Only what is new in each
request is listed here; the `.json` file next to this one has every request and response in full (`steps[].exchange`).

**Step 1 · model** (0.6 s)

<details><summary>Request: system prompt + 5 tools + 1 message(s), 1 new · 946 tokens in</summary>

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
    "query": "stale-while-revalidate browser support major browsers",
    "max_results": 5
  }
}
```

</details>

- `search_page` {"query":"stale-while-revalidate browser support major browsers","max_results":5}
  → ok: {"page_title":"HTTP caching - HTTP | MDN","matches":[{"passage":"However, since CT (certificate transparency) has become widespread in recent years, and some browsers only allow certificates issued with an SCT (signed certificate timestamp), this method requires the application of an enterprise poli…

**Step 2 · model** (1.0 s)

<details><summary>Request: system prompt + 5 tools + 3 message(s), 2 new · 1383 tokens in</summary>

```json
{
  "type": "call",
  "name": "search_page",
  "content": {
    "query": "stale-while-revalidate browser support major browsers",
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


<details><summary>Response · 95 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "stale-while-revalidate Cache-Control directive browser support Chrome Firefox Safari compatibility 2025",
    "num_results": 5
  }
}
```

</details>

- `web_search` {"query":"stale-while-revalidate Cache-Control directive browser support Chrome Firefox Safari compatibility 2025","num_results":5}
  → ok: {"query":"stale-while-revalidate Cache-Control directive browser support Chrome Firefox Safari compatibility 2025","results":[{"title":"headers HTTP header: Cache-Control: stale-while-revalidate | Can I use... Support tables for HTML5, CSS3, etc","url":"https://caniuse.com/mdn-http_headers_cache-con…

**Step 3 · model** (1.5 s)

<details><summary>Request: system prompt + 5 tools + 6 message(s), 3 new · 2955 tokens in</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "web_search",
  "content": {
    "query": "stale-while-revalidate Cache-Control directive browser support Chrome Firefox Safari compatibility 2025",
    "num_results": 5
  }
}
{
  "type": "result",
  "content": {
    "ok": true,
    "data": {
      "query": "stale-while-revalidate Cache-Control directive browser support Chrome Firefox Safari compatibility 2025",
      "results": [
        {
          "title": "headers HTTP header: Cache-Control: stale-while-revalidate | Can I use... Support tables for HTML5, CSS3, etc",
          "url": "https://caniuse.com/mdn-http_headers_cache-control_stale-while-revalidate",
          "published": null,
          "extract": "headers HTTP header: Cache-Control: stale-while-revalidate | Can I use... Support tables for HTML5, CSS3, etc ### headers HTTP header: Cache-Control: stale-while-revalidate - #### Global usage 95.48% + 0% = 95.48% #### IE 1. ❌ 6 - 10: Not supported 2. ❌ 11: Not supported #### Edge 1. ❌ 12 - 18: Not supported 2. ✅ 79 - 158: Supported 3. ✅ 159: Supported #### Firefox 1. ❌ 2 - 67: Not supported 2. ✅ 68 - 161: Supported 3. ✅ 162: Supported 4. ✅ 163 - 165: Supported #### Chrome 1. ❌ 4 - 74: Not supported 2. ✅ 75 - 158: Supported 3. ✅ 159: Supported 4. ✅ 160 - 162: Supported #### Safari 1. ❌ 3.1 - 13.1: Not supported 2. ✅ 14 - 27.2: Supported 3. ✅ 27.3: Supported 4. ✅ 27.4 - TP: Supported #### Opera 1. ❌ 10 - 141: Not supported 2. ❌ 142: Not supported #### Safari on iOS 1. ❌ 3.2 - 13.7: Not supported 2. ✅ 14 - 27.2: Supported 3. ✅ 27.3: Supported #### Opera Mini 1. ﹖ all: S"
        },
        {
          "title": "Keeping things fresh with stale-while-revalidate  |  Articles  |  web.dev",
      …
```

</details>


<details><summary>Response · 159 tokens out</summary>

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

**Step 4 · model** (2.2 s)

<details><summary>Request: system prompt + 5 tools + 9 message(s), 3 new · 3823 tokens in</summary>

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


<details><summary>Response · 340 tokens out</summary>

```json
{
  "type": "thinking",
  "content": "Hidden by the provider: the model’s private reasoning is only sent encrypted."
}
{
  "type": "call",
  "name": "give_answer",
  "content": {
    "title": "Browser support today",
    "sections": [
      {
        "heading": "Short answer",
        "body": "**It’s supported in the mainstream browsers Chrome, Firefox, Safari, and Edge** in their modern versions. Can I Use lists support from Chrome 75, Firefox 68, Safari 14, and Edge 79 onward."
      },
      {
        "heading": "Caveat",
        "body": "Not literally every browser: the same table lists Opera as unsupported, and older browser versions lack support. If you need broad coverage, treat `stale-while-revalidate` as an optimization rather than the only way to ensure freshness."
      }
    ],
    "sources": [
      {
        "title": "Can I Use: Cache-Control stale-while-revalidate support",
        "url": "https://caniuse.com/mdn-http_headers_cache-control_stale-while-revalidate"
      }
    ],
    "from_page": false,
    "follow_ups": []
  }
}
```

</details>

- `give_answer` {"title":"Browser support today","sections":[{"heading":"Short answer","body":"**It’s supported in the mainstream browsers Chrome, Firefox, Safari, and Edge** in their modern versions. Can I Use lists…
  → ok: {"shown_to_user":true}

## Answer

### Browser support today

**Short answer**

**It’s supported in the mainstream browsers Chrome, Firefox, Safari, and Edge** in their modern versions. Can I Use lists support from Chrome 75, Firefox 68, Safari 14, and Edge 79 onward.

**Caveat**

Not literally every browser: the same table lists Opera as unsupported, and older browser versions lack support. If you need broad coverage, treat `stale-while-revalidate` as an optimization rather than the only way to ensure freshness.

Sources:
- [Can I Use: Cache-Control stale-while-revalidate support](https://caniuse.com/mdn-http_headers_cache-control_stale-while-revalidate)

