# ARCHITECTURE_ANALYSIS.md — System Architecture Audit

**Audit Date:** 2026-12-03

---

## 1. Architectural Classification

`CONFIRMED`: INFYLeADS is currently a **collection of source archives with two partially connected custom applications**:
1. A **Vercel-hosted React 19 SPA** (`frontend/`) talking directly to **Supabase** (Auth, PostgREST, Realtime) and performing simulated enrichment/discovery/outreach mutations client-side.
2. A **local FastAPI + SQLite WAL service** (`backend/`) that exposes 19 REST endpoints, none of which are consumed by the frontend in production (`store.tsx:180` only checks `/api/v1/health` on `localhost`).

---

## 2. Actual Current Architecture

```mermaid
flowchart LR
  User["User Browser"] -->|"HTTPS"| Vercel["Vercel Static SPA (frontend/dist)"]
  Vercel -->|"Supabase Auth / REST / Realtime"| Supa["Supabase Postgres + RLS"]
  User -.->|"Local Dev Only (/api/v1/health)"| FastAPI["Local FastAPI (backend/app)"]
  FastAPI -->|"aiosqlite"| SQLite["backend/data/infylead.db (SQLite WAL)"]
  FastAPI -->|"httpx (domain check only)"| Web["Public Websites"]
  Zips["11 Unextracted .zip Repos"] -.->|"Not Integrated"| FastAPI
```

### Key Architectural Findings

| Issue ID | Severity | Status | File / Line | Finding |
| :--- | :--- | :--- | :--- | :--- |
| `ARCH-001` | **Critical** | `CONFIRMED` | `frontend/src/lib/store.tsx:108-188` | **Split-brain architecture:** Frontend writes directly to Supabase with zero backend validation, while FastAPI writes to a separate local SQLite DB. |
| `ARCH-002` | **Critical** | `CONFIRMED` | `backend/app/api/v1/router.py:44-286` | **Zero authentication/authorization on FastAPI:** All 19 API endpoints are publicly callable without JWT verification or `user_id` scoping. |
| `ARCH-003` | **High** | `CONFIRMED` | `backend/app/main.py:12-16` | **Auto-DDL + auto-seeding on startup:** `create_all` + `seed_initial_data` runs on every boot instead of versioned Alembic migrations. |
| `ARCH-004` | **High** | `CONFIRMED` | `backend/app/api/v1/router.py:135` | **In-process `BackgroundTasks`:** Discovery jobs run inside the API web process; restarts or serverless deploys drop running jobs. |
| `ARCH-005` | **Medium** | `CONFIRMED` | `backend/app/modules/` | **Incomplete modular monolith:** 4 of 8 domain modules (`crm`, `inbox`, `outreach`, `warehouse`) contain only empty `__init__.py` files. |

---

## 3. Recommended Target Architecture (Modular Monolith + Dedicated Workers)

A **modular monolith (FastAPI) + dedicated async worker queue (Redis/ARQ or Celery/PgQueuer) + canonical PostgreSQL (Supabase)** is strongly recommended over 13 independent microservices:
- **Why not microservices?** Running Ruby/Rails (Chatwoot), PHP/Symfony (Mautic), Go (Listmonk), NestJS (Twenty), and Node (Crawlee) requires 5+ databases/runtimes, multiplies memory/ops overhead, and fractures CRM identity.
- **Why Modular Monolith + Workers?** Single canonical Postgres DB, shared auth/RBAC middleware, clean Python module boundaries (`discovery`, `enrichment`, `intelligence`, `outreach`, `crm`, `inbox`, `automation`, `billing`), and isolated worker containers for CPU/RAM-heavy crawling (`Scrapy`/`Crawl4AI`/`Playwright`).

```mermaid
flowchart TB
  Client["React 19 SPA (Vercel)"] -->|"HTTPS + Supabase JWT"| Gateway["FastAPI Modular Monolith (API Gateway)"]
  Client -->|"Auth + Realtime Subscriptions"| SupaAuth["Supabase Auth & Realtime"]
  Gateway -->|"Verify JWT & RLS / SQLAlchemy"| PG["Canonical PostgreSQL (Supabase)"]
  Gateway -->|"Enqueue Jobs"| Queue["Redis / PG Job Queue"]
  Queue --> CrawlWorker["Isolated Crawl Worker (Scrapy / Crawl4AI / Playwright)"]
  Queue --> EnrichWorker["BYO-Key Enrichment & AI Worker"]
  Queue --> MailWorker["Outreach & Webhook Worker (SMTP / Resend / Listmonk)"]
  CrawlWorker -->|"Egress-Filtered HTTPS"| Web["External Web"]
  EnrichWorker -->|"Encrypted Tenant Keys"| Providers["20+ Enrichment & LLM Providers"]
  MailWorker -->|"Signed Webhooks"| Gateway
```
