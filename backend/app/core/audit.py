import uuid
from typing import Any
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.entities import AuditLogModel, UsageRecordModel


async def record_audit_log(
    db: AsyncSession,
    org_id: str,
    actor_id: str,
    event: str,
    entity_type: str = "",
    entity_id: str = "",
    details: dict[str, Any] | None = None,
) -> None:
    db.add(
        AuditLogModel(
            id=f"aud-{uuid.uuid4().hex[:16]}",
            org_id=org_id,
            actor_id=actor_id,
            event=event,
            entity_type=entity_type,
            entity_id=entity_id,
            details=details or {},
        )
    )


async def record_usage(
    db: AsyncSession,
    org_id: str,
    metric: str,
    quantity: float = 1.0,
    cost_usd: float = 0.0,
) -> None:
    db.add(
        UsageRecordModel(
            id=f"usg-{uuid.uuid4().hex[:16]}",
            org_id=org_id,
            metric=metric,
            quantity=quantity,
            cost_usd=cost_usd,
        )
    )
