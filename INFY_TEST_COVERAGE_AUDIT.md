# INFY_TEST_COVERAGE_AUDIT.md — Independent Testing & Coverage Audit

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
| **Frontend & E2E** | **0 tests** | Build-only (`tsc -b && vite build`) | Vitest store/component tests + Playwright E2E (Signup → Discovery → Enrich → Approve → CRM → Signout) |
