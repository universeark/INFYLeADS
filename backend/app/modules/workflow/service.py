import uuid
from datetime import datetime, timezone
from typing import Any

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.audit import record_audit_log
from app.models.entities import AutomationWorkflowModel, WorkflowExecutionModel
from app.modules.approvals.service import create_approval_request


def evaluate_condition(context: dict[str, Any], condition: dict[str, Any] | None) -> bool:
    if not condition:
        return True
    field = condition.get("field")
    op = condition.get("op", "eq")
    expected = condition.get("value")
    actual = context.get(field) if field else None
    if op == "eq":
        return actual == expected
    if op == "gte":
        return (actual or 0) >= expected
    if op == "lte":
        return (actual or 0) <= expected
    if op == "in":
        return actual in (expected or [])
    return True


async def execute_workflow(
    db: AsyncSession,
    org_id: str,
    workflow: AutomationWorkflowModel,
    context: dict[str, Any],
    idempotency_key: str,
) -> WorkflowExecutionModel:
    existing = await db.scalar(
        select(WorkflowExecutionModel).where(
            WorkflowExecutionModel.org_id == org_id,
            WorkflowExecutionModel.idempotency_key == idempotency_key,
        )
    )
    if existing:
        return existing

    exec_row = WorkflowExecutionModel(
        id=f"wfx-{uuid.uuid4().hex[:12]}",
        org_id=org_id,
        workflow_id=workflow.id,
        status="running",
        current_node_id="trigger",
        context=context,
        idempotency_key=idempotency_key,
    )
    db.add(exec_row)

    defn = workflow.definition or {}
    condition = defn.get("condition")
    if not evaluate_condition(context, condition):
        exec_row.status = "completed"
        exec_row.current_node_id = "filtered_out"
        exec_row.finished_at = datetime.now(timezone.utc)
        await db.commit()
        return exec_row

    action_type = defn.get("action_type", "external_outreach")
    if action_type in ("external_outreach", "webhook_post"):
        exec_row.status = "waiting_approval"
        exec_row.current_node_id = "approval_gate"
        await create_approval_request(
            db,
            org_id=org_id,
            action_type=action_type,
            payload=context,
            execution_id=exec_row.id,
        )
    else:
        exec_row.status = "completed"
        exec_row.current_node_id = "done"
        exec_row.finished_at = datetime.now(timezone.utc)

    workflow.runs_total += 1
    workflow.last_run_at = "Just now"
    await record_audit_log(db, org_id, "system", "workflow.executed", "workflow_execution", exec_row.id)
    await db.commit()
    await db.refresh(exec_row)
    return exec_row


async def cancel_workflow_execution(
    db: AsyncSession, org_id: str, actor_id: str, execution_id: str
) -> WorkflowExecutionModel | None:
    exec_row = await db.scalar(
        select(WorkflowExecutionModel).where(
            WorkflowExecutionModel.id == execution_id,
            WorkflowExecutionModel.org_id == org_id,
        )
    )
    if not exec_row:
        return None
    exec_row.status = "cancelled"
    exec_row.finished_at = datetime.now(timezone.utc)
    await record_audit_log(db, org_id, actor_id, "workflow.cancelled", "workflow_execution", exec_row.id)
    await db.commit()
    await db.refresh(exec_row)
    return exec_row
