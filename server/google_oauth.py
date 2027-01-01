"""Exchange an EasyDigest extension's Google authorization code using PKCE."""

import asyncio
import json
import re

import httpx
from fastmcp import FastMCP
from starlette.requests import ClientDisconnect, Request
from starlette.responses import JSONResponse, Response

PATH = "/auth/google/exchange"
TOKEN_URL = "https://oauth2.googleapis.com/token"
MAX_BODY_BYTES = 4_096
MAX_TOKEN_RESPONSE_BYTES = 16_384
EXTENSION_ORIGIN = re.compile(r"chrome-extension://([a-p]{32})")
AUTHORIZATION_CODE = re.compile(r"[!-~]{1,2048}")
PKCE_VERIFIER = re.compile(r"[A-Za-z0-9._~-]{43,128}")


async def _read_exchange(request: Request) -> tuple[str, str]:
    if request.headers.get("content-type", "").partition(";")[0].strip().lower() != "application/json":
        raise ValueError
    content = bytearray()
    async with asyncio.timeout(5):
        async for chunk in request.stream():
            if len(content) + len(chunk) > MAX_BODY_BYTES:
                raise ValueError
            content.extend(chunk)
    data = json.loads(content)
    if not isinstance(data, dict) or data.keys() != {"code", "codeVerifier"}:
        raise ValueError
    code, verifier = data["code"], data["codeVerifier"]
    if not isinstance(code, str) or not AUTHORIZATION_CODE.fullmatch(code):
        raise ValueError
    if not isinstance(verifier, str) or not PKCE_VERIFIER.fullmatch(verifier):
        raise ValueError
    return code, verifier


async def _exchange_token(data: dict[str, str]) -> str:
    content = bytearray()
    async with asyncio.timeout(10), httpx.AsyncClient(timeout=8, trust_env=False) as client:
        async with client.stream("POST", TOKEN_URL, data=data) as response:
            response.raise_for_status()
            async for chunk in response.aiter_bytes():
                if len(content) + len(chunk) > MAX_TOKEN_RESPONSE_BYTES:
                    raise ValueError
                content.extend(chunk)
    result = json.loads(content)
    id_token = result.get("id_token") if isinstance(result, dict) else None
    if not isinstance(id_token, str) or not id_token:
        raise ValueError
    return id_token


def add_google_exchange_route(
    server: FastMCP, *, client_id: str, client_secret: str, allowed_origins: list[str],
) -> None:
    if not client_id or not client_secret:
        return
    redirects = {
        origin: f"https://{match[1]}.chromiumapp.org/google"
        for origin in allowed_origins
        if (match := EXTENSION_ORIGIN.fullmatch(origin))
    }

    @server.custom_route(PATH, methods=["POST", "OPTIONS"], include_in_schema=False)
    async def google_exchange(request: Request) -> Response:
        origin = request.headers.get("origin", "")
        headers = {"Cache-Control": "no-store", "Vary": "Origin"}

        def error(status: int, code: str, message: str) -> Response:
            return JSONResponse({"error": {"code": code, "message": message}}, status_code=status, headers=headers)

        redirect = redirects.get(origin)
        if redirect is None or len(request.headers.getlist("origin")) != 1:
            return error(403, "google_origin", "Google sign-in is unavailable from this extension.")
        headers["Access-Control-Allow-Origin"] = origin
        if request.method == "OPTIONS":
            headers.update({"Access-Control-Allow-Methods": "POST", "Access-Control-Allow-Headers": "Content-Type"})
            return Response(status_code=204, headers=headers)
        try:
            code, verifier = await _read_exchange(request)
        except (TimeoutError, ValueError, RecursionError, ClientDisconnect):
            return error(400, "google_input", "This Google sign-in request is invalid. Start sign-in again.")
        try:
            token = await _exchange_token({
                "grant_type": "authorization_code",
                "client_id": client_id,
                "client_secret": client_secret,
                "redirect_uri": redirect,
                "code": code,
                "code_verifier": verifier,
            })
        except (TimeoutError, httpx.HTTPError, ValueError, RecursionError):
            # Google error responses may contain authentication data.
            return error(502, "google_exchange", "Couldn’t complete Google sign-in. Start sign-in again.")
        return JSONResponse({"idToken": token}, headers=headers)
