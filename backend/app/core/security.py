import base64
import hashlib
import hmac
import json
import os
import time
from collections import OrderedDict, defaultdict, deque
from dataclasses import dataclass
from typing import Any

import httpx
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
from fastapi import Depends, Header, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.database import get_db

ROLE_RANK: dict[str, int] = {
    "viewer": 1,
    "member": 2,
    "admin": 3,
    "owner": 4,
}


@dataclass(frozen=True)
class TenantContext:
    user_id: str
    org_id: str
    role: str
    email: str = ""

    def has_role(self, min_role: str) -> bool:
        return ROLE_RANK.get(self.role, 0) >= ROLE_RANK.get(min_role, 99)


# ---------------------------------------------------------------------------
# Authenticated Encryption Vault (AES-256-GCM via Python `cryptography`)
# ---------------------------------------------------------------------------

class SecretVault:
    """Standard AES-256-GCM authenticated encryption with key versioning & rotation."""

    PREFIX_V2 = b"v2:"
    LEGACY_V1_BYTE = b"\x01"

    @staticmethod
    def _derive_aes_key(master_key: str, salt: bytes) -> bytes:
        kdf = PBKDF2HMAC(
            algorithm=hashes.SHA256(),
            length=32,
            salt=salt,
            iterations=200_000,
        )
        return kdf.derive(master_key.encode("utf-8"))

    @classmethod
    def encrypt(cls, plaintext: str, master_key: str | None = None, key_version: str | None = None) -> bytes:
        key_str = master_key or settings.effective_vault_key()
        ver = (key_version or settings.vault_key_version or "k1").encode("utf-8")
        salt = os.urandom(16)
        nonce = os.urandom(12)
        aes_key = cls._derive_aes_key(key_str, salt)
        aad = cls.PREFIX_V2 + ver
        ct = AESGCM(aes_key).encrypt(nonce, plaintext.encode("utf-8"), aad)
        envelope = aad + b":" + base64.urlsafe_b64encode(salt + nonce + ct)
        return envelope

    @classmethod
    def _decrypt_v2_with_key(cls, token: bytes, key_str: str) -> str:
        # Format: v2:<key_version>:<base64(salt16 + nonce12 + ciphertext_with_tag)>
        parts = token.split(b":", 2)
        if len(parts) != 3 or parts[0] != b"v2":
            raise ValueError("Invalid v2 credential envelope")
        ver = parts[1]
        raw = base64.urlsafe_b64decode(parts[2])
        if len(raw) < 16 + 12 + 16:
            raise ValueError("Truncated AES-GCM credential payload")
        salt, nonce, ct = raw[:16], raw[16:28], raw[28:]
        aes_key = cls._derive_aes_key(key_str, salt)
        aad = cls.PREFIX_V2 + ver
        pt = AESGCM(aes_key).decrypt(nonce, ct, aad)
        return pt.decode("utf-8")

    @classmethod
    def _decrypt_legacy_v1(cls, token: bytes, key_str: str) -> str:
        raw = base64.urlsafe_b64decode(token)
        if len(raw) < 1 + 16 + 16 + 32 or raw[:1] != cls.LEGACY_V1_BYTE:
            raise ValueError("Invalid legacy v1 credential payload")
        header_and_ct, tag = raw[:-32], raw[-32:]
        salt, nonce, ciphertext = raw[1:17], raw[17:33], raw[33:-32]
        dk = hashlib.pbkdf2_hmac("sha256", key_str.encode("utf-8"), salt, 100_000, dklen=64)
        enc_key, mac_key = dk[:32], dk[32:]
        expected = hmac.new(mac_key, header_and_ct, hashlib.sha256).digest()
        if not hmac.compare_digest(tag, expected):
            raise ValueError("Legacy v1 credential tag mismatch")
        ks = bytearray()
        counter = 0
        while len(ks) < len(ciphertext):
            ks.extend(hashlib.sha256(enc_key + nonce + counter.to_bytes(4, "big")).digest())
            counter += 1
        return bytes(a ^ b for a, b in zip(ciphertext, ks[: len(ciphertext)])).decode("utf-8")

    @classmethod
    def decrypt(cls, token: bytes) -> str:
        candidates = [settings.effective_vault_key(), *settings.previous_vault_keys()]
        last_err: Exception | None = None
        for key_str in candidates:
            try:
                if token.startswith(cls.PREFIX_V2):
                    return cls._decrypt_v2_with_key(token, key_str)
                return cls._decrypt_legacy_v1(token, key_str)
            except Exception as exc:
                last_err = exc
        raise ValueError("Unable to decrypt credential with active or rotated keys") from last_err

    @classmethod
    def rotate_ciphertext(cls, token: bytes) -> bytes:
        """Decrypt using any active/previous key and re-encrypt under current v2 master key."""
        plaintext = cls.decrypt(token)
        return cls.encrypt(plaintext)

    @staticmethod
    def mask(plaintext: str) -> str:
        clean = plaintext.strip()
        if len(clean) <= 4:
            return "****"
        return f"••••{clean[-4:]}"


