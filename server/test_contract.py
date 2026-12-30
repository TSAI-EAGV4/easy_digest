"""Contract tests: the promises this server makes to every agent that uses it.

No model, no network, no port. Run with:  npm run server:test
"""

import asyncio
import json
import re
from concurrent.futures import ThreadPoolExecutor

import httpx
import pytest
from fastmcp import Client
from starlette.testclient import TestClient

import dashboard
import main
import web
from library import Library, NewFinding, Store

PAGE = {"page_title": "Sourdough", "page_url": "https://example.com/bread"}
SOURCE = {"title": "A study", "url": "https://example.org/study"}


def finding(claim="Sourdough bread is older than baker's yeast.", **over):
    return {"claim": claim, "verdict": "supported", "evidence": "Two studies say so.", "sources": [SOURCE], **over}


@pytest.fixture(autouse=True)
def store(tmp_path, monkeypatch):
    s = Store(tmp_path / "library.json")
    monkeypatch.setattr(main, "store", s)
    return s


def call(name, **args):
    async def go():
        async with Client(main.mcp) as client:  # in memory
            r = await client.call_tool(name, args, raise_on_error=False)
            return r.is_error, r.content[0].text, r

    return asyncio.run(go())


def ok(name, **args):
    failed, text, _ = call(name, **args)
    assert not failed, text
    return json.loads(text)


def refused(name, **args):
    failed, text, _ = call(name, **args)
    assert failed, text
    return text


def tools():
    async def go():
        async with Client(main.mcp) as client:
            return {t.name: t.model_dump(by_alias=True) for t in await client.list_tools()}

    return asyncio.run(go())


# ---------- 1. Names, arguments and hints ----------


def test_tool_names_and_arguments_do_not_change():
    found = tools()
    assert {n: set(t["inputSchema"].get("required", [])) for n, t in found.items()} == {
        "web_search": {"query"},
        "read_url": {"url"},
        "save_findings": {"page_title", "page_url", "findings"},
        "list_findings": set(),
        "get_finding": {"finding_id"},
        "update_finding": {"finding_id"},
        "delete_finding": {"finding_id"},
        "show_dashboard": set(),
    }
    item = found["save_findings"]["inputSchema"]["properties"]["findings"]["items"]
    assert item["properties"]["verdict"]["enum"] == ["supported", "disputed", "unclear", "unchecked"]


def test_every_tool_that_changes_data_says_so():
    # The extension asks for approval for every tool that isn't marked read-only.
    changes = {n for n, t in tools().items() if not t["annotations"]["readOnlyHint"]}
    assert changes == {"save_findings", "update_finding", "delete_finding"}


# ---------- 2. The file: create, read, update, delete ----------


def test_create_read_update_delete(store):
    assert ok("save_findings", **PAGE, findings=[finding(), finding("Rye rises faster than wheat.", verdict="unclear", sources=[])])["saved"][1]["id"] == "F-2"
    assert ok("get_finding", finding_id="F-1")["sources"] == [SOURCE]
    assert [f["id"] for f in ok("list_findings")["findings"]] == ["F-2", "F-1"]
    assert ok("list_findings", query="RYE wheat")["total"] == 1
    assert ok("update_finding", finding_id="F-1", verdict="disputed")["evidence"] == "Two studies say so."
    assert ok("list_findings", verdict="disputed")["total"] == 1
    assert ok("delete_finding", finding_id="F-2")["deleted"]["claim"] == "Rye rises faster than wheat."
    # An id is never used again.
    assert ok("save_findings", **PAGE, findings=[finding("Something else is true.")])["saved"][0]["id"] == "F-3"
    assert len(json.loads(store.path.read_text())["findings"]) == 2


def test_saving_the_same_claim_twice_keeps_one():
    ok("save_findings", **PAGE, findings=[finding()])
    again = ok("save_findings", **PAGE, findings=[finding("  sourdough bread is OLDER than baker's yeast"), finding("A new claim.")])
    assert [f["id"] for f in again["already_saved"]] == ["F-1"]
    assert [f["id"] for f in again["saved"]] == ["F-2"]
    assert ok("list_findings")["total"] == 2


def test_two_changes_at_once_lose_nothing(store):
    new = [NewFinding(**finding(f"Claim number {i} here.")) for i in range(40)]
    with ThreadPoolExecutor(8) as pool:
        list(pool.map(lambda f: store.add("P", "https://p.org", [f]), new))
    assert sorted(int(f.id[2:]) for f in store.load().findings) == list(range(1, 41))


