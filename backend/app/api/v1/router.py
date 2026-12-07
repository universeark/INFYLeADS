import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, BackgroundTasks, Depends, Header, HTTPException, Query, Request
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.audit import record_audit_log
from app.core.config import settings
from app.core.database import get_db
from app.core.security import (
    SecretVault,
    TenantContext,
    get_current_tenant,
    get_authenticated_identity,
    idempotency_store,
    rate_limit,
    require_role,
    verify_webhook_request_async,
)
from app.models.entities import (
    ApiCredentialModel,
    ApprovalRequestModel,
    AuditLogModel,
    AutomationWorkflowModel,
    CampaignModel,
    DealModel,
    DiscoveryJobModel,
    InboxMessageModel,
    InboxThreadModel,
    InvitationModel,
    MembershipModel,
    OutboundMessageModel,
    ProspectModel,
    ProviderIntegrationModel,
    SuppressionEntryModel,
    TaskModel,
    UsageRecordModel,
    WorkflowExecutionModel,
    WorkspaceModel,
)
from app.modules.ai_gateway.service import ai_gateway
from app.modules.approvals.service import create_approval_request, decide_approval
from app.modules.automation.service import record_workflow_trigger
from app.modules.discovery.service import run_discovery_background
from app.modules.enrichment.service import enrich_prospect_waterfall
from app.modules.outreach.service import add_suppression, assert_not_suppressed, record_outbound_send
from app.modules.workflow.service import cancel_workflow_execution, execute_workflow
from app.schemas.contracts import (
    ApprovalDecisionIn,
    ApprovalRequestOut,
    AuditLogOut,
    AutomationWorkflowOut,
    CampaignCreate,
    CampaignOut,
    CredentialStatusOut,
    CredentialUpsert,
    DealCreate,
    DealOut,
    DealStagePatch,
    DiscoveryJobOut,
    DiscoveryRequest,
    HealthOut,
    InboxThreadOut,
    InvitationCreate,
    KPIOverviewOut,
    MembershipOut,
    OrganizationCreate,
    ProspectCreate,
    ProspectOut,
    ProviderIntegrationOut,
    SuppressionCreate,
    TaskCreate,
    TaskOut,
    ThreadReplyCreate,
    UsageSummaryOut,
    WorkflowCreate,
    WorkflowExecutionOut,
    WorkspaceModePatch,
    WorkspaceOut,
)

api_router = APIRouter()


@api_router.get("/health", response_model=HealthOut)
async def health_check():
    db_mode = "postgresql" if settings.database_url.startswith("postgresql") else "sqlite-wal"
    return HealthOut(
        status="ok",
        docker_required=False,
        database_mode=db_mode,
        version="0.2.0",
        modules_ready={
            "auth_rbac": "active",
            "vault": "active",
            "discovery": "active",
            "enrichment": "active",
            "ai_gateway": "active",
            "approvals": "active",
            "workflow_engine": "active",
            "outreach_suppression": "active",
            "crm_tasks": "active",
        },
    )


# ---------------------------------------------------------------------------
# Organizations, Workspaces & Memberships
# ---------------------------------------------------------------------------

@api_router.get("/workspaces", response_model=list[WorkspaceOut])
async def list_workspaces(
    tenant: TenantContext = Depends(get_authenticated_identity),
    db: AsyncSession = Depends(get_db),
):
    if tenant.user_id == "dev-local-user":
        rows = (await db.scalars(select(WorkspaceModel))).all()
        return list(rows)
    org_ids = (
        await db.scalars(select(MembershipModel.org_id).where(MembershipModel.user_id == tenant.user_id))
    ).all()
    if not org_ids:
        rows = (await db.scalars(select(WorkspaceModel).where(WorkspaceModel.id == tenant.org_id))).all()
        return list(rows)
    rows = (await db.scalars(select(WorkspaceModel).where(WorkspaceModel.id.in_(org_ids)))).all()
    return list(rows)


@api_router.post("/orgs", response_model=WorkspaceOut, status_code=201)
async def create_organization(
    body: OrganizationCreate,
    tenant: TenantContext = Depends(get_authenticated_identity),
    db: AsyncSession = Depends(get_db),
):
    org_id = f"org-{uuid.uuid4().hex[:12]}"
    ws = WorkspaceModel(
        id=org_id,
        name=body.name,
        mode=body.mode.value,
        role="Owner",
        owner_user_id=tenant.user_id,
    )
    db.add(ws)
    db.add(
        MembershipModel(
            id=f"mem-{uuid.uuid4().hex[:12]}",
            org_id=org_id,
            user_id=tenant.user_id,
            email=tenant.email,
            role="owner",
        )
    )
    await record_audit_log(db, org_id, tenant.user_id, "org.created", "organization", org_id)
    await db.commit()
    await db.refresh(ws)
    return ws


