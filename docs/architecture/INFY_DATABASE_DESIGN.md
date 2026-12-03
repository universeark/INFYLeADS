# INFY_DATABASE_DESIGN.md — Canonical Database Schema & ER Design

**Version:** 1.0  
**Date:** 2026-12-03  
**Engine:** PostgreSQL 15+ (Supabase Managed) with Alembic Migrations & Row-Level Security (RLS)

---

## 1. Entity-Relationship (ER) Diagram

```mermaid
erDiagram
  users ||--o{ memberships : "has"
  organizations ||--o{ memberships : "has"
  organizations ||--o{ subscriptions : "bills"
  organizations ||--o{ usage_records : "meters"
  organizations ||--o{ integrations : "configures"
  integrations ||--o{ api_credentials : "encrypts"
  organizations ||--o{ companies : "owns"
  companies ||--o{ contacts : "employs"
  contacts ||--o{ leads : "tracked_as"
  leads ||--o{ sources : "discovered_via"
  contacts ||--o{ enrichment_records : "enriched_by"
  contacts ||--o{ verification_records : "verified_by"
  organizations ||--o{ campaigns : "runs"
  campaigns ||--o{ messages : "contains"
  leads ||--o{ conversations : "has"
  conversations ||--o{ messages : "tracks"
  leads ||--o{ deals : "converts_to"
  leads ||--o{ tasks : "assigned"
  organizations ||--o{ workflows : "automates"
  workflows ||--o{ workflow_executions : "runs"
  workflow_executions ||--o{ approval_requests : "gates"
  organizations ||--o{ suppression_list : "blocks"
  organizations ||--o{ audit_logs : "records"
```

---

## 2. Canonical PostgreSQL Schema Proposal (DDL Blueprint)

> **Design Rules:**
> - Every tenant-owned table includes `org_id uuid not null references organizations(id) on delete cascade` and an index on `(org_id, ...)`.
> - Eliminates SQLite/Supabase drift: SQLite is retired for production; local dev uses Postgres (or Dockerless Supabase local / Neon free Postgres).
> - Fixes `DB-003` global PK collision by using `uuid` primary keys (`gen_random_uuid()`) everywhere.

