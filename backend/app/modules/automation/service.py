from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.entities import AutomationWorkflowModel


async def record_workflow_trigger(
    db: AsyncSession, trigger_substring: str, org_id: str | None = None
) -> None:
    """Increment run count on matching enabled automations scoped to org_id."""
    q = select(AutomationWorkflowModel).where(AutomationWorkflowModel.enabled.is_(True))
    if org_id:
        q = q.where(AutomationWorkflowModel.org_id == org_id)
    result = await db.execute(q)
    for wf in result.scalars().all():
        if trigger_substring.lower() in wf.trigger.lower():
            wf.runs_total += 1
            wf.last_run_at = "Just now"
    await db.commit()
