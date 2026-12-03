# INFYLeADS — Complete Independent Post-Implementation Verification Audit

**Generated:** 2026-12-03

## Included Reports
1. Independent Audit & Verdict
2. Repository Integration Verification
3. API & Database Audit
4. Security Deep Audit
5. Frontend Functionality Audit
6. Test Coverage Audit
7. Production Readiness Audit
8. Critical Fix Backlog

---

# INFY_INDEPENDENT_AUDIT.md â€” Independent Post-Implementation Verification Audit

**Audit Date:** 2026-12-03  
**Mode:** Strictly Read-Only Independent Verification (zero trust of prior reports)

---

## 1. Final Verdict: **DEVELOPMENT READY** *(Not Staging or Production Ready)*

**Evidence Basis:**
- **Local Development Ready:** Backend `pytest` passes `8/8` tests in `1.81s` against an isolated SQLite DB; `frontend/` compiles cleanly (`tsc -b && vite build`); core security primitives (JWT/RBAC, SSRF guard, SHA-256 approvals, suppression) work in unit/API tests.
- **Not Staging/Production Ready:**
  1. **39 of 41 FastAPI endpoints are disconnected from the frontend** (`frontend/src/lib/store.tsx` still runs simulated `setTimeout` discovery and direct Supabase writes).
  2. **Severe DB schema mismatch:** `backend/app/models/entities.py` defines **20 tables**, `backend/supabase_schema.sql` still defines only **8 legacy tables** (`user_id` instead of `org_id`), and **zero Alembic migrations** exist.
  3. **Live AI & Enrichment gaps:** `AIGateway._try_gemini` and `_try_openai` (`ai_gateway/service.py:92-128`) unconditionally `return None`; all 11 open-source `.zip` repos remain unextracted and unintegrated.
  4. **Critical Prod Config Risks:** `REQUIRE_AUTH` defaults to `False` (`config.py:13`), `SecretVault` uses a custom SHA-256 CTR construction with ephemeral dev keys (`config.py:31-39`), and `/webhooks/email` skips signature verification if `EMAIL_WEBHOOK_SECRET` is unset (`router.py:553`).

---

## 2. Independent Claim-by-Claim Verification

| Claimed Feature | Classification | Independent Evidence |
| :--- | :---: | :--- |
| Auth, Multi-Tenancy & RBAC (`security.py`) | **VERIFIED** (Local/Test) | `401`/`403` verified in `test_auth_tenant_isolation_and_rbac`; **fail-open risk** if `REQUIRE_AUTH=false` in prod. |
| Encrypted BYO Key Vault (`SecretVault`) | **PARTIALLY VERIFIED** | Round-trip & masking pass tests, but uses custom SHA-256 CTR instead of `cryptography` AES-GCM/Fernet and ephemeral key breaks restarts if `VAULT_MASTER_KEY` unset. |
| SSRF-Hardened Discovery (`discovery/service.py`) | **PARTIALLY VERIFIED** | `is_safe_public_url` & redirect hop checks verified; natural-language queries return `0` results (no search provider); no `Scrapy`/`Crawl4AI` worker wired. |
| Enrichment & Verification (`enrichment/service.py`) | **PARTIALLY VERIFIED** | Separated `VerificationRecordModel` exists; real `.example` stub passes test; only Hunter REST call implemented (untested against live API). |
| AI Gateway (`ai_gateway/service.py`) | **PARTIALLY VERIFIED** | Sanitizer & `source_url` citation guard verified; **`_try_gemini` and `_try_openai` always `return None`**, so live LLMs never execute. |
| Payload-Bound Approvals (`approvals/service.py`) | **VERIFIED** (Backend) | SHA-256 binding & `409` tamper invalidation verified in `pytest`; **no Frontend UI** exists for `/approvals`. |
| Persistent Workflow Engine (`workflow/service.py`) | **PARTIALLY VERIFIED** | Executes trigger â†’ condition â†’ approval gate in DB; lacks delay scheduler/worker, retry queue, pause/resume, and Visual Builder UI. |
| Outreach & Suppression (`outreach/service.py`) | **PARTIALLY VERIFIED** | `suppression_list` blocks replies; **no real email transport (SMTP/Resend)** sends emails; webhook auth bypassed if secret unset. |
| Frontend â†” FastAPI Integration (`store.tsx`) | **NOT IMPLEMENTED** (Except 2 routes) | Only `/health` and `PUT /integrations/{id}/credential` call FastAPI; all other UI pages bypass FastAPI. |
| Production Infrastructure (Alembic, Docker, CI) | **NOT IMPLEMENTED** | `backend/alembic`, `backend/Dockerfile`, and `.github/` workflows all return `False` on disk. |

