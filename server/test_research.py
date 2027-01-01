"""Offline request and provider checks for the research server."""

import asyncio
import json
import logging

import httpx
import pytest
from firebase_admin import auth
from starlette.testclient import TestClient

import main
import web
from hosted_auth import FirebaseTokenVerifier

VERSION = "2026-07-28"
META = {
    "io.modelcontextprotocol/protocolVersion": VERSION,
    "io.modelcontextprotocol/clientInfo": {"name": "test", "version": "1"},
    "io.modelcontextprotocol/clientCapabilities": {},
}
ORIGIN = "chrome-extension://abcdefghijklmnopabcdefghijklmnop"
HTTP_CLIENT = httpx.AsyncClient


def rpc(client, token, method, params, *, origin=ORIGIN):
    return client.post(
        "/mcp",
        json={"jsonrpc": "2.0", "id": 1, "method": method, "params": {**params, "_meta": META}},
        headers={
            "accept": "application/json, text/event-stream", "authorization": f"Bearer {token}",
            "origin": origin, "mcp-protocol-version": VERSION, "mcp-method": method,
            **({"mcp-name": params["name"]} if "name" in params else {}),
        },
    )


def post(client, token, tool, arguments, *, origin=ORIGIN):
    return rpc(client, token, "tools/call", {"name": tool, "arguments": arguments}, origin=origin)


def exa(monkeypatch, *replies):
    seen, left = [], list(replies)

    def answer(request):
        seen.append(request)
        reply = left.pop(0)
        if isinstance(reply, Exception):
            raise reply
        return reply

    monkeypatch.setattr(web.httpx, "AsyncClient", lambda **options: HTTP_CLIENT(transport=httpx.MockTransport(answer), **options))
    monkeypatch.setenv("EXA_API_KEY", "test-key")
    return seen


def test_dev_token_material_is_read_only_and_preserves_legacy_files(tmp_path):
    token_file = tmp_path / "data" / "tokens.json"
    first = main.load_dev_token(token_file)
    assert json.loads(token_file.read_text()) == {"read": first}
    assert token_file.stat().st_mode & 0o777 == 0o600
    assert main.load_dev_token(token_file) == first

    old = '{"full":"removed-capability","read":"existing-token"}'
    token_file.write_text(old)
    assert main.load_dev_token(token_file) == "existing-token"
    assert token_file.read_text() == old


def test_cloud_entrypoint_requires_hosted_flag_and_firebase_project(monkeypatch):
    monkeypatch.setenv("K_SERVICE", "cloud-run")
    monkeypatch.delenv("EASYDIGEST_FIREBASE_PROJECT", raising=False)
    monkeypatch.setattr(main.sys, "argv", ["main.py"])
    with pytest.raises(SystemExit, match="2"):
        main.run()
    monkeypatch.setattr(main.sys, "argv", ["main.py", "--hosted"])
    with pytest.raises(SystemExit, match="Set EASYDIGEST_FIREBASE_PROJECT"):
        main.run()


def test_dev_mcp_exposes_only_research_and_requires_read_token(monkeypatch):
    seen = exa(monkeypatch, httpx.Response(200, json={
        "results": [{"title": "Study", "url": "https://s.org", "publishedDate": "2026-03-04T00:00", "text": "a  b\nc"}],
    }))
    server = main.create_server(main.dev_verifier("local-read-token"))
    with TestClient(server.http_app(**main.http_options(hosted=False)), base_url="http://127.0.0.1:8765") as client:
        assert post(client, "retired-full-token", "web_search", {"query": "starter ratio"}).status_code == 401
        assert post(client, "local-read-token", "web_search", {"query": "starter ratio"}, origin="https://example.org").status_code == 403
        listed = rpc(client, "local-read-token", "tools/list", {}).json()["result"]["tools"]
        assert {tool["name"] for tool in listed} == {"web_search", "read_url"}
        response = post(client, "local-read-token", "web_search", {"query": "starter ratio", "num_results": 2}).json()
        assert json.loads(response["result"]["content"][0]["text"])["results"] == [
            {"title": "Study", "url": "https://s.org", "published": "2026-03-04", "extract": "a b c"},
        ]
        assert json.loads(seen[0].content)["numResults"] == 2
        assert client.get("/debates").status_code == 404


def test_only_dev_retries_a_temporary_exa_failure(monkeypatch):
    success = httpx.Response(200, json={"results": [{"title": "T", "url": "https://t.org"}]})
    seen = exa(monkeypatch, httpx.Response(503), success)
    assert asyncio.run(web.search("bread", 4)) and len(seen) == 2
    seen = exa(monkeypatch, httpx.Response(503))
    with pytest.raises(web.WebError, match="503"):
        asyncio.run(web.search("bread", 4, hosted=True))
    assert len(seen) == 1


