# claude-haiku-5-5 · developer.mozilla.org

- Page: https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching
- Selected text: "stale-while-revalidate"
- Question: Is this supported in all major browsers today?
- Time: 8.7 s · model cost: $0.0016
- Tools used: search_page, web_search, give_answer

## Reasoning chain

**Step 1 · model** (1.5 s)
- `search_page` {"query":"stale-while-revalidate","max_results":5}
  → ok: {"page_title":"HTTP caching - HTTP | MDN","matches":[{"passage":"Stored HTTP responses have two states: fresh and stale. The fresh state usually indicates that the response is still valid and can be reused, while the stale state means that the cached response has already expired.","where":"about 14%…
- `web_search` {"query":"stale-while-revalidate Cache-Control browser support caniuse MDN","num_results":5}
  → ok: {"query":"stale-while-revalidate Cache-Control browser support caniuse MDN","results":[{"title":"headers HTTP header: Cache-Control: stale-while-revalidate | Can I use... Support tables for HTML5, CSS3, etc","url":"https://caniuse.com/mdn-http_headers_cache-control_stale-while-revalidate","published…

**Step 2 · model** (6.5 s)
- `give_answer` {"title":"stale-while-revalidate browser support today","sections":[{"heading":"Short answer","body":"Mostly yes. Chrome, Edge, Firefox, Safari and iOS Safari all support the `Cache-Control: stale-whi…
  → ok: {"shown_to_user":true}

## Answer

### stale-while-revalidate browser support today

**Short answer**

Mostly yes. Chrome, Edge, Firefox, Safari and iOS Safari all support the `Cache-Control: stale-while-revalidate` directive in current versions. Opera is the one open question, because one data source lists it as unsupported. This page (MDN's HTTP caching guide) does not discuss browser support, so this comes from other sources.

**Support by browser**

- **Chrome:** from 75
- **Edge:** from 79 (Chromium-based Edge)
- **Firefox:** from 68
- **Safari and iOS Safari:** from 14
- **Opera:** Caniuse lists it as unsupported through version 142, while BaseWatch says "no support yet." Opera is Chromium-based, so it may be a data lag rather than a real gap, but I could not confirm this. Check Opera directly if you need to rely on it.
- Caniuse reports about 95% global usage coverage.

**Caveat**

Browser support here means the browser's own HTTP cache honors the directive. The directive is also widely supported by CDNs and proxies, which is a separate matter. The spec is RFC 5861, and MDN's data notes it is standard, though it is not formally tracked by Baseline.

Sources:
- [headers HTTP header: Cache-Control: stale-while-revalidate | Can I use](https://caniuse.com/mdn-http_headers_cache-control_stale-while-revalidate)
- [Cache Control Stale While Revalidate browser support at 94.8% | BaseWatch](https://basewatch.dev/feature/mdn-http_headers_Cache-Control_stale-while-revalidate)
- [Keeping things fresh with stale-while-revalidate | web.dev](https://web.dev/articles/stale-while-revalidate)
- [stale-while-revalidate - Chrome Platform Status](https://chromestatus.com/feature/5050913014153216)
- [HTTP Cache-Control stale-while-revalidate is standard | mdn/browser-compat-data PR #26895](https://github.com/mdn/browser-compat-data/pull/26895)

Follow-ups:
- What does stale-while-revalidate actually do in a Cache-Control header?
- How do I combine stale-while-revalidate with max-age?
- Does stale-if-error have the same browser support?

