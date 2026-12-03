# INFY_ARCHITECTURE.md — Master System Architecture Blueprint

**Version:** 1.0 (Engineering Blueprint)  
**Date:** 2026-12-03  
**Approved Paradigm:** Hybrid — Modular Monolith Core + Independently Deployable Specialized Workers  
**Product Model:** Multi-Tenant SaaS (Personal/Solo & B2B Scale Modes)  
**Data Strategy:** Single Canonical PostgreSQL Model (Supabase + Alembic)  
**Automation Guardrail:** Mandatory Cryptographic Payload-Bound Human Approval for External Actions  

---

## 1. Current-State vs. Target-State Architecture

### 1.1 Current-State Architecture (`CONFIRMED` from Audit)
Today, INFYLeADS operates as two disconnected applications plus 11 unextracted `.zip` archives (`chatwoot-develop.zip` through `twenty-main.zip`) and two absent components (`LeadX`, `Sellbird (Harvey)`):
- **Vercel React 19 SPA (`frontend/`):** Communicates directly with Supabase (`Auth`, `PostgREST`, `Realtime`) and simulates discovery (`setTimeout`), enrichment (`${first}@${domain}`), and outreach client-side (`frontend/src/lib/store.tsx`).
- **Local FastAPI + SQLite WAL (`backend/`):** Exposes 19 unauthenticated endpoints (`backend/app/api/v1/router.py`), 18 of which are unused by the frontend. Four modules (`crm`, `inbox`, `outreach`, `warehouse`) are empty stubs.

```mermaid
flowchart LR
  Browser["Browser (Vercel SPA)"] -->|"Supabase Auth/REST/Realtime"| Supa["Supabase Postgres (8 tables)"]
  Browser -.->|"Localhost /health only"| FastAPI["Local FastAPI (19 unauthenticated routes)"]
  FastAPI --> SQLite["SQLite WAL (9 drifting tables)"]
  Zips["11 Unextracted .zip Repos"] -.->|"Not Integrated"| FastAPI
```

### 1.2 Target-State Hybrid Architecture
The target architecture consolidates all business logic, authorization, and state transitions into a **FastAPI Modular Monolith** backed by **one canonical PostgreSQL database**, while offloading CPU/RAM/IO-intensive workloads to **independently scalable asynchronous worker pools** via a tenant-aware Redis/PG queue.

```mermaid
flowchart TB
  subgraph Edge["Edge & Presentation"]
    SPA["Unified React 19 SPA (Vercel)\n+ Visual Workflow Builder"]
    WebhooksIn["Signed Inbound Webhooks\n(Resend/SES, Stripe, IMAP)"]
  end

  subgraph Core["Core Application (FastAPI Modular Monolith)"]
    Gateway["API Gateway\nJWT Auth · RBAC · Rate Limit · Idempotency"]
    AuthMod["Org & Tenant Manager"]
    LeadMod["Lead Intelligence & CRM Core"]
    FlowMod["Workflow Orchestrator & State Machine"]
    ApprovalMod["Payload-Bound Approval Service"]
    AIGateway["Provider-Independent AI Gateway"]
    AnalyticsMod["Metering, Analytics & Billing"]
  end

  subgraph Data["Canonical Data & Messaging"]
    PG[("Canonical PostgreSQL\n(Supabase + Alembic + RLS)")]
    Redis[("Redis / Upstash\nTenant Queues · Rate Limits · Cache")]
    Vault["Encrypted Secret Vault\n(Fernet / KMS Envelope)"]
  end

  subgraph Workers["Independently Scalable Worker Pools"]
    W_Crawl["Crawl Workers\n(Scrapy — Static HTML)"]
    W_Browser["Browser Workers\n(Crawl4AI + Playwright — JS SPAs)"]
    W_Enrich["Enrichment & Verification Workers\n(20+ BYO-Key Adapters + MX/SMTP)"]
    W_AI["AI Research & Drafting Workers\n(LLM Gateway + Citation Verifier)"]
    W_Comm["Communication Workers\n(SMTP/Resend + Listmonk Bulk)"]
    W_Analytics["Analytics & Rollup Workers"]
  end

  SPA -->|"HTTPS + Bearer JWT"| Gateway
  SPA <-->|"Realtime Updates"| PG
  WebhooksIn -->|"HMAC-Verified"| Gateway
  Gateway --> AuthMod & LeadMod & FlowMod & ApprovalMod & AIGateway & AnalyticsMod
  Core --> PG & Redis & Vault
  FlowMod & LeadMod -->|"Enqueue Tenant-Scoped Jobs"| Redis
  Redis --> W_Crawl & W_Browser & W_Enrich & W_AI & W_Comm & W_Analytics
  W_Crawl & W_Browser & W_Enrich & W_AI & W_Comm & W_Analytics --> PG
  W_Enrich & W_AI & W_Comm --> Vault
```