@api_router.get("/orgs/{org_id}/members", response_model=list[MembershipOut])
async def list_org_members(
    org_id: str,
    tenant: TenantContext = Depends(require_role("viewer")),
    db: AsyncSession = Depends(get_db),
):
    if org_id != tenant.org_id:
        raise HTTPException(status_code=403, detail={"code": "FORBIDDEN", "message": "Cross-org access denied"})
    rows = (await db.scalars(select(MembershipModel).where(MembershipModel.org_id == org_id))).all()
    return list(rows)


@api_router.post("/orgs/{org_id}/invitations", status_code=201)
async def invite_member(
    org_id: str,
    body: InvitationCreate,
    tenant: TenantContext = Depends(require_role("admin")),
    db: AsyncSession = Depends(get_db),
):
    if org_id != tenant.org_id:
        raise HTTPException(status_code=403, detail={"code": "FORBIDDEN", "message": "Cross-org access denied"})
    inv = InvitationModel(
        id=f"inv-{uuid.uuid4().hex[:12]}",
        org_id=org_id,
        email=body.email.strip().lower(),
        role=body.role,
        invited_by=tenant.user_id,
    )
    db.add(inv)
    await record_audit_log(db, org_id, tenant.user_id, "org.member_invited", "invitation", inv.id)
    await db.commit()
    return {"id": inv.id, "email": inv.email, "role": inv.role, "status": inv.status}


@api_router.patch("/workspaces/{workspace_id}/mode", response_model=WorkspaceOut)
async def patch_workspace_mode(
    workspace_id: str,
    body: WorkspaceModePatch,
    tenant: TenantContext = Depends(require_role("admin")),
    db: AsyncSession = Depends(get_db),
):
    ws = await db.get(WorkspaceModel, workspace_id)
    if not ws:
        raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "Workspace not found"})
    if tenant.user_id != "dev-local-user" and ws.id != tenant.org_id:
        raise HTTPException(status_code=403, detail={"code": "FORBIDDEN", "message": "Cross-org access denied"})
    ws.mode = body.mode.value
    await record_audit_log(db, tenant.org_id, tenant.user_id, "workspace.mode_updated", "workspace", ws.id)
    await db.commit()
    await db.refresh(ws)
    return ws


# ---------------------------------------------------------------------------
# Overview KPIs (SQL Aggregation)
# ---------------------------------------------------------------------------