# ---------- 3. Permissions ----------


def test_read_only_caller_cannot_change_anything(monkeypatch, store):
    ok("save_findings", **PAGE, findings=[finding()])
    before = store.path.read_bytes()
    monkeypatch.setenv("LIBRARY_SCOPES", "library:read")
    for name, args in (("save_findings", {**PAGE, "findings": [finding("New one here.")]}), ("update_finding", {"finding_id": "F-1", "verdict": "unclear"}), ("delete_finding", {"finding_id": "F-1"})):
        text = refused(name, **args)
        assert "Permission denied" in text and "Do not try again" in text
    assert store.path.read_bytes() == before
    assert ok("list_findings")["total"] == 1  # reading still works


@pytest.fixture(scope="module")
def web_app():
    main.mcp.auth = main.verifier({"full": "full-token", "read": "read-token"})
    with TestClient(main.mcp.http_app(**main.HTTP), base_url="http://127.0.0.1:8765") as client:
        yield client
    main.mcp.auth = None


META = {"io.modelcontextprotocol/protocolVersion": "2026-07-28", "io.modelcontextprotocol/clientInfo": {"name": "test", "version": "1"}, "io.modelcontextprotocol/clientCapabilities": {}}


def post(client, token, name, args, origin="chrome-extension://abcdefghijklmnopabcdefghijklmnop"):
    return client.post(
        "/mcp",
        json={"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": {"name": name, "arguments": args, "_meta": META}},
        headers={"accept": "application/json, text/event-stream", "authorization": f"Bearer {token}", "origin": origin, "mcp-protocol-version": "2026-07-28", "mcp-method": "tools/call", "mcp-name": name},
    )


def test_tokens_decide_what_a_caller_may_do(web_app):
    save = ("save_findings", {**PAGE, "findings": [finding()]})
    assert post(web_app, "wrong", "list_findings", {}).status_code == 401
    denied = post(web_app, "read-token", *save).json()["result"]
    assert denied["isError"] and "Permission denied" in denied["content"][0]["text"]
    assert not post(web_app, "read-token", "list_findings", {}).json()["result"]["isError"]
    assert not post(web_app, "full-token", *save).json()["result"]["isError"]


def test_web_pages_cannot_call_the_server(web_app):
    assert post(web_app, "full-token", "list_findings", {}, origin="https://evil.example").status_code == 403


# ---------- 4. Errors say what to do next ----------


@pytest.mark.parametrize(
    "name, args, advice",
    [
        ("get_finding", {"finding_id": "F-999"}, "Call list_findings"),
        ("delete_finding", {"finding_id": "F-999"}, "Call list_findings"),
        ("get_finding", {"finding_id": "../../etc/passwd"}, "finding_id: String should match pattern"),
        ("update_finding", {"finding_id": "F-1"}, "at least one of"),
        ("save_findings", {**PAGE, "findings": []}, "at least 1 item"),
        ("save_findings", {**PAGE, "findings": [finding(verdict="true")]}, "findings.0.verdict: Input should be 'supported', 'disputed'"),
        ("save_findings", {**PAGE, "findings": [finding(sources=[])]}, "Add at least one source"),
        ("save_findings", {**PAGE, "findings": [finding(sources=[{"title": "x", "url": "javascript:alert(1)"}])]}, "must be a full URL"),
        ("save_findings", {**PAGE, "findings": [finding("x" * 501)]}, "at most 500 characters"),
        ("save_findings", {**PAGE, "findings": [finding(), finding(claim="?")]}, "Nothing was changed"),
        ("show_dashboard", {"page_url": "https://nothing.example"}, "save_findings first"),
        ("no_such_tool", {}, "Use one of the listed tools"),
    ],
)
def test_errors_tell_the_model_what_to_do(store, name, args, advice):
    text = refused(name, **args)
    assert advice in text
    assert "pydantic" not in text and "Traceback" not in text
    assert not store.path.exists()  # nothing was half saved


def test_a_damaged_file_is_reported_and_never_overwritten(store):
    store.path.write_text('{"findings": [')
    for name, args in (("list_findings", {}), ("save_findings", {**PAGE, "findings": [finding()]}), ("show_dashboard", {})):
        assert "damaged" in refused(name, **args)
    assert store.path.read_text() == '{"findings": ['


