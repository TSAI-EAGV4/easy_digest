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

import main
import screen
import web
from library import Library, NewDebate, Store

STUDY = "https://example.org/study"
TEXTS = {
    STUDY: "We followed 1,600 staff for six months. Hybrid work had **no effect** on\nperformance grades, but [fewer people](https://x.org) quit.",
    "https://example.net/office": "Offices are where junior staff learn. It’s hard to teach over video, managers told us.",
}


def reply(argument=1, quote="Hybrid work had no effect on performance grades", **over):
    return {"argument": argument, "stance": "disagrees", "reason": "Grades stayed the same.", "quote": quote, **over}


def source(url=STUDY, **over):
    return {"title": "A study", "url": url, "side": "depends", "position": "It changes who quits, not how well they work.", "replies": [reply()], **over}


OFFICE = source("https://example.net/office", title="The office", side="no", replies=[reply(2, "It's hard to teach over video")])


def debate(**over):
    return {
        "question": "Does remote work make people more productive?", "page_title": "Why remote wins", "page_url": "https://example.com/remote",
        "page_side": "yes", "page_position": "People get more done at home.", "arguments": ["Fewer interruptions at home.", "Less commuting."],
        "sources": [source()], "common_ground": "Commuting costs time.", "still_disputed": "Whether output rises.", "left_out": "Junior staff.", **over,
    }


@pytest.fixture(autouse=True)
def store(tmp_path, monkeypatch):
    s = Store(tmp_path / "library.json")
    monkeypatch.setattr(main, "store", s)
    pages = {u: {"title": "", "url": u, "text": t, "truncated": False} for u, t in TEXTS.items()}
    monkeypatch.setattr(web, "_pages", pages)  # as if read_url had read them
    monkeypatch.delenv("EXA_API_KEY", raising=False)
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
        "save_debate": set(debate()),
        "list_debates": set(),
        "get_debate": {"debate_id"},
        "update_debate": {"debate_id"},
        "delete_debate": {"debate_id"},
        "preview_change": {"tool", "arguments"},
        "show_debate": set(),
    }


def test_every_tool_that_changes_data_says_so():
    # The extension asks for approval for every tool that isn't marked read-only.
    changes = {n for n, t in tools().items() if not t["annotations"]["readOnlyHint"]}
    assert changes == {"save_debate", "update_debate", "delete_debate"}


# ---------- 2. The file: create, read, update, delete ----------


def test_create_read_update_delete(store):
    assert ok("save_debate", **debate())["saved"]["id"] == "D-1"
    assert ok("get_debate", debate_id="D-1")["arguments"][1] == {"number": 2, "text": "Less commuting."}
    assert ok("list_debates", query="REMOTE productive")["total"] == 1
    assert ok("list_debates", page_url="https://example.com/remote/#top")["total"] == 1
    changed = ok("update_debate", debate_id="D-1", add_sources=[OFFICE], remove_urls=[STUDY], left_out="Teaching.")["updated"]
    assert [s["title"] for s in changed["sources"]] == ["The office"]
    full = ok("get_debate", debate_id="D-1")
    assert full["left_out"] == "Teaching." and full["common_ground"] == "Commuting costs time."
    assert ok("delete_debate", debate_id="D-1")["deleted"]["id"] == "D-1"
    # An id is never used again.
    assert ok("save_debate", **debate())["saved"]["id"] == "D-2"
    assert len(json.loads(store.path.read_text())["debates"]) == 1


def test_one_debate_per_question_of_an_article():
    ok("save_debate", **debate())
    text = refused("save_debate", **debate(question="does remote work make people more productive", page_url="https://example.com/remote#comments"))
    assert "D-1" in text and "update_debate" in text
    # Another question about the same article is another debate.
    assert ok("save_debate", **debate(question="Is working from home better for families?"))["saved"]["id"] == "D-2"
    assert ok("list_debates", page_url="https://example.com/remote")["total"] == 2
    short = ok("list_debates", limit=1)
    assert short["total"] == 2 and [d["id"] for d in short["debates"]] == ["D-2"]