@api_router.get("/overview/kpis", response_model=KPIOverviewOut)
async def get_overview_kpis(
    tenant: TenantContext = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    org_id = tenant.org_id
    total_leads = await db.scalar(select(func.count(ProspectModel.id)).where(ProspectModel.org_id == org_id)) or 0
    qualified_leads = (
        await db.scalar(
            select(func.count(ProspectModel.id)).where(
                ProspectModel.org_id == org_id,
                ProspectModel.icp_score >= 75,
            )
        )
        or 0
    )
    cached_count = (
        await db.scalar(
            select(func.count(ProspectModel.id)).where(
                ProspectModel.org_id == org_id,
                ProspectModel.cached_enrichment.is_(True),
            )
        )
        or 0
    )
    active_campaigns = (
        await db.scalar(
            select(func.count(CampaignModel.id)).where(
                CampaignModel.org_id == org_id,
                CampaignModel.status == "active",
            )
        )
        or 0
    )
    positive_replies = (
        await db.scalar(
            select(func.count(InboxThreadModel.id)).where(
                InboxThreadModel.org_id == org_id,
                InboxThreadModel.sentiment == "positive",
            )
        )
        or 0
    )
    active_automations = (
        await db.scalar(
            select(func.count(AutomationWorkflowModel.id)).where(
                AutomationWorkflowModel.org_id == org_id,
                AutomationWorkflowModel.enabled.is_(True),
            )
        )
        or 0
    )
    total_sent = (
        await db.scalar(
            select(func.coalesce(func.sum(CampaignModel.sent_count), 0)).where(CampaignModel.org_id == org_id)
        )
        or 0
    )
    conv = round((positive_replies / max(total_sent, 1)) * 100.0, 2)
    return KPIOverviewOut(
        total_leads=total_leads,
        qualified_leads=qualified_leads,
        active_campaigns=active_campaigns,
        positive_replies=positive_replies,
        conversion_rate=conv,
        active_automations=active_automations,
        enrichment_savings_usd=round(cached_count * 0.04, 2),
    )


# ---------------------------------------------------------------------------
# Discovery & Prospects
# ---------------------------------------------------------------------------

@api_router.get("/discovery/jobs", response_model=list[DiscoveryJobOut])
async def list_discovery_jobs(
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    tenant: TenantContext = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    rows = (
        await db.scalars(
            select(DiscoveryJobModel)
            .where(DiscoveryJobModel.org_id == tenant.org_id)
            .order_by(DiscoveryJobModel.created_at.desc())
            .offset(offset)
            .limit(limit)
        )
    ).all()
    return list(rows)


@api_router.post(
    "/discovery/jobs",
    response_model=DiscoveryJobOut,
    dependencies=[Depends(rate_limit(max_requests=20, window_seconds=60))],
)
async def create_discovery_job(
    body: DiscoveryRequest,
    background_tasks: BackgroundTasks,
    idempotency_key: str | None = Header(default=None, alias="Idempotency-Key"),
    tenant: TenantContext = Depends(require_role("member")),
    db: AsyncSession = Depends(get_db),
):
    cached = idempotency_store.get(tenant.org_id, "/discovery/jobs", idempotency_key)
    if cached:
        return cached

    job = DiscoveryJobModel(
        id=f"job-{uuid.uuid4().hex[:10]}",
        org_id=tenant.org_id,
        query=body.query,
        target_type=body.target_type,
        engine=body.engine,
        status="queued",
        progress=10,
    )
    db.add(job)
    await record_audit_log(db, tenant.org_id, tenant.user_id, "discovery.created", "discovery_job", job.id)
    await db.commit()
    await db.refresh(job)

    await record_workflow_trigger(db, "Discovery Job", org_id=tenant.org_id)
    background_tasks.add_task(run_discovery_background, job.id, body.query, body.engine, tenant.org_id)
    idempotency_store.set(tenant.org_id, "/discovery/jobs", idempotency_key, job)
    return job


@api_router.get("/prospects", response_model=list[ProspectOut])
async def list_prospects(
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    tenant: TenantContext = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    rows = (
        await db.scalars(
            select(ProspectModel)
            .where(ProspectModel.org_id == tenant.org_id)
            .order_by(ProspectModel.updated_at.desc())
            .offset(offset)
            .limit(limit)
        )
    ).all()
    return list(rows)


@api_router.post("/prospects", response_model=ProspectOut)
async def create_prospect(
    body: ProspectCreate,
    tenant: TenantContext = Depends(require_role("member")),
    db: AsyncSession = Depends(get_db),
):
    res = await ai_gateway.qualify_lead(
        db=db,
        org_id=tenant.org_id,
        title=body.title,
        company_name=body.company_name,
        raw_signals=["Manual quick-capture entry"],
    )
    p = ProspectModel(
        id=f"p-{uuid.uuid4().hex[:10]}",
        org_id=tenant.org_id,
        full_name=body.full_name,
        title=body.title,
        company_name=body.company_name,
        company_domain=body.company_domain.lower().strip(),
        email=body.email,
        email_verified=False,
        verification_state="unverified",
        qualification_state="qualified" if res.icp_score >= 70 else "pending",
        icp_score=res.icp_score,
        ai_verdict=res.ai_verdict,
        verdict_reasons=[r.model_dump() for r in res.reasons],
        status="new",
        tags=body.tags,
    )
    db.add(p)
    await record_audit_log(db, tenant.org_id, tenant.user_id, "prospect.created", "prospect", p.id)
    await db.commit()
    await db.refresh(p)
    return p


@api_router.post(
    "/prospects/{prospect_id}/enrich",
    response_model=ProspectOut,
    dependencies=[Depends(rate_limit(max_requests=30, window_seconds=60))],
)
async def enrich_prospect(
    prospect_id: str,
    tenant: TenantContext = Depends(require_role("member")),
    db: AsyncSession = Depends(get_db),
):
    p = await db.scalar(
        select(ProspectModel).where(ProspectModel.id == prospect_id, ProspectModel.org_id == tenant.org_id)
    )
    if not p:
        raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "Prospect not found"})
    return await enrich_prospect_waterfall(db, p)


# ---------------------------------------------------------------------------
# CRM Deals & Tasks
# ---------------------------------------------------------------------------

@api_router.get("/crm/deals", response_model=list[DealOut])
async def list_deals(
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    tenant: TenantContext = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    rows = (
        await db.scalars(
            select(DealModel).where(DealModel.org_id == tenant.org_id).offset(offset).limit(limit)
        )
    ).all()
    return list(rows)


@api_router.post("/crm/deals", response_model=DealOut, status_code=201)
async def create_deal(
    body: DealCreate,
    tenant: TenantContext = Depends(require_role("member")),
    db: AsyncSession = Depends(get_db),
):
    deal = DealModel(
        id=f"deal-{uuid.uuid4().hex[:10]}",
        org_id=tenant.org_id,
        prospect_id=body.prospect_id,
        title=body.title,
        company_name=body.company_name,
        contact_name=body.contact_name,
        value_usd=body.value_usd,
        stage=body.stage.value,
        priority=body.priority,
        next_follow_up=body.next_follow_up,
        last_activity="Deal created",
    )
    db.add(deal)
    await record_audit_log(db, tenant.org_id, tenant.user_id, "deal.created", "deal", deal.id)
    await db.commit()
    await db.refresh(deal)
    return deal


@api_router.patch("/crm/deals/{deal_id}/stage", response_model=DealOut)
async def patch_deal_stage(
    deal_id: str,
    body: DealStagePatch,
    tenant: TenantContext = Depends(require_role("member")),
    db: AsyncSession = Depends(get_db),
):
    deal = await db.scalar(select(DealModel).where(DealModel.id == deal_id, DealModel.org_id == tenant.org_id))
    if not deal:
        raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "Deal not found"})
    deal.stage = body.stage.value
    deal.last_activity = f"Moved to {body.stage.value.upper()} just now"
    await record_audit_log(db, tenant.org_id, tenant.user_id, "deal.stage_moved", "deal", deal.id, {"stage": deal.stage})
    await db.commit()
    await db.refresh(deal)
    return deal


