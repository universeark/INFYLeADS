# DATABASE_AUDIT.md — Database & Canonical Data Model Audit

**Audit Date:** 2026-12-03

---

## 1. Active Storage Systems

1. **Local SQLite WAL (`backend/data/infylead.db`)**: Managed by SQLAlchemy 2.0 async (`backend/app/core/database.py:12-32`) with `PRAGMA journal_mode=WAL`, `synchronous=NORMAL`, `foreign_keys=ON`.
2. **Supabase PostgreSQL (`backend/supabase_schema.sql`)**: 8 tables with Row-Level Security (`auth.uid() = user_id`) and `supabase_realtime` publication.

---

## 2. Schema Drift & Defects

| Issue ID | Severity | Status | File / Line | Finding |
| :--- | :--- | :--- | :--- | :--- |
| `DB-001` | **Critical** | `CONFIRMED` | `backend/app/models/entities.py` vs `backend/supabase_schema.sql` | **Severe schema drift:** SQLite has 9 tables (including normalized `inbox_messages`) and lacks `user_id`; Supabase has 8 tables (`inbox_threads.messages` is `jsonb`) with `user_id`. |
| `DB-002` | **High** | `CONFIRMED` | `backend/supabase_schema.sql:1-115` | **Zero secondary indexes in Supabase:** Not even `user_id` columns on the 8 RLS-protected tables are indexed, causing sequential scans as tables grow. |
| `DB-003` | **High** | `CONFIRMED` | `backend/supabase_schema.sql:12,86,98,107` | **Global text PK collision risk:** `workspaces.id`, `automations.id`, `integrations.id` are global `text primary key` without composite `(user_id, id)` uniqueness; seeding `ws-b2b` or `auto-1` for User B fails with PK conflict. |
| `DB-004` | **High** | `CONFIRMED` | `backend/app/main.py:12-16` | **No migration tooling (Alembic):** Schema changes rely on `create_all` / manual SQL paste, risking data loss or drift. |
| `DB-005` | **Medium** | `CONFIRMED` | `backend/app/models/entities.py:114-123` | **Missing FK/sort indexes in SQLAlchemy:** `inbox_messages.thread_id`, `prospects.updated_at`, `discovery_jobs.created_at` lack indexes. |
| `DB-006` | **Medium** | `CONFIRMED` | `backend/app/core/database.py:12-17` | **No Postgres pool tuning:** `create_async_engine` has no `pool_pre_ping=True`, `pool_size`, or `max_overflow` configured for production Postgres. |

---

## 3. Recommended Canonical 21-Entity Data Model

To unify CRM, Prospecting, Outreach, Inbox, AI, and Billing without duplicate/conflicting contact records:

1. **`users`**: `id (uuid PK)`, `email`, `full_name`, `avatar_url`, `created_at`
2. **`organizations`** (workspaces): `id`, `name`, `slug`, `mode (personal|b2b)`, `owner_id`, `created_at`
3. **`memberships`**: `id`, `org_id (FK)`, `user_id (FK)`, `role (owner|admin|member|viewer)`, `unique(org_id, user_id)`
4. **`companies`**: `id`, `org_id (FK)`, `domain (indexed)`, `name`, `industry`, `employee_range`, `hq_location`, `unique(org_id, domain)`
5. **`contacts`**: `id`, `org_id (FK)`, `company_id (FK)`, `full_name`, `email (indexed)`, `title`, `linkedin_url`, `unique(org_id, email)`
6. **`leads`**: `id`, `org_id (FK)`, `contact_id (FK)`, `company_id (FK)`, `status`, `icp_score`, `ai_verdict`, `owner_user_id`
7. **`sources`**: `id`, `org_id (FK)`, `lead_id (FK)`, `discovery_job_id (FK)`, `engine`, `source_url`, `raw_payload_hash`, `captured_at`
8. **`enrichment_records`**: `id`, `org_id (FK)`, `contact_id (FK)`, `provider`, `cache_key`, `payload (jsonb)`, `cost_usd`, `expires_at`
9. **`verification_records`**: `id`, `org_id (FK)`, `contact_id (FK)`, `email`, `status (valid|catch_all|invalid)`, `provider`, `checked_at`
10. **`campaigns`**: `id`, `org_id (FK)`, `name`, `channel`, `status`, `requires_approval`, `created_by`, `created_at`
11. **`messages`**: `id`, `org_id (FK)`, `campaign_id (FK)`, `conversation_id (FK)`, `lead_id (FK)`, `direction (outbound|inbound)`, `provider_msg_id`, `status`, `body`, `sent_at`
12. **`conversations`**: `id`, `org_id (FK)`, `lead_id (FK)`, `channel`, `sentiment`, `unread`, `ai_draft_reply`, `last_message_at`
13. **`activities`**: `id`, `org_id (FK)`, `actor_id`, `entity_type`, `entity_id`, `action`, `metadata (jsonb)`, `created_at`
14. **`tasks`**: `id`, `org_id (FK)`, `lead_id (FK)`, `assignee_id`, `title`, `due_at`, `completed_at`
15. **`workflows`**: `id`, `org_id (FK)`, `name`, `trigger_event`, `condition_ast (jsonb)`, `action_graph (jsonb)`, `enabled`
16. **`workflow_executions`**: `id`, `org_id (FK)`, `workflow_id (FK)`, `status`, `input_ref`, `error`, `started_at`, `finished_at`
17. **`integrations`**: `id`, `org_id (FK)`, `provider`, `category`, `enabled`, `config (jsonb)`
18. **`api_credentials`**: `id`, `org_id (FK)`, `integration_id (FK)`, `encrypted_secret (bytea/vault ref)`, `key_last4`, `created_by`, `rotated_at`
19. **`usage_records`**: `id`, `org_id (FK)`, `metric (enrich|crawl|ai_tokens|emails)`, `quantity`, `cost_usd`, `recorded_at`
20. **`subscriptions`**: `id`, `org_id (FK)`, `stripe_customer_id`, `stripe_sub_id`, `plan (free|pro)`, `status`, `current_period_end`
21. **`audit_logs`**: `id`, `org_id (FK)`, `actor_id`, `event`, `ip_address`, `resource`, `diff (jsonb)`, `created_at`
