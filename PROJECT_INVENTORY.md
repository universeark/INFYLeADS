# PROJECT_INVENTORY.md — INFYLeADS Complete Project Discovery

**Audit Date:** 2026-12-03  
**Project Root:** `INFYLeAD`  
**Audit Mode:** Strictly Read-Only Inspection

---

## 1. Executive Discovery Summary

The project root contains **two active custom applications** (`frontend/` and `backend/`) alongside **11 unextracted `.zip` source archives** of open-source repositories. Two components listed in the owner's inventory (`LeadX` and `Sellbird (Harvey)`) are **not present** in the project root or parent workspace directory.

- **Status Classification:** `CONFIRMED` — INFYLeADS is currently a **partially integrated dual-app prototype** (a deployed React/Supabase frontend + a separate local FastAPI/SQLite backend that is not wired into the frontend in production), surrounded by 11 unextracted third-party repository archives.

---

## 2. Complete Directory Map

```text
INFYLeAD/
├── backend/                          # Active Python FastAPI + SQLAlchemy (SQLite WAL) API
│   ├── .env                          # Local env file (excluded from inspection for secret safety)
│   ├── .env.example                  # Env template (APP_NAME, APP_ENV, PORT, DATABASE_URL, CORS_ORIGINS, AI keys)
│   ├── .pytest_cache/                # Pytest cache
│   ├── .venv/                        # Python 3.11+ virtual environment
│   ├── pyproject.toml                # Python package manifest & extras (postgres, scraping, dev)
│   ├── README.md                     # Architecture & module overview
│   ├── supabase_schema.sql           # Supabase Postgres DDL, RLS policies & Realtime publication
│   ├── data/
│   │   ├── infylead.db               # Local SQLite database
│   │   ├── infylead.db-shm           # SQLite WAL shared memory
│   │   └── infylead.db-wal           # SQLite Write-Ahead Log
│   ├── tests/
│   │   └── test_api.py               # 3 FastAPI TestClient integration tests
│   └── app/
│       ├── main.py                   # FastAPI entrypoint, lifespan DDL/seeding, CORS, /api/v1 router
│       ├── api/v1/router.py          # 19 REST endpoints
│       ├── core/                     # config.py, database.py, seed.py
│       ├── models/entities.py        # 9 SQLAlchemy ORM models
│       ├── schemas/contracts.py      # Pydantic v2 request/response schemas
│       └── modules/
│           ├── discovery/service.py  # Partial domain HTTP fetch + simulated non-domain results
│           ├── enrichment/service.py # Local cache lookup + simulated email generation
│           ├── intelligence/service.py # Rule-based heuristic scoring
│           ├── automation/service.py # Counter incrementer only
│           ├── crm/                  # Stub (__init__.py only)
│           ├── inbox/                # Stub (__init__.py only)
│           ├── outreach/             # Stub (__init__.py only)
│           └── warehouse/            # Stub (__init__.py only)
├── frontend/                         # Active React 19 + Vite 6 + Tailwind v4 + Supabase SPA
│   ├── .env                          # Local Vite env (excluded from inspection)
│   ├── .vercel/                      # Vercel CLI link metadata
│   ├── dist/                         # Production build output (25 asset files, ~1.18 MB uncompressed)
│   ├── node_modules/                 # Installed npm dependencies
│   ├── public/                       # og.jpg (96.5 KB), robots.txt, sitemap.xml
│   ├── index.html                    # SPA shell + SEO meta + JSON-LD + Plausible + pre-hydration fallback
│   ├── package.json                  # npm dependencies & scripts
│   ├── tsconfig.json                 # Strict TypeScript 5.7 config
│   ├── vercel.json                   # Vercel SPA rewrite & immutable asset cache headers
│   ├── vite.config.ts                # Vite build chunks & /api dev proxy (-> 127.0.0.1:8001)
│   └── src/
│       ├── App.tsx                   # React Router + RequireAuth + lazy routes
│       ├── index.css                 # Tailwind v4 + CSS variables + fluid type + skip-link
│       ├── lib/                      # store.tsx, supabase.ts, realtime.ts, demoData.ts
│       ├── types/contracts.ts        # Frontend TypeScript domain interfaces
│       ├── components/               # layout/AppShell.tsx, dashboard/LeadBento.tsx, motion/Lightfall.tsx, seo/RouteSeo.tsx, ui/Primitives.tsx
│       └── pages/                    # WelcomePage, AuthPage, OverviewPage, DiscoveryPage, ProspectsPage, PipelinePage, CampaignsPage, InboxPage, AutomationsPage, SecondaryPages
├── chatwoot-develop.zip              # Unextracted archive (110.25 MB, 12,059 entries)
├── crawl4ai-main.zip                 # Unextracted archive (9.58 MB, 1,152 entries)
├── crawlee-master.zip                # Unextracted archive (52.38 MB, 3,561 entries)
├── listmonk-master.zip               # Unextracted archive (2.62 MB, 682 entries)
├── mautic-7.x.zip                    # Unextracted archive (47.80 MB, 9,972 entries)
├── OpenGTM-main.zip                  # Unextracted archive (42.46 MB, 9,311 entries)
├── OpenOutreach-main.zip             # Unextracted archive (5.62 MB, 55 entries)
├── OpenProspector-main.zip           # Unextracted archive (2.03 MB, 129 entries)
├── playwright-main.zip               # Unextracted archive (41.06 MB, 3,504 entries)
├── scrapy-master.zip                 # Unextracted archive (1.94 MB, 808 entries)
└── twenty-main.zip                   # Unextracted archive (192.98 MB, 58,856 entries)
```

