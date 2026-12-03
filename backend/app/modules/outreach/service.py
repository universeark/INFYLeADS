import uuid
from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.audit import record_audit_log, record_usage
from app.models.entities import SuppressionEntryModel


async def assert_not_suppressed(db: AsyncSession, org_id: str, email: str) -> None:
    clean = email.strip().lower()
    entry = await db.scalar(
        select(SuppressionEntryModel).where(
            SuppressionEntryModel.org_id == org_id,
            SuppressionEntryModel.email == clean,
        )
    )
    if entry:
        raise HTTPException(
            status_code=409,
            detail={
                "code": "RECIPIENT_SUPPRESSED",
                "message": f"Recipient is suppressed ({entry.reason}) and cannot be contacted.",
            },
        )


async def add_suppression(
    db: AsyncSession, org_id: str, actor_id: str, email: str, reason: str
) -> SuppressionEntryModel:
    clean = email.strip().lower()
    existing = await db.scalar(
        select(SuppressionEntryModel).where(
            SuppressionEntryModel.org_id == org_id,
            SuppressionEntryModel.email == clean,
        )
    )
    if existing:
        existing.reason = reason
        await db.commit()
        return existing

    entry = SuppressionEntryModel(
        id=f"sup-{uuid.uuid4().hex[:12]}",
        org_id=org_id,
        email=clean,
        reason=reason,
    )
    db.add(entry)
    await record_audit_log(db, org_id, actor_id, "suppression.added", "suppression", entry.id, {"reason": reason})
    await db.commit()
    await db.refresh(entry)
    return entry


async def record_outbound_send(db: AsyncSession, org_id: str, actor_id: str, recipient: str, campaign_id: str) -> None:
    await assert_not_suppressed(db, org_id, recipient)
    await record_usage(db, org_id, "email_sent", quantity=1.0, cost_usd=0.0)
    await record_audit_log(
        db, org_id, actor_id, "outreach.sent", "campaign", campaign_id, {"recipient": recipient}
    )