def test_an_unwritable_library_is_reported(store, monkeypatch):
    def full(*_):
        raise OSError(28, "No space left on device")

    monkeypatch.setattr("library.os.replace", full)
    text = refused("save_findings", **PAGE, findings=[finding()])
    assert "No space left" in text and "Nothing was changed" in text


def test_a_crash_does_not_leak_details(monkeypatch):
    monkeypatch.setattr(main.store, "search", lambda *_: 1 / 0)
    text = refused("list_findings")
    assert "failed inside the server" in text and "division" not in text


# ---------- 5. The internet tools, with a pretend search service ----------


CLIENT = httpx.AsyncClient


def exa(monkeypatch, *replies):
    """Each reply is a response, or an error to raise. Returns the requests made."""
    seen, left = [], list(replies)

    def answer(request):
        seen.append(request)
        r = left.pop(0)
        if isinstance(r, Exception):
            raise r
        return r

    monkeypatch.setattr(web.httpx, "AsyncClient", lambda **kw: CLIENT(transport=httpx.MockTransport(answer), **kw))
    monkeypatch.setenv("EXA_API_KEY", "test-key")
    return seen


def test_web_search_result_shape(monkeypatch):
    seen = exa(monkeypatch, httpx.Response(200, json={"results": [{"title": "Study", "url": "https://s.org", "publishedDate": "2026-03-04T00:00", "text": "a  b\nc"}]}))
    assert ok("web_search", query="starter ratio", num_results=2)["results"] == [{"title": "Study", "url": "https://s.org", "published": "2026-03-04", "extract": "a b c"}]
    assert json.loads(seen[0].content)["numResults"] == 2


def test_a_search_is_tried_twice_when_the_service_is_down(monkeypatch):
    seen = exa(monkeypatch, httpx.Response(503), httpx.Response(200, json={"results": [{"title": "T", "url": "https://t.org"}]}))
    assert ok("web_search", query="bread")["results"] and len(seen) == 2
    exa(monkeypatch, httpx.ConnectError("no"), httpx.ConnectError("no"))
    assert "did not answer" in refused("web_search", query="bread")


@pytest.mark.parametrize("reply, advice", [(httpx.Response(401), "EXA_API_KEY"), (httpx.Response(429), "Too many searches"), (httpx.Response(200, json={"results": []}), "Try broader"), (httpx.Response(200, text="<html>"), "can't be read")])
def test_search_failures_say_what_to_do(monkeypatch, reply, advice):
    exa(monkeypatch, reply)
    text = refused("web_search", query="bread")
    assert advice in text and "test-key" not in text


def test_no_search_key(monkeypatch):
    monkeypatch.delenv("EXA_API_KEY", raising=False)
    assert "EXA_API_KEY is missing" in refused("web_search", query="bread")


# ---------- 6. The dashboard ----------


def test_the_model_gets_one_line_and_the_person_gets_the_dashboard():
    ok("save_findings", **PAGE, findings=[finding()])
    _, text, result = call("show_dashboard", title="Bread")
    assert json.loads(text) == {"shown_to_user": True, "findings_shown": 1}
    assert result.structured_content["$prefab"]
    assert result.meta["easydigest/open"].startswith("http://127.0.0.1:8765/dashboard?key=")


def test_the_dashboard_page_needs_the_current_link(web_app):
    ok_page = web_app.get(main.view_url("Bread"))
    assert ok_page.status_code == 200 and "No findings yet" in ok_page.text  # an empty library is fine
    assert ok_page.headers["referrer-policy"] == "no-referrer"
    for bad in ("/dashboard", "/dashboard?key=old", "/dashboard?key=é"):
        r = web_app.get(bad)
        assert r.status_code == 403 and "expired" in r.text


def test_text_from_the_web_cannot_run_on_the_dashboard():
    nasty = '<!--<script></script><script>alert(1)</script> {{ $state.x }} <img src=x onerror=alert(2)>'
    lib = Library()
    store_ = [dict(finding(nasty, evidence=nasty), id="F-1", page_title=nasty, page_url="file:///a b.pdf", created="2026-12-30T00:00:00+00:00", updated="2026-12-30T00:00:00+00:00")]
    found = Library.model_validate({**lib.model_dump(), "findings": store_}).findings
    html = dashboard.build(found, nasty).html(renderer_mode="cdn")
    assert "</script><script>alert(1)" not in html and "<!--<script" not in html
    assert not re.search(r"\{\{\s*\$state", html)
