"""The internet tools' data source: the Exa search API. The key stays in this process.

Pages that were read are remembered while the server runs, so quotes can be checked against them.
"""

import asyncio
import os
import re

import httpx

EXA_API = "https://api.exa.ai"
TIMEOUT = httpx.Timeout(25, connect=8)


class WebError(Exception):
    """The message says what went wrong and what to do next."""


async def _exa(path: str, body: dict) -> dict:
    key = os.environ.get("EXA_API_KEY", "")
    if not key:
        raise WebError("Web access is not set up (EXA_API_KEY is missing in .env). Answer from the page with search_page and tell the user.")
    # Searching only reads, so a failed connection or a busy service is tried once more.
    for attempt in (1, 2):
        try:
            async with httpx.AsyncClient(timeout=TIMEOUT) as http:
                r = await http.post(EXA_API + path, json=body, headers={"x-api-key": key})
        except httpx.HTTPError as e:
            if attempt == 1 and not isinstance(e, httpx.ReadTimeout):
                continue
            raise WebError("The search service did not answer. Answer with what you have, and tell the user that web search failed.") from e
        if r.status_code >= 500 and attempt == 1:
            continue
        break
    if r.status_code in (401, 403):
        raise WebError("The search service refused the API key. Do not try again. Tell the user to check EXA_API_KEY in .env.")
    if r.status_code == 429:
        raise WebError("Too many searches in a short time. Do not search again now; answer with what you have.")
    if r.is_error:
        raise WebError(f"The search service returned an error ({r.status_code}). Try a simpler query once, or answer with what you have.")
    try:
        return r.json()
    except ValueError as e:
        raise WebError("The search service sent a reply that can't be read. Try once more, or answer with what you have.") from e


async def search(query: str, num_results: int) -> list[dict]:
    data = await _exa("/search", {"query": query, "numResults": num_results, "type": "auto", "contents": {"text": {"maxCharacters": 900}}})
    results = [
        {
            "title": x.get("title") or "",
            "url": x["url"],
            "published": (x.get("publishedDate") or "")[:10] or None,
            "extract": " ".join((x.get("text") or "").split())[:900],
        }
        for x in data.get("results") or []
        if x.get("url")
    ]
    if not results:
        raise WebError(f'No web results for "{query}". Try broader or different words.')
    return results


PAGE_CHARS = 8000
_pages: dict[str, dict] = {}


async def read(url: str) -> dict:
    url = url.split("#")[0]
    if url in _pages:
        return _pages[url]
    data = await _exa("/contents", {"urls": [url], "text": {"maxCharacters": PAGE_CHARS}})
    status = (data.get("statuses") or [{}])[0]
    page = (data.get("results") or [None])[0]
    text = ((page or {}).get("text") or "").strip()
    if not text or status.get("status") == "error":
        raise WebError("That page couldn't be read. Try another result from web_search, or answer with what you have.")
    if len(_pages) >= 200:
        _pages.pop(next(iter(_pages)))  # the oldest
    _pages[url] = {"title": page.get("title") or "", "url": page.get("url") or url, "text": text, "truncated": len(text) >= PAGE_CHARS}
    return _pages[url]


def _words(text: str) -> str:
    """Only the words, so that case, punctuation, line breaks and link markup don't matter."""
    text = re.sub(r"\]\([^)]*\)", " ", text)
    return " " + " ".join(re.findall(r"\w+", text.casefold().replace("’", "").replace("'", ""))) + " "


def has_quote(text: str, quote: str) -> bool:
    """Is the quote in the text? "..." may stand for words left out."""
    text, at = _words(text), 0
    parts = [w for w in (_words(p) for p in re.split(r"\.\.\.|…|\[\W*\]", quote)) if w.strip()]
    if not parts or any(len(p.split()) < 3 for p in parts):
        return False
    for part in parts:
        at = text.find(part, at)
        if at < 0:
            return False
        at += len(part) - 1
    return True


async def check_quotes(sources) -> None:
    """Every quote must be on the page it is said to come from."""
    pages = await asyncio.gather(*(read(s.url) for s in sources), return_exceptions=True)
    problems = []
    for source, page in zip(sources, pages):
        if isinstance(page, WebError):
            problems.append(f"{source.url} couldn't be read, so its quotes can't be checked: use another source")
        elif isinstance(page, BaseException):
            raise page
        else:
            problems += [f'not on {source.url}: "{r.quote[:120]}"' for r in source.replies if not has_quote(page["text"], r.quote)]
    if problems:
        raise WebError(
            f"Nothing was changed: {len(problems)} quote(s) could not be confirmed. {'; '.join(problems[:6])}. "
            "Copy each quote word for word (at least 3 words) from what read_url returned, or leave that reply out. Then call the tool again with all its arguments."
        )