@pytest.mark.parametrize(("reply", "advice"), [
    (httpx.Response(401), "EXA_API_KEY"),
    (httpx.Response(429), "Too many searches"),
    (httpx.Response(200, json={"results": []}), "Try broader"),
    (httpx.Response(200, text="<html>"), "can't be read"),
])
def test_exa_errors_offer_safe_advice(monkeypatch, reply, advice):
    exa(monkeypatch, reply)
    with pytest.raises(web.WebError, match=advice) as error:
        asyncio.run(web.search("bread", 4))
    assert "test-key" not in str(error.value)


def test_missing_exa_configuration(monkeypatch):
    monkeypatch.delenv("EXA_API_KEY", raising=False)
    with pytest.raises(web.WebError, match="EXA_API_KEY is missing"):
        asyncio.run(web.search("bread", 4))


def test_firebase_verification_uses_project_and_revocation_check(monkeypatch):
    project = object()
    checked = []

    def verify(token, *, app, check_revoked):
        checked.append((token, app, check_revoked))
        return {"uid": "signed-in-user", "firebase": {"sign_in_provider": "password"}, "exp": 12345}

    monkeypatch.setattr(auth, "verify_id_token", verify)
    token = asyncio.run(FirebaseTokenVerifier(project).verify_token("sample-token"))
    assert checked == [("sample-token", project, True)]
    assert token.client_id == "signed-in-user"
    assert token.claims == {"email_verified": False}


def test_invalid_or_unsupported_id_token_cannot_authorize(monkeypatch):
    def verify(*_, **__):
        raise auth.InvalidIdTokenError("sample failure")

    monkeypatch.setattr(auth, "verify_id_token", verify)
    authorize = FirebaseTokenVerifier(object()).verify_token
    assert asyncio.run(authorize("invalid-token")) is None
    monkeypatch.setattr(auth, "verify_id_token", lambda *_, **__: {
        "uid": "anonymous-user", "firebase": {"sign_in_provider": "anonymous"}, "exp": 12345,
    })
    assert asyncio.run(authorize("anonymous-token")) is None


def test_both_modes_read_public_sources_without_caching_page_text(monkeypatch):
    url = "https://example.org/study"
    queued, requests = [], []
    http_client = httpx.AsyncClient

    async def reserve():
        queued.append("read")

    def respond(request):
        requests.append(request)
        return httpx.Response(200, json={"results": [{"url": url, "text": "Text of an article."}]})

    monkeypatch.setattr(web.socket, "getaddrinfo", lambda *_, **__: [(None, None, None, "", ("93.184.216.34", 443))])
    monkeypatch.setattr(web.httpx, "AsyncClient", lambda **kwargs: http_client(transport=httpx.MockTransport(respond), **kwargs))
    monkeypatch.setenv("EXA_API_KEY", "test-key")

    async def read_sources():
        assert (await web.read(url, reserve=reserve))["url"] == url
        assert (await web.read(url, reserve=reserve))["text"] == "Text of an article."
        assert (await web.read(url))["text"] == "Text of an article."

    asyncio.run(read_sources())
    assert queued == ["read", "read"]
    assert len(requests) == 3
    for request in requests[:2]:
        assert str(request.url) == f"{web.EXA_API}/contents"
        assert json.loads(request.content)["maxAgeHours"] == -1
    assert "maxAgeHours" not in json.loads(requests[2].content)


def test_source_dns_rejects_non_public_addresses_in_both_modes(monkeypatch):
    monkeypatch.setattr(web.socket, "getaddrinfo", lambda *_, **__: [(None, None, None, "", ("10.0.0.2", 443))])

    async def reserve():
        pass

    async def unused(*_, **__):
        pytest.fail("A non-public page was sent to Exa.")

    monkeypatch.setattr(web, "_read_content", unused)
    with pytest.raises(web.WebError, match="publicly accessible"):
        asyncio.run(web.read("https://example.org/study", reserve=reserve))
    with pytest.raises(web.WebError, match="publicly accessible"):
        asyncio.run(web.read("https://example.org/study"))


