# INFY_INFRASTRUCTURE.md — Deployment, Observability, Backup & Billing Architecture

---

## 1. Free-First Deployment Topology (Production-Safe)

```mermaid
flowchart TB
  Users["Users (Desktop / Mobile)"] --> Vercel["Vercel Edge CDN\n(frontend/dist SPA)"]
  Vercel -->|"HTTPS + JWT"| FlyAPI["Fly.io / Render\nFastAPI Core API (1-2 instances)"]
  Vercel <-->|"Auth + Realtime"| Supa[("Supabase\nManaged Postgres + Auth")]
  FlyAPI --> Supa
  FlyAPI <--> Upstash[("Upstash Redis\nStreams + Rate Limit + Idempotency")]
  Upstash --> WorkerIO["Fly.io Worker: W_Crawl / W_Enrich / W_AI / W_Comm"]
  Upstash --> WorkerBrw["Isolated Worker: W_Browser (Crawl4AI + Playwright)"]
```

- **Why this fits Free-First without sacrificing security:**
  - **Vercel:** Free static SPA hosting with global CDN and immutable `/assets/` caching (`frontend/vercel.json`).
  - **Supabase:** Free tier (500 MB Postgres, 50K MAU, Realtime, daily backups on Pro).
  - **Upstash Redis:** Free tier (10K commands/day, TLS-encrypted) for Streams, rate limiting, and idempotency.
  - **Fly.io / Render:** Lightweight FastAPI API + separate isolated `W_Browser` worker so Chromium RAM spikes never crash the API server.
  - *Uncertainty:* If monthly crawl volume exceeds free-tier RAM/egress, upgrade `W_Browser` first to a dedicated 2 GB container.

---

## 2. Monitoring & Observability Architecture
- **Structured Logging:** `structlog` JSON logs emitting `request_id`, `org_id`, `user_id`, `job_id`, `duration_ms` (strictly scrubbing `Authorization` headers and `api_key` fields).
- **Distributed Tracing:** OpenTelemetry (`opentelemetry-instrumentation-fastapi`, `httpx`, `sqlalchemy`) propagating `traceparent` across Redis Streams into worker spans.
- **Error Tracking & Metrics:** Sentry SDK on frontend + FastAPI + workers; `/metrics` Prometheus endpoint tracking queue depth, worker error rate, enrichment cache hit %, and LLM fallback rate.

---

## 3. Backup & Recovery Architecture
- **RPO / RTO Targets:** RPO <= 24h (daily automated encrypted `pg_dump` / Supabase PITR on Pro), RTO <= 2h.
- **Queue Recovery:** Redis Streams `XAUTOCLAIM` reclaims unacknowledged worker messages after 60s visibility timeout; permanent failures move to `dlq:events` for inspection/replay.

---

## 4. Usage Metering & Billing Architecture (`modules/billing/`)
- Every metered operation (`crawl_page`, `browser_render`, `enrich_call`, `verify_call`, `ai_tokens`, `email_sent`) emits `usage.metered` -> `usage_records`.
- **Plan Enforcement:** Redis cached quota counters per `(org_id, billing_cycle)` checked in `API Gateway` before enqueuing jobs (`Free`: capped monthly credits; `Pro`: `$29/mo` + higher limits + BYO-key unlimited waterfall).
- **Stripe Sync:** `POST /billing/checkout` -> Stripe Checkout -> `POST /webhooks/stripe` (HMAC verified) updates `subscriptions(plan, status, current_period_end)`.
