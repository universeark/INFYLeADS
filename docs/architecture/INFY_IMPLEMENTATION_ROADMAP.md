# INFY_IMPLEMENTATION_ROADMAP.md — Dependency-Aware Implementation Roadmap

Foundational security, canonical database, and API gateway tasks are strictly prioritized ahead of visible UI and worker features.

---

## Phase 1: Foundation, Security & Canonical Data

| Task ID | Description | Files / Repos Affected | Deps | Complexity | Risk | Acceptance Criteria & Required Tests | Deliverables |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `T-01` | Unify PostgreSQL canonical schema + Alembic migrations (`23` tables, UUID PKs, indexes, RLS) | `backend/supabase_schema.sql`, `backend/app/models/`, `backend/alembic/` | None | High | High | `alembic upgrade head` succeeds cleanly; RLS blocks cross-org reads; **Tests:** migration + RLS isolation tests | Canonical Postgres DDL + Alembic initial migration |
| `T-02` | Implement Supabase JWT auth & `memberships` RBAC middleware in FastAPI | `backend/app/core/security.py`, `backend/app/api/v1/router.py` | `T-01` | Medium | High | Unauthenticated requests return `401`; cross-org `X-Org-Id` returns `403`; **Tests:** auth/RBAC matrix tests | `get_current_tenant` dependency |
| `T-03` | Fix SSRF in discovery (`getaddrinfo` IPv4+IPv6, disable/validate redirects, pin IP) | `backend/app/modules/discovery/service.py` | None | Medium | Critical | `127.0.0.1`, `::1`, `169.254.169.254`, and `302` redirects to private IPs are blocked; **Tests:** SSRF unit suite | Hardened `is_safe_public_url` + safe HTTP client |
| `T-04` | Build encrypted `api_credentials` vault + wire `PUT /integrations/{provider}/credential` | `backend/app/modules/integrations/`, `frontend/src/pages/SecondaryPages.tsx` | `T-01`, `T-02` | Medium | High | Keys stored as `AES-GCM`/Fernet ciphertext; `GET` returns `key_last4` only; **Tests:** encrypt/decrypt/mask tests | Vault service + real key-save UI |
| `T-05` | Add Redis Streams, rate limiting (`slowapi`), and `Idempotency-Key` middleware | `backend/app/core/redis.py`, `backend/app/main.py` | `T-02` | Medium | Medium | Duplicate POST with same `Idempotency-Key` replays response; burst hits `429`; **Tests:** rate-limit & idempotency tests | Redis client + middleware |

## Phase 2: Lead Pipeline & AI Gateway

| Task ID | Description | Files / Repos Affected | Deps | Complexity | Risk | Acceptance Criteria & Required Tests | Deliverables |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `T-06` | Build `AIGateway` (Gemini/OpenAI/Anthropic/Ollama) with prompt sanitizer & citation verifier | `backend/app/modules/ai_gateway/`, `backend/app/modules/intelligence/` | `T-04`, `T-05` | Medium | Medium | Rejects claims missing `source_url`; falls back cleanly on timeout; logs `usage_records`; **Tests:** mock LLM + injection tests | `AIGateway` + evidence-cited scoring |
| `T-07` | Build isolated Crawl Workers (`Scrapy` static + `Crawl4AI`/`Playwright` JS) | `backend/app/workers/crawl_worker.py`, `backend/app/modules/discovery/` | `T-03`, `T-05` | High | High | Real domain crawl creates normalized/deduped `companies`, `contacts`, `leads`, `sources`; **Tests:** mocked HTML crawl E2E | `W_Crawl` & `W_Browser` workers |
| `T-08` | Implement BYO-key Enrichment Waterfall & separate Data Verification worker | `backend/app/modules/enrichment/`, `backend/app/adapters/` | `T-04`, `T-05` | High | Medium | Cache hit returns `$0`; waterfall stops on first verified email; verification separate from ICP score; **Tests:** mock provider waterfall | `W_Enrich` + `VerificationAdapter` |
| `T-09` | Switch `frontend/src/lib/store.tsx` from simulated client mutations to FastAPI endpoints + React Query | `frontend/src/lib/store.tsx`, `frontend/src/pages/*` | `T-02`–`T-08` | High | Medium | Zero `setTimeout` fakes; errors surfaced in UI toasts; **Tests:** Vitest store & MSW API tests | Fully wired React SPA |

## Phase 3: Workflow Engine, Outreach, Billing & Polish

| Task ID | Description | Files / Repos Affected | Deps | Complexity | Risk | Acceptance Criteria & Required Tests | Deliverables |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `T-10` | Build persistent `WorkflowEngine` + SHA-256 payload-bound `ApprovalService` | `backend/app/modules/workflow/`, `backend/app/modules/approvals/` | `T-01`, `T-05` | High | High | External sends block without matching `payload_sha256`; edits invalidate approval; **Tests:** state-machine & tamper tests | Persistent workflow runner + approval API |
| `T-11` | Implement `W_Comm` (Resend/SES/SMTP) + signed bounce/reply/unsubscribe webhooks + `suppression_list` | `backend/app/modules/outreach/`, `backend/app/modules/inbox/` | `T-10` | High | High | Suppressed emails blocked; inbound replies pause sequences; **Tests:** webhook HMAC & suppression tests | Real email sending & unified inbox sync |
| `T-12` | Add Deal/Campaign CRUD modals, Visual Workflow Builder UI, Stripe Billing, `/privacy`, `/terms`, & E2E tests | `frontend/src/pages/*`, `frontend/tests/e2e/` | `T-09`, `T-10`, `T-11` | Medium | Low | Full Playwright E2E passes across Dark/Light & mobile; `AnalyticsPage` filter bug fixed | Production-ready SaaS UI & E2E suite |
