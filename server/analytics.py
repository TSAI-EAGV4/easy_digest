"""Optional, counts-only Google Analytics Measurement Protocol delivery."""

import asyncio
import logging
import re
import secrets

import httpx

COLLECT = "https://www.google-analytics.com/mp/collect"
DELIVERY_TIMEOUT = 1.0
CLIENT_ID = re.compile(r"[1-9][0-9]{0,9}\.[1-9][0-9]{0,9}")
EVENTS = {
    "panel_open": "panel_open",
    "digest": "digest_use",
    "ask": "ask_use",
    "debate": "debate_use",
    "search": "web_search",
    "read": "source_read",
}
log = logging.getLogger("easydigest")

# HTTPX's request log includes the URL, and Measurement Protocol puts its
# secret in the query string. Logs retain only status or exception class.
logging.getLogger("httpx").setLevel(logging.WARNING)
logging.getLogger("httpcore").setLevel(logging.WARNING)


def new_client_id() -> str:
    """Use the web stream's two-positive-number format, independently of the user."""
    return ".".join(str(secrets.randbelow(2**31 - 1) + 1) for _ in range(2))


def client_id(account: dict) -> str | None:
    stored = account.get("analytics_client_id")
    if isinstance(stored, str) and CLIENT_ID.fullmatch(stored):
        return stored
    return None


class MeasurementProtocol:
    def __init__(self, measurement_id: str = "", api_secret: str = ""):
        self.measurement_id = measurement_id.strip()
        self.api_secret = api_secret.strip()

    @property
    def available(self) -> bool:
        return bool(self.api_secret and re.fullmatch(r"G-[A-Z0-9]+", self.measurement_id))

    async def send(self, identifier: str | None, kind: str) -> None:
        event = EVENTS.get(kind)
        if not self.available or not identifier or not CLIENT_ID.fullmatch(identifier) or not event:
            return
        payload = {
            "client_id": identifier,
            "consent": {"ad_user_data": "DENIED", "ad_personalization": "DENIED"},
            "events": [{"name": event}],
        }
        try:
            # Send within the request lifetime. Cloud Run may suspend the CPU
            # after the response, and the optional delivery never gets retried.
            async with asyncio.timeout(DELIVERY_TIMEOUT):
                async with httpx.AsyncClient(timeout=DELIVERY_TIMEOUT, trust_env=False) as client:
                    response = await client.post(
                        COLLECT,
                        params={"measurement_id": self.measurement_id, "api_secret": self.api_secret},
                        json=payload,
                    )
            if not response.is_success:
                log.warning("Analytics delivery failed (HTTP %s)", response.status_code)
        except Exception as error:
            log.warning("Analytics delivery failed (%s)", type(error).__name__)
