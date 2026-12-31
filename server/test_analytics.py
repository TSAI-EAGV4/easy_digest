"""Measurement Protocol requests without any real Analytics delivery."""

import asyncio
import json
import logging

import httpx

import analytics
from analytics import MeasurementProtocol


def use_transport(monkeypatch, send):
    client = httpx.AsyncClient
    monkeypatch.setattr(analytics.httpx, "AsyncClient", lambda **options: client(transport=httpx.MockTransport(send), **options))


def test_measurement_protocol_payload_is_fixed_and_has_no_ad_consent(monkeypatch, caplog):
    sent = []

    def collect(request):
        sent.append(request)
        return httpx.Response(204)

    use_transport(monkeypatch, collect)
    caplog.set_level(logging.INFO)
    configured = MeasurementProtocol("G-TEST123", "mock-secret-value")
    kinds = ["panel_open", "digest", "ask", "debate", "search", "read"]

    async def deliver():
        await MeasurementProtocol().send("123.456", "ask")
        await configured.send(None, "ask")
        await configured.send("account@example.org", "ask")
        await configured.send("123.456", "private data")
        for kind in kinds:
            await configured.send("123.456", kind)

    asyncio.run(deliver())
    expected = ["panel_open", "digest_use", "ask_use", "debate_use", "web_search", "source_read"]
    assert len(sent) == len(expected)
    for request, event in zip(sent, expected):
        assert request.method == "POST"
        assert str(request.url.copy_with(query=None)) == analytics.COLLECT
        assert dict(request.url.params) == {"measurement_id": "G-TEST123", "api_secret": "mock-secret-value"}
        assert json.loads(request.content) == {
            "client_id": "123.456",
            "consent": {"ad_user_data": "DENIED", "ad_personalization": "DENIED"},
            "events": [{"name": event}],
        }
    assert "mock-secret-value" not in caplog.text


def test_timeout_and_http_error_are_best_effort_and_logs_hide_secrets(monkeypatch, caplog):
    calls = 0

    async def collect(request):
        nonlocal calls
        calls += 1
        if calls == 1:
            raise httpx.ConnectError(str(request.url))
        if calls == 2:
            await asyncio.sleep(5)
        return httpx.Response(302, headers={"location": "https://example.net"})

    use_transport(monkeypatch, collect)
    monkeypatch.setattr(analytics, "DELIVERY_TIMEOUT", 0.02)
    configured = MeasurementProtocol("G-TEST123", "mock-secret-value")

    async def deliver():
        for _ in range(3):
            await configured.send("123.456", "ask")

    asyncio.run(deliver())
    assert calls == 3
    assert "(ConnectError)" in caplog.text
    assert "(TimeoutError)" in caplog.text
    assert "(HTTP 302)" in caplog.text
    assert "mock-secret-value" not in caplog.text
