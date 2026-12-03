# RISK_REGISTER.md — Technical, Security, Legal & Product Risk Register

**Audit Date:** 2026-12-03

---

| Risk ID | Category | Likelihood | Impact | Severity | Evidence / Trigger | Mitigation |
| :--- | :--- | :---: | :---: | :---: | :--- | :--- |
| `RISK-01` | **Security** | High | Critical | **Critical** | Unauthenticated FastAPI routes (`router.py:44-286`) | Enforce JWT + `org_id` RBAC before exposing backend publicly (`T-02`). |
| `RISK-02` | **Security** | High | Critical | **Critical** | Redirect & IPv6 SSRF in `discovery/service.py:18-57` | Disable auto-redirects, validate IPv4/IPv6 via `getaddrinfo`, pin IP (`T-03`). |
| `RISK-03` | **Legal / License** | Medium | Critical | **High** | `OpenGTM`, `Twenty`, `Listmonk` (AGPL-3.0) & `Mautic` (GPL-3.0) | Do not embed AGPL/GPL code; reuse only MIT/Apache-2.0/BSD-3 libs (`OpenProspector`, `OpenOutreach`, `Crawl4AI`, `Scrapy`, `Playwright`). |
| `RISK-04` | **Data Integrity** | High | High | **High** | Split-brain Supabase vs SQLite schemas + global text PK collisions | Consolidate onto single Alembic-managed Postgres schema with UUIDs (`T-01`). |
| `RISK-05` | **Product Trust** | High | High | **High** | Simulated enrichment/discovery/keys (`store.tsx`, `SecondaryPages.tsx`) | Wire real vault + real workers (`T-04`, `T-07`, `T-08`) before commercial launch. |
| `RISK-06` | **AI Safety** | Medium | High | **High** | Prompt injection from crawled HTML & unverified AI claims | Strict `<untrusted_source_data>` isolation + `source_url` validator (`T-06`). |
| `RISK-07` | **Infrastructure** | Medium | Medium | **Medium** | Chromium OOM killing API server if run in-process | Isolate `Crawl4AI`/`Playwright` into dedicated `W_Browser` worker (`T-07`). |
| `RISK-08` | **Deliverability** | Medium | High | **High** | Sending without consent/suppression or approval payload binding | Enforce `suppression_list` + `payload_sha256` gate in `W_Comm` (`T-10`, `T-11`). |