---

## 3. Technology Stack & Dependency Inventory

### Frontend (`frontend/package.json`)
- **Framework:** React `19.0.0`, React Router `7.1.0`, TypeScript `5.7.2`, Vite `6.0.5`
- **Styling & Motion:** Tailwind CSS `4.0.0` (`@tailwindcss/vite`), GSAP `3.15.1` (`@gsap/react` `2.1.2`), custom WebGL2 `Lightfall` shader
- **Data & Auth:** `@supabase/supabase-js` `2.120.0`, `@tanstack/react-query` `5.62.0` (configured but unused)
- **Charts & Icons:** `recharts` `2.15.0`, `lucide-react` `0.468.0`

### Backend (`backend/pyproject.toml`)
- **Framework:** FastAPI `>=0.115.0`, Uvicorn `>=0.32.0`, Pydantic `>=2.9.0`, `pydantic-settings >=2.6.0`
- **Database:** SQLAlchemy `[asyncio] >=2.0.36`, `aiosqlite >=0.20.0`, `greenlet >=3.1.0`; optional `asyncpg >=0.30.0`
- **HTTP & Scraping Extras:** `httpx >=0.27.2`; optional `crawl4ai`, `playwright`, `scrapy`
- **Dev/Test:** `pytest >=8.3.0`, `ruff >=0.8.0`

---

## 4. Discrepancies, Missing Components & Incomplete Integrations

| Issue ID | Severity | Status | Summary |
| :--- | :--- | :--- | :--- |
| `INV-001` | **Critical** | `CONFIRMED` | **11 of 13 repositories are unextracted `.zip` files** (`chatwoot-develop.zip` through `twenty-main.zip`); none are built, running, or imported by `backend/` or `frontend/`. |
| `INV-002` | **High** | `CONFIRMED` | **`LeadX` and `Sellbird (Harvey)` are completely absent** from the project root and parent directory (`<workspace-parent>`). |
| `INV-003` | **High** | `CONFIRMED` | **Frontend does not call the FastAPI backend** (`frontend/src/lib/store.tsx:180` only pings `/api/v1/health` on `localhost`). Production on Vercel communicates exclusively with Supabase. |
| `INV-004` | **Medium** | `CONFIRMED` | **4 of 8 backend modules are empty stubs** (`backend/app/modules/{crm,inbox,outreach,warehouse}/__init__.py`). |
| `INV-005` | **Low** | `CONFIRMED` | **Dev proxy port mismatch:** `frontend/vite.config.ts:24` proxies `/api` to `:8001`, whereas `frontend/src/pages/SecondaryPages.tsx:325` displays `:8000`. |

---

## 5. What Actually Runs Today

1. **Frontend SPA (`https://infyleads.vercel.app/`):** Runs in production on Vercel, backed by Supabase Auth, PostgREST, and Supabase Realtime.
2. **Backend FastAPI (`backend/app/main.py`):** Runs locally via Uvicorn against SQLite WAL (`backend/data/infylead.db`), passing 3 `pytest` integration tests when isolated.
3. **All 11 zipped open-source repos:** **Do not run**; zero Docker containers, workers, or inter-service bridges exist.
