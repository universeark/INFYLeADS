# INFY_TEST_STRATEGY.md — Quality Assurance & Testing Strategy

---

## 1. Current Baseline
- **Backend:** 3 `pytest` tests (`backend/tests/test_api.py`) with no DB isolation fixture.
- **Frontend / E2E / Security:** 0 automated tests.

---

## 2. Target Testing Pyramid

1. **Unit Tests (Fast, Pure, Mocked I/O)**
   - **Backend (`pytest`):** Normalization/deduplication rules, `payload_sha256` canonical serialization & tamper invalidation, `AIGateway` prompt-injection sanitizer & citation URL validator, SSRF IPv4/IPv6/redirect validator, workflow AST condition evaluator.
   - **Frontend (`Vitest` + `@testing-library/react`):** `OverviewPage` 0-state & metric math, `realtime.ts` rolling dates/clocks, `AnalyticsPage` engine filter matching, form validation errors.
2. **Integration & Contract Tests (`pytest` + Isolated Postgres/SQLite + `respx`)**
   - `conftest.py` spinning up a clean per-test schema (`tmp_path` or test Postgres DB) — never touching dev/prod DBs.
   - **RBAC & RLS Matrix:** Verify `owner`, `admin`, `member`, `viewer`, and cross-tenant `org_id` isolation on every endpoint.
   - **Waterfall & Idempotency:** Mock `Findymail`/`Hunter` HTTP responses with `respx` to verify cache-hit `$0` short-circuiting and `Idempotency-Key` replay.
3. **End-to-End Browser Tests (`Playwright`)**
   - Run against staging build: Sign up → Verify 0-state dashboard → Configure BYO key → Run Discovery → Enrich → Approve outreach → Move Deal → Sign out (Desktop 1440px & Mobile 390px, Dark & Light modes, zero console/network errors).
4. **Security & Performance Gates (CI)**
   - `ruff`, `tsc -b`, `pip-audit`, `npm audit`, `axe-core` accessibility assertions in Playwright, and k6/Locust smoke test on `/leads` pagination & `/discovery/jobs` rate limits.
