# REPOSITORY_AUDIT.md — Repository-by-Repository Audit (13 Components)

**Audit Date:** 2026-12-03  
**Scope:** Individual audit of all 13 claimed repositories and overlap responsibility recommendations.

---

## 1. Repository-by-Repository Audit

### 1. `chatwoot-develop` (`chatwoot-develop.zip`, 110.25 MB)
- **Origin & Version:** `chatwoot/chatwoot` (`@chatwoot/chatwoot` `4.20.3`, Ruby `3.4.13`, Rails `8.0.5.2`)
- **Purpose:** Omnichannel customer support & shared inbox platform.
- **Status:** `CONFIRMED` — Unextracted `.zip` archive; not installed or running.
- **Dependencies & DB:** Ruby 3.4, Rails 8, Node/pnpm (80 npm deps), PostgreSQL, Redis, Sidekiq.
- **API / Auth / Security / Resources:** REST + ActionCable WebSockets; Devise/API token auth; high RAM/CPU footprint (Rails + Sidekiq + Postgres + Redis); Docker Compose configs present (`docker-compose.production.yaml`).
- **INFYLeADS Integration:** None. `frontend/src/pages/InboxPage.tsx` simulates inbox threads via Supabase `inbox_threads`.
- **Overlap & Recommendation:** Overlaps with INFYLeADS `InboxPage`. **Recommendation:** Do not deploy full Chatwoot for v1; keep unified reply inbox native inside INFYLeADS (`inbox_threads` + `inbox_messages`) and integrate SMTP/IMAP webhooks directly.

### 2. `crawl4ai-main` (`crawl4ai-main.zip`, 9.58 MB)
- **Origin & Version:** `unclecode/crawl4ai` (`pyproject.toml` name `Crawl4AI`, `unclecode-litellm==1.81.13`, `aiohttp>=3.11.11`, `aiosqlite~=0.20`)
- **Purpose:** LLM-ready web crawling, Markdown conversion, and structured JSON extraction.
- **Status:** `CONFIRMED` — Unextracted `.zip` archive; listed only as an optional extra (`scraping`) in `backend/pyproject.toml:22` and never imported in `backend/app/`.
- **DB / Auth / Security / Resources:** SQLite cache; API key for Crawl4AI Cloud or local Playwright browser; high SSRF & prompt-injection exposure if given arbitrary URLs without egress filtering; medium-high RAM when spawning headless Chromium.
- **INFYLeADS Integration:** UI label `"AI Web Extractor"` in `DiscoveryPage.tsx:10` exists, but backend uses raw `httpx` regex (`discovery/service.py:34-68`).
- **Recommendation:** **Primary owner for AI-assisted page extraction** (HTML-to-Markdown + structured schema extraction) inside a dedicated worker queue.

### 3. `crawlee-master` (`crawlee-master.zip`, 52.38 MB)
- **Origin & Version:** `apify/crawlee` (`@crawlee/root`, Node.js/TypeScript monorepo)
- **Purpose:** Full-featured web scraping and browser automation framework with request queues, autoscaling, and proxy rotation.
- **Status:** `CONFIRMED` — Unextracted `.zip` archive; zero Node scraping worker exists.
- **Dependencies / DB / Resources:** Node.js, Playwright/Puppeteer, local filesystem/queue storage; medium-high CPU/RAM.
- **Overlap & Recommendation:** Overlaps heavily with `crawl4ai-main`, `scrapy-master`, and `playwright-main`. **Recommendation:** Drop `crawlee-master` from the stack to avoid maintaining a separate Node.js scraping runtime alongside Python (`FastAPI` + `Crawl4AI` + `Playwright`).

### 4. `LeadX` (**NOT FOUND**)
- **Status:** `CONFIRMED` — No directory, `.zip`, or reference exists in `INFYLeAD/` or `<workspace-parent>`.
- **Recommendation:** Remove from architecture claims or locate and place source archive if intended for evaluation.

### 5. `listmonk-master` (`listmonk-master.zip`, 2.62 MB)
- **Origin & Version:** `knadh/listmonk` (Go `1.27.3`, `github.com/knadh/listmonk`)
- **Purpose:** High-throughput self-hosted newsletter and mailing list manager.
- **Status:** `CONFIRMED` — Unextracted `.zip` archive; not compiled or running.
- **DB / Auth / Resources:** Requires PostgreSQL; HTTP Basic / OIDC auth; very low RAM/CPU (~30–50 MB binary).
- **Overlap & Recommendation:** Overlaps with `mautic-7.x` and `OpenOutreach-main`. **Recommendation:** Use **Listmonk** (or native Python SMTP/SES/Resend worker) *only* for bulk opt-in newsletters, and keep 1:1 personalized cold sequences in INFYLeADS core.

### 6. `mautic-7.x` (`mautic-7.x.zip`, 47.80 MB)
- **Origin & Version:** `mautic/mautic` (7.x branch, PHP/Symfony + 55 npm deps)
- **Purpose:** Enterprise marketing automation, lead nurturing, and campaign builder.
- **Status:** `CONFIRMED` — Unextracted `.zip` archive; not installed.
- **DB / Auth / Resources:** PHP 8+, MySQL/MariaDB, Composer, cron workers; heavy operational footprint.
- **Overlap & Recommendation:** Overlaps with `listmonk-master`, `OpenOutreach-main`, and `backend/app/modules/automation`. **Recommendation:** Do **not** embed Mautic; maintaining a PHP/MySQL stack alongside Python/Postgres adds extreme complexity with zero unique benefit over native FastAPI/Supabase workflows.

