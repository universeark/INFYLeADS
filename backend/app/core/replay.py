import time
from collections import OrderedDict
import redis.asyncio as aioredis
from fastapi import HTTPException, status

from app.core.config import settings


class DistributedReplayStore:
    """Atomic Redis SET NX EX replay store; fails closed if Redis is unavailable."""

    def __init__(self) -> None:
        self._local: OrderedDict[str, float] = OrderedDict()
        self._max_local = 4096

    async def check_and_register(self, key: str, ttl_seconds: int) -> None:
        """Atomically register replay key or raise 401 on duplicate / 503 on store outage."""
        if settings.redis_url:
            client = aioredis.from_url(settings.redis_url, socket_connect_timeout=2.0, socket_timeout=2.0)
            try:
                ok = await client.set(f"infy:replay:{key}", "1", nx=True, ex=ttl_seconds)
            except Exception as exc:
                # Fail closed: NEVER silently fall back to process-local cache when Redis is down
                raise HTTPException(
                    status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                    detail={"code": "REPLAY_STORE_UNAVAILABLE", "message": "Replay protection store unavailable."},
                ) from exc
            finally:
                await client.aclose()

            if not ok:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail={"code": "REPLAY_DETECTED", "message": "Duplicate webhook delivery rejected."},
                )
            return

        if not settings.is_dev_or_test():
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail={"code": "REDIS_REQUIRED", "message": "REDIS_URL is required for webhook replay protection."},
            )

        # Explicit dev/test-only local store when REDIS_URL is unset
        now = time.time()
        while self._local:
            oldest, exp = next(iter(self._local.items()))
            if exp < now or len(self._local) >= self._max_local:
                self._local.pop(oldest, None)
            else:
                break
        if key in self._local:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail={"code": "REPLAY_DETECTED", "message": "Duplicate webhook delivery rejected."},
            )
        self._local[key] = now + ttl_seconds


replay_store = DistributedReplayStore()