---

## 3. Top 10 Highest-Priority Actions (Dependency Order)

1. **Create `alembic/` migrations & unify `supabase_schema.sql`** to match all canonical `org_id` tables (`entities.py` + `users`, `enrichment_records`, `subscriptions`).
2. **Fail-closed production security defaults:** Set `require_auth = True` when `app_env != "development"`, require `VAULT_MASTER_KEY` and `EMAIL_WEBHOOK_SECRET` at startup in non-dev envs.
3. **Replace custom `SecretVault` cryptography** with `cryptography.hazmat.primitives.ciphers.aead.AESGCM` (or `Fernet`) with explicit key-rotation support.
4. **Implement real JSON parsing in `AIGateway._try_gemini` / `_try_openai`** (removing the unconditional `return None` stubs) and add `respx` mocked LLM tests.
5. **Wire `frontend/src/lib/store.tsx` to FastAPI `/api/v1/*`** (removing `setTimeout` simulated discovery and direct Supabase writes).
6. **Build Frontend UI for Approvals (`/approvals`), CRM Deal/Task creation, Campaign creation, and Org Members/Invites.**
7. **Implement real `CommAdapter` (`Resend` / `SMTP`) + Redis Streams worker queue** so approved outreach actually sends and workflow delays resume reliably.
8. **Integrate `Scrapy` / `Crawl4AI` worker** into an isolated worker process for real multi-page extraction.
9. **Add CI/CD (`.github/workflows/`):** `pytest`, `tsc -b`, `npm run build`, `pip-audit`, `npm audit`, and Playwright E2E suite.
10. **Add `Dockerfile` + staging deployment + health/error monitoring (Sentry/OpenTelemetry exporter)** before staging/production launch.

---

# INFY_REPOSITORY_INTEGRATION_VERIFICATION.md â€” Independent 13-Repo Verification Matrix

**Audit Date:** 2026-12-03

| # | Repository | Source Present? | Integrated? | Adapter Implemented? | Working Exec Path? | Central DB Comm? | Auth/Perms Enforced? | Errors/Retries? | Tests Present? | Deployed / Local? | Duplicates Another System? |
| :-: | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| 1 | `chatwoot-develop` | `.zip` only (110 MB) | **No** | No | No | No | No | No | No | Neither | Duplicates native `InboxThread` |
| 2 | `crawl4ai-main` | `.zip` only (9.6 MB) | **No** | Protocol only (`adapters/base.py`) | No | No | N/A | No | No | Neither | Overlaps `Scrapy`/`Crawlee`/`Playwright` |
| 3 | `crawlee-master` | `.zip` only (52 MB) | **No** | No | No | No | N/A | No | No | Neither | Duplicates `Crawl4AI` + `Scrapy` |
| 4 | `LeadX` | **Absent** | **No** | No | No | No | N/A | No | No | Neither | Unknown |
| 5 | `listmonk-master` | `.zip` only (2.6 MB) | **No** | Protocol only (`CommAdapter`) | No | No | No | No | No | Neither | Overlaps `Mautic`/native outreach |
| 6 | `mautic-7.x` | `.zip` only (48 MB) | **No** | No | No | No | No | No | No | Neither | Overlaps `Listmonk`/native workflows |
| 7 | `OpenGTM-main` | `.zip` only (42 MB) | **No** | No | No | No | No | No | No | Neither | Overlaps INFYLeADS UI |
| 8 | `OpenOutreach-main` | `.zip` only (5.6 MB) | **No** | No | No | No | N/A | No | No | Neither | Overlaps `AIGateway`/`intelligence` |
| 9 | `OpenProspector-main` | `.zip` only (2.0 MB) | **No** | Protocol only (`EnrichmentAdapter`) | No | No | N/A | No | No | Neither | Overlaps `enrichment/service.py` |
| 10 | `playwright-main` | `.zip` only (41 MB) | **No** | No | No | No | N/A | No | No | Neither | Used by `Crawl4AI`/`Crawlee` |
| 11 | `scrapy-master` | `.zip` only (1.9 MB) | **No** | Protocol only (`CrawlerAdapter`) | No | No | N/A | No | No | Neither | Overlaps `Crawl4AI`/`Crawlee` |
| 12 | `twenty-main` | `.zip` only (193 MB) | **No** | No | No | No | No | No | No | Neither | Duplicates native `deals`/`prospects` |
| 13 | `Sellbird (Harvey)` | **Absent** | **No** | No | No | No | N/A | No | No | Neither | Unknown |

