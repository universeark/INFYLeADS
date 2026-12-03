export type WorkspaceMode = 'personal' | 'b2b';

export type LeadStatus =
  | 'new'
  | 'enriched'
  | 'qualified'
  | 'contacted'
  | 'replied'
  | 'meeting_booked'
  | 'won'
  | 'disqualified';

export type DealStage =
  | 'discovered'
  | 'qualified'
  | 'talking'
  | 'proposal'
  | 'won'
  | 'lost';

export type ReplySentiment =
  | 'positive'
  | 'neutral'
  | 'objection'
  | 'out_of_office'
  | 'unsubscribe';

export interface Workspace {
  id: string;
  name: string;
  mode: WorkspaceMode;
  role: string;
}

export interface VerdictReason {
  signal: string;
  source_url?: string;
  confidence: number;
}

export interface Prospect {
  id: string;
  full_name: string;
  title: string;
  company_name: string;
  company_domain: string;
  email?: string;
  email_verified: boolean;
  email_provider?: string;
  cached_enrichment: boolean;
  enrichment_cost_usd: number;
  linkedin_url?: string;
  location?: string;
  industry?: string;
  icp_score: number;
  ai_verdict: string;
  verdict_reasons: VerdictReason[];
  status: LeadStatus;
  tags: string[];
  updated_at: string;
}

export interface DiscoveryJob {
  id: string;
  query: string;
  target_type: 'company' | 'person' | 'signal';
  engine: string;
  status: 'queued' | 'running' | 'completed' | 'failed';
  progress: number;
  found_count: number;
  qualified_count: number;
  created_at: string;
}

export interface Deal {
  id: string;
  title: string;
  company_name: string;
  contact_name: string;
  value_usd: number;
  stage: DealStage;
  priority: 'low' | 'medium' | 'high';
  next_follow_up?: string;
  last_activity: string;
}

export interface Campaign {
  id: string;
  name: string;
  status: 'draft' | 'pending_approval' | 'active' | 'paused' | 'completed';
  channel: 'email' | 'sequence' | 'newsletter';
  sent_count: number;
  open_rate: number;
  reply_rate: number;
  positive_replies: number;
  requires_approval: boolean;
  pending_drafts: number;
  subject_preview: string;
}

export interface InboxMessage {
  id: string;
  sender: 'them' | 'me' | 'ai_draft';
  body: string;
  timestamp: string;
}

export interface InboxThread {
  id: string;
  contact_name: string;
  company_name: string;
  contact_email: string;
  channel: 'email' | 'linkedin' | 'webchat';
  subject: string;
  last_message_preview: string;
  sentiment: ReplySentiment;
  unread: boolean;
  ai_draft_reply: string;
  updated_at: string;
  messages: InboxMessage[];
}

export interface AutomationWorkflow {
  id: string;
  name: string;
  enabled: boolean;
  trigger: string;
  conditions_summary: string;
  actions_summary: string;
  runs_total: number;
  success_rate: number;
  last_run_at: string;
}

export interface ProviderIntegration {
  id: string;
  name: string;
  category: 'enrichment' | 'ai' | 'scraping' | 'email' | 'crm';
  source_repo: string;
  configured: boolean;
  cost_per_call_usd?: number;
  description: string;
}


export interface ApprovalRequest {
  id: string;
  org_id: string;
  execution_id?: string | null;
  action_type: string;
  payload: Record<string, unknown>;
  payload_sha256: string;
  status: 'pending' | 'approved' | 'rejected' | 'invalidated' | 'expired';
  reviewed_by?: string | null;
  reviewed_at?: string | null;
  expires_at: string;
  created_at: string;
}

export interface TaskItem {
  id: string;
  org_id: string;
  deal_id?: string | null;
  prospect_id?: string | null;
  title: string;
  notes: string;
  due_at?: string | null;
  completed: boolean;
  created_at: string;
}

export interface WorkflowExecution {
  id: string;
  org_id: string;
  workflow_id: string;
  status: string;
  current_node_id?: string | null;
  context: Record<string, unknown>;
  error?: string | null;
  started_at: string;
  finished_at?: string | null;
}

export interface UsageSummary {
  org_id: string;
  total_cost_usd: number;
  by_metric: Record<string, number>;
}

export interface OrgMember {
  id: string;
  org_id: string;
  user_id: string;
  email: string;
  role: string;
  created_at: string;
}
