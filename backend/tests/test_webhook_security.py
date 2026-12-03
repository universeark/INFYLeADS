import asyncio
import hashlib
import hmac
import json
import time
from fastapi.testclient import TestClient

from app.core.config import settings
from app.core.replay import DistributedReplayStore
from app.main import app


def _sign(ts: str, body: bytes, secret: str) -> str:
    return hmac.new(secret.encode(), f"{ts}.".encode() + body, hashlib.sha256).hexdigest()


def test_webhook_rejects_missing_or_unknown_tenant():
    prev_sec = settings.email_webhook_secret
    try:
        settings.email_webhook_secret = "wh-sec-test-123"
        with TestClient(app) as client:
            ts = str(int(time.time()))

            # Missing org_id -> 400 (no ws-b2b fallback!)
            b1 = json.dumps({"event": "bounce", "email": "a@example.com"}).encode()
            r1 = client.post(
                "/api/v1/webhooks/email",
                content=b1,
                headers={"X-Infy-Timestamp": ts, "X-Infy-Signature": _sign(ts, b1, settings.email_webhook_secret)},
            )
            assert r1.status_code == 400

            # Unknown org_id -> 404
            b2 = json.dumps({"event": "bounce", "email": "a@example.com", "org_id": "nonexistent-org"}).encode()
            r2 = client.post(
                "/api/v1/webhooks/email",
                content=b2,
                headers={"X-Infy-Timestamp": ts, "X-Infy-Signature": _sign(ts, b2, settings.email_webhook_secret)},
            )
            assert r2.status_code == 404
    finally:
        settings.email_webhook_secret = prev_sec


def test_distributed_replay_store_fails_closed_when_redis_unavailable():
    prev_url = settings.redis_url
    try:
        # Point to unreachable Redis port -> must fail closed with 503
        settings.redis_url = "redis://127.0.0.1:1/0"
        store = DistributedReplayStore()
        try:
            asyncio.run(store.check_and_register("k1", 300))
            assert False, "Expected 503 fail-closed when Redis unavailable"
        except Exception as exc:
            assert getattr(exc, "status_code", None) == 503
    finally:
        settings.redis_url = prev_url