# ---------------------------------------------------------------------------
# Canonical Payload Hash & Replay-Protected Webhook Verification
# ---------------------------------------------------------------------------

def canonical_payload_sha256(payload: dict[str, Any]) -> str:
    serialized = json.dumps(payload, sort_keys=True, separators=(",", ":"), ensure_ascii=True)
    return hashlib.sha256(serialized.encode("utf-8")).hexdigest()


_REPLAY_CACHE: OrderedDict[str, float] = OrderedDict()
_MAX_REPLAY_ENTRIES = 4096


def verify_hmac_signature(body: bytes, signature: str | None, secret: str) -> bool:
    if not secret or not signature:
        return False
    expected = hmac.new(secret.encode("utf-8"), body, hashlib.sha256).hexdigest()
    provided = signature.removeprefix("sha256=").strip()
    return hmac.compare_digest(expected, provided)


async def verify_webhook_request_async(
    body: bytes,
    signature_header: str | None,
    timestamp_header: str | None,
    secret: str,
    max_skew_seconds: int = 300,
    scope: str = "global",
) -> None:
    """Enforce mandatory HMAC-SHA256 signature + timestamp freshness + distributed replay protection."""
    from app.core.replay import replay_store

    if not secret:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail={"code": "WEBHOOK_NOT_CONFIGURED", "message": "Webhook secret is not configured."},
        )
    if not signature_header or not timestamp_header:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"code": "MISSING_WEBHOOK_AUTH", "message": "Missing webhook signature or timestamp."},
        )
    try:
        ts = int(timestamp_header.strip())
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"code": "INVALID_TIMESTAMP", "message": "Malformed webhook timestamp."},
        ) from exc

    now = int(time.time())
    if abs(now - ts) > max_skew_seconds:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"code": "EXPIRED_WEBHOOK", "message": "Webhook timestamp outside allowed window."},
        )

    signed_payload = f"{ts}.".encode("utf-8") + body
    if not verify_hmac_signature(signed_payload, signature_header, secret):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"code": "INVALID_SIGNATURE", "message": "Invalid webhook HMAC signature."},
        )

    replay_key = f"{scope}:{ts}:{signature_header.strip()}"
    await replay_store.check_and_register(replay_key, ttl_seconds=max_skew_seconds)


def verify_webhook_request(
    body: bytes,
    signature_header: str | None,
    timestamp_header: str | None,
    secret: str,
    max_skew_seconds: int = 300,
) -> None:
    """Enforce mandatory HMAC-SHA256 signature + timestamp freshness + replay protection."""
    if not secret:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail={"code": "WEBHOOK_NOT_CONFIGURED", "message": "Webhook secret is not configured."},
        )
    if not signature_header or not timestamp_header:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"code": "MISSING_WEBHOOK_AUTH", "message": "Missing webhook signature or timestamp."},
        )
    try:
        ts = int(timestamp_header.strip())
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"code": "INVALID_TIMESTAMP", "message": "Malformed webhook timestamp."},
        ) from exc

    now = int(time.time())
    if abs(now - ts) > max_skew_seconds:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"code": "EXPIRED_WEBHOOK", "message": "Webhook timestamp outside allowed window."},
        )

    signed_payload = f"{ts}.".encode("utf-8") + body
    if not verify_hmac_signature(signed_payload, signature_header, secret):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"code": "INVALID_SIGNATURE", "message": "Invalid webhook HMAC signature."},
        )

    # Replay protection
    replay_key = f"{ts}:{signature_header.strip()}"
    # Prune expired
    while _REPLAY_CACHE:
        oldest_key, exp = next(iter(_REPLAY_CACHE.items()))
        if exp < now or len(_REPLAY_CACHE) >= _MAX_REPLAY_ENTRIES:
            _REPLAY_CACHE.pop(oldest_key, None)
        else:
            break
    if replay_key in _REPLAY_CACHE:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"code": "REPLAY_DETECTED", "message": "Duplicate webhook delivery rejected."},
        )
    _REPLAY_CACHE[replay_key] = now + max_skew_seconds


