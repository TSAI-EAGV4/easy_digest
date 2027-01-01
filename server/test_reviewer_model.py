"""Test reviewer authentication, request bounds, and streaming without an API key."""

import asyncio
import json

import httpx
import pytest
from firebase_admin import auth
from starlette.testclient import TestClient

import main
import reviewer_model
from hosted_auth import FirebaseTokenVerifier
from reviewer_model import MAX_BODY_BYTES, PATH, add_reviewer_model_route

ORIGIN = "chrome-extension://abcdefghijklmnopabcdefghijklmnop"
REVIEWER = {"Authorization": "Bearer reviewer", "Origin": ORIGIN}
PAYLOAD = {
    "model": "some-other-model", "service_tier": "priority", "store": True, "stream": False,
    "max_output_tokens": 32_000,
    "input": [{"role": "developer", "content": "Summarize a text."}, {"role": "user", "content": "Example."}],
}
ASYNC_CLIENT = httpx.AsyncClient


class Allowance:
    def __init__(self):
        self.used = 0
        self.available = True

    async def reviewer_model_remaining(self, uid):
        assert uid == "test-reviewer"
        return 1 - self.used

    async def reserve_reviewer_model(self, uid):
        assert uid == "test-reviewer"
        if not self.available:
            raise RuntimeError("private database error")
        if self.used:
            return False
        self.used += 1
        return True


class ProviderStream(httpx.AsyncByteStream):
    def __init__(self, *events):
        self.events = events
        self.closed = False

    async def __aiter__(self):
        for event in self.events:
            yield event if isinstance(event, bytes) else f"data: {json.dumps(event)}\n\n".encode()

    async def aclose(self):
        self.closed = True


@pytest.fixture
def reviewer(monkeypatch):
    def verify(token, **options):
        assert options["check_revoked"] is True
        if token not in ("reviewer", "normal-user", "unverified"):
            raise auth.InvalidIdTokenError("Invalid token")
        return {
            "uid": "member" if token == "normal-user" else "test-reviewer", "exp": 4_000_000_000,
            "firebase": {"sign_in_provider": "password"}, "email_verified": token != "unverified",
        }

    monkeypatch.setattr(auth, "verify_id_token", verify)
    allowance = Allowance()
    server = main.create_server(FirebaseTokenVerifier(object()), services=allowance)
    add_reviewer_model_route(server, allowance, uid="test-reviewer", api_key="test-backend-key", allowed_origins=[ORIGIN])
    with TestClient(server.http_app(stateless_http=True), base_url="https://test.run.app") as client:
        yield client, allowance


def mock_provider(monkeypatch, allowance, stream, *, status=200, media_type="text/event-stream"):
    requests = []

    def respond(request):
        assert allowance.used == 1
        requests.append(request)
        return httpx.Response(status, headers={"content-type": media_type}, stream=stream)

    monkeypatch.setattr(reviewer_model.httpx, "AsyncClient", lambda **options: ASYNC_CLIENT(transport=httpx.MockTransport(respond), **options))
    return requests


def test_get_status_excludes_other_accounts_and_does_not_use_model_allowance(reviewer):
    client, allowance = reviewer
    assert client.get(PATH).status_code == 403
    for token in ("invalid", "normal-user", "unverified"):
        headers = {"Authorization": f"Bearer {token}", "Origin": ORIGIN}
        assert client.get(PATH, headers=headers).status_code == 403
        assert client.post(PATH, headers=headers, json=PAYLOAD).status_code == 403
    assert client.get(PATH, headers={**REVIEWER, "Origin": "https://other.example"}).status_code == 403
    assert client.options(PATH, headers={"Origin": ORIGIN}).headers["Access-Control-Allow-Origin"] == ORIGIN
    assert client.get(PATH, headers=REVIEWER).json() == {"enabled": True, "remaining": 1}
    assert client.get(PATH, headers={"Authorization": "Bearer reviewer"}).status_code == 200
    assert allowance.used == 0


