# REPOSITORY_AUDIT.md — Repository-by-Repository Audit & Integration Disposition

**Audit Date:** 2026-12-03  
**Project Root:** `INFYLeAD`  
**Verification Basis:** Direct inspection of `INFYLeAD/` root, 11 `.zip` archives, `backend/`, and `frontend/`.

---

## 1. Repository Disposition Matrix

| # | Repository / Component | Actual Path | License (Verified) | Disposition |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `crawl4ai-main` | `crawl4ai-main.zip` (9.58 MB) | **Apache-2.0** | **ADAPT & ISOLATE** (Worker) |
| 2 | `scrapy-master` | `scrapy-master.zip` (1.94 MB) | **BSD-3-Clause** | **REUSE** (Worker Library) |
| 3 | `playwright-main` | `playwright-main.zip` (41.06 MB) | **Apache-2.0** | **ISOLATE** (Fallback Driver) |
| 4 | `crawlee-master` | `crawlee-master.zip` (52.38 MB) | **Apache-2.0** | **DO NOT INTEGRATE** |
| 5 | `OpenProspector-main` | `OpenProspector-main.zip` (2.03 MB) | **MIT** | **ADAPT** (Port Waterfall Patterns) |
| 6 | `OpenOutreach-main` | `OpenOutreach-main.zip` (5.62 MB) | **Apache-2.0** | **ADAPT** (Port AI Prompt Patterns) |
| 7 | `OpenGTM-main` | `OpenGTM-main.zip` (42.46 MB) | **AGPL-3.0** | **DO NOT INTEGRATE** (UX Reference Only) |
| 8 | `listmonk-master` | `listmonk-master.zip` (2.62 MB) | **AGPL-3.0** | **ISOLATE** (Optional External Service) |
| 9 | `mautic-7.x` | `mautic-7.x.zip` (47.80 MB) | **GPL-3.0** | **DO NOT INTEGRATE** |
| 10 | `twenty-main` | `twenty-main.zip` (192.98 MB) | **AGPL-3.0** (w/ Enterprise exceptions) | **DO NOT INTEGRATE** (Optional External Sync) |
| 11 | `chatwoot-develop` | `chatwoot-develop.zip` (110.25 MB) | **MIT** (Core) + **Chatwoot Enterprise** | **DO NOT INTEGRATE** (v1) |
| 12 | `LeadX` | **NOT FOUND** | Unknown | **DO NOT INTEGRATE** (Absent) |
| 13 | `Sellbird (Harvey)` | **NOT FOUND** | Unknown | **DO NOT INTEGRATE** (Absent) |

---

## 2. Detailed Repository Breakdown

### 1. `crawl4ai-main` (`crawl4ai-main.zip`)
- **What exists:** Unextracted source (`pyproject.toml`, `requirements.txt`, `Dockerfile`, `docker-compose.yml`, `unclecode-litellm==1.81.13`, `aiohttp>=3.11.11`, `aiosqlite~=0.20`).
- **What works:** Listed only as an optional extra in `backend/pyproject.toml:22`; not imported anywhere in `backend/app/`.
- **What is incomplete:** No worker process or SSRF-hardened wrapper invokes it.
- **Decision (`ADAPT & ISOLATE`):** Permissive Apache-2.0 license. Run inside an isolated `W_Browser` Python worker for JS-heavy pages and LLM-ready Markdown extraction.

### 2. `scrapy-master` (`scrapy-master.zip`)
- **What exists:** Unextracted Python `Scrapy 2.20.0` (`pyproject.toml`).
- **What works:** Listed in `backend/pyproject.toml:24` optional `scraping` extra; unused in `backend/app/`.
- **What is incomplete:** No spiders or crawl queue exist.
- **Decision (`REUSE`):** BSD-3-Clause permissive license. Use as the lightweight `W_Crawl` engine for static HTML/sitemap discovery without Chromium RAM overhead.

### 3. `playwright-main` (`playwright-main.zip`)
- **What exists:** Unextracted `playwright-internal 1.66.0-next` monorepo.
- **What works:** Optional extra in `backend/pyproject.toml:23`; unused in `backend/app/`.
- **What is incomplete:** No browser pool, timeout cap, or egress sandbox exists.
- **Decision (`ISOLATE`):** Apache-2.0. Consume via Python `playwright` package only inside `W_Browser` with 30s timeout and strict network egress controls.

