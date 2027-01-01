"""Firestore adapter tests with an in-process transactional database double."""

import asyncio
import copy
from datetime import datetime, timezone
from threading import RLock

import pytest
from google.cloud import firestore

import hosted_data
from analytics import MeasurementProtocol
from hosted_data import FirestoreServices
from performance import PerformanceRow
from web import ResearchLimit

BUDGET_DOC = ("easy_digest_research", "app_budget")


class Snapshot:
    def __init__(self, fields):
        self.fields = fields

    def to_dict(self):
        return copy.deepcopy(self.fields)


class Ref:
    def __init__(self, db, path):
        self.db = db
        self.path = path

    def document(self, name):
        return Ref(self.db, (*self.path, name))

    def collection(self, name):
        return Ref(self.db, (*self.path, name))

    def get(self, *, transaction, timeout):
        assert transaction is None or transaction.data is not None
        source = transaction.data if transaction else self.db.data
        return Snapshot(source.get(self.path))

class Transaction:
    def __init__(self, db, read_only):
        self.db = db
        self.read_only = read_only
        self.data = None

    def set(self, ref, values, merge=False):
        assert not self.read_only
        record = dict(self.data.get(ref.path, {})) if merge else {}
        self.data[ref.path] = self.apply_fields(record, values)

    @staticmethod
    def apply_fields(record, values):
        for key, value in values.items():
            if value is firestore.DELETE_FIELD:
                record.pop(key, None)
            elif isinstance(value, firestore.Increment):
                record[key] = record.get(key, 0) + value.value
            elif isinstance(value, dict):
                record[key] = Transaction.apply_fields(dict(record.get(key, {})), value)
            else:
                record[key] = value
        return record


class Database:
    def __init__(self):
        self.lock = RLock()
        self.data = {}

    def collection(self, name):
        return Ref(self, (name,))

    def transaction(self, read_only=False):
        return Transaction(self, read_only)


@pytest.fixture
def setup(monkeypatch):
    db = Database()
    clock = [datetime(2027, 1, 31, 12, tzinfo=timezone.utc)]

    def transactional(call):
        def run(transaction):
            with db.lock:
                transaction.data = copy.deepcopy(db.data)
                result = call(transaction)
                if not transaction.read_only:
                    db.data = transaction.data
                return result
        return run

    monkeypatch.setattr(hosted_data.firestore, "transactional", transactional)
    monkeypatch.setattr(hosted_data, "_utc_now", lambda: clock[0])
    return db, FirestoreServices(db), clock


def test_daily_quota_resets_and_keeps_only_daily_aggregates(setup):
    db, services, clock = setup

    async def check():
        initial = await services.usage("member", True)
        assert initial == {
            "searches": {"used": 0, "limit": 10}, "source_reads": {"used": 0, "limit": 30},
            "resets_at": "2027-02-01T00:00:00Z", "available": True,
        }
        assert not db.data
        attempts = await asyncio.gather(
            *(services.reserve("member", "search") for _ in range(12)),
            return_exceptions=True,
        )
        assert attempts.count(None) == 10
        assert all(isinstance(r, ResearchLimit) and "daily limit" in str(r) for r in attempts if r is not None)
        for _ in range(30):
            await services.reserve("member", "read")
        with pytest.raises(ResearchLimit, match="30 source-page reads"):
            await services.reserve("member", "read")
        assert (await services.usage("member", True))["source_reads"]["used"] == 30
        assert (await services.usage("other", True))["searches"]["used"] == 0
        assert db.data[BUDGET_DOC] == {"month_utc": "2027-01", "reserved_usd_mills": 100}

        clock[0] = datetime(2027, 2, 1, 0, tzinfo=timezone.utc)
        assert (await services.usage("member", True))["source_reads"]["used"] == 0
        await services.reserve("member", "read")
        assert db.data[("easy_digest_users", "member")] == {
            "plan": "free", "usage_day_utc": "2027-02-01", "searches_used": 0, "source_reads_used": 1,
        }
        assert db.data[BUDGET_DOC] == {"month_utc": "2027-02", "reserved_usd_mills": 1}
        days = ("easy_digest_users", "member", "usage_days")
        assert db.data[(*days, "2027-01-31")] == {
            "panel_opens": 0, "digest_uses": 0, "ask_uses": 0, "debate_uses": 0,
            "searches": 10, "source_reads": 30, "expires_at": datetime(2027, 5, 1, tzinfo=timezone.utc),
        }
        assert db.data[(*days, "2027-02-01")]["source_reads"] == 1

    asyncio.run(check())


