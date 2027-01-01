"""Temporary, capped model access for the Chrome Web Store reviewer."""

import asyncio
import json
import re
from typing import Protocol

import anyio
import httpx
from fastmcp import FastMCP
from fastmcp.server.dependencies import get_access_token
from starlette.requests import ClientDisconnect, Request
from starlette.responses import JSONResponse, Response, StreamingResponse

PATH = "/reviewer/model"
UPSTREAM = "https://api.openai.com/v1/responses"
MODEL = "gpt-6-luna"
MAX_BODY_BYTES = 128 * 1024
MAX_OUTPUT_TOKENS = 6_000
UPSTREAM_TIMEOUT = 120
MAX_PROVIDER_ERROR_BYTES = 4 * 1024
TOOL_NAMES = {"read_page", "search_page", "list_page_links", "web_search", "read_url", "give_answer"}
SCHEMA_REFERENCES = {"$ref", "$dynamicRef", "$recursiveRef", "$id", "$schema", "$vocabulary"}
PROVIDER_ERROR = {"code": "reviewer_upstream", "message": "The reviewer model service is temporarily unavailable."}
PROVIDER_QUOTA_ERROR = {
    "code": "reviewer_quota",
    "message": "The hosted model account has run out of credits or reached its usage limit.",
}
PROVIDER_QUOTA_CODES = {
    "insufficient_quota",
    "credit_balance_exhausted",
    "organization_spend_limit_exceeded",
    "project_spend_limit_exceeded",
    "api_key_spend_limit_exceeded",
    "organization_usage_limit_exceeded",
}


class ReviewerAllowance(Protocol):
    async def reviewer_model_remaining(self, uid: str) -> int: ...
    async def reserve_reviewer_model(self, uid: str) -> bool: ...


class InvalidPayload(ValueError):
    pass


class PayloadTooLarge(InvalidPayload):
    pass


def _object(value, fields: str) -> dict:
    if not isinstance(value, dict) or value.keys() - set(fields.split()):
        raise InvalidPayload
    return value


def _check_schema(value) -> None:
    if isinstance(value, dict):
        if value.keys() & SCHEMA_REFERENCES:
            raise InvalidPayload
        for item in value.values():
            _check_schema(item)
    elif isinstance(value, list):
        for item in value:
            _check_schema(item)


def _text_parts(value) -> bool:
    if not isinstance(value, list) or not value:
        return False
    for item in value:
        part = _object(item, "type text prompt_cache_breakpoint annotations logprobs refusal")
        kind = part.get("type")
        if kind == "input_text":
            _object(part, "type text prompt_cache_breakpoint")
            if "prompt_cache_breakpoint" in part and part["prompt_cache_breakpoint"] != {"mode": "explicit"}:
                return False
        elif kind == "output_text":
            _object(part, "type text annotations logprobs")
            if part.get("annotations", []) != [] or part.get("logprobs", []) != []:
                return False
        elif kind == "refusal":
            _object(part, "type refusal")
        else:
            return False
        if not isinstance(part.get("refusal" if kind == "refusal" else "text"), str):
            return False
    return True


def _validate_messages(messages) -> None:
    if not isinstance(messages, list) or not 1 <= len(messages) <= 160:
        raise InvalidPayload
    for item in messages:
        if not isinstance(item, dict):
            raise InvalidPayload
        kind = item.get("type", "message")
        if kind == "message":
            _object(item, "type role content id status")
            content = item.get("content")
            # An ID is not necessary to replay this message. Pass its actual content only.
            item.pop("id", None)
            if item.get("role") not in ("developer", "user", "assistant") or not (
                isinstance(content, str) or _text_parts(content)
            ):
                raise InvalidPayload
        elif kind == "function_call":
            _object(item, "type call_id name arguments id status")
            item.pop("id", None)
            if item.get("name") not in TOOL_NAMES or not isinstance(item.get("arguments"), str):
                raise InvalidPayload
            if not isinstance(item.get("call_id"), str):
                raise InvalidPayload
        elif kind == "function_call_output":
            _object(item, "type call_id output")
            if not isinstance(item.get("call_id"), str) or not isinstance(item.get("output"), str):
                raise InvalidPayload
        elif kind == "reasoning":
            _object(item, "type id status encrypted_content summary content")
            if not isinstance(item.get("id"), str) or not isinstance(item.get("encrypted_content"), str) or not item["encrypted_content"]:
                raise InvalidPayload
            for field, text_kind in (("summary", "summary_text"), ("content", "reasoning_text")):
                parts = item.get(field, [])
                if not isinstance(parts, list) or any(
                    _object(part, "type text").get("type") != text_kind or not isinstance(part.get("text"), str)
                    for part in parts
                ):
                    raise InvalidPayload
        else:
            raise InvalidPayload