def test_missing_reviewer_uid_or_key_disables_route():
    for uid, key in (("", "test-key"), ("test-reviewer", "")):
        server = main.create_server(main.dev_verifier("development-token"))
        add_reviewer_model_route(server, Allowance(), uid=uid, api_key=key, allowed_origins=[ORIGIN])
        with TestClient(server.http_app(stateless_http=True)) as client:
            assert client.get(PATH).status_code == 404


@pytest.mark.parametrize("addition", [
    {"previous_response_id": "resp_prior"},
    {"include": ["message.input_image.image_url"]},
    {"tools": [{"type": "web_search"}]},
    {"tools": [{"type": "function", "name": "execute", "description": "", "parameters": {}, "strict": True}]},
    {"tools": [{"type": "function", "name": "give_answer", "description": "", "parameters": {"$ref": "https://example.test"}, "strict": True}]},
    {"input": [{"type": "item_reference", "id": "item_prior"}]},
    {"input": [{"role": "user", "content": [{"type": "input_image", "image_url": "https://example.test/image"}]}]},
    {"input": [{"role": "user", "content": [{"type": "input_file", "file_id": "file_prior"}]}]},
    {"input": [{"type": "reasoning", "id": "rs_prior", "summary": []}]},
])
def test_rejects_non_app_payload_before_reservation(reviewer, addition):
    client, allowance = reviewer
    assert client.post(PATH, headers=REVIEWER, json={**PAYLOAD, **addition}).status_code == 400
    assert allowance.used == 0


def test_bounds_streamed_body_even_without_content_length(reviewer):
    client, allowance = reviewer
    oversized = b"x" * MAX_BODY_BYTES
    headers = {**REVIEWER, "Content-Type": "application/json"}
    assert client.post(PATH, headers=headers, content=oversized + b"x").status_code == 413
    assert client.post(PATH, headers=headers, content=iter([oversized, b"x"])).status_code == 413
    assert allowance.used == 0


def test_streams_a_restricted_model_request_and_closes_provider_stream(reviewer, monkeypatch):
    client, allowance = reviewer
    stream = ProviderStream(
        {"type": "response.output_text.delta", "delta": "Example result."},
        {"type": "response.completed", "response": {"id": "resp_example", "output": [], "usage": {}, "metadata": {"private": "private upstream metadata"}}},
    )
    requests = mock_provider(monkeypatch, allowance, stream)
    history = [
        *PAYLOAD["input"],
        {"type": "reasoning", "id": "rs_example", "encrypted_content": "opaque", "summary": []},
        {"type": "function_call", "id": "fc_example", "name": "read_page", "call_id": "call_example", "arguments": "{}", "status": "completed"},
        {"type": "function_call_output", "call_id": "call_example", "output": "example"},
    ]
    response = client.post(PATH, headers=REVIEWER, json={**PAYLOAD, "input": history})
    assert response.status_code == 200
    assert response.headers["Content-Type"].startswith("text/event-stream")
    assert "Example result." in response.text and '"type": "response.completed"' in response.text
    assert "private upstream metadata" not in response.text and "test-backend-key" not in response.text
    assert stream.closed
    assert len(requests) == 1
    request = requests[0]
    assert str(request.url) == "https://api.openai.com/v1/responses"
    assert request.headers["Authorization"] == "Bearer test-backend-key"
    outbound = json.loads(request.content)
    assert outbound["model"] == "gpt-6-luna"
    assert outbound["service_tier"] == "default"
    assert outbound["store"] is False and outbound["stream"] is True
    assert outbound["max_output_tokens"] == reviewer_model.MAX_OUTPUT_TOKENS
    assert outbound["input"][2] == history[2]
    assert "id" not in outbound["input"][3]
    assert client.get(PATH, headers=REVIEWER).json() == {"enabled": True, "remaining": 0}
    exhausted = client.post(PATH, headers=REVIEWER, json=PAYLOAD)
    assert exhausted.status_code == 429 and exhausted.json()["error"]["code"] == "reviewer_limit"
    assert len(requests) == 1