### 4. `crawlee-master` (`crawlee-master.zip`)
- **What exists:** Unextracted Node.js/TypeScript `@crawlee/root` monorepo.
- **What works:** Nothing; no Node worker exists.
- **Decision (`DO NOT INTEGRATE`):** Duplicates `Scrapy` + `Crawl4AI` + `Playwright` while introducing a second Node.js worker runtime.

### 5. `OpenProspector-main` (`OpenProspector-main.zip`)
- **What exists:** Unextracted `open-prospector` (`package.json`, 18 deps), MIT License.
- **What works:** Conceptually mirrored in `frontend/src/pages/ProspectsPage.tsx` and `backend/app/modules/enrichment/service.py` (both simulated).
- **What is incomplete:** No real BYO-key waterfall adapters or vault storage exist.
- **Decision (`ADAPT`):** MIT license allows safe commercial porting of its BYO-key waterfall & local-cache patterns into Python `modules/enrichment/`.

### 6. `OpenOutreach-main` (`OpenOutreach-main.zip`)
- **What exists:** Unextracted `openoutreach 0.1.0` (`pyproject.toml`), Apache-2.0.
- **What works:** Conceptually mirrored in `backend/app/modules/intelligence/service.py` (currently static heuristics).
- **What is incomplete:** No LLM research/drafting pipeline is wired.
- **Decision (`ADAPT`):** Apache-2.0 permits safe porting of its AI qualification & outreach prompt patterns into `modules/intelligence/` behind `AIGateway`.

### 7. `OpenGTM-main` (`OpenGTM-main.zip`)
- **What exists:** Unextracted monorepo (`apps/web`, 3 `docker-compose*.yml` files), **AGPL-3.0**.
- **What works:** None integrated; INFYLeADS built its own React 19 UI independently.
- **Decision (`DO NOT INTEGRATE`):** AGPL-3.0 network copyleft risk + redundant UI/backend stack.

### 8. `listmonk-master` (`listmonk-master.zip`)
- **What exists:** Unextracted Go `1.27.3` (`github.com/knadh/listmonk`), **AGPL-3.0**, Postgres-backed.
- **What works:** Nothing integrated.
- **Decision (`ISOLATE` as optional external service):** Because of AGPL-3.0, never link/embed it; if needed for high-volume newsletters, run as a separate external container invoked over REST via `ListmonkAdapter`.

### 9. `mautic-7.x` (`mautic-7.x.zip`)
- **What exists:** Unextracted PHP/Symfony + MySQL marketing suite, **GPL-3.0**.
- **What works:** Nothing integrated.
- **Decision (`DO NOT INTEGRATE`):** GPL-3.0 + heavy PHP/MySQL operational burden; superseded by native FastAPI `WorkflowEngine` + `Outreach`.

### 10. `twenty-main` (`twenty-main.zip`)
- **What exists:** Unextracted `twenty-monorepo 0.2.1` (58,856 entries, NestJS/GraphQL/Postgres/Redis), **AGPL-3.0**.
- **What works:** Nothing integrated.
- **Decision (`DO NOT INTEGRATE` into core):** AGPL-3.0 + split-brain CRM DB risk. Keep INFYLeADS's canonical Postgres CRM schema and offer an optional outbound `TwentyCRMAdapter`.

### 11. `chatwoot-develop` (`chatwoot-develop.zip`)
- **What exists:** Unextracted `@chatwoot/chatwoot 4.20.3` (Ruby 3.4 / Rails 8.0.5.2 / Sidekiq / Postgres / Redis), MIT + Enterprise License.
- **What works:** Nothing integrated.
- **Decision (`DO NOT INTEGRATE` for v1):** Excessive Rails/Sidekiq/Redis footprint for sales email replies; native `conversations` + `messages` handles v1 cleanly.

### 12 & 13. `LeadX` and `Sellbird (Harvey)`
- **What exists:** **Neither directory nor archive exists** in `INFYLeAD/` or `<workspace-parent>`.
- **Decision (`DO NOT INTEGRATE`):** Cannot audit absent code; exclude from v1 and evaluate only as `ProviderAdapter` plugins if provided later.