def _validate_tools(tools) -> None:
    if not isinstance(tools, list) or len(tools) > len(TOOL_NAMES):
        raise InvalidPayload
    for item in tools:
        tool = _object(item, "type name description parameters strict")
        if tool.get("type") != "function" or tool.get("name") not in TOOL_NAMES:
            raise InvalidPayload
        if not isinstance(tool.get("description"), str) or not isinstance(tool.get("parameters"), dict):
            raise InvalidPayload
        if type(tool.get("strict")) is not bool:
            raise InvalidPayload
        _check_schema(tool["parameters"])


def _validate_text(text: dict) -> None:
    if "verbosity" in text and text["verbosity"] not in ("low", "medium", "high"):
        raise InvalidPayload
    if "format" in text:
        format = _object(text["format"], "type name strict schema")
        if format.get("type") != "json_schema" or format.get("strict") is not True:
            raise InvalidPayload
        if not isinstance(format.get("name"), str) or not isinstance(format.get("schema"), dict):
            raise InvalidPayload
        _check_schema(format["schema"])


def _invalid_constant(value: str):
    raise InvalidPayload


async def _read_payload(request: Request) -> dict:
    if request.headers.get("content-type", "").partition(";")[0].strip().lower() != "application/json":
        raise InvalidPayload
    length = request.headers.get("content-length")
    if length is not None:
        if not re.fullmatch(r"\d{1,10}", length):
            raise InvalidPayload
        if int(length) > MAX_BODY_BYTES:
            raise PayloadTooLarge
    contents = bytearray()
    async with asyncio.timeout(10):
        async for chunk in request.stream():
            if len(contents) + len(chunk) > MAX_BODY_BYTES:
                raise PayloadTooLarge
            contents.extend(chunk)
    parsed = json.loads(contents, parse_constant=_invalid_constant)
    request_data = _object(parsed, "model input text tools include reasoning service_tier prompt_cache_options max_output_tokens store stream")
    _validate_messages(request_data.get("input"))
    if "tools" in request_data:
        _validate_tools(request_data["tools"])
    if "text" in request_data:
        _validate_text(_object(request_data["text"], "format verbosity"))
    if "reasoning" in request_data:
        reasoning = _object(request_data["reasoning"], "effort")
        if reasoning.get("effort") not in ("none", "minimal", "low", "medium", "high", "xhigh"):
            raise InvalidPayload
    if "include" in request_data and request_data["include"] != ["reasoning.encrypted_content"]:
        raise InvalidPayload
    if "prompt_cache_options" in request_data and request_data["prompt_cache_options"] != {"mode": "explicit"}:
        raise InvalidPayload
    return {
        **request_data, "model": MODEL, "service_tier": "default", "store": False, "stream": True,
        "max_output_tokens": MAX_OUTPUT_TOKENS,
    }


def _event(data: dict) -> str:
    return "data: " + json.dumps(data, ensure_ascii=False) + "\n\n"


def _provider_error(detail: object) -> dict[str, str]:
    if isinstance(detail, dict):
        code = detail.get("code")
        if isinstance(code, str) and code in PROVIDER_QUOTA_CODES:
            return PROVIDER_QUOTA_ERROR
        if code is None and detail.get("type") == "insufficient_quota":
            return PROVIDER_QUOTA_ERROR
    return PROVIDER_ERROR


async def _read_provider_error(upstream: httpx.Response) -> dict[str, str]:
    media_type = upstream.headers.get("content-type", "").partition(";")[0].strip().lower()
    if media_type != "application/json":
        return PROVIDER_ERROR
    contents = bytearray()
    async with asyncio.timeout(3):
        async for chunk in upstream.aiter_bytes():
            if len(contents) + len(chunk) > MAX_PROVIDER_ERROR_BYTES:
                return PROVIDER_ERROR
            contents.extend(chunk)
    try:
        body = json.loads(contents)
    except (ValueError, RecursionError):
        return PROVIDER_ERROR
    return _provider_error(body.get("error") if isinstance(body, dict) else None)


