import uuid
from typing import Any
import httpx
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.audit import record_audit_log, record_usage
from app.models.entities import CampaignModel, OutboundMessageModel
from app.modules.approvals.service import verify_approval_for_execution
from app.modules.outreach.service import assert_not_suppressed


class MockCommAdapter:
    """Development/Test-only mock email provider (never sends real emails)."""

    channel = "email"
    provider_name = "mock-esp"

    async def send(self, to_email: str, subject: str, body: str, credentials: dict[str, Any]) -> str:
        if credentials.get("force_fail"):
            raise RuntimeError("Mock ESP simulated delivery failure")
        return f"mock_msg_{uuid.uuid4().hex[:10]}"


class ResendCommAdapter:
    """Replaceable email transport adapter (Resend HTTPS API)."""

    channel = "email"
    provider_name = "resend"

    def __init__(self, http_client: httpx.AsyncClient | None = None) -> None:
        self._client = http_client

    async def send(self, to_email: str, subject: str, body: str, credentials: dict[str, Any]) -> str:
        api_key = credentials.get("api_key", "")
        from_email = credentials.get("from_email", "outreach@infylead.app")
        if not api_key:
            raise ValueError("Missing Resend API key")

        owns = self._client is None
        client = self._client or httpx.AsyncClient(timeout=10.0)
        try:
            resp = await client.post(
                "https://api.resend.com/emails",
                headers={"Authorization": f"Bearer {api_key}"},
                json={"from": from_email, "to": [to_email], "subject": subject, "text": body},
            )
            if resp.status_code >= 400:
                raise RuntimeError(f"ESP error {resp.status_code}: {resp.text[:200]}")
            return str(resp.json().get("id", "sent"))
        finally:
            if owns:
                await client.aclose()


async def dispatch_approved_email(
    db: AsyncSession,
    org_id: str,
    actor_id: str,
    approval_id: str,
    payload: dict[str, Any],
    adapter: ResendCommAdapter | MockCommAdapter,
    credentials: dict[str, Any],
    outbound_msg: OutboundMessageModel | None = None,
) -> str:
    """Enforce payload-bound approval (consumed on use) + suppression check + accurate state transitions."""
    await verify_approval_for_execution(db, org_id, approval_id, payload, consume=True)
    to_email = str(payload["to"])
    await assert_not_suppressed(db, org_id, to_email)

    msg_row = outbound_msg or OutboundMessageModel(
        id=f"out-{uuid.uuid4().hex[:10]}",
        org_id=org_id,
        campaign_id=payload.get("campaign_id"),
        thread_id=payload.get("thread_id"),
        approval_id=approval_id,
        recipient_email=to_email.lower().strip(),
        subject=str(payload.get("subject", "")),
        body=str(payload.get("body", "")),
        status="queued",
        provider=getattr(adapter, "provider_name", "mock"),
    )
    if outbound_msg is None:
        db.add(msg_row)

    msg_row.status = "sending"
    await db.flush()

    try:
        provider_msg_id = await adapter.send(
            to_email=to_email,
            subject=str(payload.get("subject", "")),
            body=str(payload.get("body", "")),
            credentials=credentials,
        )
        msg_row.status = "provider_accepted"
        msg_row.provider_message_id = provider_msg_id
        if msg_row.campaign_id:
            cmp = await db.get(CampaignModel, msg_row.campaign_id)
            if cmp and cmp.org_id == org_id:
                cmp.sent_count += 1
        await record_usage(db, org_id, "email_sent", quantity=1.0, cost_usd=0.0)
        await record_audit_log(
            db, org_id, actor_id, "outreach.provider_accepted", "outbound_message", msg_row.id, {"provider_id": provider_msg_id}
        )
        await db.commit()
        return provider_msg_id
    except Exception as exc:
        msg_row.status = "failed"
        msg_row.error = str(exc)[:300]
        await record_audit_log(
            db, org_id, actor_id, "outreach.failed", "outbound_message", msg_row.id, {"error": msg_row.error}
        )
        await db.commit()
        raise