# ---------------------------------------------------------------------------
# Token Verification (Bounded Cache + Exp/Iss/Aud Validation)
# ---------------------------------------------------------------------------

_TOKEN_CACHE: OrderedDict[str, tuple[dict[str, str], float]] = OrderedDict()
_MAX_TOKEN_CACHE = 2048


def _cache_get_token(token: str) -> dict[str, str] | None:
    item = _TOKEN_CACHE.get(token)
    if not item:
        return None
    info, exp = item
    if exp < time.time():
        _TOKEN_CACHE.pop(token, None)
        return None
    _TOKEN_CACHE.move_to_end(token)
    return info


def _cache_set_token(token: str, info: dict[str, str], ttl: float = 60.0) -> None:
    while len(_TOKEN_CACHE) >= _MAX_TOKEN_CACHE:
        _TOKEN_CACHE.popitem(last=False)
    _TOKEN_CACHE[token] = (info, time.time() + ttl)


def sign_local_token(
    user_id: str,
    email: str = "",
    ttl_seconds: int = 3600,
    issuer: str = "infylead-local",
    audience: str = "authenticated",
) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "iss": issuer,
        "aud": audience,
        "exp": int(time.time()) + ttl_seconds,
    }
    b64 = base64.urlsafe_b64encode(json.dumps(payload, separators=(",", ":")).encode()).decode()
    sig = hmac.new(
        settings.effective_auth_secret().encode("utf-8"),
        b64.encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()
    return f"infy.{b64}.{sig}"


def _verify_local_token(token: str) -> dict[str, str] | None:
    if not token.startswith("infy."):
        return None
    parts = token.split(".")
    if len(parts) != 3:
        return None
    _, b64, sig = parts
    expected = hmac.new(
        settings.effective_auth_secret().encode("utf-8"),
        b64.encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()
    if not hmac.compare_digest(sig, expected):
        return None
    try:
        payload = json.loads(base64.urlsafe_b64decode(b64))
        if int(payload.get("exp", 0)) < int(time.time()):
            return None
        if settings.supabase_jwt_audience and payload.get("aud") != settings.supabase_jwt_audience:
            return None
        if settings.supabase_jwt_issuer and payload.get("iss") != settings.supabase_jwt_issuer:
            return None
        return {"user_id": str(payload["sub"]), "email": str(payload.get("email", ""))}
    except Exception:
        return None


async def _verify_supabase_token(token: str) -> dict[str, str] | None:
    cached = _cache_get_token(token)
    if cached:
        return cached
    if not settings.supabase_url or not settings.supabase_publishable_key:
        return None
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            res = await client.get(
                f"{settings.supabase_url.rstrip('/')}/auth/v1/user",
                headers={
                    "Authorization": f"Bearer {token}",
                    "apikey": settings.supabase_publishable_key,
                },
            )
        if res.status_code != 200:
            return None
        data = res.json()
        aud = data.get("aud")
        if settings.supabase_jwt_audience and aud and aud != settings.supabase_jwt_audience:
            return None
        info = {"user_id": str(data["id"]), "email": str(data.get("email", ""))}
        _cache_set_token(token, info, ttl=60.0)
        return info
    except Exception:
        return None


async def get_authenticated_identity(
    authorization: str | None = Header(default=None),
) -> TenantContext:
    """Authenticate without requiring an existing organization membership."""
    if not authorization or not authorization.startswith("Bearer "):
        if not settings.require_auth and settings.is_dev_or_test():
            return TenantContext(user_id="dev-local-user", org_id="", role="owner", email="dev@local")
        raise HTTPException(status_code=401, detail={"code": "UNAUTHORIZED", "message": "Missing Bearer token"})
    token = authorization.removeprefix("Bearer ").strip()
    identity = _verify_local_token(token) or await _verify_supabase_token(token)
    if not identity:
        raise HTTPException(status_code=401, detail={"code": "INVALID_TOKEN", "message": "Invalid or expired access token"})
    return TenantContext(user_id=identity["user_id"], org_id="", role="viewer", email=identity["email"])


async def get_current_tenant(
    authorization: str | None = Header(default=None),
    x_org_id: str | None = Header(default=None, alias="X-Org-Id"),
    db: AsyncSession = Depends(get_db),
) -> TenantContext:
    from app.models.entities import MembershipModel, WorkspaceModel

    if not authorization or not authorization.startswith("Bearer "):
        if settings.require_auth or not settings.is_dev_or_test():
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail={"code": "UNAUTHORIZED", "message": "Missing Bearer token"},
            )
        org_id = x_org_id or "ws-b2b"
        return TenantContext(user_id="dev-local-user", org_id=org_id, role="owner", email="dev@local")

    token = authorization.removeprefix("Bearer ").strip()
    identity = _verify_local_token(token) or await _verify_supabase_token(token)
    if not identity:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"code": "INVALID_TOKEN", "message": "Invalid or expired access token"},
        )

    user_id = identity["user_id"]
    org_id = x_org_id

    if org_id:
        mem = await db.scalar(
            select(MembershipModel).where(
                MembershipModel.org_id == org_id,
                MembershipModel.user_id == user_id,
            )
        )
        if not mem:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail={"code": "FORBIDDEN", "message": "Not a member of this organization"},
            )
        return TenantContext(user_id=user_id, org_id=org_id, role=mem.role, email=identity["email"])

    mem = await db.scalar(select(MembershipModel).where(MembershipModel.user_id == user_id))
    if mem:
        return TenantContext(user_id=user_id, org_id=mem.org_id, role=mem.role, email=identity["email"])

    ws = await db.scalar(select(WorkspaceModel))
    if ws and not settings.require_auth and settings.is_dev_or_test():
        return TenantContext(user_id=user_id, org_id=ws.id, role="owner", email=identity["email"])

    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail={"code": "NO_ORG_MEMBERSHIP", "message": "No organization membership found"},
    )


