import uuid
from datetime import datetime, timedelta, timezone
from typing import Any

from fastapi import HTTPException
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.audit import record_audit_log
from app.core.security import TenantContext, canonical_payload_sha256
from app.models.entities import ApprovalRequestModel, WorkflowExecutionModel


async def create_approval_request(
    db: AsyncSession,
    org_id: str,
    action_type: str,
    payload: dict[str, Any],
    execution_id: str | None = None,
    ttl_hours: int = 168,
) -> ApprovalRequestModel:
    now = datetime.now(timezone.utc)
    req = ApprovalRequestModel(
        id=f"apr-{uuid.uuid4().hex[:12]}",
        org_id=org_id,
        execution_id=execution_id,
        action_type=action_type,
        payload=payload,
        payload_sha256=canonical_payload_sha256(payload),
        status="pending",
        expires_at=now + timedelta(hours=ttl_hours),
    )
    db.add(req)
    await record_audit_log(db, org_id, "system", "approval.requested", "approval_request", req.id, {"action": action_type})
    return req


async def decide_approval(
    db: AsyncSession,
    tenant: TenantContext,
    approval_id: str,
    decision: str,
    expected_sha256: str,
    auto_dispatch: bool = True,
) -> ApprovalRequestModel:
    req = await db.scalar(
        select(ApprovalRequestModel).where(
            ApprovalRequestModel.id == approval_id,
            ApprovalRequestModel.org_id == tenant.org_id,
        )
    )
    if not req:
        raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "Approval request not found"})

    now = datetime.now(timezone.utc)
    expires = req.expires_at if req.expires_at.tzinfo else req.expires_at.replace(tzinfo=timezone.utc)
    if expires <= now:
        req.status = "expired"
        await db.commit()
        raise HTTPException(status_code=409, detail={"code": "APPROVAL_EXPIRED", "message": "Approval expired"})

    if req.status != "pending":
        raise HTTPException(
            status_code=409,
            detail={"code": "INVALID_STATE", "message": f"Approval already {req.status}"},
        )

    if req.payload_sha256 != expected_sha256:
        req.status = "invalidated"
        await db.commit()
        raise HTTPException(
            status_code=409,
            detail={"code": "APPROVAL_PAYLOAD_MISMATCH", "message": "Payload changed; approval invalidated"},
        )

    req.status = decision
    req.reviewed_by = tenant.user_id
    req.reviewed_at = now
    await record_audit_log(
        db, tenant.org_id, tenant.user_id, f"approval.{decision}", "approval_request", req.id
    )

    if req.execution_id:
        exec_row = await db.get(WorkflowExecutionModel, req.execution_id)
        if exec_row and exec_row.org_id == tenant.org_id:
            if decision == "rejected":
                exec_row.status = "cancelled"
                exec_row.current_node_id = "approval_rejected"
                exec_row.finished_at = now
            else:
                exec_row.status = "queued"
                exec_row.current_node_id = "dispatch_queued"

    await db.commit()
    await db.refresh(req)

    # Durable dispatch on approval when execution_id is present
    if decision == "approved" and auto_dispatch and req.execution_id:
        from app.workers.queue import workflow_dispatch_queue

        workflow_dispatch_queue.enqueue(
            org_id=tenant.org_id,
            topic="approval.dispatch",
            payload={"approval_id": req.id, "execution_id": req.execution_id},
            idempotency_key=f"dispatch:{req.id}",
        )

    return req


async def verify_approval_for_execution(
    db: AsyncSession,
    org_id: str,
    approval_id: str,
    current_payload: dict[str, Any],
    consume: bool = False,
) -> ApprovalRequestModel:
    req = await db.scalar(
        select(ApprovalRequestModel).where(
            ApprovalRequestModel.id == approval_id,
            ApprovalRequestModel.org_id == org_id,
        )
    )
    if not req:
        raise HTTPException(status_code=403, detail={"code": "APPROVAL_REQUIRED", "message": "Approval missing"})

    now = datetime.now(timezone.utc)
    expires = req.expires_at if req.expires_at.tzinfo else req.expires_at.replace(tzinfo=timezone.utc)
    if expires <= now:
        req.status = "expired"
        await db.commit()
        raise HTTPException(status_code=409, detail={"code": "APPROVAL_EXPIRED", "message": "Approval expired"})

    current_hash = canonical_payload_sha256(current_payload)
    if current_hash != req.payload_sha256:
        req.status = "invalidated"
        await record_audit_log(db, org_id, "system", "approval.invalidated_on_tamper", "approval_request", req.id)
        await db.commit()
        raise HTTPException(
            status_code=409,
            detail={"code": "APPROVAL_PAYLOAD_MISMATCH", "message": "Payload changed after approval; re-approval required"},
        )

    if req.status != "approved":
        raise HTTPException(
            status_code=403,
            detail={"code": "APPROVAL_NOT_GRANTED", "message": f"Approval status is '{req.status}'"},
        )

    if consume:
        claimed = await db.execute(
            update(ApprovalRequestModel)
            .where(ApprovalRequestModel.id == approval_id,
                   ApprovalRequestModel.org_id == org_id,
                   ApprovalRequestModel.status == "approved",
                   ApprovalRequestModel.expires_at > now,
                   ApprovalRequestModel.payload_sha256 == current_hash)
            .values(status="consumed")
            .execution_options(synchronize_session=False)
        )
        if claimed.rowcount != 1:
            raise HTTPException(status_code=409, detail={"code": "APPROVAL_ALREADY_CLAIMED", "message": "Approval is no longer available for execution"})
        await db.refresh(req)
        await record_audit_log(db, org_id, "system", "approval.consumed", "approval_request", req.id)
    return req