def test_monthly_budget_reserves_once_across_accounts(setup):
    db, services, _ = setup
    db.data[BUDGET_DOC] = {"month_utc": "2027-01", "reserved_usd_mills": 9_993}

    async def check():
        attempts = await asyncio.gather(
            services.reserve("first", "search"),
            services.reserve("second", "search"),
            return_exceptions=True,
        )
        assert attempts.count(None) == 1
        assert all(isinstance(r, ResearchLimit) and "monthly web research budget" in str(r) for r in attempts if r is not None)
        assert db.data[BUDGET_DOC]["reserved_usd_mills"] == 10_000
        assert not (await services.usage("third", True))["available"]
        assert ("easy_digest_users", "third") not in db.data
        assert sum(record["searches"] for path, record in db.data.items() if len(path) == 4) == 1

    asyncio.run(check())


def test_reviewer_model_allowance_is_lifetime_and_atomic(setup):
    db, services, clock = setup
    limit = hosted_data.REVIEWER_MODEL_LIMIT
    record = ("easy_digest_users", "reviewer", "reviewer_model", "allowance")

    async def check():
        assert await services.reviewer_model_remaining("reviewer") == limit
        assert not db.data
        reserved = await asyncio.gather(*(services.reserve_reviewer_model("reviewer") for _ in range(limit + 3)))
        assert reserved.count(True) == limit
        assert reserved.count(False) == 3
        clock[0] = datetime(2027, 3, 1, tzinfo=timezone.utc)
        assert await services.reviewer_model_remaining("reviewer") == 0
        assert not await services.reserve_reviewer_model("reviewer")
        assert db.data == {record: {"calls_used": limit}}

    asyncio.run(check())


def test_feature_counts_are_daily_isolated_and_concurrent(setup):
    db, services, clock = setup
    days = ("easy_digest_users", "new-member", "usage_days")
    existing = ("easy_digest_users", "existing-member")
    db.data[existing] = {"plan": "existing-plan", "example_preference": True}

    async def record():
        updates = await asyncio.gather(
            services.record_usage("new-member", "panel_open"),
            services.record_usage("new-member", "digest"),
            services.record_usage("new-member", "ask"),
            services.record_usage("new-member", "ask"),
            services.record_usage("new-member", "debate"),
            services.record_usage("existing-member", "digest"),
        )
        assert updates == [True] * len(updates)
        assert BUDGET_DOC not in db.data
        assert db.data[("easy_digest_users", "new-member")] == {"plan": "free"}
        assert db.data[existing] == {"plan": "existing-plan", "example_preference": True}
        assert db.data[(*days, "2027-01-31")] == {
            "panel_opens": 1, "digest_uses": 1, "ask_uses": 2, "debate_uses": 1, "searches": 0,
            "source_reads": 0, "expires_at": datetime(2027, 5, 1, tzinfo=timezone.utc),
        }
        assert db.data[(*existing, "usage_days", "2027-01-31")]["ask_uses"] == 0

        clock[0] = datetime(2027, 2, 1, 0, tzinfo=timezone.utc)
        await services.reserve("new-member", "search")
        await services.record_usage("new-member", "ask")
        assert db.data[(*days, "2027-01-31")]["ask_uses"] == 2
        assert db.data[(*days, "2027-02-01")]["ask_uses"] == 1
        assert db.data[(*days, "2027-02-01")]["searches"] == 1

    asyncio.run(record())