@api_router.get("/crm/tasks", response_model=list[TaskOut])
async def list_tasks(
    tenant: TenantContext = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    rows = (await db.scalars(select(TaskModel).where(TaskModel.org_id == tenant.org_id))).all()
    return list(rows)


@api_router.post("/crm/tasks", response_model=TaskOut, status_code=201)
async def create_task(
    body: TaskCreate,
    tenant: TenantContext = Depends(require_role("member")),
    db: AsyncSession = Depends(get_db),
):
    task = TaskModel(
        id=f"tsk-{uuid.uuid4().hex[:10]}",
        org_id=tenant.org_id,
        deal_id=body.deal_id,
        prospect_id=body.prospect_id,
        title=body.title,
        notes=body.notes,
        due_at=body.due_at,
    )
    db.add(task)
    await db.commit()
    await db.refresh(task)
    return task


@api_router.patch("/crm/tasks/{task_id}/complete", response_model=TaskOut)
async def complete_task(
    task_id: str,
    tenant: TenantContext = Depends(require_role("member")),
    db: AsyncSession = Depends(get_db),
):
    task = await db.scalar(select(TaskModel).where(TaskModel.id == task_id, TaskModel.org_id == tenant.org_id))
    if not task:
        raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "Task not found"})
    task.completed = not task.completed
    await db.commit()
    await db.refresh(task)
    return task


# ---------------------------------------------------------------------------
# Campaigns, Suppression & Inbox
# ---------------------------------------------------------------------------