def require_role(min_role: str):
    async def _checker(tenant: TenantContext = Depends(get_current_tenant)) -> TenantContext:
        if not tenant.has_role(min_role):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail={"code": "INSUFFICIENT_ROLE", "message": f"Requires {min_role} role or higher"},
            )
        return tenant

    return _checker


# ---------------------------------------------------------------------------
# Sliding Window Rate Limiter & Idempotency Store
# ---------------------------------------------------------------------------

class SlidingWindowRateLimiter:
    def __init__(self) -> None:
        self._buckets: dict[str, deque[float]] = defaultdict(deque)

    def check(self, key: str, max_requests: int, window_seconds: int = 60) -> None:
        now = time.time()
        q = self._buckets[key]
        while q and q[0] <= now - window_seconds:
            q.popleft()
        if len(q) >= max_requests:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail={"code": "RATE_LIMITED", "message": "Rate limit exceeded. Try again shortly."},
            )
        q.append(now)

    def reset(self) -> None:
        self._buckets.clear()


rate_limiter = SlidingWindowRateLimiter()


def rate_limit(max_requests: int = 60, window_seconds: int = 60):
    async def _dep(request: Request, tenant: TenantContext = Depends(get_current_tenant)) -> None:
        if not settings.require_auth and settings.app_env == "test":
            return
        key = f"{tenant.org_id}:{request.url.path}"
        rate_limiter.check(key, max_requests=max_requests, window_seconds=window_seconds)

    return _dep


class IdempotencyStore:
    def __init__(self) -> None:
        self._entries: OrderedDict[str, tuple[Any, float]] = OrderedDict()

    def get(self, org_id: str, route: str, key: str | None) -> Any | None:
        if not key:
            return None
        composite = f"{org_id}:{route}:{key}"
        item = self._entries.get(composite)
        if not item:
            return None
        val, expires_at = item
        if expires_at < time.time():
            self._entries.pop(composite, None)
            return None
        return val

    def set(self, org_id: str, route: str, key: str | None, value: Any, ttl_seconds: int = 86400) -> None:
        if not key:
            return
        while len(self._entries) >= 4096:
            self._entries.popitem(last=False)
        self._entries[f"{org_id}:{route}:{key}"] = (value, time.time() + ttl_seconds)


idempotency_store = IdempotencyStore()
