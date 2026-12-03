"""Small, fail-closed contest account boundary for the single-process deployment."""
import base64
import hashlib
import hmac
import json
import os
import secrets
import time
from collections import defaultdict, deque
from threading import Lock
from typing import Literal

from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, ConfigDict


bearer = HTTPBearer(auto_error=False)
_attempts: dict[str, deque[float]] = defaultdict(deque)
_attempt_lock = Lock()


class Identity(BaseModel):
    model_config = ConfigDict(extra="forbid")
    sub: str
    role: Literal["user", "admin"]


def password_hash(password: str, salt: bytes | None = None) -> str:
    salt = salt or secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, 310_000)
    return salt.hex() + "$" + digest.hex()


def _password_matches(password: str, stored: str) -> bool:
    try:
        salt_hex, digest_hex = stored.split("$", 1)
        actual = hashlib.pbkdf2_hmac("sha256", password.encode(), bytes.fromhex(salt_hex), 310_000)
        return hmac.compare_digest(actual, bytes.fromhex(digest_hex))
    except (ValueError, TypeError):
        return False


def _secret() -> bytes:
    value = os.getenv("FINPATH_AUTH_SECRET", "")
    if len(value) < 32:
        raise HTTPException(503, "authentication is not configured")
    return value.encode()


def login(role: str, identifier: str, password: str, client_ip: str = "local") -> dict:
    bucket = hashlib.sha256(f"{client_ip}:{role}:{identifier.casefold()}".encode()).hexdigest()
    now = time.monotonic()
    with _attempt_lock:
        attempts = _attempts[bucket]
        while attempts and now - attempts[0] > 60:
            attempts.popleft()
        if len(attempts) >= 5:
            raise HTTPException(429, "too many login attempts; retry in one minute")
    if role not in ("user", "admin"):
        raise HTTPException(401, "invalid credentials")
    prefix = "FINPATH_USER" if role == "user" else "FINPATH_ADMIN"
    expected = os.getenv(prefix + "_IDENTIFIER", "")
    stored = os.getenv(prefix + "_PASSWORD_HASH", "")
    if not expected or not stored or not hmac.compare_digest(identifier, expected) or not _password_matches(password, stored):
        with _attempt_lock:
            _attempts[bucket].append(now)
        raise HTTPException(401, "invalid credentials")
    with _attempt_lock:
        _attempts.pop(bucket, None)
    identity = Identity(sub="contest-user" if role == "user" else "contest-admin", role=role)
    payload = {**identity.model_dump(), "exp": int(time.time()) + 8 * 3600}
    body = base64.urlsafe_b64encode(json.dumps(payload, separators=(",", ":")).encode()).rstrip(b"=")
    signature = hmac.new(_secret(), body, hashlib.sha256).digest()
    token = body.decode() + "." + base64.urlsafe_b64encode(signature).rstrip(b"=").decode()
    return {"token": token, "role": role, "name": "Người dùng" if role == "user" else "Quản trị", "user_id": identity.sub}


def current_identity(credentials: HTTPAuthorizationCredentials | None = Depends(bearer)) -> Identity:
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise HTTPException(401, "authentication required")
    try:
        body_text, signature_text = credentials.credentials.split(".", 1)
        body = body_text.encode()
        signature = base64.urlsafe_b64decode(signature_text + "=" * (-len(signature_text) % 4))
        expected = hmac.new(_secret(), body, hashlib.sha256).digest()
        if not hmac.compare_digest(signature, expected):
            raise ValueError("bad signature")
        payload = json.loads(base64.urlsafe_b64decode(body_text + "=" * (-len(body_text) % 4)))
        if type(payload.get("exp")) is not int or payload["exp"] <= time.time():
            raise ValueError("expired")
        return Identity.model_validate({"sub": payload["sub"], "role": payload["role"]})
    except (ValueError, KeyError, TypeError, UnicodeError):
        raise HTTPException(401, "invalid session") from None


def require_user(user_id: str, identity: Identity) -> None:
    if identity.role != "user" or identity.sub != user_id:
        raise HTTPException(403, "forbidden")


def require_admin(identity: Identity) -> None:
    if identity.role != "admin":
        raise HTTPException(403, "forbidden")


if __name__ == "__main__":
    import getpass
    print(password_hash(getpass.getpass("Password to hash: ")))
