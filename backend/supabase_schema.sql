-- INFYLeAD Canonical Multi-Tenant PostgreSQL / Supabase Schema (25 Tables)
-- Reconciled with backend/app/models/entities.py & INFY_DATABASE_DESIGN.md
-- NOTE: Do NOT apply directly to production without backup and review.

create extension if not exists pgcrypto;

create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.workspaces (
  id text primary key,
  name text not null,
  mode text not null default 'b2b' check (mode in ('personal', 'b2b')),
  role text not null default 'Owner',
  owner_user_id text,
  created_at timestamptz not null default now()
);

create table if not exists public.memberships (
  id text primary key,
  org_id text not null references public.workspaces(id) on delete cascade,
  user_id text not null,
  email text not null default '',
  role text not null default 'member' check (role in ('owner', 'admin', 'member', 'viewer')),
  created_at timestamptz not null default now(),
  unique (org_id, user_id)
);

create table if not exists public.invitations (
  id text primary key,
  org_id text not null references public.workspaces(id) on delete cascade,
  email text not null,
  role text not null default 'member',
  status text not null default 'pending',
  invited_by text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.companies (
  id text primary key,
  org_id text not null references public.workspaces(id) on delete cascade,
  domain text not null,
  name text not null,
  industry text,
  hq_location text,
  created_at timestamptz not null default now(),
  unique (org_id, domain)
);

create table if not exists public.prospects (
  id text primary key,
  org_id text not null references public.workspaces(id) on delete cascade,
  company_id text references public.companies(id) on delete set null,
  full_name text not null,
  title text not null default 'Decision Maker',
  company_name text not null,
  company_domain text not null,
  email text,
  email_verified boolean not null default false,
  verification_state text not null default 'unverified',
  qualification_state text not null default 'pending',
  email_provider text,
  cached_enrichment boolean not null default false,
  enrichment_cost_usd double precision not null default 0.0,
  linkedin_url text,
  location text,
  industry text,
  icp_score integer not null default 70,
  ai_verdict text not null default '',
  verdict_reasons jsonb not null default '[]'::jsonb,
  source_url text,
  consent_status text not null default 'unknown',
  status text not null default 'new',
  tags jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.discovery_jobs (
  id text primary key,
  org_id text not null references public.workspaces(id) on delete cascade,
  query text not null,
  target_type text not null default 'company',
  engine text not null default 'AI Web Extractor',
  status text not null default 'queued',
  progress integer not null default 0,
  found_count integer not null default 0,
  qualified_count integer not null default 0,
  error text,
  created_at timestamptz not null default now()
);

create table if not exists public.sources (
  id text primary key,
  org_id text not null references public.workspaces(id) on delete cascade,
  prospect_id text not null references public.prospects(id) on delete cascade,
  discovery_job_id text references public.discovery_jobs(id) on delete set null,
  engine text not null,
  source_url text not null,
  content_hash text not null,
  captured_at timestamptz not null default now()
);

create table if not exists public.enrichment_records (
  id text primary key,
  org_id text not null references public.workspaces(id) on delete cascade,
  prospect_id text not null references public.prospects(id) on delete cascade,
  provider text not null,
  cache_key text not null,
  payload jsonb not null default '{}'::jsonb,
  cost_usd double precision not null default 0.0,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table if not exists public.verification_records (
  id text primary key,
  org_id text not null references public.workspaces(id) on delete cascade,
  prospect_id text not null references public.prospects(id) on delete cascade,
  email text not null,
  status text not null,
  provider text not null,
  mx_valid boolean not null default false,
  cost_usd double precision not null default 0.0,
  checked_at timestamptz not null default now()
);

create table if not exists public.deals (
  id text primary key,
  org_id text not null references public.workspaces(id) on delete cascade,
  prospect_id text references public.prospects(id) on delete set null,
  title text not null,
  company_name text not null,
  contact_name text not null,
  value_usd double precision not null default 0.0,
  stage text not null default 'discovered',
  priority text not null default 'medium',
  next_follow_up text,
  last_activity text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists public.tasks (
  id text primary key,
  org_id text not null references public.workspaces(id) on delete cascade,
  deal_id text references public.deals(id) on delete cascade,
  prospect_id text references public.prospects(id) on delete cascade,
  title text not null,
  notes text not null default '',
  due_at text,
  completed boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.campaigns (
  id text primary key,
  org_id text not null references public.workspaces(id) on delete cascade,
  name text not null,
  status text not null default 'draft',
  channel text not null default 'sequence',
  sent_count integer not null default 0,
  open_rate double precision not null default 0.0,
  reply_rate double precision not null default 0.0,
  positive_replies integer not null default 0,
  requires_approval boolean not null default true,
  pending_drafts integer not null default 0,
  subject_preview text not null default ''
);

create table if not exists public.inbox_threads (
  id text primary key,
  org_id text not null references public.workspaces(id) on delete cascade,
  contact_name text not null,
  company_name text not null,
  contact_email text not null,
  channel text not null default 'email',
  subject text not null,
  last_message_preview text not null default '',
  sentiment text not null default 'positive',
  unread boolean not null default true,
  ai_draft_reply text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists public.inbox_messages (
  id text primary key,
  thread_id text not null references public.inbox_threads(id) on delete cascade,
  sender text not null,
  body text not null,
  timestamp text not null default 'Just now'
);

create table if not exists public.suppression_list (
  id text primary key,
  org_id text not null references public.workspaces(id) on delete cascade,
  email text not null,
  reason text not null,
  created_at timestamptz not null default now(),
  unique (org_id, email)
);

create table if not exists public.automations (
  id text primary key,
  org_id text not null references public.workspaces(id) on delete cascade,
  name text not null,
  enabled boolean not null default true,
  trigger text not null,
  conditions_summary text not null,
  actions_summary text not null,
  definition jsonb not null default '{}'::jsonb,
  runs_total integer not null default 0,
  success_rate double precision not null default 100.0,
  last_run_at text not null default 'Never'
);

create table if not exists public.workflow_executions (
  id text primary key,
  org_id text not null references public.workspaces(id) on delete cascade,
  workflow_id text not null references public.automations(id) on delete cascade,
  status text not null default 'pending',
  current_node_id text,
  context jsonb not null default '{}'::jsonb,
  idempotency_key text not null,
  error text,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  unique (org_id, idempotency_key)
);

create table if not exists public.approval_requests (
  id text primary key,
  org_id text not null references public.workspaces(id) on delete cascade,
  execution_id text references public.workflow_executions(id) on delete cascade,
  action_type text not null,
  payload jsonb not null,
  payload_sha256 text not null,
  status text not null default 'pending',
  reviewed_by text,
  reviewed_at timestamptz,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table if not exists public.integrations (
  id text primary key,
  org_id text not null references public.workspaces(id) on delete cascade,
  name text not null,
  category text not null,
  source_repo text not null,
  configured boolean not null default false,
  api_key_masked text,
  cost_per_call_usd double precision,
  description text not null default ''
);

create table if not exists public.api_credentials (
  id text primary key,
  org_id text not null references public.workspaces(id) on delete cascade,
  provider_id text not null,
  ciphertext bytea not null,
  key_last4 text not null,
  key_version text not null default 'k1',
  created_by text not null,
  rotated_at timestamptz not null default now(),
  unique (org_id, provider_id)
);

create table if not exists public.usage_records (
  id text primary key,
  org_id text not null references public.workspaces(id) on delete cascade,
  metric text not null,
  quantity double precision not null default 1.0,
  cost_usd double precision not null default 0.0,
  recorded_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id text primary key,
  org_id text not null references public.workspaces(id) on delete cascade,
  actor_id text not null,
  event text not null,
  entity_type text not null default '',
  entity_id text not null default '',
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.activities (
  id text primary key,
  org_id text not null references public.workspaces(id) on delete cascade,
  actor_id text not null,
  entity_type text not null,
  entity_id text not null,
  action text not null,
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.subscriptions (
  id text primary key,
  org_id text not null unique references public.workspaces(id) on delete cascade,
  stripe_customer_id text,
  stripe_subscription_id text,
  plan text not null default 'free',
  status text not null default 'active',
  current_period_end timestamptz
);

-- Indexes
create index if not exists idx_memberships_user on public.memberships(user_id);
create index if not exists idx_prospects_org_updated on public.prospects(org_id, updated_at desc);
create index if not exists idx_deals_org_stage on public.deals(org_id, stage);
create index if not exists idx_jobs_org_created on public.discovery_jobs(org_id, created_at desc);
create index if not exists idx_approvals_org_status on public.approval_requests(org_id, status);
create index if not exists idx_audit_org_created on public.audit_logs(org_id, created_at desc);

-- Organization-Scoped Row-Level Security
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'memberships','invitations','companies','prospects','discovery_jobs','sources',
    'enrichment_records','verification_records','deals','tasks','campaigns',
    'inbox_threads','suppression_list','automations','workflow_executions',
    'approval_requests','integrations','api_credentials','usage_records',
    'audit_logs','activities','subscriptions'
  ]
  loop
    execute format('alter table public.%I enable row level security', tbl);
    execute format('drop policy if exists "org_member_%I" on public.%I', tbl, tbl);
    execute format(
      'create policy "org_member_%I" on public.%I for all to authenticated using (exists (select 1 from public.memberships m where m.org_id = %I.org_id and m.user_id = auth.uid()::text)) with check (exists (select 1 from public.memberships m where m.org_id = %I.org_id and m.user_id = auth.uid()::text))',
      tbl, tbl, tbl, tbl
    );
  end loop;
end $$;