def test_opted_in_performance_batches_aggregate_and_deduplicate(setup, monkeypatch):
    db, services, clock = setup
    monkeypatch.setattr(hosted_data, "DAILY_PERFORMANCE_BATCH_MAX", 2)
    digest = PerformanceRow(
        feature="digest", provider="openai", level=-1, views=3, reuses=2, model_requests=1,
        input_tokens=100, cached_input_tokens=20, cache_write_tokens=40, output_tokens=10,
    )
    ask = PerformanceRow(
        feature="ask", provider="anthropic", level=None, views=1, reuses=0, model_requests=3,
        input_tokens=300, cached_input_tokens=100, cache_write_tokens=50, output_tokens=25,
    )
    default_day = ("easy_digest_performance", "2027-01-31")
    next_day = ("easy_digest_performance", "2027-02-01")
    alice_receipts = ("easy_digest_users", "alice", "performance_batches", "recent")
    alice = ("easy_digest_users", "alice")
    db.data[alice] = {"email": "alice@example.test", "plan": "legacy"}

    async def record():
        assert await services.performance_status("alice") == {"enabled": False, "consentRequired": True}
        assert not await services.record_performance("alice", "batch", [digest])
        assert default_day not in db.data
        assert alice_receipts not in db.data
        assert await services.set_performance("alice", True) == {"enabled": True}
        assert await services.performance_status("alice") == {"enabled": True, "consentRequired": False}
        await services.set_performance("bob", True)
        duplicate_requests = await asyncio.gather(
            services.record_performance("alice", "batch", [digest, ask]),
            services.record_performance("alice", "batch", [digest, ask]),
            services.record_performance("bob", "another", [digest]),
        )
        assert duplicate_requests == [True, True, True]
        assert await services.record_performance("alice", "second", [ask])
        assert not await services.record_performance("alice", "over-cap", [ask])
        assert await services.record_performance("alice", "batch", [digest])
        assert db.data[default_day] == {"totals": {
            digest.dimension: {name: getattr(digest, name) * 2 for name in hosted_data.COUNTERS},
            ask.dimension: {name: getattr(ask, name) * 2 for name in hosted_data.COUNTERS},
        }}
        assert db.data[alice_receipts] == {"2027-01-31": ["batch", "second"]}
        assert db.data[alice] == {
            "email": "alice@example.test", "plan": "legacy", "performance_metrics_enabled": True,
        }

        clock[0] = datetime(2027, 2, 1, 0, tzinfo=timezone.utc)
        assert await services.record_performance("alice", "batch", [digest])
        assert next_day not in db.data
        assert await services.record_performance("alice", "next-day", [digest])
        assert db.data[next_day]["totals"][digest.dimension]["views"] == digest.views
        assert await services.set_performance("alice", False) == {"enabled": False}
        assert not await services.record_performance("alice", "after-revocation", [digest])
        assert db.data[next_day]["totals"][digest.dimension]["views"] == digest.views

    asyncio.run(record())


def test_telemetry_cap_does_not_change_research_limits(setup, monkeypatch):
    db, services, _ = setup
    monkeypatch.setattr(hosted_data, "DAILY_FEATURE_COUNT_MAX", 2)

    async def record():
        updates = await asyncio.gather(*(services.record_usage("member", "digest") for _ in range(5)))
        assert updates.count(True) == 2
        assert updates.count(False) == 3
        assert await services.record_usage("member", "ask")
        await services.reserve("member", "search")
        stored = db.data[("easy_digest_users", "member", "usage_days", "2027-01-31")]
        assert stored["digest_uses"] == 2 and stored["ask_uses"] == 1 and stored["searches"] == 1

    asyncio.run(record())


def test_feedback_is_idempotent_and_capped_per_account_per_utc_day(setup, monkeypatch):
    db, services, clock = setup
    monkeypatch.setattr(hosted_data, "DAILY_FEEDBACK_MAX", 2)
    first = ("easy_digest_feedback", "member_first")
    quota = ("easy_digest_users", "member", "feedback_quota", "daily")

    async def check():
        created = clock[0]

        async def submit(uid, submission_id, message, category=None):
            return await services.submit_feedback(
                uid, submission_id, "member@example.test", message,
                extension_version="1.0.2", category=category,
            )

        assert await asyncio.gather(
            submit("member", "first", "Original feedback.", "suggestion"),
            submit("member", "first", "Original feedback.", "suggestion"),
        ) == ["saved", "saved"]
        assert db.data[first] == {
            "email": "member@example.test", "message": "Original feedback.",
            "extension_version": "1.0.2", "category": "suggestion", "created_at": created,
        }
        assert db.data[quota] == {"day_utc": "2027-01-31", "count": 1}

        second_attempts = await asyncio.gather(
            submit("member", "second", "More feedback."),
            submit("member", "third", "More feedback."),
        )
        assert sorted(second_attempts) == ["rate_limit", "saved"]
        assert await submit("member", "first", "Do not overwrite the original.") == "saved"
        assert db.data[first]["message"] == "Original feedback."
        assert db.data[quota] == {"day_utc": "2027-01-31", "count": 2}
        assert await submit("other", "first", "Feedback from another account.") == "saved"
        assert "category" not in db.data[("easy_digest_feedback", "other_first")]

        clock[0] = datetime(2027, 2, 1, 0, tzinfo=timezone.utc)
        assert await submit("member", "first", "Retry after midnight.") == "saved"
        assert db.data[first]["created_at"] == created
        assert await submit("member", "next-day", "Feedback the next day.") == "saved"
        assert db.data[quota] == {"day_utc": "2027-02-01", "count": 1}

    asyncio.run(check())


