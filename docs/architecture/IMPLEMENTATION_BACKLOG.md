# IMPLEMENTATION_BACKLOG.md — Dependency-Ordered Engineering Backlog

**Reference:** Detailed specs in `INFY_IMPLEMENTATION_ROADMAP.md`, `INFY_DATABASE_DESIGN.md`, `INFY_API_SPECIFICATION.md`.

---

## Epic 1: Foundation, Tenancy & Security (Week 1–2)
- **`BACK-01` (`T-01`):** Canonical 23-table Postgres schema (`org_id`, UUIDs, indexes, RLS) + Alembic setup.
- **`BACK-02` (`T-02`):** Supabase JWT verification + `memberships` RBAC middleware on all FastAPI routes.
- **`BACK-03` (`T-03`):** Hardened SSRF validator (`getaddrinfo` IPv4+IPv6, no unvalidated redirects, IP pinning).
- **`BACK-04` (`T-04`):** `api_credentials` AES-256-GCM/Fernet vault + wire `IntegrationsPage` modal to persist & mask keys.
- **`BACK-05` (`T-05`):** Upstash Redis Streams + `slowapi` rate limiting + `Idempotency-Key` middleware + `conftest.py` isolated DB tests.

## Epic 2: Real Lead Pipeline & AI Gateway (Week 3–5)
- **`BACK-06` (`T-06`):** `AIGateway` (Gemini/OpenAI/Anthropic/Ollama) + prompt-injection sanitizer + `source_url` verifier + `usage_records` metering.
- **`BACK-07` (`T-07`):** `W_Crawl` (`Scrapy`) & `W_Browser` (`Crawl4AI` + `Playwright`) + Normalization + Deduplication pipeline.
- **`BACK-08` (`T-08`):** `W_Enrich` BYO-key waterfall adapters (`Findymail`, `Hunter`, `Apollo`) + separate `VerificationAdapter` (MX/SMTP).
- **`BACK-09` (`T-09`):** Switch `frontend/src/lib/store.tsx` from simulated client mutations to FastAPI + React Query + error surfacing.

## Epic 3: Workflow Engine, Approval, Outreach & SaaS Polish (Week 6–8)
- **`BACK-10` (`T-10`):** Persistent `WorkflowEngine` (pause/resume/delay/cancel/DLQ) + SHA-256 payload-bound `ApprovalService`.
- **`BACK-11` (`T-11`):** `W_Comm` (`Resend`/`SMTP`) + signed inbound reply/bounce/unsubscribe webhooks + `suppression_list`.
- **`BACK-12` (`T-12`):** Visual Workflow Builder UI, Deal/Campaign CRUD modals, `AnalyticsPage` filter fix, Stripe Billing, `/privacy`, `/terms`, Playwright E2E.
