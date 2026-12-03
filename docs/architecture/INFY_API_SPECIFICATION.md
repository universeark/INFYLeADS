# INFY_API_SPECIFICATION.md — REST API & Webhook Specification

**Base Path:** `/api/v1`  
**Auth:** `Authorization: Bearer <Supabase_JWT>` + `X-Org-Id: <org_uuid>` (verified against `memberships`)  
**Standard Error Envelope:**
```json
{
  "error": {
    "code": "APPROVAL_PAYLOAD_MISMATCH",
    "message": "The outbound payload changed after approval was granted.",
    "request_id": "req_01J..."
  }
}
```

---

## 1. Core Endpoint Specification

| Method & Path | Auth / Role | Rate Limit | Idempotency | Request / Query | Response |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET /health` | Public | 60/min | — | — | `{ status, db_ok, redis_ok, workers }` |
| `GET /orgs` | Auth | 60/min | — | — | `Paginated<Organization>` |
| `POST /orgs` | Auth | 10/min | `Idempotency-Key` | `{ name, mode }` | `201 Organization` |
| `PATCH /orgs/{org_id}/mode` | Admin+ | 30/min | — | `{ mode: "personal"\|"b2b" }` | `Organization` |
| `GET /overview/kpis` | Viewer+ | 60/min | — | `?window=7d\|30d` | SQL-aggregated `KPIOverviewOut` |
| `POST /discovery/jobs` | Member+ | 10/min | `Idempotency-Key` | `{ query, target_type, engine, max_results }` | `202 DiscoveryJob` |
| `GET /discovery/jobs` | Viewer+ | 60/min | — | `?cursor&limit=25` | `Paginated<DiscoveryJob>` |
| `GET /leads` | Viewer+ | 60/min | — | `?q&status&min_score&cursor&limit=25` | `Paginated<LeadDetail>` |
| `POST /leads` | Member+ | 30/min | `Idempotency-Key` | `{ full_name, company_domain, email?, title? }` | `201 LeadDetail` |
| `POST /leads/{id}/enrich` | Member+ | 20/min | `Idempotency-Key` | `{ providers?: string[] }` | `202 EnrichmentJob` |
| `POST /leads/{id}/verify` | Member+ | 20/min | `Idempotency-Key` | — | `202 VerificationJob` |
| `POST /leads/{id}/research` | Member+ | 15/min | `Idempotency-Key` | `{ model_tier?: "fast"\|"pro" }` | `202 ResearchJob` |
| `GET /deals` | Viewer+ | 60/min | — | `?stage&cursor&limit=50` | `Paginated<Deal>` |
| `POST /deals` | Member+ | 30/min | `Idempotency-Key` | `{ title, lead_id, value_usd, stage }` | `201 Deal` |
| `PATCH /deals/{id}/stage` | Member+ | 60/min | — | `{ stage, next_follow_up? }` | `Deal` |
| `GET /campaigns` / `POST /campaigns` | Member+ | 30/min | `Idempotency-Key` | `{ name, channel, lead_ids }` | `Paginated<Campaign>` / `201` |
| `GET /approvals` | Viewer+ | 60/min | — | `?status=pending` | `Paginated<ApprovalRequest>` |
| `POST /approvals/{id}/decision` | Admin/Owner | 30/min | `Idempotency-Key` | `{ decision: "approved"\|"rejected", expected_sha256 }` | `ApprovalRequest` |
| `GET /conversations` | Viewer+ | 60/min | — | `?unread=true&cursor` | `Paginated<Conversation>` |
| `POST /conversations/{id}/reply` | Member+ | 20/min | `Idempotency-Key` | `{ body, require_approval?: bool }` | `202 Message` (creates approval if gated) |
| `GET/POST /workflows` & `POST /workflows/{id}/toggle` | Admin+ | 30/min | `Idempotency-Key` | `{ name, trigger_event, definition }` | `Workflow` |
| `POST /workflows/executions/{id}/cancel` | Admin+ | 30/min | — | — | `WorkflowExecution` |
| `GET /integrations` | Viewer+ | 60/min | — | — | `Integration[]` (masked `key_last4` only) |
| `PUT /integrations/{provider}/credential` | Admin+ | 10/min | — | `{ api_key, config? }` | `200 { configured: true, key_last4 }` |
| `DELETE /integrations/{provider}/credential` | Admin+ | 10/min | — | — | `204 No Content` |
| `GET /usage` & `POST /billing/checkout` | Owner/Admin | 30/min | — | `{ plan: "pro" }` | `{ checkout_url }` |
| `POST /webhooks/stripe` | Stripe Sig | 120/min | Event ID | Stripe Event | `200 OK` |
| `POST /webhooks/email/{provider}` | HMAC Sig | 300/min | Provider Msg ID | Bounce / Reply / Unsubscribe | `200 OK` |

---

## 2. Timeout, Retry & Pagination Rules
- **Pagination:** Cursor-based (`next_cursor`, `has_more`, `items`, `limit <= 100`).
- **Timeouts:** API gateway request timeout = `15s`; long-running crawl/enrich/AI tasks return `202 Accepted` with `job_id` and push completion via Supabase Realtime / WebSocket.
- **Idempotency:** `Idempotency-Key` cached in Redis for 24h keyed by `(org_id, route, key)`.
