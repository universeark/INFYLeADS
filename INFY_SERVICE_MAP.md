# INFY_SERVICE_MAP.md — Repository Responsibility Matrix & Service Dependency Graph

**Version:** 1.0  
**Date:** 2026-12-03

---

## 1. Repository Responsibility Matrix (All 13 Claimed Components)

Based on `REPOSITORY_AUDIT.md`, 11 repositories exist as unextracted `.zip` archives and 2 (`LeadX`, `Sellbird (Harvey)`) are absent. Below is the binding architectural decision for each component:

| # | Component | Current State | Architectural Decision | Assigned Responsibility |
| :-: | :--- | :--- | :--- | :--- |
| 1 | **Crawl4AI** (`crawl4ai-main.zip`) | Unextracted | **ADOPT (Worker Library)** | AI-assisted Markdown extraction & structured JSON scraping for JS-heavy pages inside `W_Browser`. |
| 2 | **Scrapy** (`scrapy-master.zip`) | Unextracted | **ADOPT (Worker Library)** | High-throughput static HTML/sitemap crawling inside `W_Crawl` (no browser overhead). |
| 3 | **Playwright** (`playwright-main.zip`) | Unextracted | **ADOPT (Fallback Driver)** | Headless browser runtime invoked *only* by `Crawl4AI` / `W_Browser` when JS rendering is required. |
| 4 | **Crawlee** (`crawlee-master.zip`) | Unextracted | **RETIRE / DO NOT USE** | Redundant Node.js scraping runtime; fully superseded by Python `Scrapy` + `Crawl4AI`. |
| 5 | **OpenProspector** (`OpenProspector-main.zip`) | Unextracted | **PORT PATTERNS** | Port BYO-key waterfall enrichment logic & local cache patterns into `modules/enrichment/`. |
| 6 | **OpenOutreach** (`OpenOutreach-main.zip`) | Unextracted | **PORT PATTERNS** | Port AI fit-reasoning & 1:1 outreach prompt templates into `modules/intelligence/` & `outreach/`. |
| 7 | **OpenGTM** (`OpenGTM-main.zip`) | Unextracted | **REFERENCE ONLY** | Dual-mode (Personal vs B2B) UX inspiration; superseded by INFYLeADS React SPA. |
| 8 | **Listmonk** (`listmonk-master.zip`) | Unextracted | **OPTIONAL ADAPTER** | Optional external bulk-newsletter engine for high-volume opt-in lists via `CommAdapter`; not required for v1 1:1 sequences. |
| 9 | **Mautic** (`mautic-7.x.zip`) | Unextracted | **RETIRE / DO NOT USE** | Heavy PHP/MySQL stack; superseded by INFYLeADS native Workflow Engine + Outreach module. |
| 10 | **Twenty** (`twenty-main.zip`) | Unextracted | **OPTIONAL CRM SYNC** | Do not run as primary DB; expose an optional `TwentyCRMAdapter` for teams that want bi-directional sync with an external Twenty instance. |
| 11 | **Chatwoot** (`chatwoot-develop.zip`) | Unextracted | **RETIRE / OPTIONAL** | Heavy Ruby/Rails/Sidekiq/Redis stack; superseded by native `modules/inbox/` for sales replies. |
| 12 | **LeadX** | **ABSENT** | **UNVERIFIED / EXCLUDE** | No source exists in workspace. *Uncertainty:* If user supplies source later, evaluate only as an enrichment/discovery adapter. |
| 13 | **Sellbird (Harvey)** | **ABSENT** | **UNVERIFIED / EXCLUDE** | No source exists in workspace. *Uncertainty:* If user supplies source later, evaluate under `ProviderAdapter` contract. |

---

## 2. Service Dependency Graph

```mermaid
flowchart TD
  API["FastAPI Core API"] --> Auth["Auth & RBAC Middleware"]
  API --> TenantSvc["Tenant / Org Service"]
  API --> LeadSvc["Lead Pipeline Service"]
  API --> CRMSvc["CRM Service"]
  API --> WorkflowSvc["Workflow Engine"]
  API --> ApprovalSvc["Approval Service"]
  API --> AnalyticsSvc["Analytics & Billing"]

  LeadSvc --> DiscoveryQ["Queue: crawl.static / crawl.browser"]
  LeadSvc --> EnrichQ["Queue: enrich.waterfall"]
  LeadSvc --> AIQ["Queue: ai.research"]
  WorkflowSvc --> ApprovalSvc
  WorkflowSvc --> CommQ["Queue: comm.send"]
  ApprovalSvc -->|"Verified Hash Match"| CommQ

  AIQ --> AIGateway["AI Gateway (LiteLLM / SDKs)"]
  EnrichQ --> Vault["Encrypted Key Vault"]
  AIQ --> Vault
  CommQ --> Vault
```

---

## 3. Independent Scaling Profiles

| Worker Pool | Bottleneck | Concurrency & Scaling Unit | Resource Limit |
| :--- | :--- | :--- | :--- |
| **`W_Crawl` (Scrapy)** | Network I/O | Horizontal pods; high async concurrency (50–100 req/worker) | 256–512 MB RAM |
| **`W_Browser` (Crawl4AI/Playwright)** | RAM & CPU (Chromium) | Strictly capped (2–4 browser contexts/pod); auto-scale on queue depth | 1–2 GB RAM, 30s hard timeout |
| **`W_Enrich`** | External API Rate Limits | Tenant-keyed token-bucket rate limiters | 256 MB RAM |
| **`W_AI`** | LLM Latency & Token Quotas | Async HTTP worker with circuit breaker & model fallback | 256–512 MB RAM |
| **`W_Comm`** | SMTP / ESP Reputation | Per-domain / per-sender warm-up & daily send caps | 256 MB RAM |
| **`W_Analytics`** | DB Aggregation Scans | Scheduled cron + event-driven incremental rollups | 512 MB RAM |