def test_two_changes_at_once_lose_nothing(store):
    new = [NewDebate(**debate(page_url=f"https://example.com/{i}")) for i in range(40)]
    with ThreadPoolExecutor(8) as pool:
        list(pool.map(store.add, new))
    assert sorted(int(d.id[2:]) for d in store.load().debates) == list(range(1, 41))


# ---------- 3. Quotes must be real ----------


@pytest.mark.parametrize("quote", ["fewer people quit", "HYBRID WORK had no effect on performance grades!", "We followed 1,600 staff … no effect on performance"])
def test_a_quote_may_differ_only_in_form(quote):
    ok("save_debate", **debate(sources=[source(replies=[reply(quote=quote)])]))


@pytest.mark.parametrize("quote", ["Remote work doubled performance", "no effect on performance … We followed 1,600 staff", "performance ... grades ... quit"])
def test_an_invented_quote_is_refused(store, quote):
    text = refused("save_debate", **debate(sources=[source(replies=[reply(quote=quote)])]))
    assert "could not be confirmed" in text and quote[:20] in text and "word for word" in text
    assert not store.path.exists()


def test_an_invented_quote_in_an_update_is_refused(store):
    ok("save_debate", **debate())
    before = store.path.read_bytes()
    assert "could not be confirmed" in refused("update_debate", debate_id="D-1", add_sources=[{**OFFICE, "replies": [reply(quote="Nobody ever learns at home")]}])
    assert store.path.read_bytes() == before


def test_a_source_that_was_not_read_is_read_first(monkeypatch):
    new = "https://new.example/a"
    seen = exa(monkeypatch, httpx.Response(200, json={"results": [{"url": new, "text": TEXTS[STUDY]}]}), httpx.Response(200, json={"results": []}))
    ok("save_debate", **debate(sources=[source(new)]))
    assert len(seen) == 1
    assert "use another source" in refused("update_debate", debate_id="D-1", add_sources=[source("https://gone.example/")])


# ---------- 4. Preview and permissions ----------


def test_a_preview_checks_everything_and_changes_nothing(store):
    assert ok("preview_change", tool="save_debate", arguments=debate()) == {"before": None}
    assert not store.path.exists()
    ok("save_debate", **debate())
    before = store.path.read_bytes()
    assert ok("preview_change", tool="delete_debate", arguments={"debate_id": "D-1"})["before"]["id"] == "D-1"
    assert ok("preview_change", tool="update_debate", arguments={"debate_id": "D-1", "left_out": "Other."})["before"]["left_out"] == "Junior staff."
    assert store.path.read_bytes() == before
    # It fails exactly like the change itself, and can't be used for anything else.
    assert "Call list_debates" in refused("preview_change", tool="delete_debate", arguments={"debate_id": "D-9"})
    assert "arguments of save_debate don't fit. sources" in refused("preview_change", tool="save_debate", arguments=debate(sources=[]))
    assert "Input should be" in refused("preview_change", tool="read_url", arguments={"url": STUDY})
    # And a real change still works afterwards.
    ok("delete_debate", debate_id="D-1")
    assert ok("list_debates")["total"] == 0


def test_read_only_caller_cannot_change_anything(monkeypatch, store):
    ok("save_debate", **debate())
    before = store.path.read_bytes()
    monkeypatch.setenv("LIBRARY_SCOPES", "library:read")
    for name, args in (("save_debate", debate(page_url="https://example.com/2")), ("update_debate", {"debate_id": "D-1", "left_out": "New."}), ("delete_debate", {"debate_id": "D-1"})):
        text = refused(name, **args)
        assert "Permission denied" in text and "Do not try again" in text
        assert "Permission denied" in refused("preview_change", tool=name, arguments=args)
    assert store.path.read_bytes() == before
    assert ok("list_debates")["total"] == 1  # reading still works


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
    save = ("save_debate", debate())
    assert post(web_app, "wrong", "list_debates", {}).status_code == 401
    denied = post(web_app, "read-token", *save).json()["result"]
    assert denied["isError"] and "Permission denied" in denied["content"][0]["text"]
    assert not post(web_app, "read-token", "list_debates", {}).json()["result"]["isError"]
    assert not post(web_app, "full-token", *save).json()["result"]["isError"]


