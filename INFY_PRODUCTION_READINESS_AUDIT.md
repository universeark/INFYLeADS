# INFY_PRODUCTION_READINESS_AUDIT.md — Local, Staging & Production Readiness

**Audit Date:** 2026-12-03

---

## 1. Readiness Tier Matrix

| Dimension | Local Dev | Staging | Production | Evidence |
| :--- | :---: | :---: | :---: | :--- |
| **Frontend Build & CDN (`frontend/`)** | Ready | Ready | Partial | `vite build` passes; `vercel.json` configured, but `/api` rewrite to hosted FastAPI is not configured yet. |
| **Backend API (`backend/`)** | Ready | **Not Ready** | **Not Ready** | No `Dockerfile`, `REQUIRE_AUTH` defaults `False`, ephemeral `VAULT_MASTER_KEY` fallback. |
| **Database & Migrations** | Ready (SQLite) | **Not Ready** | **Not Ready** | `alembic/` does not exist; `supabase_schema.sql` has only 8 legacy tables vs 20 ORM models. |
| **Workers & Queues** | In-process only | **Not Ready** | **Not Ready** | `BackgroundTasks` runs in-process; no Redis Streams worker deployment or `Scrapy`/`Crawl4AI` runtime. |
| **Monitoring, Logging & CI/CD** | Minimal | **Not Ready** | **Not Ready** | `.github/` workflows do not exist (`False`); no Sentry/OpenTelemetry exporter, no `pip-audit`/`npm audit` gate. |
| **Backups & Recovery** | None (local) | **Not Ready** | **Not Ready** | Documented in `INFY_DEPLOYMENT_GUIDE.md`, not automated or tested. |

---

## 2. Verdict by Environment
- **Local Development:** **READY** (`pytest` 8/8 passing, `vite build` passing).
- **Staging:** **NOT READY** (requires `alembic/`, unified `supabase_schema.sql`, `Dockerfile`, fail-closed `REQUIRE_AUTH`, and `AIGateway` LLM parsing).
- **Production:** **NOT READY** (additionally requires `cryptography` AES-GCM vault, Redis worker queue, CI/CD + `pip-audit`/`npm audit`, real email transport, and Playwright E2E).
