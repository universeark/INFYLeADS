# IMPROVEMENT_ROADMAP.md — Prioritized Top 20 Action Plan

**Audit Date:** 2026-12-03

---

## Top 20 Prioritized Improvements

| Rank | ID | Improvement | Severity | Complexity | Dependencies |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | `SEC-001` | Add Supabase JWT verification & `org_id`/`user_id` scoping to all 19 FastAPI endpoints | Critical | Medium | Supabase JWT secret/JWKS |
| 2 | `ARCH-001` | Route frontend mutations (`discovery`, `enrich`, `approve`, `reply`, `integrations`) through FastAPI instead of simulating in `store.tsx` | Critical | High | #1 |
| 3 | `SEC-002` | Fix SSRF in `discovery/service.py`: disable/validate redirects, check IPv6 (`getaddrinfo`), pin resolved IP | Critical | Medium | None |
| 4 | `FE-001` / `SEC-003` | Implement server-side encrypted `api_credentials` vault (Fernet/KMS) and wire `IntegrationsPage` modal to store & mask keys | Critical | Medium | #1, #5 |
| 5 | `DB-001` | Unify SQLAlchemy models & `supabase_schema.sql` into one canonical PostgreSQL schema managed by Alembic | Critical | High | Postgres instance |
| 6 | `DB-002` / `DB-003` | Add indexes on `user_id`/`org_id`/FKs and fix global PK collisions (`workspaces`, `automations`, `integrations`) | High | Low | #5 |
| 7 | `AI-002` | Replace simulated `enrich_prospect_waterfall` with real BYO-key adapter interface (Findymail, Hunter, Apollo, MX/SMTP check) | High | High | #4 |
| 8 | `AI-001` | Build unified `AIGateway` (Gemini/OpenAI/Anthropic/Ollama) with Pydantic schema validation & clickable `source_url` evidence | High | Medium | #4 |
| 9 | `INV-001` | Wire real Python crawling (`Scrapy` for static, `Crawl4AI` + `Playwright` for JS/AI) in an isolated worker; remove unused `.zip` archives | High | High | #3, Redis queue |
| 10 | `ARCH-004` | Move `BackgroundTasks` to a durable Redis/Postgres worker queue (ARQ or Celery) | High | Medium | Redis / PG |
| 11 | `BE-002` | Add per-user & per-IP rate limiting (`slowapi`/Redis) on `/discovery/jobs`, `/enrich`, and auth-sensitive endpoints | High | Low | #1 |
| 12 | `FE-003` | Fix `AnalyticsPage` engine filter mismatch (`'Dynamic Browser Engine'`, `'Fast HTML Spider'`) | High | Low | None |
| 13 | `FE-002` | Check and surface `{ error }` on all Supabase writes in `store.tsx` instead of silent failures | High | Low | None |
| 14 | `TEST-001` | Add `conftest.py` isolated test DB + SSRF/auth regression tests + Vitest frontend suite | High | Medium | #1, #3 |
| 15 | `SEC-004` | Sanitize scraped HTML/titles and wrap untrusted web text in strict prompt delimiters | High | Low | #8, #9 |
| 16 | `AI-003` | Implement real `Trigger → Condition → Action` automation runner + real SMTP/Resend outbound email & inbound reply webhooks | Medium | High | #7, #8, #10 |
| 17 | `FE-004` | Add `/privacy`, `/terms`, password reset, OAuth login, and Deal/Campaign creation modals | Medium | Medium | #1 |
| 18 | `BE-004` | Add pagination (`limit`/`offset`), SQL KPI aggregation, and single-transaction boundaries across all API routes | Medium | Medium | #5 |
| 19 | `FE-005` / `FE-006` | Add modal/drawer focus traps, remove auth-gated routes from `sitemap.xml`, and add `noindex` on app routes | Medium | Low | None |
| 20 | `PERF-002` / `PERF-004` | Patch individual rows on Supabase Realtime events (avoid 8-table reload) and either adopt or remove unused `@tanstack/react-query` | Low | Low | None |

---

## Recommended Implementation Phases

1. **Phase A — Security & Foundation (Weeks 1–2):** Items #1, #3, #4, #5, #6, #11, #15 (Auth, SSRF fix, Unified Postgres + Alembic, Encrypted Key Vault).
2. **Phase B — Real Engine Integration (Weeks 3–5):** Items #2, #7, #8, #9, #10 (FastAPI gateway wiring, real `Crawl4AI`/`Scrapy` worker, real BYO-key enrichment adapters, `AIGateway`).
3. **Phase C — Outreach, UX & Testing (Weeks 6–8):** Items #12, #13, #14, #16, #17, #18, #19, #20 (Email transport + webhooks, Deal/Campaign CRUD, legal pages, full test pyramid).
