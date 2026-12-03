# INFY_EVENT_CATALOG.md — Asynchronous Event & Queue Contracts

**Broker:** Redis Streams (Upstash / Managed Redis) with Consumer Groups (`cg:crawl`, `cg:enrich`, `cg:ai`, `cg:comm`, `cg:workflow`) and Dead-Letter Queue (`dlq:events`).

---

## 1. Standard Event Envelope

```json
{
  "event_id": "evt_01J...",
  "event_type": "lead.discovered",
  "schema_version": "1.0",
  "org_id": "uuid",
  "correlation_id": "uuid",
  "idempotency_key": "string",
  "occurred_at": "2026-12-03T19:10:00Z",
  "payload": {}
}
```

---

## 2. Event Catalog

| Stream / Topic | `event_type` | Producer | Consumer(s) | Retry Policy | DLQ Trigger |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `stream:discovery` | `discovery.job.requested` | API Gateway | `W_Crawl` or `W_Browser` | 3x exp backoff (5s, 20s, 60s) | SSRF block / 3x HTTP 5xx |
| `stream:leads` | `lead.discovered` | Crawl Workers | Normalizer / Dedupe / `WorkflowEngine` | 3x exp backoff | Schema validation failure |
| `stream:leads` | `lead.normalized` | Lead Service | `W_Enrich` / `WorkflowEngine` | 3x exp backoff | DB constraint error |
| `stream:enrich` | `lead.enrichment.requested` | Lead / Workflow | `W_Enrich` | 4x backoff + provider fallback | All waterfall providers exhausted |
| `stream:enrich` | `lead.enriched` | `W_Enrich` | `W_Enrich (Verify)` / `WorkflowEngine` | 3x exp backoff | — |
| `stream:enrich` | `lead.verified` | `W_Enrich` | `W_AI` / `WorkflowEngine` | 3x exp backoff | — |
| `stream:ai` | `lead.research.requested` | Lead / Workflow | `W_AI` | 3x backoff + model fallback | All LLMs failed |
| `stream:ai` | `lead.qualified` | `W_AI` | `CRM Sync` / `WorkflowEngine` | 3x exp backoff | — |
| `stream:approvals` | `approval.requested` | `WorkflowEngine` | Notification / Realtime | 3x exp backoff | — |
| `stream:approvals` | `approval.granted` | Approval Service | `WorkflowEngine` (resumes node) | 3x exp backoff | Hash mismatch (`invalidated`) |
| `stream:comm` | `comm.send.requested` | `WorkflowEngine` | `W_Comm` | 3x backoff (non-4xx only) | Suppression hit / permanent bounce |
| `stream:comm` | `comm.reply.received` | Email Webhook | `Inbox` / `WorkflowEngine` (pauses seq) | 5x exp backoff | — |
| `stream:comm` | `comm.bounced` / `comm.unsubscribed` | Email Webhook | `SuppressionList` + `WorkflowEngine` | 5x exp backoff | — |
| `stream:analytics` | `usage.metered` | All Workers | `W_Analytics` | 3x exp backoff | — |

---

## 3. Fairness & Tenant Isolation
- Worker scheduler enforces **weighted fair queuing per `org_id`** so one tenant's 10,000-lead crawl cannot starve another tenant's 5-lead interactive discovery job.
- Every worker validates `org_id` from the event envelope before accessing `api_credentials` or writing to PostgreSQL.