async def _model_stream(api_key: str, payload: dict):
    client = httpx.AsyncClient(timeout=httpx.Timeout(30, connect=6, write=10, pool=5), trust_env=False)
    upstream = None
    try:
        async with asyncio.timeout(UPSTREAM_TIMEOUT):
            request = client.build_request("POST", UPSTREAM, headers={"Authorization": f"Bearer {api_key}"}, json=payload)
            upstream = await client.send(request, stream=True)
            if not upstream.is_success:
                yield _event({"type": "error", "error": await _read_provider_error(upstream)})
                return
            if not upstream.headers.get("content-type", "").startswith("text/event-stream"):
                yield _event({"type": "error", "error": PROVIDER_ERROR})
                return
            async for line in upstream.aiter_lines():
                if not line.startswith("data:"):
                    continue
                data = line.removeprefix("data:").strip()
                if not data or data == "[DONE]":
                    continue
                event = json.loads(data)
                kind = event.get("type")
                if kind == "response.output_text.delta" and isinstance(event.get("delta"), str):
                    yield _event({"type": kind, "delta": event["delta"]})
                elif kind == "response.completed" and isinstance(event.get("response"), dict):
                    response = event["response"]
                    yield _event({"type": kind, "response": {key: response[key] for key in ("id", "output", "usage") if key in response}})
                    return
                elif kind in ("response.refusal.done", "response.incomplete"):
                    yield _event({"type": kind})
                    return
                elif kind in ("response.failed", "error"):
                    failure = event.get("response") if kind == "response.failed" else event
                    detail = failure.get("error", failure) if isinstance(failure, dict) else None
                    yield _event({"type": "error", "error": _provider_error(detail)})
                    return
    except (TimeoutError, httpx.HTTPError, ValueError, TypeError, AttributeError):
        pass  # Provider diagnostics may contain request data. Keep them out of responses and logs.
    finally:
        with anyio.CancelScope(shield=True):
            if upstream is not None:
                await upstream.aclose()
            await client.aclose()
    yield _event({"type": "error", "error": PROVIDER_ERROR})


class ReviewerStream(StreamingResponse):
    async def stream_response(self, send):
        try:
            await super().stream_response(send)
        finally:
            # ASGI 2.4 may report a disconnect while sending, outside the iterator.
            with anyio.CancelScope(shield=True):
                await self.body_iterator.aclose()


def add_reviewer_model_route(
    server: FastMCP, allowance: ReviewerAllowance, *, uid: str, api_key: str, allowed_origins: list[str],
) -> None:
    if not uid or not api_key:
        return

    @server.custom_route(PATH, methods=["GET", "POST", "OPTIONS"], include_in_schema=False)
    async def reviewer_model(request: Request) -> Response:
        origin = request.headers.get("origin")
        headers = {"Cache-Control": "no-store", "Vary": "Origin"}

        def error(status: int, code: str, message: str) -> Response:
            return JSONResponse({"error": {"code": code, "message": message}}, status_code=status, headers=headers)

        if origin is not None:
            if origin not in allowed_origins:
                return error(403, "reviewer_access", "Reviewer model access is unavailable.")
            headers["Access-Control-Allow-Origin"] = origin
        if request.method == "OPTIONS":
            headers.update({"Access-Control-Allow-Methods": "GET, POST", "Access-Control-Allow-Headers": "Authorization, Content-Type"})
            return Response(status_code=204, headers=headers)
        caller = get_access_token()
        if caller is None or caller.client_id != uid or caller.claims.get("email_verified") is not True:
            return error(403, "reviewer_access", "Reviewer model access is unavailable.")

        if request.method == "POST":
            try:
                payload = await _read_payload(request)
            except PayloadTooLarge:
                return error(413, "reviewer_input_limit", "The reviewer model request is too large.")
            except (TimeoutError, ClientDisconnect, ValueError, RecursionError, TypeError):
                return error(400, "reviewer_input", "The reviewer model request is invalid.")
        try:
            if request.method in ("GET", "HEAD"):
                remaining = await allowance.reviewer_model_remaining(uid)
                return JSONResponse({"enabled": True, "remaining": remaining}, headers=headers)
            reserved = await allowance.reserve_reviewer_model(uid)
        except Exception:
            return error(503, "reviewer_unavailable", "The reviewer model allowance is temporarily unavailable.")
        if not reserved:
            return error(429, "reviewer_limit", "The reviewer account has used its model allowance.")
        return ReviewerStream(_model_stream(api_key, payload), media_type="text/event-stream", headers=headers)