@api_router.get("/campaigns", response_model=list[CampaignOut])
async def list_campaigns(
    tenant: TenantContext = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    rows = (await db.scalars(select(CampaignModel).where(CampaignModel.org_id == tenant.org_id))).all()
    return list(rows)


@api_router.post("/campaigns", response_model=CampaignOut, status_code=201)
async def create_campaign(
    body: CampaignCreate,
    tenant: TenantContext = Depends(require_role("member")),
    db: AsyncSession = Depends(get_db),
):
    cmp = CampaignModel(
        id=f"cmp-{uuid.uuid4().hex[:10]}",
        org_id=tenant.org_id,
        name=body.name,
        channel=body.channel,
        subject_preview=body.subject_preview,
        requires_approval=body.requires_approval,
        status="pending_approval" if body.requires_approval else "draft",
        pending_drafts=1 if body.requires_approval else 0,
    )
    db.add(cmp)
    await record_audit_log(db, tenant.org_id, tenant.user_id, "campaign.created", "campaign", cmp.id)
    await db.commit()
    await db.refresh(cmp)
    return cmp


@api_router.post("/campaigns/{campaign_id}/approve", response_model=CampaignOut)
async def approve_campaign(
    campaign_id: str,
    tenant: TenantContext = Depends(require_role("admin")),
    db: AsyncSession = Depends(get_db),
):
    cmp = await db.scalar(
        select(CampaignModel).where(CampaignModel.id == campaign_id, CampaignModel.org_id == tenant.org_id)
    )
    if not cmp:
        raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "Campaign not found"})
    draft_count = cmp.pending_drafts
    cmp.pending_drafts = 0
    cmp.status = "active"
    # Queue outbound message records for worker dispatch; sent_count only increments on provider_accepted
    for i in range(draft_count):
        db.add(
            OutboundMessageModel(
                id=f"out-{uuid.uuid4().hex[:10]}",
                org_id=tenant.org_id,
                campaign_id=cmp.id,
                recipient_email=f"queued-recipient-{i + 1}@pending.local",
                subject=cmp.subject_preview,
                body="",
                status="queued",
                provider="pending-worker",
            )
        )
    await record_audit_log(
        db, tenant.org_id, tenant.user_id, "campaign.approved_queued", "campaign", cmp.id, {"queued": draft_count}
    )
    await db.commit()
    await db.refresh(cmp)
    return cmp


@api_router.get("/outbound-messages")
async def list_outbound_messages(
    tenant: TenantContext = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    rows = (
        await db.scalars(
            select(OutboundMessageModel)
            .where(OutboundMessageModel.org_id == tenant.org_id)
            .order_by(OutboundMessageModel.created_at.desc())
        )
    ).all()
    return [
        {
            "id": r.id,
            "campaign_id": r.campaign_id,
            "thread_id": r.thread_id,
            "approval_id": r.approval_id,
            "recipient_email": r.recipient_email,
            "status": r.status,
            "provider": r.provider,
            "provider_message_id": r.provider_message_id,
            "error": r.error,
        }
        for r in rows
    ]


@api_router.get("/inbox/threads", response_model=list[InboxThreadOut])
async def list_inbox_threads(
    tenant: TenantContext = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    rows = (
        await db.scalars(
            select(InboxThreadModel)
            .where(InboxThreadModel.org_id == tenant.org_id)
            .options(selectinload(InboxThreadModel.messages))
            .order_by(InboxThreadModel.updated_at.desc())
        )
    ).all()
    return list(rows)


@api_router.post("/inbox/threads/{thread_id}/reply", response_model=InboxThreadOut)
async def reply_to_thread(
    thread_id: str,
    body: ThreadReplyCreate,
    tenant: TenantContext = Depends(require_role("member")),
    db: AsyncSession = Depends(get_db),
):
    thread = await db.scalar(
        select(InboxThreadModel)
        .where(InboxThreadModel.id == thread_id, InboxThreadModel.org_id == tenant.org_id)
        .options(selectinload(InboxThreadModel.messages))
    )
    if not thread:
        raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "Thread not found"})

    await assert_not_suppressed(db, tenant.org_id, thread.contact_email)

    if body.require_approval:
        await create_approval_request(
            db,
            org_id=tenant.org_id,
            action_type="inbox_reply",
            payload={"thread_id": thread_id, "to": thread.contact_email, "body": body.body},
        )
    else:
        await record_outbound_send(db, tenant.org_id, tenant.user_id, thread.contact_email, thread_id)

    db.add(
        InboxMessageModel(
            id=f"msg-{uuid.uuid4().hex[:10]}",
            thread_id=thread_id,
            sender="me",
            body=body.body,
            timestamp="Just now",
        )
    )
    thread.last_message_preview = body.body[:120]
    thread.unread = False
    await record_workflow_trigger(db, "Positive Reply", org_id=tenant.org_id)
    await db.commit()

    refreshed = await db.scalar(
        select(InboxThreadModel)
        .where(InboxThreadModel.id == thread_id)
        .options(selectinload(InboxThreadModel.messages))
    )
    return refreshed


