# PERFORMANCE_AUDIT.md — Performance & Infrastructure Audit

**Audit Date:** 2026-12-03

---

## 1. Frontend Bundle & Runtime Performance

- **Total `frontend/dist/assets/` Size:** ~1.18 MB uncompressed across 25 files (`vite build`).
- **Chunk Breakdown (`frontend/dist/assets/`):**
  - `vendor-charts`: `388.72 kB` (107.11 kB gzip) — `recharts`, lazy-loaded only on `/analytics` (`SecondaryPages`).
  - `vendor-supabase`: `232.04 kB` (60.58 kB gzip).
  - `index`: `228.14 kB` (72.16 kB gzip).
  - `vendor-motion`: `71.95 kB` (28.40 kB gzip) — GSAP.
  - `index.css`: `60.46 kB` (10.93 kB gzip).

### Findings

| Issue ID | Severity | Status | File / Line | Finding |
| :--- | :--- | :--- | :--- | :--- |
| `PERF-001` | **Medium** | `CONFIRMED` | `frontend/src/pages/AuthPage.tsx:79-87` | **Unthrottled WebGL2 shader on mobile `/auth`:** `Lightfall` mounts without `dpr={1}` or reduced `bloom` on mobile viewports (unlike `AppShell.tsx:341-343`). |
| `PERF-002` | **Medium** | `CONFIRMED` | `frontend/src/lib/store.tsx:195-231` | **Coarse Realtime reload:** Any `postgres_changes` event on any of the 8 tables triggers `loadFromSupabase()`, re-fetching all 8 tables via `Promise.all` instead of patching only the changed row/table. |
| `PERF-003` | **Medium** | `CONFIRMED` | `backend/app/api/v1/router.py:82-105` | **Full-table Python aggregation:** `get_overview_kpis` fetches all `prospects`, `campaigns`, `inbox_threads`, and `automations` rows into memory on every request. |
| `PERF-004` | **Low** | `CONFIRMED` | `frontend/src/App.tsx:50,67` | **Unused `@tanstack/react-query` dependency:** `29.77 kB` vendor chunk is shipped in the bundle without any `useQuery`/`useMutation` usage. |
| `PERF-005` | **Low** | `CONFIRMED` | `frontend/src/pages/WelcomePage.tsx:27-31` | **External Cloudfront hero videos:** Dependent on third-party Cloudfront availability; already mitigated on mobile/Save-Data (`L73-79`). |

---

## 2. Free-First Production Infrastructure Recommendation

| Layer | Recommended Service | Free Tier / Cost Control | Security & Reliability Note |
| :--- | :--- | :--- | :--- |
| **Frontend SPA** | Vercel | Free Hobby / Pro when commercial | Immutable `/assets/` caching (`vercel.json`) already configured. |
| **Auth & Postgres** | Supabase | Free tier (500 MB DB, 50K MAU) | Enable RLS + add `user_id`/`org_id` indexes; store encrypted BYO keys server-side only. |
| **Backend API** | Fly.io / Render / Railway | Free/low-cost container | Run FastAPI modular monolith with Uvicorn; disable `create_all` in prod (use Alembic). |
| **Crawl & Enrich Workers** | Separate Python Worker + Upstash Redis | Upstash Free Redis (10K cmds/day) | Isolate `Playwright`/`Crawl4AI` RAM spikes away from the API server and apply strict SSRF egress rules. |