**Conclusion (`CONFIRMED`):** Zero of the 13 repositories are currently integrated at runtime. Only `Protocol` stubs in `backend/app/adapters/base.py` and native Python `httpx` fallback logic exist.

---

# INFY_API_AND_DATABASE_AUDIT.md â€” Backend Routes & Database Schema Audit

**Audit Date:** 2026-12-03

---

## 1. Endpoint Count & Route Verification (`backend/app/api/v1/router.py`)
- **Exact Verified Route Count:** **41 routes** (`@api_router.*`) â€” previous report stated "35+ endpoints".
- **Auth & RBAC Enforcement:** 40 of 41 routes require `get_current_tenant` or `require_role(...)`; `GET /health` is public; `POST /webhooks/email` uses optional HMAC verification.
- **Findings:**
  - **`API-001` (High):** `POST /workflows/{workflow_id}/execute` (`router.py:625`) accepts untyped `payload: dict` and generates a random UUID if `Idempotency-Key` is omitted, weakening replay safety.
  - **`API-002` (Medium):** Only `/discovery/jobs`, `/prospects`, `/crm/deals`, and `/audit-logs` implement `limit`/`offset` pagination; `/workspaces`, `/crm/tasks`, `/campaigns`, `/inbox/threads`, `/suppression`, `/approvals`, `/automations`, `/workflows/executions`, and `/integrations` return unbounded lists.
  - **`API-003` (Medium):** No OpenAPI `responses` error schemas or dedicated API contract tests cover the 22 newly added endpoints.

---

## 2. Database Schema Audit (`entities.py` vs `supabase_schema.sql` vs Target 23-Table Design)

- **SQLAlchemy ORM (`backend/app/models/entities.py`):** **20 tables** implemented (`workspaces`, `memberships`, `invitations`, `companies`, `prospects`, `discovery_jobs`, `verification_records`, `deals`, `tasks`, `campaigns`, `inbox_threads`, `inbox_messages`, `suppression_list`, `automations`, `workflow_executions`, `approval_requests`, `integrations`, `api_credentials`, `usage_records`, `audit_logs`).
- **Missing vs. 23-Table Target Design (`INFY_DATABASE_DESIGN.md`):** `users`, `enrichment_records`, `subscriptions` (plus `sources` and `activities` if counted separately) are **not** in `entities.py`.
- **Supabase Schema (`backend/supabase_schema.sql`):** Still contains only **8 legacy tables** keyed by `user_id` (not `org_id`) and lacks `memberships`, `approval_requests`, `api_credentials`, `suppression_list`, etc.
- **Migrations (`alembic/`):** **Does not exist** (`Test-Path backend\alembic` = `False`). Schema relies on `Base.metadata.create_all` in `main.py:16`, which cannot alter existing columns in Postgres.

---

# INFY_SECURITY_DEEP_AUDIT.md â€” Independent Deep Security Audit

**Audit Date:** 2026-12-03

---

## 1. Critical & High Security Findings