def test_email_refreshes_only_the_authenticated_account_document(setup):
    db, services, _ = setup
    member = ("easy_digest_users", "member")
    other = ("easy_digest_users", "other")
    db.data[member] = {"plan": "existing-plan", "analytics_declined": True}
    db.data[other] = {"plan": "free", "email": "Other@example.org"}
    other_before = db.data[other].copy()

    async def check():
        assert await services.record_usage("member", "ask", email="  First@Example.org  ")
        assert db.data[member]["email"] == "First@Example.org"

        await services.reserve("member", "search", email="Second@Example.org")
        assert db.data[member]["email"] == "Second@Example.org"

        status = await services.set_analytics("member", False, email="Third@Example.org")
        assert status == {"enabled": False, "available": False, "consentRequired": False}
        assert await services.record_usage("member", "digest", email="   ")
        await services.reserve("member", "read")
        assert db.data[member] == {
            "plan": "existing-plan", "analytics_declined": True, "usage_day_utc": "2027-01-31",
            "searches_used": 1, "source_reads_used": 1, "email": "Third@Example.org",
        }
        assert db.data[other] == other_before
        daily = db.data[(*member, "usage_days", "2027-01-31")]
        assert daily["ask_uses"] == daily["digest_uses"] == daily["searches"] == daily["source_reads"] == 1
        assert "email" not in daily
        assert db.data[BUDGET_DOC] == {"month_utc": "2027-01", "reserved_usd_mills": 8}

    asyncio.run(check())


def test_analytics_consent_is_account_scoped_and_resets_the_random_identifier(setup, monkeypatch):
    db, services, _ = setup
    services.analytics = MeasurementProtocol("G-EXAMPLE1", "mock-secret")
    member = ("easy_digest_users", "member")
    db.data[member] = {"plan": "existing-plan", "example_preference": True}
    sent = []

    async def send(identifier, kind):
        if identifier:
            assert db.data[(*member, "usage_days", "2027-01-31")]["ask_uses"] >= 1
            sent.append((identifier, kind))

    monkeypatch.setattr(services.analytics, "send", send)
    generated = iter(("1234.5678", "8765.4321"))
    monkeypatch.setattr(hosted_data, "new_client_id", lambda: next(generated))

    async def check():
        pending = {"enabled": False, "available": True, "consentRequired": True}
        opted_in = {"enabled": True, "available": True, "consentRequired": False}
        opted_out = {"enabled": False, "available": True, "consentRequired": False}
        assert await services.analytics_status("member") == pending
        await services.record_usage("member", "ask")
        await services.reserve("member", "search")
        assert not sent

        assert await services.set_analytics("member", True) == opted_in
        first_id = db.data[member]["analytics_client_id"]
        assert first_id == "1234.5678"
        assert await services.analytics_status("member") == opted_in
        assert await services.set_analytics("member", True) == opted_in
        assert db.data[member]["analytics_client_id"] == first_id
        assert await services.analytics_status("other") == pending
        await services.record_usage("member", "ask")
        await services.reserve("member", "read")
        assert sent == [(first_id, "ask"), (first_id, "read")]

        assert await services.set_analytics("member", False) == opted_out
        assert db.data[member]["analytics_declined"] is True
        assert "analytics_client_id" not in db.data[member]
        await services.record_usage("member", "ask")
        await services.reserve("member", "search")
        assert len(sent) == 2
        assert await services.analytics_status("member") == opted_out
        assert db.data[member]["plan"] == "existing-plan" and db.data[member]["example_preference"] is True
        assert await services.set_analytics("member", True) == opted_in
        assert db.data[member]["analytics_client_id"] != first_id
        assert "analytics_declined" not in db.data[member]

    asyncio.run(check())


def test_analytics_unavailable_preserves_opt_out(setup):
    db, services, _ = setup

    async def check():
        pending = {"enabled": False, "available": False, "consentRequired": True}
        opted_out = {"enabled": False, "available": False, "consentRequired": False}
        assert await services.set_analytics("member", True) == pending
        assert not db.data
        member = ("easy_digest_users", "member")
        assert await services.set_analytics("member", False) == opted_out
        assert await services.set_analytics("member", True) == opted_out
        assert db.data[member] == {"plan": "free", "analytics_declined": True}

        legacy = ("easy_digest_users", "legacy")
        db.data[legacy] = {"plan": "free", "analytics_client_id": "1.2"}
        assert await services.analytics_status("legacy") == {"enabled": True, "available": False, "consentRequired": False}
        assert db.data[legacy] == {"plan": "free", "analytics_client_id": "1.2"}
        assert await services.set_analytics("legacy", False) == opted_out
        assert db.data[legacy] == {"plan": "free", "analytics_declined": True}

    asyncio.run(check())
