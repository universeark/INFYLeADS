# DEPENDENCY_AND_LICENSE_AUDIT.md — Dependencies, Compatibility & Commercial License Audit

**Audit Date:** 2026-12-03

---

## 1. Active Application Dependencies

### Frontend (`frontend/package.json`)
- `react@19.0.0`, `react-dom@19.0.0`, `react-router-dom@7.1.0` (MIT)
- `@supabase/supabase-js@2.120.0` (MIT)
- `@tanstack/react-query@5.62.0` (MIT — installed & provider mounted in `App.tsx`, but **unused**)
- `gsap@3.15.1`, `@gsap/react@2.1.2` (Standard GSAP No-Charge License — review commercial terms if selling SaaS templates/tools)
- `recharts@2.15.0` (MIT — 388.7 kB chunk), `lucide-react@0.468.0` (ISC)
- `tailwindcss@4.0.0`, `vite@6.0.5`, `typescript@5.7.2` (MIT / Apache-2.0)

### Backend (`backend/pyproject.toml`)
- Core: `fastapi>=0.115.0` (MIT), `uvicorn>=0.32.0` (BSD-3), `pydantic>=2.9.0` (MIT), `sqlalchemy>=2.0.36` (MIT), `aiosqlite>=0.20.0` (MIT), `httpx>=0.27.2` (BSD-3)
- Optional `[postgres]`: `asyncpg>=0.30.0` (Apache-2.0)
- Optional `[scraping]`: `crawl4ai`, `playwright`, `scrapy` (Apache-2.0 / BSD-3)
- Missing production deps: `alembic`, `redis`, `cryptography` (Fernet/AES-GCM), `slowapi`, `pyjwt[crypto]`, `litellm`/`openai`/`anthropic`/`google-genai`.

---

## 2. Commercial License Risk Matrix (11 Zipped Repos)

| Repo | Verified License | Commercial SaaS Risk | Architectural Action |
| :--- | :--- | :--- | :--- |
| `OpenProspector-main` | **MIT** | **Safe** | Port patterns freely |
| `OpenOutreach-main` | **Apache-2.0** | **Safe** | Port patterns freely |
| `crawl4ai-main` | **Apache-2.0** | **Safe** | Use as worker library |
| `crawlee-master` | **Apache-2.0** | **Safe** (but Node runtime redundant) | Exclude |
| `playwright-main` | **Apache-2.0** | **Safe** | Use as isolated browser driver |
| `scrapy-master` | **BSD-3-Clause** | **Safe** | Use as static crawl worker |
| `chatwoot-develop` | **MIT** (Core) / **Enterprise** (`enterprise/`) | **Medium** (must exclude `enterprise/` if used) | Exclude for v1 |
| `mautic-7.x` | **GPL-3.0** | **High** (copyleft + PHP/MySQL stack) | **Do not integrate** |
| `OpenGTM-main` | **AGPL-3.0** | **Critical** (network SaaS copyleft) | **Do not integrate** |
| `listmonk-master` | **AGPL-3.0** | **Critical** if linked/modified; OK only as unmodified isolated service | **Isolate** (optional external) |
| `twenty-main` | **AGPL-3.0** | **Critical** if embedded | **Do not embed** (optional external API sync only) |
