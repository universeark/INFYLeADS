# EXISTING_SYSTEM_AUDIT.md — Audit of Active INFYLeADS Applications

**Audit Date:** 2026-12-03

---

## 1. Existing Frontend (`frontend/`)
- **Stack:** React `19.0.0`, TypeScript `5.7.2`, Vite `6.0.5`, Tailwind CSS `4.0.0`, `@supabase/supabase-js` `2.120.0`, GSAP `3.15.1`, Recharts `2.15.0`.
- **What Works:**
  - Public landing page (`WelcomePage.tsx`) with Dark/Light mode (`localStorage`), responsive mobile nav, SEO meta + `og.jpg` + JSON-LD + `sitemap.xml` + `robots.txt`.
  - Supabase Auth (`AuthPage.tsx`) + `RequireAuth` route guard (`App.tsx:58-63`).
  - Live clock & Supabase Realtime subscriptions (`realtime.ts`, `store.tsx:195-231`).
  - 0-state dashboard initialization (`demoData.ts`) and dynamic `OverviewPage` metrics.
- **Defects & Gaps:**
  - `store.tsx` never calls FastAPI business endpoints (`L180` only pings `/api/v1/health` on `localhost`).
  - `IntegrationsPage` (`SecondaryPages.tsx:190-196`) discards entered API keys.
  - `DiscoveryPage`, `ProspectsPage`, `CampaignsPage`, `InboxPage`, and `AutomationsPage` run simulated client/DB mutations.
  - `AnalyticsPage` (`SecondaryPages.tsx:99-113`) engine filters mismatch `DiscoveryPage.tsx:10-14` labels.
  - Missing: Billing, Password Reset, OAuth, Deal/Campaign CRUD modals, modal focus traps, pagination, and `/privacy` + `/terms` pages.

## 2. Existing Backend (`backend/`)
- **Stack:** Python `>=3.11`, FastAPI `>=0.115.0`, SQLAlchemy `>=2.0.36` async (`aiosqlite`), Pydantic `>=2.9.0`, `httpx`.
- **What Works:**
  - Clean modular layout (`app/api/v1/router.py`, `app/models/entities.py`, `app/schemas/contracts.py`).
  - SQLite WAL database (`backend/data/infylead.db`) + 3 passing `pytest` tests (`tests/test_api.py`, when isolated with temp DB).
- **Critical Defects:**
  - **Zero authentication/authorization** on all 19 endpoints (`router.py:44-286`).
  - **Redirect & IPv6 SSRF bypass** in `discovery/service.py:18-57`.
  - **4 of 8 modules are empty stubs** (`crm`, `inbox`, `outreach`, `warehouse`).
  - **Schema drift** between SQLite (`entities.py`, 9 tables, no `user_id`) and Supabase (`supabase_schema.sql`, 8 tables, `user_id` RLS, zero indexes).
  - **Simulated services:** `enrichment/service.py` synthesizes emails; `intelligence/service.py` uses keyword heuristics; `automation/service.py` only increments counters.