def test_hosted_tools_require_identity_and_exclude_all_debate_content(monkeypatch, caplog):
    quota, usage_calls, performance_calls = [], [], []

    class Services:
        async def usage(self, uid, enabled):
            return {"account": uid, "available": enabled}

        async def reserve(self, uid, kind, *, email):
            quota.append((uid, kind, email))

        async def record_usage(self, uid, kind, *, email):
            usage_calls.append((uid, kind, email))
            return True

        async def analytics_status(self, uid):
            return {"enabled": False, "available": True}

        async def set_analytics(self, uid, enabled, *, email):
            assert (uid, email) == ("alice", "alice@example.test")
            return {"enabled": enabled, "available": True}

        async def performance_status(self, uid):
            assert uid == "alice"
            return {"enabled": False}

        async def set_performance(self, uid, enabled):
            assert uid == "alice"
            return {"enabled": enabled}

        async def record_performance(self, uid, batch_id, rows):
            performance_calls.append((uid, batch_id, [row.model_dump() for row in rows]))
            return True

    def verify(token, **_):
        if token not in ("alice", "bob", "unverified"):
            raise auth.InvalidIdTokenError("sample failure")
        return {
            "uid": token, "firebase": {"sign_in_provider": "password"}, "exp": 4_000_000_000,
            "email": f"{token}@example.test",
            "email_verified": token != "unverified",
        }

    async def read(url, *, reserve):
        await reserve()
        return {"url": url, "text": "Public sample article."}

    async def search(*_, **__):
        return []

    monkeypatch.setattr(auth, "verify_id_token", verify)
    monkeypatch.setattr(web, "read", read)
    monkeypatch.setattr(web, "search", search)
    monkeypatch.setenv("EXA_API_KEY", "test-key")
    server = main.create_server(FirebaseTokenVerifier(object()), services=Services())

    with TestClient(server.http_app(**main.http_options(hosted=True)), base_url="https://test.run.app") as client:
        assert post(client, "invalid", "research_usage", {}).status_code == 401
        assert post(client, "invalid", "record_usage", {"kind": "ask"}).status_code == 401
        assert post(client, "invalid", "set_analytics", {"enabled": True}).status_code == 401
        assert post(client, "alice", "research_usage", {}, origin="https://example.org").status_code == 403

        listing = rpc(client, "alice", "tools/list", {})
        tools = {tool["name"] for tool in listing.json()["result"]["tools"]}
        assert tools == {
            "web_search", "read_url", "research_usage", "record_usage", "analytics_status", "set_analytics",
            "performance_status", "set_performance", "record_performance", "submit_feedback",
        }
        for tool in ("save_debate", "update_debate", "delete_debate", "get_debate", "list_debates", "show_debate", "preview_change"):
            rejected = post(client, "alice", tool, {"content": "private input marker"}).json()
            assert rejected.get("error") or rejected.get("result", {}).get("isError")
        assert client.get("/debates", headers={"authorization": "Bearer alice"}).status_code == 404

        def result(token, tool, args=None):
            return post(client, token, tool, args or {}).json()["result"]

        assert json.loads(result("alice", "research_usage")["content"][0]["text"])["available"]
        assert not json.loads(result("unverified", "research_usage")["content"][0]["text"])["available"]
        assert "Verify your email" in result("unverified", "web_search", {"query": "remote work"})["content"][0]["text"]
        assert json.loads(result("unverified", "record_usage", {"kind": "ask"})["content"][0]["text"]) == {"recorded": True}
        assert result("alice", "record_usage", {"kind": "search"})["isError"]
        assert result("alice", "record_usage", {"kind": "digest", "prompt": "private input marker"})["isError"]
        assert result("alice", "record_usage", {"kind": "digest", "email": "other@example.test"})["isError"]
        assert usage_calls == [("unverified", "ask", "unverified@example.test")]
        assert json.loads(result("alice", "analytics_status")["content"][0]["text"]) == {"enabled": False, "available": True}
        assert json.loads(result("alice", "set_analytics", {"enabled": True})["content"][0]["text"]) == {"enabled": True, "available": True}
        assert result("alice", "set_analytics", {"enabled": "true"})["isError"]
        assert result("alice", "set_analytics", {"enabled": True, "client_id": "107.42"})["isError"]
        assert json.loads(result("alice", "performance_status")["content"][0]["text"]) == {"enabled": False}
        assert json.loads(result("alice", "set_performance", {"enabled": True})["content"][0]["text"]) == {"enabled": True}
        assert result("alice", "set_performance", {"enabled": "true"})["isError"]
        row = {
            "feature": "digest", "provider": "openai", "level": 0, "views": 1, "reuses": 0,
            "model_requests": 1, "input_tokens": 100, "cached_input_tokens": 25,
            "cache_write_tokens": 50, "output_tokens": 12,
        }
        batch = {"batch_id": "1b312e41-5b49-4fd8-a86e-7718b5fe1940", "rows": [row]}
        assert post(client, "invalid", "record_performance", batch).status_code == 401
        assert json.loads(result("alice", "record_performance", batch)["content"][0]["text"]) == {"recorded": True}
        assert result("alice", "record_performance", {**batch, "rows": [row, row]})["isError"]
        assert result("alice", "record_performance", {**batch, "rows": []})["isError"]
        assert result("alice", "record_performance", {**batch, "batch_id": "invalid"})["isError"]
        assert result("alice", "record_performance", {**batch, "uid": "bob"})["isError"]
        for changes in (
            {"page": "private input marker"}, {"feature": "digest_url"},
            {"feature": "ask"}, {"level": True}, {"views": "1"},
            {"model_requests": -1}, {"reuses": 2}, {"cached_input_tokens": 80},
            {"output_tokens": 100_000_001},
        ):
            invalid_row = {**row, **changes}
            assert result("alice", "record_performance", {**batch, "rows": [invalid_row]})["isError"]
        assert performance_calls == [("alice", batch["batch_id"], [row])]
        assert not result("alice", "web_search", {"query": "remote work"})["isError"]
        assert not result("bob", "read_url", {"url": "https://example.org/study"})["isError"]
        assert quota == [("alice", "search", "alice@example.test"), ("bob", "read", "bob@example.test")]
    assert "private input marker" not in caplog.text
    assert "@example.test" not in caplog.text

