import uuid
from datetime import datetime, timezone
from typing import Any

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.audit import record_audit_log
from app.core.security import canonical_payload_sha256
from app.models.entities import AutomationWorkflowModel, WorkflowExecutionModel
from app.modules.approvals.service import create_approval_request

ALLOWED_OPERATORS = {"eq", "neq", "gt", "gte", "lt", "lte", "in", "contains"}
MAX_CONDITION_DEPTH = 4


def validate_condition_ast(condition: dict[str, Any] | None, depth: int = 0) -> None:
    if condition is None or condition == {}:
        return
    if depth > MAX_CONDITION_DEPTH:
        raise ValueError("Condition nesting exceeds maximum depth (4)")
    if not isinstance(condition, dict):
        raise ValueError("Condition must be an object")

    if "and" in condition or "or" in condition:
        branches = condition.get("and") if "and" in condition else condition.get("or")
        if not isinstance(branches, list) or not branches:
            raise ValueError("Logical 'and'/'or' requires a non-empty list of sub-conditions")
        for sub in branches:
            validate_condition_ast(sub, depth + 1)
        return

    op = condition.get("op")
    field = condition.get("field")
    if not field or not isinstance(field, str):
        raise ValueError("Condition requires a string 'field'")
    if op not in ALLOWED_OPERATORS:
        raise ValueError(f"Unsupported condition operator: {op!r}")
    if "value" not in condition:
        raise ValueError("Condition requires 'value'")


def evaluate_condition(context: dict[str, Any], condition: dict[str, Any] | None, depth: int = 0) -> bool:
    """Evaluate validated condition AST; unknown operators ALWAYS fail closed (ValueError)."""
    if condition is None or condition == {}:
        return True
    validate_condition_ast(condition, depth=depth)

    if "and" in condition:
        return all(evaluate_condition(context, sub, depth + 1) for sub in condition["and"])
    if "or" in condition:
        return any(evaluate_condition(context, sub, depth + 1) for sub in condition["or"])

    field = condition["field"]
    op = condition["op"]
    expected = condition["value"]
    actual = context.get(field)

    if op == "eq":
        return actual == expected
    if op == "neq":
        return actual != expected
    if op == "gt":
        return actual is not None and actual > expected
    if op == "gte":
        return actual is not None and actual >= expected
    if op == "lt":
        return actual is not None and actual < expected
    if op == "lte":
        return actual is not None and actual <= expected
    if op == "in":
        return actual in expected if isinstance(expected, (list, tuple, set)) else False
    if op == "contains":
        return expected in actual if isinstance(actual, (str, list)) else False
    raise ValueError(f"Unsupported condition operator: {op!r}")


async def execute_workflow(
    db: AsyncSession,
    org_id: str,
    workflow: AutomationWorkflowModel,
    context: dict[str, Any],
    idempotency_key: str,
) -> WorkflowExecutionModel:
    if not workflow.enabled:
        raise HTTPException(
            status_code=409,
            detail={"code": "WORKFLOW_DISABLED", "message": "Cannot execute a disabled workflow."},
        )

    if not idempotency_key or not idempotency_key.strip():
        raise HTTPException(
            status_code=400,
            detail={"code": "MISSING_IDEMPOTENCY_KEY", "message": "Idempotency-Key header is required."},
        )

    scoped_key = f"{workflow.id}:{idempotency_key.strip()}"
    payload_hash = canonical_payload_sha256(context)

    existing = await db.scalar(
        select(WorkflowExecutionModel).where(
            WorkflowExecutionModel.org_id == org_id,
            WorkflowExecutionModel.idempotency_key == scoped_key,
        )
    )
    if existing:
        existing_hash = (existing.context or {}).get("_payload_sha256")
        if existing_hash and existing_hash != payload_hash:
            raise HTTPException(
                status_code=409,
                detail={"code": "IDEMPOTENCY_CONFLICT", "message": "Idempotency-Key reused with different payload."},
            )
        return existing

    defn = workflow.definition or {}
    condition = defn.get("condition")
    try:
        validate_condition_ast(condition)
    except ValueError as exc:
        raise HTTPException(
            status_code=422,
            detail={"code": "INVALID_WORKFLOW_DEFINITION", "message": str(exc)},
        ) from exc

    stored_context = {**context, "_payload_sha256": payload_hash}
    exec_row = WorkflowExecutionModel(
        id=f"wfx-{uuid.uuid4().hex[:12]}",
        org_id=org_id,
        workflow_id=workflow.id,
        status="running",
        current_node_id="trigger",
        context=stored_context,
        idempotency_key=scoped_key,
    )
    db.add(exec_row)

    if not evaluate_condition(context, condition):
        exec_row.status = "completed"
        exec_row.current_node_id = "filtered_out"
        exec_row.finished_at = datetime.now(timezone.utc)
        await db.commit()
        await db.refresh(exec_row)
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
