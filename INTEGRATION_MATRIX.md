# INTEGRATION_MATRIX.md — End-to-End 16-Step Workflow & Integration Audit

**Audit Date:** 2026-12-03

---

## 1. End-to-End 16-Step User Workflow Verification

| Step | Workflow Stage | Implemented? | Relevant Files | Backend / DB / External Reality | Test Evidence |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | **User Registration** | **Yes (Supabase)** | `frontend/src/pages/AuthPage.tsx:49-65`, `store.tsx:142-160` | Real `supabase.auth.signUp()` & session listener. | Manual/build verified; no automated E2E test. |
| 2 | **Workspace Creation** | **Partial** | `store.tsx:121-125, 220-230`, `supabase_schema.sql:10-16` | Uses client fallback `INITIAL_WORKSPACES`; no UI or API to create new workspaces; global PK `ws-b2b` risks collision. | `test_health_and_seed_endpoints` (backend SQLite only). |
| 3 | **Provider Connection (BYO Keys)** | **No (UI Mock)** | `SecondaryPages.tsx:190-196`, `store.tsx:415-424` | Key input is **discarded** (`setApiKeyInput('')`); only `configured: boolean` is toggled. | None. |
| 4 | **Lead Discovery** | **Simulated** | `DiscoveryPage.tsx`, `store.tsx:308-338`, `discovery/service.py:64-103` | Frontend uses `setTimeout(1200)` fake completion; backend only fetches domain `<title>`/`mailto` or returns 2 fake leads. | None for background job execution. |
| 5 | **Data Extraction** | **Partial (Regex Only)** | `backend/app/modules/discovery/service.py:34-61` | Basic `httpx` + regex `<title>` & emails; `Crawl4AI`/`Scrapy`/`Playwright` are not wired. | None. |
| 6 | **Lead Verification** | **No (Simulated)** | `enrichment/service.py:40-62`, `store.tsx:275-293` | Hardcodes `email_verified=True` without MX, SMTP, or third-party verification. | `test_prospect_create_and_enrich_waterfall` (tests mock). |
| 7 | **Data Enrichment** | **No (Simulated)** | `enrichment/service.py:20-62`, `store.tsx:275-293` | Synthesizes `${first}@${domain}` locally; local cache check works in SQLite. | `test_prospect_create_and_enrich_waterfall`. |
| 8 | **Duplicate Detection** | **Partial (SQLite Only)** | `enrichment/service.py:21-38` | Checks `company_domain` cache in SQLite; Supabase `prospects` has no unique `(user_id, email)` or dedupe constraint. | None. |
| 9 | **CRM Insertion** | **Partial** | `ProspectsPage.tsx`, `PipelinePage.tsx`, `store.tsx:295-350` | Quick Capture & stage moves write to Supabase `prospects`/`deals`; no Deal creation UI. | `test_crm_deal_stage_and_campaign_approve` (backend). |
| 10 | **AI Research** | **No** | `backend/app/modules/intelligence/service.py` | No LLM research; static verdicts only. | None. |
| 11 | **Lead Scoring** | **Heuristic Only** | `intelligence/service.py:1-17` | Keyword-matching on title + signal count; frontend Quick Capture hardcodes `icp_score: 78`. | Covered indirectly in `test_api.py`. |
| 12 | **Communication Draft Creation** | **No (Static)** | `InboxPage.tsx:117-123`, `CampaignsPage.tsx` | No campaign/draft generator UI or AI drafting endpoint. | None. |
| 13 | **Human Approval** | **Partial (DB Only)** | `CampaignsPage.tsx:85-92`, `router.py:203-213` | Updates `pending_drafts=0` and `status='active'` in DB; sends zero actual emails. | `test_crm_deal_stage_and_campaign_approve`. |
| 14 | **Communication Tracking** | **No** | `backend/app/modules/outreach/` (empty) | No SMTP/Resend/SES transport, open/click pixel, or bounce webhook. | None. |
| 15 | **Conversation Management** | **Partial (DB Only)** | `InboxPage.tsx`, `store.tsx:370-402` | Appends replies to `inbox_threads.messages` in Supabase; no inbound email/IMAP sync. | None. |
| 16 | **Analytics** | **Partial / Buggy** | `OverviewPage.tsx`, `SecondaryPages.tsx:86-174` | Computes KPIs from in-memory/Supabase rows; `AnalyticsPage` engine filter strings mismatch `DiscoveryPage` (`0` counts). | None. |
