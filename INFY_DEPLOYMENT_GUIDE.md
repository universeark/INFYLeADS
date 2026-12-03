# INFY_DEPLOYMENT_GUIDE.md — Development, Staging & Production Runbook

**Date:** 2026-12-03  
**Note:** Production deployment has **not** been executed; run these steps only after explicit authorization.

---

## 1. Environment Variables

### Backend (`backend/.env`)
- `APP_ENV=production` (use `development` locally)
- `REQUIRE_AUTH=true`
- `DATABASE_URL=postgresql+asyncpg://<user>:<pass>@<host>:5432/<db>`
- `CORS_ORIGINS=["https://infyleads.vercel.app"]`
- `SUPABASE_URL=https://<project>.supabase.co`
- `SUPABASE_PUBLISHABLE_KEY=<publishable_key>`
- `VAULT_MASTER_KEY=<32+ byte random secret>`
- `EMAIL_WEBHOOK_SECRET=<hmac_secret>`
- Optional platform AI fallback keys: `GEMINI_API_KEY`, `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`

### Frontend (`frontend/.env`)
- `VITE_SUPABASE_URL=https://<project>.supabase.co`
- `VITE_SUPABASE_PUBLISHABLE_KEY=<publishable_key>`

---

## 2. Local Development Startup
1. **Backend:** `cd backend; .\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8001`
2. **Frontend:** `cd frontend; npm run dev` (`vite.config.ts` proxies `/api` -> `127.0.0.1:8001`).

## 3. Staging / Production Deployment & Rollback
1. **Backup First:** Take a manual Supabase/Postgres snapshot before schema migrations.
2. **Database:** Apply canonical Postgres DDL/migrations (`docs/architecture/INFY_DATABASE_DESIGN.md`) and verify RLS policies.
3. **Backend API:** Deploy `backend/` container (`uvicorn app.main:app --host 0.0.0.0 --port 8000`) to Fly.io / Render; verify `GET /api/v1/health` returns `200 OK` with `database_mode: "postgresql"`.
4. **Frontend:** Build (`npm run build`) and deploy `frontend/` to Vercel (`vercel.json`).
5. **Rollback:** Revert Vercel deployment alias to previous `dpl_*` ID and roll back backend container image; restore DB snapshot if schema migration fails.