```sql
-- 1. Identity & Tenancy
create table public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null default '',
  avatar_url text,
  created_at timestamptz not null default now()
);

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  mode text not null default 'b2b' check (mode in ('personal', 'b2b')),
  owner_id uuid not null references public.users(id),
  created_at timestamptz not null default now()
);

create table public.memberships (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'admin', 'member', 'viewer')),
  created_at timestamptz not null default now(),
  unique (org_id, user_id)
);

-- 2. Canonical Warehouse & Leads (Normalized + Deduplicated)
create table public.companies (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  domain text not null,
  name text not null,
  industry text,
  employee_range text,
  hq_location text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id, domain)
);

create table public.contacts (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  company_id uuid references public.companies(id) on delete set null,
  full_name text not null,
  email text,
  title text not null default '',
  linkedin_url text,
  consent_status text not null default 'unknown' check (consent_status in ('unknown', 'opted_in', 'opted_out')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id, email)
);

create table public.leads (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  contact_id uuid not null references public.contacts(id) on delete cascade,
  company_id uuid references public.companies(id) on delete set null,
  status text not null default 'new',
  icp_score integer not null default 0 check (icp_score between 0 and 100),
  ai_verdict text not null default '',
  verdict_evidence jsonb not null default '[]'::jsonb,
  verification_state text not null default 'unverified' check (verification_state in ('unverified', 'valid', 'catch_all', 'invalid')),
  qualification_state text not null default 'pending' check (qualification_state in ('pending', 'qualified', 'disqualified')),
  owner_user_id uuid references public.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id, contact_id)
);

-- 3. Discovery, Enrichment & Verification Provenance
create table public.discovery_jobs (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  created_by uuid not null references public.users(id),
  query text not null,
  target_type text not null,
  engine text not null,
  status text not null default 'queued',
  progress integer not null default 0,
  found_count integer not null default 0,
  qualified_count integer not null default 0,
  cost_usd numeric(10,4) not null default 0,
  error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.sources (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  lead_id uuid not null references public.leads(id) on delete cascade,
  discovery_job_id uuid references public.discovery_jobs(id) on delete set null,
  engine text not null,
  source_url text not null,
  content_hash text not null,
  captured_at timestamptz not null default now()
);

create table public.enrichment_records (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  contact_id uuid not null references public.contacts(id) on delete cascade,
  provider text not null,
  cache_key text not null,
  payload jsonb not null default '{}'::jsonb,
  cost_usd numeric(10,4) not null default 0,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table public.verification_records (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  contact_id uuid not null references public.contacts(id) on delete cascade,
  email text not null,
  status text not null check (status in ('valid', 'catch_all', 'invalid', 'unknown')),
  provider text not null,
  mx_valid boolean not null default false,
  smtp_checked boolean not null default false,
  cost_usd numeric(10,4) not null default 0,
  checked_at timestamptz not null default now()
);

-- 4. CRM, Campaigns, Conversations & Suppression
create table public.deals (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  lead_id uuid references public.leads(id) on delete set null,
  title text not null,
  value_usd numeric(12,2) not null default 0,
  stage text not null default 'discovered',
  priority text not null default 'medium',
  next_follow_up timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.campaigns (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  channel text not null default 'email',
  status text not null default 'draft',
  requires_approval boolean not null default true,
  created_by uuid references public.users(id),
  created_at timestamptz not null default now()
);

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  lead_id uuid not null references public.leads(id) on delete cascade,
  channel text not null default 'email',
  sentiment text not null default 'neutral',
  unread boolean not null default true,
  ai_draft_reply text not null default '',
  last_message_at timestamptz not null default now()
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  conversation_id uuid references public.conversations(id) on delete cascade,
  campaign_id uuid references public.campaigns(id) on delete set null,
  lead_id uuid not null references public.leads(id) on delete cascade,
  direction text not null check (direction in ('outbound', 'inbound')),
  status text not null default 'queued',
  subject text,
  body text not null,
  provider_msg_id text,
  sent_at timestamptz
);

create table public.activities (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  actor_id uuid references public.users(id),
  entity_type text not null,
  entity_id uuid not null,
  action text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  lead_id uuid references public.leads(id) on delete cascade,
  assignee_id uuid references public.users(id),
  title text not null,
  due_at timestamptz,
  completed_at timestamptz
);

create table public.suppression_list (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  email text not null,
  reason text not null check (reason in ('unsubscribe', 'bounce', 'complaint', 'manual')),
  created_at timestamptz not null default now(),
  unique (org_id, email)
);

-- 5. Persistent Workflow Engine & Payload-Bound Approvals
create table public.workflows (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  version integer not null default 1,
  trigger_event text not null,
  definition jsonb not null,
  enabled boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.workflow_executions (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  workflow_id uuid not null references public.workflows(id) on delete cascade,
  status text not null check (status in ('pending','running','waiting_delay','waiting_approval','completed','failed','cancelled')),
  current_node_id text,
  context jsonb not null default '{}'::jsonb,
  idempotency_key text not null,
  next_resume_at timestamptz,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  unique (org_id, idempotency_key)
);

create table public.approval_requests (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  execution_id uuid references public.workflow_executions(id) on delete cascade,
  action_type text not null,
  payload jsonb not null,
  payload_sha256 text not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'invalidated', 'expired')),
  reviewed_by uuid references public.users(id),
  reviewed_at timestamptz,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

-- 6. Integrations, Encrypted Credentials, Metering, Billing & Audit
create table public.integrations (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  provider text not null,
  category text not null,
  enabled boolean not null default false,
  config jsonb not null default '{}'::jsonb,
  unique (org_id, provider)
);

create table public.api_credentials (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  integration_id uuid not null references public.integrations(id) on delete cascade,
  ciphertext bytea not null,
  key_last4 text not null,
  kms_key_version text not null,
  created_by uuid not null references public.users(id),
  rotated_at timestamptz not null default now()
);

create table public.usage_records (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  metric text not null check (metric in ('crawl_page', 'browser_render', 'enrich_call', 'verify_call', 'ai_tokens', 'email_sent')),
  quantity numeric(12,4) not null,
  cost_usd numeric(10,6) not null default 0,
  recorded_at timestamptz not null default now()
);

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null unique references public.organizations(id) on delete cascade,
  stripe_customer_id text,
  stripe_subscription_id text,
  plan text not null default 'free' check (plan in ('free', 'pro', 'enterprise')),
  status text not null default 'active',
  current_period_end timestamptz
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  actor_id uuid references public.users(id),
  event text not null,
  entity_type text,
  entity_id uuid,
  ip_address inet,
  diff jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
```

---

## 3. Indexing, Pooling, Migrations & Retention

- **Mandatory Indexes:** Composite indexes `(org_id, updated_at desc)` on `leads`, `deals`, `discovery_jobs`, `conversations`; `(org_id, cache_key, expires_at)` on `enrichment_records`; `(status, next_resume_at)` on `workflow_executions`.
- **Connection Pooling:** FastAPI `asyncpg` uses `pool_size=10, max_overflow=20, pool_pre_ping=True` connected via Supabase Transaction Pooler (`:6543`) or direct pool (`:5432`) with `statement_cache_size=0` for PgBouncer compatibility.
- **Migrations:** All schema changes managed via **Alembic** (`alembic upgrade head`); `Base.metadata.create_all` removed from `main.py`.
- **Data Retention:** `enrichment_records` TTL = 90 days; `audit_logs` = 365 days; `discovery_jobs` raw HTML snapshots purged after 30 days.