| ID | Severity | File & Line | Evidence & Risk | Recommended Fix |
| :--- | :---: | :--- | :--- | :--- |
| `SEC-IND-01` | **Critical** | `backend/app/core/config.py:13`, `security.py:181` | **`require_auth` defaults to `False`.** If deployed without setting `REQUIRE_AUTH=true`, all unauthenticated requests fall back to `dev-local-user` (`owner` of `ws-b2b`). | Default `require_auth = True`; allow bypass *only* when `app_env == "test"` or explicit `ALLOW_INSECURE_DEV_AUTH=true`. |
| `SEC-IND-02` | **Critical** | `backend/app/api/v1/router.py:553-555` | **Unauthenticated webhook bypass:** `if settings.email_webhook_secret and not verify_hmac_signature(...)` skips verification completely when `EMAIL_WEBHOOK_SECRET` is empty, allowing any attacker to poison any org's `suppression_list`. | Require `EMAIL_WEBHOOK_SECRET` (fail closed `503` if unconfigured) and enforce timestamp replay protection. |
| `SEC-IND-03` | **High** | `backend/app/core/security.py:39-84`, `config.py:31-39` | **Custom `SecretVault` crypto + ephemeral key loss:** Rolls custom PBKDF2 + SHA-256 CTR + HMAC instead of standard `cryptography.hazmat` `AESGCM`/`Fernet`, AND `effective_vault_key()` generates a random per-process key when `VAULT_MASTER_KEY` is unset (making stored DB credentials undecryptable after restart). | Install `cryptography`, switch `SecretVault` to `AESGCM` / `MultiFernet` (supporting key rotation), and fail startup in non-dev if `VAULT_MASTER_KEY` is missing. |
| `SEC-IND-04` | **High** | `backend/app/modules/ai_gateway/service.py:92-128` | **Live LLM methods are no-op stubs:** `_try_gemini` and `_try_openai` send HTTP requests (or fail) and unconditionally `return None` without parsing JSON responses. | Implement strict JSON extraction + Pydantic validation in `_try_gemini` / `_try_openai` and test with `respx`. |
| `SEC-IND-05` | **Medium** | `backend/app/core/security.py:143` | **Unbounded `_TOKEN_CACHE` dict:** In-memory JWT cache has no `max_size` eviction, risking unbounded memory growth under high traffic. | Replace with `cachetools.TTLCache(maxsize=2048, ttl=60)` or Redis. |
| `SEC-IND-06` | **Medium** | `backend/app/modules/discovery/service.py:48-55` | **DNS Rebinding window (TOCTOU):** `is_safe_public_url` resolves DNS separately from `httpx.AsyncClient.get()`. | Pin the validated IP on the transport connection or use an egress proxy. |

---

## 2. Verified Controls
- `SecretVault` encrypt/decrypt/masking does not leak plaintext in `PUT /integrations/{id}/credential` responses.
- `is_safe_public_url` blocks `127.0.0.1`, `::1`, `169.254.169.254`, `localhost`, `ftp://`, and non-80/443 ports; `safe_http_get` disables `follow_redirects=True`.
- `verify_approval_for_execution` rejects tampered payloads with `409 APPROVAL_PAYLOAD_MISMATCH`.

---

# INFY_FRONTEND_FUNCTIONALITY_AUDIT.md â€” Frontend & User Journey Audit

**Audit Date:** 2026-12-03

---

## 1. Route & Journey Verification

| User Journey | Route / File | Actual Behavior | Status |
| :--- | :--- | :--- | :---: |
| **Authentication & Reset** | `/auth` (`AuthPage.tsx`) | Real Supabase `signInWithPassword`, `signUp`, and `resetPasswordForEmail`. | **VERIFIED** |
| **Overview Dashboard** | `/dashboard` (`OverviewPage.tsx`) | Computes KPIs from `store.tsx` state; shows 0-state onboarding when empty. | **VERIFIED** (Derived) |
| **Lead Discovery** | `/discovery` (`DiscoveryPage.tsx`, `store.tsx:308-338`) | **Still simulated:** `runDiscoveryJob` uses `setTimeout(..., 1200)` and hardcodes `found_count: 14`; never calls `POST /api/v1/discovery/jobs`. | **NOT IMPLEMENTED** (Backend link missing) |
| **Lead Management** | `/prospects` (`ProspectsPage.tsx`, `store.tsx:275-293`) | **Still simulated:** `enrichProspect` synthesizes `${first}@${domain}` locally; never calls `POST /api/v1/prospects/{id}/enrich`. | **NOT IMPLEMENTED** (Backend link missing) |
| **CRM Pipeline & Tasks** | `/pipeline` (`PipelinePage.tsx`) | Stage move updates Supabase `deals`; **missing New Deal modal, Task UI, and Deal edit/delete**. | **PARTIALLY VERIFIED** |
| **Campaigns & Approvals** | `/campaigns` (`CampaignsPage.tsx`) | Approves in Supabase flag only; **no New Campaign modal, no `/approvals` queue UI, no real email send**. | **PARTIALLY VERIFIED** |
| **AI Workspace / Inbox** | `/inbox` (`InboxPage.tsx`) | `Regenerate` resets to static draft string (`L117-123`); never calls `AIGateway`. | **NOT IMPLEMENTED** |
| **Integrations (BYO Keys)** | `/integrations` (`SecondaryPages.tsx`, `store.tsx:433-463`) | Calls `PUT /api/v1/integrations/{id}/credential` when `backendOnline`; warns when backend offline (no silent discard). | **PARTIALLY VERIFIED** |
| **Workflows** | `/automations` (`AutomationsPage.tsx`) | Toggle only; **no Visual Workflow Builder or Execution History / Cancel UI**. | **PARTIALLY VERIFIED** |
| **Analytics** | `/analytics` (`SecondaryPages.tsx:99-113`) | Engine filter bug fixed (`extractor`, `browser`, `spider`, `capture`). | **VERIFIED** (Build) |
| **Orgs, Settings & Billing** | `/settings` (`SecondaryPages.tsx`) | Mode switch works; **no Org Members/Invites UI, no Usage/Billing page**. | **PARTIALLY VERIFIED** |