---

## 2. Mapping of the 20 Architecture Objectives

| # | System Objective | Architectural Owner | Key Mechanism |
| :-: | :--- | :--- | :--- |
| 1 | **Unified Frontend** | `frontend/` (React 19 + Vite) | Single SPA with Personal/B2B modes, Tailwind v4, React Query, Realtime |
| 2 | **API Gateway** | `backend/app/api/v1/` (FastAPI) | Central `/api/v1` router, JWT verification, `slowapi` rate limiting, idempotency |
| 3 | **Auth & Authz** | Supabase Auth + FastAPI RBAC | RS256/ES256 JWT validation + `memberships(role)` + Postgres RLS |
| 4 | **Org & Tenant Management** | `modules/tenants/` | Multi-org switching, invites, role matrix (`owner`, `admin`, `member`, `viewer`) |
| 5 | **Canonical Data Layer** | PostgreSQL + Alembic | Single 23-table schema replacing SQLite/Supabase drift |
| 6 | **Lead Intelligence Engine** | `modules/intelligence/` | Evidence-grounded AI research, fit verdicts, deterministic + LLM scoring |
| 7 | **Discovery Orchestration** | `modules/discovery/` | Job state machine routing static URLs to Scrapy and SPAs to Crawl4AI/Playwright |
| 8 | **Normalization & Dedupe** | `modules/warehouse/` | Domain canonicalization, email normalization, `(org_id, email)` & `(org_id, domain)` unique keys |
| 9 | **Enrichment & Verification** | `modules/enrichment/` | Waterfall BYO-key adapters + cached lookup + separate MX/SMTP verification |
| 10 | **AI Gateway** | `modules/ai_gateway/` | Provider-agnostic router (Gemini/OpenAI/Anthropic/Ollama), Pydantic schemas, cost ledger |
| 11 | **CRM Integration** | `modules/crm/` | Native canonical Deals/Pipeline/Tasks + optional outbound Twenty CRM sync adapter |
| 12 | **Workflow Execution Engine** | `modules/workflow/` | Persistent DAG/state-machine executor with pause, resume, delay, cancel, retry |
| 13 | **Visual Workflow Builder** | `frontend/src/pages/AutomationsPage.tsx` | React node-graph editor compiling to versioned `condition_ast` & `action_graph` JSON |
| 14 | **Approval Service** | `modules/approvals/` | SHA-256 payload-bound approval tokens; any payload edit invalidates approval |
| 15 | **Comm & Marketing** | `modules/outreach/` | 1:1 sequences (SMTP/Resend/SES) + optional Listmonk bulk newsletter adapter |
| 16 | **Unified Conversations** | `modules/inbox/` | Native `conversations` + `messages` with inbound IMAP/webhook ingestion & AI drafts |
| 17 | **Analytics & Reporting** | `modules/analytics/` | SQL materialized rollups + async `W_Analytics` worker |
| 18 | **Usage Metering & Billing** | `modules/billing/` | `usage_records` ledger + Stripe Checkout/Webhooks + plan quota enforcement |
| 19 | **Integration Marketplace** | `modules/integrations/` | Standardized `ProviderAdapter` registry + encrypted `api_credentials` vault |
| 20 | **Observability & Infra** | OpenTelemetry + Structlog + Sentry | Trace IDs across API → Queue → Worker, Prometheus metrics, automated backups |
