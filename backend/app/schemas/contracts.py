from datetime import datetime
from enum import Enum
from typing import Any, Optional
from pydantic import BaseModel, ConfigDict, Field


class WorkspaceMode(str, Enum):
    PERSONAL = "personal"
    B2B = "b2b"


class LeadStatus(str, Enum):
    NEW = "new"
    ENRICHED = "enriched"
    QUALIFIED = "qualified"
    CONTACTED = "contacted"
    REPLIED = "replied"
    MEETING_BOOKED = "meeting_booked"
    WON = "won"
    DISQUALIFIED = "disqualified"


class DealStage(str, Enum):
    DISCOVERED = "discovered"
    QUALIFIED = "qualified"
    TALKING = "talking"
    PROPOSAL = "proposal"
    WON = "won"
    LOST = "lost"


class ReplySentiment(str, Enum):
    POSITIVE = "positive"
    NEUTRAL = "neutral"
    OBJECTION = "objection"
    OOO = "out_of_office"
    UNSUBSCRIBE = "unsubscribe"


class WorkspaceOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    mode: WorkspaceMode
    role: str = "Owner"
    created_at: datetime


class WorkspaceModePatch(BaseModel):
    mode: WorkspaceMode


class KPIOverviewOut(BaseModel):
    total_leads: int
    qualified_leads: int
    active_campaigns: int
    positive_replies: int
    conversion_rate: float
    active_automations: int
    enrichment_savings_usd: float


class DiscoveryRequest(BaseModel):
    query: str = Field(..., min_length=2, max_length=500)
    target_type: str = Field(default="company", max_length=32)
    engine: str = Field(default="AI Web Extractor", max_length=100)


class DiscoveryJobOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    query: str
    target_type: str
    engine: str
    status: str
    progress: int
    found_count: int
    qualified_count: int
    created_at: datetime
    error: Optional[str] = None


class VerdictReason(BaseModel):
    signal: str
    source_url: Optional[str] = None
    confidence: float


class ProspectCreate(BaseModel):
    full_name: str = Field(..., min_length=1, max_length=200)
    title: str = Field(default="Contact", max_length=200)
    company_name: str = Field(..., min_length=1, max_length=200)
    company_domain: str = Field(default="example.com", max_length=200)
    email: Optional[str] = Field(default=None, max_length=255)
    tags: list[str] = Field(default_factory=list)


class ProspectOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    full_name: str
    title: str
    company_name: str
    company_domain: str
    email: Optional[str] = None
    email_verified: bool = False
    email_provider: Optional[str] = None
    cached_enrichment: bool = False
    enrichment_cost_usd: float = 0.0
    linkedin_url: Optional[str] = None
    location: Optional[str] = None
    industry: Optional[str] = None
    icp_score: int = 0
    ai_verdict: str
    verdict_reasons: list[VerdictReason] = []
    status: str = "new"
    tags: list[str] = []
    updated_at: datetime


class DealOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    company_name: str
    contact_name: str
    value_usd: float
    stage: DealStage
    priority: str = "medium"
    next_follow_up: Optional[str] = None
    last_activity: str


class DealStagePatch(BaseModel):
    stage: DealStage


class CampaignOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    status: str
    channel: str
    sent_count: int
    open_rate: float
    reply_rate: float
    positive_replies: int
    requires_approval: bool = True
    pending_drafts: int = 0
    subject_preview: str = ""


class InboxMessageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    sender: str
    body: str
    timestamp: str


class InboxThreadOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    contact_name: str
    company_name: str
    contact_email: str
    channel: str
    subject: str
    last_message_preview: str
    sentiment: ReplySentiment
    unread: bool = True
    ai_draft_reply: str = ""
    updated_at: datetime
    messages: list[InboxMessageOut] = []


class ThreadReplyCreate(BaseModel):
    body: str = Field(..., min_length=1, max_length=10000)
    require_approval: bool = True


class AutomationWorkflowOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    enabled: bool
    trigger: str
    conditions_summary: str
    actions_summary: str
    runs_total: int
    success_rate: float
    last_run_at: str


class ProviderIntegrationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    category: str
    source_repo: str
    configured: bool
    cost_per_call_usd: Optional[float] = None
    description: str


class HealthOut(BaseModel):
    status: str = "ok"
    docker_required: bool = False
    database_mode: str = "sqlite-wal"
    version: str = "0.2.0"
    modules_ready: dict[str, Any] = {}


class OrganizationCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    mode: WorkspaceMode = WorkspaceMode.B2B


class MembershipOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    org_id: str
    user_id: str
    email: str
    role: str
    created_at: datetime


class InvitationCreate(BaseModel):
    email: str = Field(..., min_length=3, max_length=255)
    role: str = Field(default="member", pattern="^(admin|member|viewer)$")


class DealCreate(BaseModel):
    title: str = Field(..., min_length=2, max_length=255)
    company_name: str = Field(..., min_length=1, max_length=200)
    contact_name: str = Field(..., min_length=1, max_length=200)
    value_usd: float = Field(default=0.0, ge=0.0)
    stage: DealStage = DealStage.DISCOVERED
    priority: str = Field(default="medium", pattern="^(low|medium|high)$")
    prospect_id: Optional[str] = None
    next_follow_up: Optional[str] = None


class TaskCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    notes: str = Field(default="", max_length=2000)
    deal_id: Optional[str] = None
    prospect_id: Optional[str] = None
    due_at: Optional[str] = None


class TaskOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    org_id: str
    deal_id: Optional[str] = None
    prospect_id: Optional[str] = None
    title: str
    notes: str
    due_at: Optional[str] = None
    completed: bool
    created_at: datetime


class CampaignCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=255)
    channel: str = Field(default="sequence", pattern="^(email|sequence|newsletter)$")
    subject_preview: str = Field(default="", max_length=300)
    requires_approval: bool = True


class CredentialUpsert(BaseModel):
    api_key: str = Field(..., min_length=6, max_length=512)


class CredentialStatusOut(BaseModel):
    provider_id: str
    configured: bool
    key_last4: Optional[str] = None
    rotated_at: Optional[datetime] = None


class ApprovalDecisionIn(BaseModel):
    decision: str = Field(..., pattern="^(approved|rejected)$")
    expected_sha256: str = Field(..., min_length=64, max_length=64)


class ApprovalRequestOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    org_id: str
    execution_id: Optional[str] = None
    action_type: str
    payload: dict[str, Any]
    payload_sha256: str
    status: str
    reviewed_by: Optional[str] = None
    reviewed_at: Optional[datetime] = None
    expires_at: datetime
    created_at: datetime


class WorkflowCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=255)
    trigger: str = Field(..., min_length=2, max_length=255)
    conditions_summary: str = Field(default="All qualified leads", max_length=500)
    actions_summary: str = Field(default="Prepare outreach approval", max_length=500)
    definition: dict[str, Any] = Field(default_factory=dict)


class WorkflowExecutionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    org_id: str
    workflow_id: str
    status: str
    current_node_id: Optional[str] = None
    context: dict[str, Any]
    error: Optional[str] = None
    started_at: datetime
    finished_at: Optional[datetime] = None


class SuppressionCreate(BaseModel):
    email: str = Field(..., min_length=3, max_length=255)
    reason: str = Field(default="manual", pattern="^(unsubscribe|bounce|complaint|manual)$")


class UsageSummaryOut(BaseModel):
    org_id: str
    total_cost_usd: float
    by_metric: dict[str, float]


class AuditLogOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    org_id: str
    actor_id: str
    event: str
    entity_type: str
    entity_id: str
    details: dict[str, Any]
    created_at: datetime
