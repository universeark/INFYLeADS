# INFY_REPOSITORY_INTEGRATION_VERIFICATION.md — Independent 13-Repo Verification Matrix

**Audit Date:** 2026-12-03

| # | Repository | Source Present? | Integrated? | Adapter Implemented? | Working Exec Path? | Central DB Comm? | Auth/Perms Enforced? | Errors/Retries? | Tests Present? | Deployed / Local? | Duplicates Another System? |
| :-: | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| 1 | `chatwoot-develop` | `.zip` only (110 MB) | **No** | No | No | No | No | No | No | Neither | Duplicates native `InboxThread` |
| 2 | `crawl4ai-main` | `.zip` only (9.6 MB) | **No** | Protocol only (`adapters/base.py`) | No | No | N/A | No | No | Neither | Overlaps `Scrapy`/`Crawlee`/`Playwright` |
| 3 | `crawlee-master` | `.zip` only (52 MB) | **No** | No | No | No | N/A | No | No | Neither | Duplicates `Crawl4AI` + `Scrapy` |
| 4 | `LeadX` | **Absent** | **No** | No | No | No | N/A | No | No | Neither | Unknown |
| 5 | `listmonk-master` | `.zip` only (2.6 MB) | **No** | Protocol only (`CommAdapter`) | No | No | No | No | No | Neither | Overlaps `Mautic`/native outreach |
| 6 | `mautic-7.x` | `.zip` only (48 MB) | **No** | No | No | No | No | No | No | Neither | Overlaps `Listmonk`/native workflows |
| 7 | `OpenGTM-main` | `.zip` only (42 MB) | **No** | No | No | No | No | No | No | Neither | Overlaps INFYLeADS UI |
| 8 | `OpenOutreach-main` | `.zip` only (5.6 MB) | **No** | No | No | No | N/A | No | No | Neither | Overlaps `AIGateway`/`intelligence` |
| 9 | `OpenProspector-main` | `.zip` only (2.0 MB) | **No** | Protocol only (`EnrichmentAdapter`) | No | No | N/A | No | No | Neither | Overlaps `enrichment/service.py` |
| 10 | `playwright-main` | `.zip` only (41 MB) | **No** | No | No | No | N/A | No | No | Neither | Used by `Crawl4AI`/`Crawlee` |
| 11 | `scrapy-master` | `.zip` only (1.9 MB) | **No** | Protocol only (`CrawlerAdapter`) | No | No | N/A | No | No | Neither | Overlaps `Crawl4AI`/`Crawlee` |
| 12 | `twenty-main` | `.zip` only (193 MB) | **No** | No | No | No | No | No | No | Neither | Duplicates native `deals`/`prospects` |
| 13 | `Sellbird (Harvey)` | **Absent** | **No** | No | No | No | N/A | No | No | Neither | Unknown |

**Conclusion (`CONFIRMED`):** Zero of the 13 repositories are currently integrated at runtime. Only `Protocol` stubs in `backend/app/adapters/base.py` and native Python `httpx` fallback logic exist.
