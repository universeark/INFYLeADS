# INFYLeAD Backend (API Contract & Architecture Skeleton)

This directory defines the **100% Docker-free** FastAPI backend structure and typed API contracts (`app/schemas/contracts.py` & `app/api/v1/router.py`) that power the INFYLeAD frontend.

## Architecture
- **Zero Docker:** Runs natively on Python 3.11+ with embedded **SQLite (WAL mode)** by default (and optional PostgreSQL via `DATABASE_URL`).
- **Modular Domain Packages (`app/modules/`):**
  - `discovery/` — Crawl4AI, Crawlee, Playwright, Scrapy, SearXNG
  - `enrichment/` — OpenProspector 20+ BYO-key waterfall + zero-waste cache
  - `intelligence/` — OpenOutreach AI ICP verdicts + Sellbird local AI research/drafting
  - `warehouse/` — OpenGTM Company / Person / Employment / Observations
  - `crm/` — Twenty-style custom objects, Kanban pipeline, deals
  - `outreach/` — Listmonk/Mautic-style campaigns, sequences, approval queue
  - `inbox/` — Chatwoot-style 3-column omnichannel reply inbox
  - `automation/` — Trigger → Condition → Action workflow engine