@api_router.get("/suppression")
async def list_suppression(
    tenant: TenantContext = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    rows = (await db.scalars(select(SuppressionEntryModel).where(SuppressionEntryModel.org_id == tenant.org_id))).all()
    return [{"id": r.id, "email": r.email, "reason": r.reason, "created_at": r.created_at} for r in rows]


@api_router.post("/suppression", status_code=201)
async def create_suppression(
    body: SuppressionCreate,
    tenant: TenantContext = Depends(require_role("member")),
    db: AsyncSession = Depends(get_db),
):
    entry = await add_suppression(db, tenant.org_id, tenant.user_id, body.email, body.reason)
    return {"id": entry.id, "email": entry.email, "reason": entry.reason}


@api_router.post("/webhooks/email")
async def email_webhook(
    request: Request,
    x_infy_signature: str | None = Header(default=None, alias="X-Infy-Signature"),
    x_infy_timestamp: str | None = Header(default=None, alias="X-Infy-Timestamp"),
    db: AsyncSession = Depends(get_db),
):
    if not settings.email_webhook_enabled:
        raise HTTPException(status_code=404, detail={"code": "WEBHOOK_DISABLED", "message": "Email webhook disabled"})
    raw = await request.body()
    data = await request.json() if raw else {}
    org_id = data.get("org_id")
    if not org_id or not isinstance(org_id, str):
        raise HTTPException(status_code=400, detail={"code": "MISSING_ORG_ID", "message": "Webhook org_id is required."})

    # Verify HMAC + timestamp + distributed replay BEFORE trusting or mutating any tenant state
    await verify_webhook_request_async(
        raw,
        signature_header=x_infy_signature,
        timestamp_header=x_infy_timestamp,
        secret=settings.email_webhook_secret,
        max_skew_seconds=settings.email_webhook_max_skew_seconds,
        scope=org_id,
    )

    ws = await db.get(WorkspaceModel, org_id)
    if not ws:
        raise HTTPException(status_code=404, detail={"code": "UNKNOWN_TENANT", "message": "Unknown organization"})

    event_type = data.get("event")
    email = data.get("email")
    await record_audit_log(
        db,
        org_id,
        "webhook",
        f"webhook.email.{event_type or 'unknown'}",
        "email_webhook",
        org_id,
    )
    if event_type in ("bounce", "unsubscribe", "complaint") and email:
        await add_suppression(db, org_id, "webhook", email, event_type)
    else:
        await db.commit()
    return {"received": True, "org_id": org_id}


# ---------------------------------------------------------------------------
# Approvals & Persistent Workflows
# ---------------------------------------------------------------------------

@api_router.get("/approvals", response_model=list[ApprovalRequestOut])
async def list_approvals(
    status: str | None = None,
    tenant: TenantContext = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    q = select(ApprovalRequestModel).where(ApprovalRequestModel.org_id == tenant.org_id)
    if status:
        q = q.where(ApprovalRequestModel.status == status)
    rows = (await db.scalars(q.order_by(ApprovalRequestModel.created_at.desc()))).all()
    return list(rows)


@api_router.post("/approvals/{approval_id}/decision", response_model=ApprovalRequestOut)
async def submit_approval_decision(
    approval_id: str,
    body: ApprovalDecisionIn,
    tenant: TenantContext = Depends(require_role("admin")),
    db: AsyncSession = Depends(get_db),
):
    return await decide_approval(db, tenant, approval_id, body.decision, body.expected_sha256)


@api_router.get("/automations", response_model=list[AutomationWorkflowOut])
async def list_automations(
    tenant: TenantContext = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    rows = (
        await db.scalars(select(AutomationWorkflowModel).where(AutomationWorkflowModel.org_id == tenant.org_id))
    ).all()
    return list(rows)


@api_router.post("/workflows", response_model=AutomationWorkflowOut, status_code=201)
async def create_workflow(
    body: WorkflowCreate,
    tenant: TenantContext = Depends(require_role("admin")),
    db: AsyncSession = Depends(get_db),
):
    wf = AutomationWorkflowModel(
        id=f"auto-{uuid.uuid4().hex[:10]}",
        org_id=tenant.org_id,
        name=body.name,
        enabled=True,
        trigger=body.trigger,
        conditions_summary=body.conditions_summary,
        actions_summary=body.actions_summary,
        definition=body.definition,
    )
    db.add(wf)
    await record_audit_log(db, tenant.org_id, tenant.user_id, "workflow.created", "workflow", wf.id)
    await db.commit()
    await db.refresh(wf)
    return wf


@api_router.post("/automations/{workflow_id}/toggle", response_model=AutomationWorkflowOut)
async def toggle_automation(
    workflow_id: str,
    tenant: TenantContext = Depends(require_role("admin")),
    db: AsyncSession = Depends(get_db),
):
    wf = await db.scalar(
        select(AutomationWorkflowModel).where(
            AutomationWorkflowModel.id == workflow_id,
            AutomationWorkflowModel.org_id == tenant.org_id,
        )
    )
    if not wf:
        raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "Workflow not found"})
    wf.enabled = not wf.enabled
    await db.commit()
    await db.refresh(wf)
    return wf


@api_router.post("/workflows/{workflow_id}/execute", response_model=WorkflowExecutionOut)
async def run_workflow_endpoint(
    workflow_id: str,
    payload: dict,
    idempotency_key: str | None = Header(default=None, alias="Idempotency-Key"),
    tenant: TenantContext = Depends(require_role("member")),
    db: AsyncSession = Depends(get_db),
):
    wf = await db.scalar(
        select(AutomationWorkflowModel).where(
            AutomationWorkflowModel.id == workflow_id,
            AutomationWorkflowModel.org_id == tenant.org_id,
        )
    )
    if not wf:
        raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "Workflow not found"})
    if not idempotency_key or not idempotency_key.strip():
        raise HTTPException(
            status_code=400,
            detail={"code": "MISSING_IDEMPOTENCY_KEY", "message": "Idempotency-Key header is required."},
        )
    return await execute_workflow(db, tenant.org_id, wf, payload, idempotency_key=idempotency_key.strip())


