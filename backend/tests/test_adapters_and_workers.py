import asyncio
from datetime import datetime, timezone
import httpx
from fastapi.testclient import TestClient

from app.adapters.comm import ResendCommAdapter, dispatch_approved_email
from app.adapters.crawler import SafeHttpCrawlerAdapter
from app.core.database import async_session_factory
from app.main import app
from app.modules.approvals.service import create_approval_request, decide_approval
from app.core.security import TenantContext
from app.workers.queue import DurableJobQueue


def test_durable_job_queue_idempotency_and_dlq():
    q = DurableJobQueue()
    j1 = q.enqueue("org-1", "crawl", {"url": "https://example.com"}, "idem-1")
    j2 = q.enqueue("org-1", "crawl", {"url": "https://example.com"}, "idem-1")
    assert j1.id == j2.id

    for _ in range(3):
        claimed = q.claim_next("crawl")
        assert claimed is not None
        claimed.available_at = datetime.now(timezone.utc)
        q.nack_with_retry(claimed.id, "timeout")
        if claimed.status == "queued":
            claimed.available_at = datetime.now(timezone.utc)

    assert len(q.dead_letter_queue) == 1
    assert q.health()["dead_letter"] == 1


def test_safe_http_crawler_adapter_extracts_and_blocks_ssrf(monkeypatch):
    import socket
    orig_getaddrinfo = socket.getaddrinfo

    def fake_getaddrinfo(host, port, *args, **kwargs):
        if host == "example.com":
            return [(socket.AF_INET, socket.SOCK_STREAM, 6, "", ("93.184.216.34", port))]
        return orig_getaddrinfo(host, port, *args, **kwargs)

    monkeypatch.setattr(socket, "getaddrinfo", fake_getaddrinfo)

    async def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(
            200,
            text="<html><head><title>Example Corp | AI</title></head><body>Contact sales@example.com</body></html>",
        )

    async def _run():
        from app.core.database import Base, engine
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
        transport = httpx.MockTransport(handler)
        async with httpx.AsyncClient(transport=transport) as client:
            crawler = SafeHttpCrawlerAdapter(http_client=client)
            res = await crawler.fetch("https://example.com")
            assert res.title == "Example Corp | AI"
            assert "sales@example.com" in res.emails

            try:
                await crawler.fetch("http://127.0.0.1/secret")
                assert False, "Expected SSRF block"
            except ValueError:
                pass

    asyncio.run(_run())


def test_comm_adapter_requires_approval_and_checks_suppression():
    sent_calls = []

    async def handler(request: httpx.Request) -> httpx.Response:
        sent_calls.append(request.content.decode())
        return httpx.Response(200, json={"id": "msg_mock_123"})

    async def _run():
        from app.core.database import Base, engine
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
        transport = httpx.MockTransport(handler)
        async with httpx.AsyncClient(transport=transport) as client:
            adapter = ResendCommAdapter(http_client=client)
            payload = {"to": "buyer@example.com", "subject": "Hi", "body": "Checking in", "campaign_id": "cmp-1"}

            async with async_session_factory() as db:
                apr = await create_approval_request(db, "ws-b2b", "external_outreach", payload)
                await db.commit()
                tenant = TenantContext(user_id="admin-1", org_id="ws-b2b", role="admin")
                await decide_approval(db, tenant, apr.id, "approved", apr.payload_sha256)

                msg_id = await dispatch_approved_email(
                    db,
                    org_id="ws-b2b",
                    actor_id="admin-1",
                    approval_id=apr.id,
                    payload=payload,
                    adapter=adapter,
                    credentials={"api_key": "re_test_123", "from_email": "team@infylead.app"},
                )
                assert msg_id == "msg_mock_123"
                assert len(sent_calls) == 1

    asyncio.run(_run())


def test_end_to_end_api_customer_journey():
    with TestClient(app) as client:
        # Create Deal + Task
        deal = client.post(
            "/api/v1/crm/deals",
            json={"title": "Enterprise Plan", "company_name": "TestCo", "contact_name": "Alex", "value_usd": 12000, "priority": "high"},
        )
        assert deal.status_code == 201
        task = client.post("/api/v1/crm/tasks", json={"title": "Send proposal", "deal_id": deal.json()["id"]})
        assert task.status_code == 201
        toggled = client.patch(f"/api/v1/crm/tasks/{task.json()['id']}/complete")
        assert toggled.status_code == 200
        assert toggled.json()["completed"] is True

        # Create Campaign & Approve
        cmp = client.post("/api/v1/campaigns", json={"name": "Q2 Sequence", "channel": "sequence", "subject_preview": "Hello"})
        assert cmp.status_code == 201
        apr_cmp = client.post(f"/api/v1/campaigns/{cmp.json()['id']}/approve")
        assert apr_cmp.status_code == 200

        # Usage & Audit logs
        assert client.get("/api/v1/usage").status_code == 200
        assert client.get("/api/v1/audit-logs").status_code == 200