### 7. `OpenGTM-main` (`OpenGTM-main.zip`, 42.46 MB)
- **Origin & Version:** `OpenGTM` workspace (`apps/web`, desktop/mobile/agent workspace, 3 `docker-compose*.yml` files)
- **Purpose:** Agent-driven Go-To-Market workspace.
- **Status:** `CONFIRMED` — Unextracted `.zip` archive; inspired INFYLeAD's multi-mode UX concept but not integrated at code level.
- **Recommendation:** Treat as architectural reference only; keep INFYLeAD's unified React frontend as the single UI.

### 8. `OpenOutreach-main` (`OpenOutreach-main.zip`, 5.62 MB)
- **Origin & Version:** `openoutreach` `0.1.0` (`pyproject.toml`), Python AI B2B outreach agent
- **Purpose:** AI-driven B2B prospect research, fit reasoning, and email drafting.
- **Status:** `CONFIRMED` — Unextracted `.zip` archive.
- **Overlap & Recommendation:** Overlaps with `OpenProspector-main` and INFYLeAD's `intelligence`/`outreach` modules. **Recommendation:** Port its AI qualification/drafting prompt patterns into INFYLeADS `backend/app/modules/intelligence` and `outreach` with strict evidence citations.

### 9. `OpenProspector-main` (`OpenProspector-main.zip`, 2.03 MB)
- **Origin & Version:** `open-prospector` (`package.json`, 18 npm deps)
- **Purpose:** BYO-key B2B lead discovery and waterfall enrichment at vendor cost.
- **Status:** `CONFIRMED` — Unextracted `.zip` archive.
- **INFYLeADS Integration:** Conceptually mirrored in `ProspectsPage.tsx` and `backend/app/modules/enrichment/service.py` (currently simulated).
- **Recommendation:** Port its BYO-key waterfall adapter interface into `backend/app/modules/enrichment/` with encrypted per-tenant credential storage.

### 10. `playwright-main` (`playwright-main.zip`, 41.06 MB)
- **Origin & Version:** `microsoft/playwright` (`1.66.0-next`, Chromium `159.0`, Firefox `160.0`, WebKit `27.2`)
- **Purpose:** Cross-browser automation and JS-rendered page scraping.
- **Status:** `CONFIRMED` — Unextracted `.zip` archive (not needed as source repo; installed as Python package `playwright` when `scraping` extra is enabled).
- **Recommendation:** Use via `Crawl4AI` / Python `playwright` **only as a fallback** for JS-heavy SPAs inside an isolated sandboxed worker with network egress controls.

### 11. `scrapy-master` (`scrapy-master.zip`, 1.94 MB)
- **Origin & Version:** `scrapy/scrapy` (`2.20.0`, Python)
- **Purpose:** High-speed asynchronous HTTP crawling and structured spider pipelines.
- **Status:** `CONFIRMED` — Unextracted `.zip` archive.
- **Recommendation:** **Primary owner for fast static HTML crawling** (sitemaps, directories, bulk domain metadata) where headless browser rendering is unnecessary.

### 12. `twenty-main` (`twenty-main.zip`, 192.98 MB)
- **Origin & Version:** `twentyhq/twenty` (`twenty-monorepo` `0.2.1`, 58,856 entries)
- **Purpose:** Open-source modern CRM (companies, people, opportunities, pipelines).
- **Status:** `CONFIRMED` — Unextracted `.zip` archive.
- **DB / Resources:** NestJS/TypeScript, GraphQL, PostgreSQL, Redis; very heavy monorepo.
- **Overlap & Recommendation:** Overlaps with INFYLeADS `PipelinePage`, `ProspectsPage`, and `CompaniesPage`. **Recommendation:** Keep CRM entities native in INFYLeADS's Postgres/Supabase canonical schema rather than running Twenty as a separate database-owning monolith.

### 13. `Sellbird (Harvey)` (**NOT FOUND**)
- **Status:** `CONFIRMED` — No directory, `.zip`, or source code exists in `INFYLeAD/` or `<workspace-parent>`.

---

## 2. Responsibility Ownership Recommendations (Overlapping Domains)

| Domain | Overlapping Candidates | Recommended Owner | Rationale |
| :--- | :--- | :--- | :--- |
| **Crawling & Extraction** | Crawl4AI, Crawlee, Scrapy, Playwright | **Scrapy** (static bulk) + **Crawl4AI + Playwright** (AI/JS pages) | Keeps 100% Python worker stack; eliminates Node `Crawlee` runtime duplication. |
| **Outreach & Campaigns** | Listmonk, Mautic, OpenOutreach | **INFYLeADS Core** (1:1 AI sequences) + optional **Listmonk** (bulk newsletters) | Eliminates heavy PHP/MySQL `Mautic`; preserves human-in-the-loop approval & unified tracking. |
| **CRM & Prospecting** | Twenty CRM, LeadX, OpenProspector | **INFYLeADS Canonical Postgres Schema** + **BYO-Key Enrichment Adapters** | Prevents split-brain contact/deal records across multiple databases. |