@api_router.get("/workflows/executions", response_model=list[WorkflowExecutionOut])
async def list_workflow_executions(
    tenant: TenantContext = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    rows = (
        await db.scalars(
            select(WorkflowExecutionModel)
            .where(WorkflowExecutionModel.org_id == tenant.org_id)
            .order_by(WorkflowExecutionModel.started_at.desc())
        )
    ).all()
    return list(rows)


@api_router.post("/workflows/executions/{execution_id}/cancel", response_model=WorkflowExecutionOut)
async def cancel_workflow_endpoint(
    execution_id: str,
    tenant: TenantContext = Depends(require_role("admin")),
    db: AsyncSession = Depends(get_db),
):
    res = await cancel_workflow_execution(db, tenant.org_id, tenant.user_id, execution_id)
    if not res:
        raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "Execution not found"})
    return res


# ---------------------------------------------------------------------------
# Integrations, Encrypted Credentials, Usage & Audit Logs
# ---------------------------------------------------------------------------

@api_router.get("/integrations", response_model=list[ProviderIntegrationOut])
async def list_integrations(
    tenant: TenantContext = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    rows = (
        await db.scalars(select(ProviderIntegrationModel).where(ProviderIntegrationModel.org_id == tenant.org_id))
    ).all()
    return list(rows)


@api_router.post("/integrations/{integration_id}/toggle", response_model=ProviderIntegrationOut)
async def toggle_integration(
    integration_id: str,
    tenant: TenantContext = Depends(require_role("admin")),
    db: AsyncSession = Depends(get_db),
):
    item = await db.scalar(
        select(ProviderIntegrationModel).where(
            ProviderIntegrationModel.id == integration_id,
            ProviderIntegrationModel.org_id == tenant.org_id,
        )
    )
    if not item:
        raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "Integration not found"})
    item.configured = not item.configured
    await db.commit()
    await db.refresh(item)
    return item


@api_router.get("/integrations/credentials", response_model=list[CredentialStatusOut])
async def list_credentials(
    tenant: TenantContext = Depends(require_role("viewer")),
    db: AsyncSession = Depends(get_db),
):
    rows = (await db.scalars(select(ApiCredentialModel).where(ApiCredentialModel.org_id == tenant.org_id))).all()
    return [
        CredentialStatusOut(
            provider_id=r.provider_id,
            configured=True,
            key_last4=r.key_last4,
            rotated_at=r.rotated_at,
        )
        for r in rows
    ]