---

# INFY_TEST_COVERAGE_AUDIT.md â€” Independent Testing & Coverage Audit

**Audit Date:** 2026-12-03

---

## 1. Independently Observed Test Results

- **Backend (`pytest tests -v`):** **8 passed in 1.81s** (`tests/test_api.py`: 3 tests; `tests/test_security_and_workflows.py`: 5 tests).
- **Frontend:** **0 unit tests, 0 component tests, 0 Playwright E2E tests** exist on disk.

---

## 2. Coverage Matrix & Missing Critical Tests

| Area | Current Tests | Actual Coverage Assessment | Missing Critical Tests |
| :--- | :---: | :--- | :--- |
| **Auth & Tenant Isolation** | 1 test | Covers `401`, cross-org `403`, viewer `403`, cred masking | Real Supabase JWKS/JWT verification test, `admin`/`member` full matrix, expired token test |
| **API Endpoints (41 routes)** | ~10 routes hit | **31 of 41 routes have 0 test coverage** (`/orgs`, `/crm/deals` POST, `/crm/tasks`, `/campaigns` POST, `/inbox/threads/{id}/reply`, `/webhooks/email`, `/usage`, `/audit-logs`, `/workflows/executions`, `/integrations/credentials` GET/DELETE) | Full API integration suite covering all 41 routes + pagination + `429` rate limit + `Idempotency-Key` replay |
| **SSRF & Crawling** | 1 unit test | Tests `is_safe_public_url` directly | `safe_http_get` 302-redirect-to-`127.0.0.1` mock test (`respx`), `run_discovery_background` DB test |
| **AI Gateway** | 1 unit test | Tests `sanitize_untrusted_web_text` + `verify_citations` | Mocked Gemini/OpenAI JSON parsing & fallback tests |
| **Approvals & Workflows** | 1 test | Tests happy-path approval + tamper `409` | Expired approval `409`, rejected approval `403`, `cancel_workflow_execution`, condition AST `gte`/`in` tests |
| **Frontend & E2E** | **0 tests** | Build-only (`tsc -b && vite build`) | Vitest store/component tests + Playwright E2E (Signup â†’ Discovery â†’ Enrich â†’ Approve â†’ CRM â†’ Signout) |

---

# INFY_PRODUCTION_READINESS_AUDIT.md â€” Local, Staging & Production Readiness

**Audit Date:** 2026-12-03

---

## 1. Readiness Tier Matrix

| Dimension | Local Dev | Staging | Production | Evidence |
| :--- | :---: | :---: | :---: | :--- |
| **Frontend Build & CDN (`frontend/`)** | Ready | Ready | Partial | `vite build` passes; `vercel.json` configured, but `/api` rewrite to hosted FastAPI is not configured yet. |
| **Backend API (`backend/`)** | Ready | **Not Ready** | **Not Ready** | No `Dockerfile`, `REQUIRE_AUTH` defaults `False`, ephemeral `VAULT_MASTER_KEY` fallback. |
| **Database & Migrations** | Ready (SQLite) | **Not Ready** | **Not Ready** | `alembic/` does not exist; `supabase_schema.sql` has only 8 legacy tables vs 20 ORM models. |
| **Workers & Queues** | In-process only | **Not Ready** | **Not Ready** | `BackgroundTasks` runs in-process; no Redis Streams worker deployment or `Scrapy`/`Crawl4AI` runtime. |
| **Monitoring, Logging & CI/CD** | Minimal | **Not Ready** | **Not Ready** | `.github/` workflows do not exist (`False`); no Sentry/OpenTelemetry exporter, no `pip-audit`/`npm audit` gate. |
| **Backups & Recovery** | None (local) | **Not Ready** | **Not Ready** | Documented in `INFY_DEPLOYMENT_GUIDE.md`, not automated or tested. |

