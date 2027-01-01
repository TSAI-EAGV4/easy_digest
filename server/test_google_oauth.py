import json
from urllib.parse import parse_qs

import httpx
import pytest
from starlette.testclient import TestClient

import google_oauth
import main

EXTENSION_ID = "abcdefghijklmnopabcdefghijklmnop"
ORIGIN = f"chrome-extension://{EXTENSION_ID}"
ALTERNATE_ID = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"
ALTERNATE_ORIGIN = f"chrome-extension://{ALTERNATE_ID}"
PAYLOAD = {"code": "4/example-code", "codeVerifier": "x" * 43}
HTTP_CLIENT = httpx.AsyncClient


@pytest.fixture
def exchange(monkeypatch):
    monkeypatch.setenv("EASYDIGEST_EXTENSION_IDS", f"{EXTENSION_ID} {ALTERNATE_ID}")
    server = main.create_server(main.dev_verifier("unused"))
    options = main.http_options(hosted=True)
    google_oauth.add_google_exchange_route(
        server, client_id="test.apps.googleusercontent.com", client_secret="test-secret",
        allowed_origins=options["allowed_origins"],
    )
    with TestClient(server.http_app(**options), base_url="https://test.run.app") as client:
        yield client


def mock_google(monkeypatch, reply):
    seen = []

    def respond(request):
        seen.append(request)
        if isinstance(reply, Exception):
            raise reply
        return reply

    monkeypatch.setattr(
        google_oauth.httpx, "AsyncClient",
        lambda **opts: HTTP_CLIENT(transport=httpx.MockTransport(respond), **opts),
    )
    return seen


@pytest.mark.parametrize(("origin", "extension_id"), [(ORIGIN, EXTENSION_ID), (ALTERNATE_ORIGIN, ALTERNATE_ID)])
def test_exchange_uses_fixed_callback_for_each_allowed_extension(exchange, monkeypatch, origin, extension_id):
    seen = mock_google(monkeypatch, httpx.Response(200, json={
        "id_token": "test-google-id-token",
        "access_token": "private-access-token",
        "refresh_token": "private-refresh-token",
    }))
    response = exchange.post(google_oauth.PATH, json=PAYLOAD, headers={"Origin": origin})
    assert response.status_code == 200
    assert response.json() == {"idToken": "test-google-id-token"}
    assert response.headers["Cache-Control"] == "no-store"
    assert response.headers["Access-Control-Allow-Origin"] == origin
    assert len(seen) == 1
    assert seen[0].method == "POST"
    assert str(seen[0].url) == google_oauth.TOKEN_URL
    assert parse_qs(seen[0].content.decode()) == {
        "grant_type": ["authorization_code"],
        "client_id": ["test.apps.googleusercontent.com"],
        "client_secret": ["test-secret"],
        "redirect_uri": [f"https://{extension_id}.chromiumapp.org/google"],
        "code": [PAYLOAD["code"]],
        "code_verifier": [PAYLOAD["codeVerifier"]],
    }


def test_exchange_cors_only_allows_configured_extension(exchange, monkeypatch):
    seen = mock_google(monkeypatch, httpx.Response(200))
    response = exchange.options(google_oauth.PATH, headers={
        "Origin": ORIGIN,
        "Access-Control-Request-Method": "POST",
        "Access-Control-Request-Headers": "content-type",
    })
    assert response.status_code == 204
    assert response.headers["Access-Control-Allow-Origin"] == ORIGIN
    assert response.headers["Access-Control-Allow-Methods"] == "POST"
    assert response.headers["Access-Control-Allow-Headers"] == "Content-Type"
    for headers in ({}, {"Origin": "https://example.org"}, {"Origin": ORIGIN + ".example.org"}):
        response = exchange.post(google_oauth.PATH, headers=headers, json=PAYLOAD)
        assert response.status_code == 403
        assert "Access-Control-Allow-Origin" not in response.headers
    assert not seen


@pytest.mark.parametrize("payload", [
    None,
    {**PAYLOAD, "redirectUri": "https://example.org/"},
    {**PAYLOAD, "code": ""},
    {**PAYLOAD, "code": "x" * 2049},
    {**PAYLOAD, "codeVerifier": "x" * 42},
    {**PAYLOAD, "codeVerifier": "!" * 43},
])
def test_invalid_exchange_requests_never_contact_google(exchange, monkeypatch, payload):
    seen = mock_google(monkeypatch, httpx.Response(200))
    headers = {"Origin": ORIGIN, "Content-Type": "application/json"}
    response = exchange.post(google_oauth.PATH, content=json.dumps(payload), headers=headers)
    assert response.status_code == 400
    assert not seen


def test_streamed_request_cannot_exceed_exchange_size_limit(exchange, monkeypatch):
    seen = mock_google(monkeypatch, httpx.Response(200))
    block = b" " * google_oauth.MAX_BODY_BYTES
    body = iter([json.dumps(PAYLOAD).encode(), block])
    response = exchange.post(
        google_oauth.PATH, content=body, headers={"Origin": ORIGIN, "Content-Type": "application/json"},
    )
    assert response.status_code == 400
    assert not seen


@pytest.mark.parametrize("reply", [
    httpx.Response(400, json={"error": "invalid_grant", "error_description": "provider diagnostics"}),
    httpx.Response(200, json={"access_token": "provider diagnostics"}),
    httpx.ReadTimeout("provider diagnostics"),
])
def test_provider_failures_are_sanitized(exchange, monkeypatch, caplog, reply):
    mock_google(monkeypatch, reply)
    response = exchange.post(google_oauth.PATH, json=PAYLOAD, headers={"Origin": ORIGIN})
    assert response.status_code == 502
    assert response.json()["error"]["code"] == "google_exchange"
    assert response.headers["Cache-Control"] == "no-store"
    for secret in ("provider diagnostics", PAYLOAD["code"], PAYLOAD["codeVerifier"], "test-secret"):
        assert secret not in response.text
        assert secret not in caplog.text


def test_disabled_exchange_keeps_existing_hosted_config_usable(monkeypatch):
    monkeypatch.setenv("EASYDIGEST_SECRETS", '{"EXA_API_KEY":"exa","EASYDIGEST_GA_API_SECRET":"ga","OPENAI_API_KEY":"review"}')
    assert main.hosted_api_keys() == ("exa", "ga", "review", "")
    server = main.create_server(main.dev_verifier("unused"))
    google_oauth.add_google_exchange_route(server, client_id="test-client", client_secret="", allowed_origins=[ORIGIN])
    with TestClient(server.http_app(stateless_http=True)) as client:
        assert client.post(google_oauth.PATH, json=PAYLOAD, headers={"Origin": ORIGIN}).status_code == 404


def test_exchange_rejects_wildcard_origin_configuration():
    server = main.create_server(main.dev_verifier("unused"))
    google_oauth.add_google_exchange_route(
        server, client_id="test-client", client_secret="test-secret", allowed_origins=["chrome-extension://*"],
    )
    with TestClient(server.http_app(stateless_http=True)) as client:
        assert client.post(google_oauth.PATH, json=PAYLOAD, headers={"Origin": ORIGIN}).status_code == 403