@api_router.put("/integrations/{provider_id}/credential", response_model=CredentialStatusOut)
async def upsert_credential(
    provider_id: str,
    body: CredentialUpsert,
    tenant: TenantContext = Depends(require_role("admin")),
    db: AsyncSession = Depends(get_db),
):
    ciphertext = SecretVault.encrypt(body.api_key.strip())
    masked = SecretVault.mask(body.api_key)
    existing = await db.scalar(
        select(ApiCredentialModel).where(
            ApiCredentialModel.org_id == tenant.org_id,
            ApiCredentialModel.provider_id == provider_id,
        )
    )
    if existing:
        existing.ciphertext = ciphertext
        existing.key_last4 = masked
        existing.rotated_at = datetime.now(timezone.utc)
        cred = existing
    else:
        cred = ApiCredentialModel(
            id=f"crd-{uuid.uuid4().hex[:12]}",
            org_id=tenant.org_id,
            provider_id=provider_id,
            ciphertext=ciphertext,
            key_last4=masked,
            created_by=tenant.user_id,
        )
        db.add(cred)

    item = await db.scalar(
        select(ProviderIntegrationModel).where(
            ProviderIntegrationModel.id == provider_id,
            ProviderIntegrationModel.org_id == tenant.org_id,
        )
    )
    if item:
        item.configured = True
        item.api_key_masked = masked

    await record_audit_log(db, tenant.org_id, tenant.user_id, "credential.upserted", "integration", provider_id)
    await db.commit()
    await db.refresh(cred)
    return CredentialStatusOut(provider_id=provider_id, configured=True, key_last4=cred.key_last4, rotated_at=cred.rotated_at)


@api_router.post("/integrations/credentials/rotate")
async def rotate_org_credentials(
    tenant: TenantContext = Depends(require_role("owner")),
    db: AsyncSession = Depends(get_db),
):
    rows = (await db.scalars(select(ApiCredentialModel).where(ApiCredentialModel.org_id == tenant.org_id))).all()
    rotated = 0
    for cred in rows:
        cred.ciphertext = SecretVault.rotate_ciphertext(cred.ciphertext)
        cred.key_version = settings.vault_key_version
        cred.rotated_at = datetime.now(timezone.utc)
        rotated += 1
    await record_audit_log(db, tenant.org_id, tenant.user_id, "credential.rotated_all", "integration", tenant.org_id, {"count": rotated})
    await db.commit()
    return {"rotated_count": rotated, "key_version": settings.vault_key_version}


@api_router.delete("/integrations/{provider_id}/credential", status_code=204)
async def delete_credential(
    provider_id: str,
    tenant: TenantContext = Depends(require_role("admin")),
    db: AsyncSession = Depends(get_db),
):
    existing = await db.scalar(
        select(ApiCredentialModel).where(
            ApiCredentialModel.org_id == tenant.org_id,
            ApiCredentialModel.provider_id == provider_id,
        )
    )
    if existing:
        await db.delete(existing)
    item = await db.scalar(
        select(ProviderIntegrationModel).where(
            ProviderIntegrationModel.id == provider_id,
            ProviderIntegrationModel.org_id == tenant.org_id,
        )
    )
    if item:
        item.configured = False
        item.api_key_masked = None
    await record_audit_log(db, tenant.org_id, tenant.user_id, "credential.deleted", "integration", provider_id)
    await db.commit()
    return None


@api_router.get("/usage", response_model=UsageSummaryOut)
async def get_usage_summary(
    tenant: TenantContext = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    rows = (await db.scalars(select(UsageRecordModel).where(UsageRecordModel.org_id == tenant.org_id))).all()
    by_metric: dict[str, float] = {}
    total_cost = 0.0
    for r in rows:
        by_metric[r.metric] = by_metric.get(r.metric, 0.0) + r.quantity
        total_cost += r.cost_usd
    return UsageSummaryOut(org_id=tenant.org_id, total_cost_usd=round(total_cost, 4), by_metric=by_metric)


@api_router.get("/audit-logs", response_model=list[AuditLogOut])
async def list_audit_logs(
    limit: int = Query(default=50, ge=1, le=200),
    tenant: TenantContext = Depends(require_role("admin")),
    db: AsyncSession = Depends(get_db),
):
    rows = (
        await db.scalars(
            select(AuditLogModel)
            .where(AuditLogModel.org_id == tenant.org_id)
            .order_by(AuditLogModel.created_at.desc())
            .limit(limit)
        )
    ).all()
    return list(rows)