---

## 2. Verdict by Environment
- **Local Development:** **READY** (`pytest` 8/8 passing, `vite build` passing).
- **Staging:** **NOT READY** (requires `alembic/`, unified `supabase_schema.sql`, `Dockerfile`, fail-closed `REQUIRE_AUTH`, and `AIGateway` LLM parsing).
- **Production:** **NOT READY** (additionally requires `cryptography` AES-GCM vault, Redis worker queue, CI/CD + `pip-audit`/`npm audit`, real email transport, and Playwright E2E).

---

# INFY_CRITICAL_FIX_BACKLOG.md â€” Prioritized 10-Step Remediation Plan

**Audit Date:** 2026-12-03

---

## Top 10 Highest-Priority Actions (Dependency Order)

| Priority | ID | Severity | Exact File(s) | Issue & Required Fix |
| :-: | :--- | :---: | :--- | :--- |
| **1** | `FIX-01` | **Critical** | `backend/app/core/config.py:13`, `security.py:181`, `router.py:553` | **Fail-closed auth & webhooks:** Set `require_auth = True` by default; fail startup in non-dev if `VAULT_MASTER_KEY` or `EMAIL_WEBHOOK_SECRET` is unset; reject unauthenticated `/webhooks/email` calls. |
| **2** | `FIX-02` | **Critical** | `backend/app/models/entities.py`, `backend/supabase_schema.sql`, `backend/alembic/` | **Unify DB & add Alembic:** Reconcile 20 ORM tables + missing `users`, `enrichment_records`, `subscriptions` with `supabase_schema.sql` (`org_id` RLS) and initialize Alembic migrations. |
| **3** | `FIX-03` | **High** | `backend/app/core/security.py:39-84`, `pyproject.toml` | **Standardize `SecretVault` cryptography:** Replace custom SHA-256 CTR with `cryptography.hazmat.primitives.ciphers.aead.AESGCM` / `MultiFernet` with key-version rotation. |
| **4** | `FIX-04` | **High** | `backend/app/modules/ai_gateway/service.py:92-128` | **Complete live LLM adapters:** Parse Gemini/OpenAI JSON responses into `AIQualificationResult` (remove unconditional `return None` stubs) and test with `respx`. |
| **5** | `FIX-05` | **High** | `frontend/src/lib/store.tsx:275-424` | **Connect Frontend to FastAPI:** Replace simulated `setTimeout` discovery, local email synthesis, and direct Supabase writes with authenticated FastAPI `/api/v1/*` calls. |
| **6** | `FIX-06` | **High** | `frontend/src/pages/` (`Approvals`, `Pipeline`, `Campaigns`, `Settings`) | **Build missing UI surfaces:** Add `/approvals` review screen, New Deal / Task / Campaign modals, Workflow Executions view, and Org Members/Invites UI. |
| **7** | `FIX-07` | **High** | `backend/app/modules/outreach/`, `backend/app/workers/` | **Real Comm & Queue Workers:** Add Redis Streams worker + `Resend`/`SMTP` `CommAdapter` gated by `verify_approval_for_execution` and `suppression_list`. |
| **8** | `FIX-08` | **Medium** | `backend/app/modules/discovery/`, `backend/app/adapters/` | **Wire `Scrapy` & `Crawl4AI` worker:** Implement concrete `CrawlerAdapter` in an isolated worker process with IP pinning. |
| **9** | `FIX-09` | **Medium** | `backend/tests/`, `frontend/tests/` | **Expand test coverage:** Cover all 41 API routes, `safe_http_get` redirect SSRF, Vitest store tests, and Playwright E2E critical journeys. |
| **10** | `FIX-10` | **Medium** | `backend/Dockerfile`, `.github/workflows/`, `frontend/vercel.json` | **CI/CD & Production Packaging:** Add `Dockerfile`, GitHub Actions (`pytest`, `tsc`, `pip-audit`, `npm audit`), and Vercel `/api` proxy config. |

---


