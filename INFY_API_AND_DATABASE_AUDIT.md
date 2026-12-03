# INFY_API_AND_DATABASE_AUDIT.md — Backend Routes & Database Schema Audit

**Audit Date:** 2026-12-03

---

## 1. Endpoint Count & Route Verification (`backend/app/api/v1/router.py`)
- **Exact Verified Route Count:** **41 routes** (`@api_router.*`) — previous report stated "35+ endpoints".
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
