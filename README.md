# INFYLeADS — All-in-One Business Growth Operating System

Unified multi-tenant lead intelligence, BYO-key waterfall enrichment, AI qualification, human-approved outreach, and CRM pipeline workspace.

---

## Core Architecture

- **Frontend (`frontend/`):** React 19, TypeScript, Vite 6, Tailwind CSS v4, Vitest, and Supabase Auth.
- **Backend (`backend/`):** FastAPI modular monolith, SQLAlchemy 2.0 async, Alembic migrations, PostgreSQL / SQLite WAL, Redis distributed replay protection, and `cryptography` AES-256-GCM credential vault.
- **Security & Guardrails:**
  - Fail-closed JWT + `X-Org-Id` membership RBAC (`owner`, `admin`, `member`, `viewer`).
  - IPv4/IPv6 SSRF protection with DNS-rebinding IP pinning (`SSRFPinnedNetworkBackend`).
  - Cryptographic SHA-256 payload-bound human approval gates before consequential external actions.
  - Mandatory HMAC-SHA256 + timestamp + Redis-backed replay protection on inbound webhooks.
  - Suppression-list enforcement before outbound communication dispatch.

---

## Quick Start (Local Development)

### 1. Backend (`backend/`)
```powershell
cd backend
.\.venv\Scripts\python.exe -m alembic upgrade head
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8001
```
Run backend tests:
```powershell
.\.venv\Scripts\python.exe -m pytest tests -v
```

### 2. Frontend (`frontend/`)
```powershell
cd frontend
npm install
npm run dev
```
Run frontend tests & production build:
```powershell
npm test
npm run build
```

---

## Environment Configuration

Copy `backend/.env.example` to `backend/.env` and `frontend/.env.example` to `frontend/.env`.  
For staging/production, FastAPI enforces `REQUIRE_AUTH=true`, PostgreSQL `DATABASE_URL`, `REDIS_URL`, explicit `CORS_ORIGINS`, `VAULT_MASTER_KEY`, and `EMAIL_WEBHOOK_SECRET` at startup.
