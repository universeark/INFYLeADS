from typing import Any
import httpx
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.approvals.service import verify_approval_for_execution
from app.modules.outreach.service import assert_not_suppressed, record_outbound_send


class ResendCommAdapter:
    """Replaceable email transport adapter (Resend HTTPS API or mocked transport in tests)."""

    channel = "email"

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
    adapter: ResendCommAdapter,
    credentials: dict[str, Any],
) -> str:
    """Enforce payload-bound approval + suppression check immediately before send."""
    await verify_approval_for_execution(db, org_id, approval_id, payload)
    to_email = str(payload["to"])
    await assert_not_suppressed(db, org_id, to_email)
    msg_id = await adapter.send(
        to_email=to_email,
        subject=str(payload.get("subject", "")),
        body=str(payload.get("body", "")),
        credentials=credentials,
    )
    await record_outbound_send(db, org_id, actor_id, to_email, str(payload.get("campaign_id", approval_id)))
    await db.commit()
    return msg_id