def test_feedback_requires_identity_and_keeps_content_out_of_errors_and_logs(monkeypatch, caplog):
    calls = []
    private_message = "Feedback about the editor, private-content-marker."

    class Services:
        async def submit_feedback(self, uid, submission_id, email, message, *, extension_version, category):
            calls.append((uid, submission_id, email, message, extension_version, category))
            if message == "Storage failure":
                raise RuntimeError("private-storage-error@example.test")
            return "rate_limit" if message == "At limit" else "saved"

    def verify(token, **_):
        if token not in ("member", "missing-email", "invalid-email"):
            raise auth.InvalidIdTokenError("sample failure")
        result = {
            "uid": token, "firebase": {"sign_in_provider": "password"}, "exp": 4_000_000_000,
            "email_verified": False,
        }
        if token != "missing-email":
            result["email"] = "member@example.test" if token == "member" else "not an email"
        return result

    caplog.set_level(logging.INFO, logger="easydigest")
    monkeypatch.setattr(auth, "verify_id_token", verify)
    server = main.create_server(FirebaseTokenVerifier(object()), services=Services())
    submission = {
        "submission_id": "1b312e41-5b49-4fd8-a86e-7718b5fe1940",
        "message": f"  {private_message}  ",
        "extension_version": "1.0.2.1",
        "category": "praise",
    }
    with TestClient(server.http_app(**main.http_options(hosted=True)), base_url="https://test.run.app") as client:
        assert post(client, "invalid", "submit_feedback", submission).status_code == 401

        def result(token="member", **changes):
            return post(client, token, "submit_feedback", {**submission, **changes}).json()["result"]

        for token in ("missing-email", "invalid-email"):
            assert result(token)["isError"]
        for changes in (
            {"message": " 	 "}, {"message": ""}, {"message": "x" * 2001}, {"message": 42},
            {"extension_version": "1.0.2.1.4"}, {"extension_version": "a1.0"},
            {"extension_version": "1" * 25}, {"extension_version": 1},
            {"category": "spam"}, {"submission_id": "missing"},
            {"email": "other@example.test"}, {"uid": "other"},
        ):
            rejected = result(**changes)
            assert rejected["isError"]
            assert private_message not in json.dumps(rejected)
        assert not calls
        assert json.loads(result()["content"][0]["text"]) == {"status": "saved"}
        assert calls == [(
            "member", submission["submission_id"], "member@example.test",
            private_message, "1.0.2.1", "praise",
        )]
        assert json.loads(result(message="At limit", category=None)["content"][0]["text"]) == {"status": "rate_limit"}
        without_optional_category = {key: value for key, value in submission.items() if key != "category"}
        accepted = post(client, "member", "submit_feedback", without_optional_category).json()["result"]
        assert json.loads(accepted["content"][0]["text"]) == {"status": "saved"}
        assert calls[-1][-1] is None
        failed = result(message="Storage failure")
        assert failed["isError"]
        assert "private-storage-error" not in json.dumps(failed)

    assert "submit_feedback" in caplog.text
    assert "private-content-marker" not in caplog.text
    assert "private-storage-error" not in caplog.text
    assert "@example.test" not in caplog.text
