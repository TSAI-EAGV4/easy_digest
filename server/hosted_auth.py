"""Firebase ID token authorization for the Cloud Run MCP service."""

import asyncio
import logging
import os

import firebase_admin
from fastmcp.server.auth import AccessToken, TokenVerifier
from firebase_admin import auth, exceptions

RESEARCH = "easydigest:research"
log = logging.getLogger("easydigest")


class FirebaseTokenVerifier(TokenVerifier):
    def __init__(self, app: firebase_admin.App):
        super().__init__(required_scopes=[RESEARCH])
        self.app = app

    async def verify_token(self, token: str) -> AccessToken | None:
        try:
            claims = await asyncio.to_thread(auth.verify_id_token, token, app=self.app, check_revoked=True)
        except (ValueError, auth.InvalidIdTokenError, auth.UserDisabledError, auth.UserNotFoundError):
            return None
        except exceptions.FirebaseError as e:
            log.warning("Firebase Authentication failed (%s)", type(e).__name__)
            return None
        uid = claims.get("uid")
        provider = claims.get("firebase", {}).get("sign_in_provider")
        if not isinstance(uid, str) or not uid or provider not in ("google.com", "password"):
            return None
        identity: dict[str, bool | str] = {"email_verified": claims.get("email_verified") is True}
        email = claims.get("email")
        if isinstance(email, str):
            identity["email"] = email
        return AccessToken(
            token=token,
            client_id=uid,
            scopes=[RESEARCH],
            expires_at=claims["exp"],
            claims=identity,
        )


def initialize(project_id: str) -> firebase_admin.App:
    if os.environ.get("K_SERVICE") and (os.environ.get("FIREBASE_AUTH_EMULATOR_HOST") or os.environ.get("FIRESTORE_EMULATOR_HOST")):
        raise RuntimeError("EasyDigest Cloud Run must use live Firebase Authentication and Firestore.")
    return firebase_admin.initialize_app(options={"projectId": project_id}, name="easy-digest")