def test_web_pages_cannot_call_the_server(web_app):
    assert post(web_app, "full-token", "list_debates", {}, origin="https://evil.example").status_code == 403


# ---------- 5. Errors say what to do next ----------


@pytest.mark.parametrize(
    "name, args, advice",
    [
        ("get_debate", {"debate_id": "D-999"}, "Call list_debates"),
        ("delete_debate", {"debate_id": "D-999"}, "Call list_debates"),
        ("get_debate", {"debate_id": "../../etc/passwd"}, "debate_id: String should match pattern"),
        ("update_debate", {"debate_id": "D-1"}, "Pass add_sources"),
        ("save_debate", debate(sources=[]), "at least 1 item"),
        ("save_debate", debate(page_side="maybe"), "page_side: Input should be 'yes', 'depends' or 'no'"),
        ("save_debate", debate(sources=[source("javascript:alert(1)")]), "must be a full URL"),
        ("save_debate", debate(sources=[source(), source(STUDY + "#more")]), "must be a different page"),
        ("save_debate", debate(page_url=STUDY), "the article itself"),
        ("save_debate", debate(sources=[source(replies=[reply(3)])]), "the article has 2 argument(s)"),
        ("save_debate", debate(sources=[source(replies=[reply(), reply()])]), "at most one reply"),
        ("save_debate", debate(arguments=["x" * 401]), "at most 400 characters"),
        ("show_debate", {"debate_id": "D-7"}, "Call list_debates"),
        ("no_such_tool", {}, "Use one of the listed tools"),
    ],
)
def test_errors_tell_the_model_what_to_do(store, name, args, advice):
    text = refused(name, **args)
    assert advice in text
    assert "pydantic" not in text and "Traceback" not in text
    assert not store.path.exists()  # nothing was half saved


def test_a_damaged_file_is_reported_and_never_overwritten(store):
    store.path.write_text('{"debates": [')
    for name, args in (("list_debates", {}), ("save_debate", debate()), ("show_debate", {})):
        assert "damaged" in refused(name, **args)
    assert store.path.read_text() == '{"debates": ['


def test_a_debate_keeps_one_to_eight_sources():
    ok("save_debate", **debate())
    assert "1 to 8 sources" in refused("update_debate", debate_id="D-1", remove_urls=[STUDY])
    assert "has no source" in refused("update_debate", debate_id="D-1", remove_urls=["https://other.example"])


def test_an_unwritable_library_is_reported(store, monkeypatch):
    def full(*_):
        raise OSError(28, "No space left on device")

    monkeypatch.setattr("library.os.replace", full)
    text = refused("save_debate", **debate())
    assert "No space left" in text and "Nothing was changed" in text


def test_a_crash_does_not_leak_details(monkeypatch):
    monkeypatch.setattr(main.store, "search", lambda *_: 1 / 0)
    text = refused("list_debates")
    assert "failed inside the server" in text and "division" not in text


# ---------- 6. The internet tools, with a pretend search service ----------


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


# ---------- 7. The debate screen ----------


def test_the_model_gets_one_line_and_the_person_gets_the_screen():
    ok("save_debate", **debate())
    _, text, result = call("show_debate", debate_id="D-1")
    assert json.loads(text) == {"shown_to_user": True, "showing": "D-1"}
    assert result.structured_content["$prefab"]
    assert result.meta["easydigest/open"].startswith("http://127.0.0.1:8765/debates?key=")


def test_the_page_needs_the_current_link(web_app, store):
    empty = web_app.get(main.view_url())
    assert empty.status_code == 200 and "Nothing saved yet" in empty.text  # an empty library is fine
    assert empty.headers["referrer-policy"] == "no-referrer"
    for bad in ("/debates", "/debates?key=old", "/debates?key=é"):
        r = web_app.get(bad)
        assert r.status_code == 403 and "expired" in r.text
    store.add(NewDebate(**debate()))
    assert "Hybrid work had no effect" in web_app.get(main.view_url("D-1")).text
    store.delete("D-1")
    assert web_app.get(main.view_url("D-1")).status_code == 404


