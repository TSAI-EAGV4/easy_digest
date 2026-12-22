# gpt-6-luna · developer.mozilla.org

- Page: https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching
- Selected text: "stale-while-revalidate"
- Question: Is this supported in all major browsers today?
- Time: 9.6 s · model cost: $0.0012
- Tools used: search_page, web_search, read_url, give_answer

## Reasoning chain

**Step 1 · model** (0.7 s)
- `search_page` {"query":"stale-while-revalidate browser support browsers major","max_results":5}
  → ok: {"page_title":"HTTP caching - HTTP | MDN","matches":[{"passage":"However, since CT (certificate transparency) has become widespread in recent years, and some browsers only allow certificates issued with an SCT (signed certificate timestamp), this method requires the application of an enterprise poli…

**Step 2 · model** (1.3 s)
- `search_page` {"query":"stale-while-revalidate directive browser cache","max_results":5}
  → ok: {"page_title":"HTTP caching - HTTP | MDN","matches":[{"passage":"Note: The no-cache directive (or equivalent, such as max-age=0, must-revalidate) does not guarantee revalidation for history navigations — such as those made using the Back button. If the back/forward cache (bfcache) is used, the brows…
- `web_search` {"query":"stale-while-revalidate Cache-Control browser support Chrome Firefox Safari major browsers compatibility","num_results":5}
  → ok: {"query":"stale-while-revalidate Cache-Control browser support Chrome Firefox Safari major browsers compatibility","results":[{"title":"headers HTTP header: Cache-Control: stale-while-revalidate | Can I use... Support tables for HTML5, CSS3, etc","url":"https://caniuse.com/mdn-http_headers_cache-con…

**Step 3 · model** (1.7 s)
- `read_url` {"url":"https://web.dev/articles/stale-while-revalidate"}
  → ok: {"title":"Keeping things fresh with stale-while-revalidate  |  Articles  |  web.dev","url":"https://web.dev/articles/stale-while-revalidate","text":"Keeping things fresh with stale-while-revalidate | Articles | web.dev\n\n Keeping things fresh with stale-while-revalidate\n\nAn additional tool to hel…

**Step 4 · model** (1.6 s)
- `read_url` {"url":"https://caniuse.com/mdn-http_headers_cache-control_stale-while-revalidate"}
  → ok: {"title":"headers HTTP header: Cache-Control: stale-while-revalidate | Can I use... Support tables for HTML5, CSS3, etc","url":"https://caniuse.com/mdn-http_headers_cache-control_stale-while-revalidate","text":"headers HTTP header: Cache-Control: stale-while-revalidate | Can I use... Support tables …

**Step 5 · model** (3.3 s)
- `give_answer` {"title":"Mostly—one caveat","sections":[{"heading":"Modern browser support","body":"**Yes for the main browser engines:** current Chrome, Firefox, Safari (including iOS Safari), and Edge support the …
  → ok: {"shown_to_user":true}

## Answer

### Mostly—one caveat

**Modern browser support**

**Yes for the main browser engines:** current Chrome, Firefox, Safari (including iOS Safari), and Edge support the HTTP `Cache-Control: stale-while-revalidate` directive. Can I Use lists support starting at Chrome 75, Firefox 68, Safari 14, and Edge 79.

**Not literally every browser**

Can I Use currently lists Opera and Internet Explorer as unsupported, and older versions of the supported browsers lack it. Unsupported browsers ignore this directive and still apply other cache settings such as `max-age`, so provide sensible freshness rules without relying on stale-while-revalidate alone.

Sources:
- [Can I Use: Cache-Control stale-while-revalidate](https://caniuse.com/mdn-http_headers_cache-control_stale-while-revalidate)
- [Keeping things fresh with stale-while-revalidate — web.dev](https://web.dev/articles/stale-while-revalidate)

