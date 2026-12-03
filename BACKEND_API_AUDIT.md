# BACKEND_API_AUDIT.md — FastAPI Backend & API Audit

**Audit Date:** 2026-12-03  
**Scope:** `backend/app/main.py`, `backend/app/api/v1/router.py`, `backend/app/schemas/contracts.py`, `backend/app/modules/`

---

## 1. Endpoint & Integration Summary

The backend exposes **19 REST endpoints** under `/api/v1` (`backend/app/api/v1/router.py:44-286`).  
**Critical Integration Finding (`CONFIRMED`):** **18 of 19 endpoints are completely disconnected from the frontend.** `frontend/src/lib/store.tsx:180` only calls `GET /api/v1/health` on `localhost`.

---

## 2. Prioritized Backend & API Findings

| Issue ID | Severity | Status | File / Line | Finding |
| :--- | :--- | :--- | :--- | :--- |
| `BE-001` | **Critical** | `CONFIRMED` | `backend/app/api/v1/router.py:44-286` | **Zero authentication or authorization:** No FastAPI dependency checks JWTs, API keys, or tenant ownership (`user_id` absent on all endpoints). |
| `BE-002` | **Critical** | `CONFIRMED` | `backend/app/api/v1/router.py:114-138` | **No rate limiting or concurrency cap:** `POST /api/v1/discovery/jobs` spawns unbounded outbound HTTP requests + background DB tasks. |
| `BE-003` | **High** | `CONFIRMED` | `backend/app/api/v1/router.py:44-60` | **Misleading health check:** `GET /api/v1/health` hardcodes `database_mode="sqlite-wal"` (`L49`) and marks all 8 modules `"active"` (`L50-59`) even though 4 modules are empty stubs and `DATABASE_URL` may be Postgres. |
| `BE-004` | **High** | `CONFIRMED` | `backend/app/api/v1/router.py:63-258` | **No pagination or query limits:** `GET /prospects`, `GET /discovery/jobs`, `GET /crm/deals`, `GET /campaigns`, `GET /inbox/threads` return unbounded full-table lists. |
| `BE-005` | **High** | `CONFIRMED` | `backend/app/schemas/contracts.py` | **Weak input validation:** `DiscoveryRequest.query` (`target_type`, `engine` unvalidated strings), `ProspectCreate.company_domain` (no domain regex), and `ThreadReplyCreate.body` lack `max_length` bounds. |
| `BE-006` | **Medium** | `CONFIRMED` | `backend/app/api/v1/router.py:82-105` | **In-memory KPI aggregation:** `GET /api/v1/overview/kpis` loads 4 entire tables into Python memory instead of SQL `COUNT`/`SUM` queries. |
| `BE-007` | **Medium** | `CONFIRMED` | `backend/app/api/v1/router.py:249-250` | **Split transaction boundary:** `reply_to_thread` commits inside `record_workflow_trigger(db, ...)` and commits a second time in the router, risking partial writes. |
| `BE-008` | **Medium** | `CONFIRMED` | `backend/app/api/v1/router.py:114-286` | **No idempotency keys or webhook endpoints:** Mutating POSTs (`discovery/jobs`, `prospects`, `approve`) lack idempotency keys; no inbound email/webhook endpoints exist. |
| `BE-009` | **Low** | `CONFIRMED` | `backend/app/core/config.py:4-11` | **Ignored AI env vars:** `Settings` sets `extra="ignore"` and omits `openai_api_key`, `anthropic_api_key`, `gemini_api_key`, `ollama_base_url` defined in `.env.example`. |

---

## 3. Recommended API Fixes

1. Add Supabase JWT verification middleware (`Depends(get_current_user)`) and pass `user_id` / `org_id` to every DB query.
2. Add `slowapi` or Redis-backed rate limiting (e.g., `10 req/min` on `/discovery/jobs` and `/enrich`).
3. Add cursor/offset pagination (`limit`, `offset`, `total`) on all collection `GET` endpoints.
4. Standardize error envelopes (`{ error: { code, message, details } }`) and single-transaction `async with db.begin():` boundaries.