def test_the_screen_sets_the_article_next_to_the_replies(web_app, store):
    store.add(NewDebate(**debate(page_side="yes", sources=[source(name="Stanford", side="no")])))
    html = web_app.get(main.view_url("D-1") + "&theme=dark").text
    for words in ("Your article says", "Others reply", "Stanford", "Show the quote", '"No"', '"Yes"', "They disagree about"):
        assert words in html


def test_the_bar_counts_the_answers_and_the_grid_shows_who_agrees_on_what():
    sources = [
        source(name="Stanford", side="no", replies=[reply(1), reply(2, stance="agrees")]),
        source("https://example.net/office", name="The Office", side="no", replies=[reply(2, stance="partly")]),
        source("https://example.org/other", name="Other", side="yes", replies=[reply(1, stance="agrees")]),
    ]
    raw = dict(debate(sources=sources), id="D-1", created="2026-12-30T00:00:00+00:00", updated="2026-12-30T00:00:00+00:00")
    view = json.dumps(screen.debate(Library.model_validate({"debates": [raw]}).debates[0], main.view_url).to_json(), ensure_ascii=False)
    assert "What 3 other sources say" in view and '"1 yes"' in view and '"2 no"' in view
    assert "it depends" not in view  # nobody says so
    assert view.count("bar-part") == 3
    # 2 points x 3 sources: 4 boxes with a reply and its reason, 2 empty. The key adds 3 and 1.
    assert (view.count('"cell f-'), view.count('"cell"')) == (4 + 3, 2 + 1)
    assert view.count('"type": "Tooltip"') == 4
    assert "Stanford disagrees with point 1. Grades stayed the same." in view


def test_debates_saved_by_an_older_version_still_open(store):
    ok("save_debate", **debate())
    raw = json.loads(store.path.read_text())
    raw["debates"][0]["page_side"] = "for"  # now yes
    raw["debates"][0]["sources"][0]["side"] = "against"
    raw["debates"][0]["sources"][0].pop("name", None)
    store.path.write_text(json.dumps(raw))
    d = store.get("D-1")
    assert (d.page_side, d.sources[0].side, d.sources[0].name) == ("yes", "no", "example.org")


def test_text_from_the_web_cannot_run_on_the_screen():
    nasty = "<!--<script></script><script>alert(1)</script> {{ $state.x }} <img src=x onerror=alert(2)>"
    voice = source(title=nasty, position=nasty, replies=[reply(quote=nasty, reason=nasty)])
    raw = dict(debate(question=nasty, page_title=nasty, page_url="file:///a b.pdf", arguments=[nasty], sources=[voice], left_out=nasty), id="D-1", created="2026-12-30T00:00:00+00:00", updated="2026-12-30T00:00:00+00:00")
    d = Library.model_validate({"debates": [raw]}).debates[0]
    for app in (screen.debate(d, main.view_url), screen.overview([d], main.view_url)):
        html = app.html(renderer_mode="cdn")
        assert "</script><script>alert(1)" not in html and "<!--<script" not in html
        assert not re.search(r"\{\{\s*\$state", html)


def test_every_source_and_argument_links_to_its_page(web_app, store):
    store.add(NewDebate(**debate(sources=[source(), OFFICE])))
    html = web_app.get(main.view_url("D-1")).text
    assert "https://example.com/remote" in html
    # Every argument opens its source at the quoted words.
    assert f"{STUDY}#:~:text=Hybrid%20work%20had%20no%20effect%20on%20performance%20grades" in html
    assert screen.at_quote("https://x.org/a#b", "One two three four five six seven eight, well-known nine.") == "https://x.org/a#b:~:text=One%20two%20three%20four,seven%20eight%2C%20well%2Dknown%20nine"
    assert screen.at_quote("https://x.org/a.pdf", "Any words at all here") == "https://x.org/a.pdf"
