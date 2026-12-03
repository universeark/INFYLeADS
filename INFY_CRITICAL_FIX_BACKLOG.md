# INFY_CRITICAL_FIX_BACKLOG.md — Prioritized 10-Step Remediation Plan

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
