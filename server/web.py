"""Exa search and public page reads for EasyDigest's MCP research server."""

import asyncio
import ipaddress
import os
import socket
from collections.abc import Awaitable, Callable
from urllib.parse import urlsplit

import httpx

EXA_API = "https://api.exa.ai"
TIMEOUT = httpx.Timeout(25, connect=8)


class WebError(Exception):
    """The message says what went wrong and what to do next."""


class ResearchLimit(WebError):
    """Web research cannot continue under the current account or budget."""


async def _exa(path: str, body: dict, *, hosted: bool = False) -> dict:
    key = os.environ.get("EXA_API_KEY", "")
    if not key:
        raise WebError("Web access is not set up (EXA_API_KEY is missing in .env). Answer from the page with search_page and tell the user.")
    # Each hosted provider request is pre-reserved against the shared spend cap.
    # Local development can retry since it does not use the application budget.
    attempts = 1 if hosted else 2
    for attempt in range(1, attempts + 1):
        try:
            async with httpx.AsyncClient(timeout=TIMEOUT) as http:
                r = await http.post(EXA_API + path, json=body, headers={"x-api-key": key})
        except httpx.HTTPError as e:
            if attempt < attempts and not isinstance(e, httpx.ReadTimeout):
                continue
            raise WebError("The search service did not answer. Answer with what you have, and tell the user that web search failed.") from e
        if r.status_code >= 500 and attempt < attempts:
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


async def search(query: str, num_results: int, *, hosted: bool = False) -> list[dict]:
    data = await _exa("/search", {"query": query, "numResults": num_results, "type": "auto", "contents": {"text": {"maxCharacters": 900}}}, hosted=hosted)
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
PUBLIC_URL = "Read a publicly accessible HTTP or HTTPS page."


async def _read_content(url: str, *, hosted: bool = False) -> dict:
    body = {"urls": [url], "text": {"maxCharacters": PAGE_CHARS}}
    if hosted:
        # Cache-only protects the hosted service from becoming a live URL fetcher.
        # The only HTTP destination contacted by this service is api.exa.ai.
        body["maxAgeHours"] = -1
    data = await _exa("/contents", body, hosted=hosted)
    status = (data.get("statuses") or [{}])[0]
    page = (data.get("results") or [None])[0]
    text = ((page or {}).get("text") or "").strip()
    if not text or status.get("status") == "error":
        raise WebError("That page couldn't be read. Try another result from web_search, or answer with what you have.")
    return {"title": page.get("title") or "", "url": page.get("url") or url, "text": text, "truncated": len(text) >= PAGE_CHARS}


def _public_address(address: str) -> bool:
    ip = ipaddress.ip_address(address)
    return ip.is_global and not (ip.is_multicast or ip.is_reserved or ip.is_link_local)


def _public_target(url: str) -> tuple[str, int]:
    try:
        if any(c.isspace() or ord(c) < 32 or ord(c) == 127 for c in url) or "\\" in url:
            raise ValueError
        parts = urlsplit(url)
        host = (parts.hostname or "").rstrip(".").encode("idna").decode("ascii")
        port = 443 if parts.scheme == "https" else 80
        if (parts.scheme not in ("http", "https") or parts.port not in (None, port)
            or parts.username is not None or "%" in parts.netloc or not host):
            raise ValueError
        try:
            ipaddress.ip_address(host)
        except ValueError:
            if "." not in host or host.endswith((".local", ".localhost", ".internal")):
                raise ValueError
        else:
            if not _public_address(host):
                raise ValueError
        return host, port
    except (ValueError, UnicodeError):
        raise WebError(PUBLIC_URL) from None


async def _require_public_dns(host: str, port: int) -> None:
    try:
        addresses = await asyncio.wait_for(
            asyncio.to_thread(socket.getaddrinfo, host, port, type=socket.SOCK_STREAM),
            timeout=3,
        )
        if not addresses or any(not _public_address(entry[4][0]) for entry in addresses):
            raise WebError(PUBLIC_URL)
    except (OSError, TimeoutError, ValueError):
        raise WebError(PUBLIC_URL) from None


async def read(
    url: str,
    *,
    reserve: Callable[[], Awaitable[None]] | None = None,
) -> dict:
    url = url.split("#")[0]
    host, port = _public_target(url)
    if reserve:
        await reserve()
    await _require_public_dns(host, port)
    page = await _read_content(url, hosted=reserve is not None)
    # Treat canonical URLs in the provider result as untrusted data too.
    result_host, result_port = _public_target(page["url"])
    if (result_host, result_port) != (host, port):
        await _require_public_dns(result_host, result_port)
    return page
