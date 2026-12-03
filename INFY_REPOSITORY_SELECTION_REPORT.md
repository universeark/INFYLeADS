# INFY_REPOSITORY_SELECTION_REPORT.md — Phase 8 Repository Selection Matrix

**Date:** 2026-12-03

| Repository | Availability | License | Overlap | Integration Cost | Classification | Rationale |
| :--- | :--- | :--- | :--- | :---: | :--- | :--- |
| `scrapy-master` | `.zip` (1.9 MB) | BSD-3-Clause | `Crawl4AI`/`Crawlee` | Low | **Integrate** (Worker) | Fastest Python static HTML crawler; commercial-safe. |
| `crawl4ai-main` | `.zip` (9.6 MB) | Apache-2.0 | `Crawlee`/`Scrapy` | Medium | **Use as isolated service** | AI Markdown/JSON extraction in `W_Browser` worker. |
| `playwright-main` | `.zip` (41 MB) | Apache-2.0 | `Crawlee` | Medium | **Use as isolated service** | Headless browser fallback for JS SPAs only. |
| `OpenProspector-main` | `.zip` (2.0 MB) | MIT | `enrichment/` | Low | **Reuse selected components** | BYO-key waterfall & cache patterns ported to Python. |
| `OpenOutreach-main` | `.zip` (5.6 MB) | Apache-2.0 | `AIGateway` | Low | **Reuse selected components** | AI fit-reasoning & outreach prompt patterns. |
| `listmonk-master` | `.zip` (2.6 MB) | **AGPL-3.0** | `Mautic`/native | Medium | **Keep as optional adapter** | AGPL-3.0 requires strict external HTTP isolation. |
| `twenty-main` | `.zip` (193 MB) | **AGPL-3.0** | Native CRM | High | **Keep as optional adapter** | Avoid split-brain CRM & AGPL-3.0; optional `CRMAdapter`. |
| `crawlee-master` | `.zip` (52 MB) | Apache-2.0 | `Scrapy`/`Crawl4AI` | High | **Exclude** | Redundant Node.js runtime. |
| `mautic-7.x` | `.zip` (48 MB) | **GPL-3.0** | Native Workflows | Very High | **Exclude** | GPL-3.0 + heavy PHP/MySQL stack. |
| `OpenGTM-main` | `.zip` (42 MB) | **AGPL-3.0** | INFYLeADS UI | High | **Exclude** | AGPL-3.0 + redundant UI/backend. |
| `chatwoot-develop` | `.zip` (110 MB) | MIT / Enterprise | Native Inbox | High | **Exclude** (v1) | Heavy Rails/Sidekiq/Redis stack. |
| `LeadX` | **Absent** | Unknown | Unknown | — | **Exclude** | Not present in workspace. |
| `Sellbird (Harvey)` | **Absent** | Unknown | Unknown | — | **Exclude** | Not present in workspace. |
