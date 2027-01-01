"""Cloud Run storage for account preferences, aggregate usage counts and feedback."""

import asyncio
import re
from base64 import urlsafe_b64encode
from datetime import date, datetime, time, timedelta, timezone
from typing import Literal

from google.cloud import firestore

from analytics import MeasurementProtocol, client_id, new_client_id
from performance import COUNTERS, PerformanceRow
from web import ResearchLimit

ResearchKind = Literal["search", "read"]
DAILY_LIMITS = {"search": 10, "read": 30}
COUNT_FIELDS = {"search": "searches_used", "read": "source_reads_used"}
FEATURE_FIELDS = {"panel_open": "panel_opens", "digest": "digest_uses", "ask": "ask_uses", "debate": "debate_uses"}
RESEARCH_FIELDS = {"search": "searches", "read": "source_reads"}
USAGE_FIELDS = (*FEATURE_FIELDS.values(), *RESEARCH_FIELDS.values())
USAGE_RETENTION_DAYS = 90
# Bound optional telemetry per account without affecting feature use or research quotas.
DAILY_FEATURE_COUNT_MAX = 1_000
DAILY_PERFORMANCE_BATCH_MAX = 96
DAILY_FEEDBACK_MAX = 10
PERFORMANCE_OPT_IN = "performance_metrics_enabled"
# US dollar mills, reserved conservatively before each Exa request.
# Auto Search with up to 10 results is $7/1000, and one Contents page is $1/1000.
EXA_COST = {"search": 7, "read": 1}
MONTHLY_BUDGET = 10_000
REVIEWER_MODEL_LIMIT = 60
READ_TIMEOUT = 8


def _account_id(uid: str) -> str:
    if re.fullmatch(r"[A-Za-z0-9-]+", uid):
        return uid
    # Keep unusual Firebase UIDs (including slashes) inside one Firestore segment.
    return "uid_" + urlsafe_b64encode(uid.encode()).decode().rstrip("=")


def _read(ref: firestore.DocumentReference, transaction=None) -> dict:
    return ref.get(transaction=transaction, timeout=READ_TIMEOUT).to_dict() or {}


def _email_updates(account: dict, email: str | None) -> dict[str, str]:
    email = (email or "").strip()
    return {"email": email} if email and account.get("email") != email else {}


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


def _usage_day(user: firestore.DocumentReference, day: str) -> firestore.DocumentReference:
    return user.collection("usage_days").document(day)


def _increment_usage(transaction, day_record: firestore.DocumentReference, day: str, field: str) -> None:
    expiry = date.fromisoformat(day) + timedelta(days=USAGE_RETENTION_DAYS)
    transaction.set(day_record, {
        **{name: firestore.Increment(int(name == field)) for name in USAGE_FIELDS},
        "expires_at": datetime.combine(expiry, time.min, timezone.utc),
    }, merge=True)


def _reviewer_calls_used(record: dict) -> int:
    used = record.get("calls_used", 0)
    if type(used) is not int or used < 0:
        raise ValueError("Invalid reviewer model allowance.")
    return used