def test_upstream_errors_are_sanitized_and_database_failure_denies_requests(reviewer, monkeypatch):
    client, allowance = reviewer
    stream = ProviderStream({"type": "response.failed", "response": {"error": {"message": "private upstream diagnostic"}}})
    requests = mock_provider(monkeypatch, allowance, stream)
    allowance.available = False
    failed = client.post(PATH, headers=REVIEWER, json=PAYLOAD)
    assert failed.status_code == 503 and "private database error" not in failed.text
    assert not requests
    allowance.available = True
    failed = client.post(PATH, headers=REVIEWER, json=PAYLOAD)
    assert '"code": "reviewer_upstream"' in failed.text
    assert "private upstream diagnostic" not in failed.text and stream.closed


@pytest.mark.parametrize(("detail", "expected"), [
    ({"code": "credit_balance_exhausted"}, "reviewer_quota"),
    ({"code": "project_spend_limit_exceeded"}, "reviewer_quota"),
    ({"code": "insufficient_quota"}, "reviewer_quota"),
    ({"code": None, "type": "insufficient_quota"}, "reviewer_quota"),
    ({"code": "rate_limit_exceeded"}, "reviewer_upstream"),
])
def test_distinguishes_provider_quota_from_ordinary_http_429(reviewer, monkeypatch, detail, expected):
    client, allowance = reviewer
    body = json.dumps({"error": {**detail, "message": "private upstream diagnostic"}}).encode()
    stream = ProviderStream(body[:10], body[10:])
    mock_provider(monkeypatch, allowance, stream, status=429, media_type="application/json; charset=utf-8")
    response = client.post(PATH, headers=REVIEWER, json=PAYLOAD)
    assert response.status_code == 200
    assert json.loads(response.text.removeprefix("data: "))["error"]["code"] == expected
    assert "private upstream diagnostic" not in response.text and stream.closed


def test_bounds_oversized_provider_error_body(reviewer, monkeypatch):
    client, allowance = reviewer
    body = json.dumps({"error": {
        "code": "credit_balance_exhausted", "message": "x" * reviewer_model.MAX_PROVIDER_ERROR_BYTES,
    }}).encode()
    stream = ProviderStream(body[:10], body[10:])
    mock_provider(monkeypatch, allowance, stream, status=429, media_type="application/json")
    response = client.post(PATH, headers=REVIEWER, json=PAYLOAD)
    assert json.loads(response.text.removeprefix("data: "))["error"]["code"] == "reviewer_upstream"
    assert stream.closed


@pytest.mark.parametrize("event", [
    {"type": "response.failed", "response": {"error": {"code": "credit_balance_exhausted", "message": "private diagnostic"}}},
    {"type": "error", "code": "insufficient_quota", "message": "private diagnostic"},
    {"type": "error", "error": {"code": "organization_spend_limit_exceeded", "message": "private diagnostic"}},
])
def test_reports_provider_quota_after_stream_starts(reviewer, monkeypatch, event):
    client, allowance = reviewer
    stream = ProviderStream(event)
    mock_provider(monkeypatch, allowance, stream)
    response = client.post(PATH, headers=REVIEWER, json=PAYLOAD)
    assert response.status_code == 200
    assert json.loads(response.text.removeprefix("data: "))["error"]["code"] == "reviewer_quota"
    assert "private diagnostic" not in response.text and stream.closed


def test_disconnect_closes_provider_stream(monkeypatch):
    allowance = Allowance()
    allowance.used = 1
    stream = ProviderStream({"type": "response.output_text.delta", "delta": "Example result."})
    mock_provider(monkeypatch, allowance, stream)

    async def send(message):
        if message["type"] == "http.response.body":
            raise OSError("client disconnected")

    async def check():
        response = reviewer_model.ReviewerStream(reviewer_model._model_stream("test-key", PAYLOAD))
        with pytest.raises(OSError, match="client disconnected"):
            await response.stream_response(send)
    asyncio.run(check())
    assert stream.closed