class FirestoreServices:
    def __init__(self, db: firestore.Client, analytics: MeasurementProtocol | None = None):
        self.db = db
        self.users = db.collection("easy_digest_users")
        self.budget = db.collection("easy_digest_research").document("app_budget")
        self.performance = db.collection("easy_digest_performance")
        self.feedback = db.collection("easy_digest_feedback")
        self.analytics = analytics or MeasurementProtocol()

    def _reviewer_model_record(self, uid: str) -> firestore.DocumentReference:
        return self.users.document(_account_id(uid)).collection("reviewer_model").document("allowance")

    async def reviewer_model_remaining(self, uid: str) -> int:
        record = await asyncio.to_thread(_read, self._reviewer_model_record(uid))
        return max(0, REVIEWER_MODEL_LIMIT - _reviewer_calls_used(record))

    async def reserve_reviewer_model(self, uid: str) -> bool:
        allowance = self._reviewer_model_record(uid)

        @firestore.transactional
        def reserve(transaction):
            used = _reviewer_calls_used(_read(allowance, transaction))
            if used >= REVIEWER_MODEL_LIMIT:
                return False
            transaction.set(allowance, {"calls_used": used + 1})
            return True

        return await asyncio.to_thread(reserve, self.db.transaction())

    async def analytics_status(self, uid: str) -> dict:
        user = self.users.document(_account_id(uid))
        account = await asyncio.to_thread(_read, user)
        enabled = client_id(account) is not None
        return {
            "enabled": enabled,
            "available": self.analytics.available,
            "consentRequired": not enabled and account.get("analytics_declined") is not True,
        }

    async def set_analytics(self, uid: str, enabled: bool, *, email: str | None = None) -> dict:
        available = self.analytics.available
        if enabled and not available:
            return await self.analytics_status(uid)
        user = self.users.document(_account_id(uid))

        @firestore.transactional
        def set_preference(transaction):
            account = _read(user, transaction)
            updates: dict = _email_updates(account, email)
            if "plan" not in account:
                updates["plan"] = "free"
            if enabled:
                if client_id(account) is None:
                    updates["analytics_client_id"] = new_client_id()
                clear = "analytics_declined"
            else:
                if account.get("analytics_declined") is not True:
                    updates["analytics_declined"] = True
                clear = "analytics_client_id"
            if clear in account:
                updates[clear] = firestore.DELETE_FIELD
            if updates:
                transaction.set(user, updates, merge=True)

        await asyncio.to_thread(set_preference, self.db.transaction())
        return {"enabled": enabled, "available": available, "consentRequired": False}

    async def record_usage(self, uid: str, kind: str, *, email: str | None = None) -> bool:
        field = FEATURE_FIELDS[kind]
        user = self.users.document(_account_id(uid))

        @firestore.transactional
        def record(transaction):
            account = _read(user, transaction)
            day = _utc_now().date().isoformat()
            day_record = _usage_day(user, day)
            current = _read(day_record, transaction)
            if current.get(field, 0) >= DAILY_FEATURE_COUNT_MAX:
                return False, None
            updates = _email_updates(account, email)
            if not account:
                updates["plan"] = "free"
            if updates:
                transaction.set(user, updates, merge=True)
            _increment_usage(transaction, day_record, day, field)
            return True, client_id(account)

        recorded, identifier = await asyncio.to_thread(record, self.db.transaction())
        await self.analytics.send(identifier, kind)
        return recorded

    async def performance_status(self, uid: str) -> dict:
        account = await asyncio.to_thread(_read, self.users.document(_account_id(uid)))
        return {"enabled": account.get(PERFORMANCE_OPT_IN) is True, "consentRequired": PERFORMANCE_OPT_IN not in account}

    async def set_performance(self, uid: str, enabled: bool) -> dict:
        user = self.users.document(_account_id(uid))

        @firestore.transactional
        def set_preference(transaction):
            account = _read(user, transaction)
            if account.get(PERFORMANCE_OPT_IN) is not enabled:
                transaction.set(user, {
                    "plan": account.get("plan", "free"),
                    PERFORMANCE_OPT_IN: enabled,
                }, merge=True)

        await asyncio.to_thread(set_preference, self.db.transaction())
        return {"enabled": enabled}

    async def record_performance(self, uid: str, batch_id: str, rows: list[PerformanceRow]) -> bool:
        user = self.users.document(_account_id(uid))
        receipts = user.collection("performance_batches").document("recent")
        today = _utc_now().date()
        day = today.isoformat()
        yesterday = (today - timedelta(days=1)).isoformat()
        totals = {
            row.dimension: {name: firestore.Increment(getattr(row, name)) for name in COUNTERS}
            for row in rows
        }

        @firestore.transactional
        def record(transaction):
            account = _read(user, transaction)
            if account.get(PERFORMANCE_OPT_IN) is not True:
                return False
            recent = _read(receipts, transaction)
            current = recent.get(day, [])
            previous = recent.get(yesterday, [])
            if batch_id in current or batch_id in previous:
                return True
            if len(current) >= DAILY_PERFORMANCE_BATCH_MAX:
                return False
            # Keep only bounded receipt IDs. Yesterday's IDs cover a retry across UTC midnight.
            transaction.set(receipts, {day: [*current, batch_id], **({yesterday: previous} if previous else {})})
            transaction.set(self.performance.document(day), {"totals": totals}, merge=True)
            return True

        return await asyncio.to_thread(record, self.db.transaction())

    async def submit_feedback(
        self, uid: str, submission_id: str, email: str, message: str,
        *, extension_version: str, category: str | None = None,
    ) -> Literal["saved", "rate_limit"]:
        account_id = _account_id(uid)
        feedback = self.feedback.document(f"{account_id}_{submission_id}")
        quota = self.users.document(account_id).collection("feedback_quota").document("daily")

        @firestore.transactional
        def submit(transaction):
            # A retry after a lost response still succeeds, including after UTC midnight.
            if _read(feedback, transaction):
                return "saved"
            current = _read(quota, transaction)
            now = _utc_now()
            day = now.date().isoformat()
            count = current.get("count", 0) if current.get("day_utc") == day else 0
            if count >= DAILY_FEEDBACK_MAX:
                return "rate_limit"
            record = {"email": email, "message": message, "created_at": now, "extension_version": extension_version}
            if category is not None:
                record["category"] = category
            transaction.set(feedback, record)
            transaction.set(quota, {"day_utc": day, "count": count + 1})
            return "saved"

        return await asyncio.to_thread(submit, self.db.transaction())

    async def reserve(self, uid: str, kind: ResearchKind, *, email: str | None = None) -> None:
        user = self.users.document(_account_id(uid))
        cost = EXA_COST[kind]

        @firestore.transactional
        def reserve(transaction):
            account = _read(user, transaction)
            budget = _read(self.budget, transaction)
            now = _utc_now()
            day = max(now.date().isoformat(), account.get("usage_day_utc", ""))
            month = max(now.strftime("%Y-%m"), budget.get("month_utc", ""))
            counts = {field: account.get(field, 0) if account.get("usage_day_utc") == day else 0 for field in COUNT_FIELDS.values()}
            spent = budget.get("reserved_usd_mills", 0) if budget.get("month_utc") == month else 0
            field = COUNT_FIELDS[kind]
            if counts[field] >= DAILY_LIMITS[kind]:
                resource = "web searches" if kind == "search" else "source-page reads"
                raise ResearchLimit(f"You've used your daily limit of {DAILY_LIMITS[kind]} {resource}. It resets at midnight UTC.")
            if spent >= MONTHLY_BUDGET or spent + cost > MONTHLY_BUDGET:
                raise ResearchLimit("EasyDigest has reached its monthly web research budget. Try again next month.")
            counts[field] += 1
            transaction.set(user, {
                "plan": account.get("plan", "free"), "usage_day_utc": day, **counts, **_email_updates(account, email),
            }, merge=True)
            transaction.set(self.budget, {"month_utc": month, "reserved_usd_mills": spent + cost})
            _increment_usage(transaction, _usage_day(user, day), day, RESEARCH_FIELDS[kind])
            return client_id(account)

        identifier = await asyncio.to_thread(reserve, self.db.transaction())
        await self.analytics.send(identifier, kind)

    async def usage(self, uid: str, research_enabled: bool) -> dict:
        user = self.users.document(_account_id(uid))
        account, budget = await asyncio.gather(asyncio.to_thread(_read, user), asyncio.to_thread(_read, self.budget))
        now = _utc_now()
        today = now.date()
        current_day = account.get("usage_day_utc") == today.isoformat()
        spent = budget.get("reserved_usd_mills", 0) if budget.get("month_utc") == now.strftime("%Y-%m") else 0
        resets_at = datetime.combine(today + timedelta(days=1), time.min, timezone.utc)
        return {
            "searches": {"used": account.get("searches_used", 0) if current_day else 0, "limit": DAILY_LIMITS["search"]},
            "source_reads": {"used": account.get("source_reads_used", 0) if current_day else 0, "limit": DAILY_LIMITS["read"]},
            "resets_at": resets_at.isoformat().replace("+00:00", "Z"),
            "available": research_enabled and spent < MONTHLY_BUDGET,
        }
