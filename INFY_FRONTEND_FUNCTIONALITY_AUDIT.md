# INFY_FRONTEND_FUNCTIONALITY_AUDIT.md — Frontend & User Journey Audit

**Audit Date:** 2026-12-03

---

## 1. Route & Journey Verification

| User Journey | Route / File | Actual Behavior | Status |
| :--- | :--- | :--- | :---: |
| **Authentication & Reset** | `/auth` (`AuthPage.tsx`) | Real Supabase `signInWithPassword`, `signUp`, and `resetPasswordForEmail`. | **VERIFIED** |
| **Overview Dashboard** | `/dashboard` (`OverviewPage.tsx`) | Computes KPIs from `store.tsx` state; shows 0-state onboarding when empty. | **VERIFIED** (Derived) |
| **Lead Discovery** | `/discovery` (`DiscoveryPage.tsx`, `store.tsx:308-338`) | **Still simulated:** `runDiscoveryJob` uses `setTimeout(..., 1200)` and hardcodes `found_count: 14`; never calls `POST /api/v1/discovery/jobs`. | **NOT IMPLEMENTED** (Backend link missing) |
| **Lead Management** | `/prospects` (`ProspectsPage.tsx`, `store.tsx:275-293`) | **Still simulated:** `enrichProspect` synthesizes `${first}@${domain}` locally; never calls `POST /api/v1/prospects/{id}/enrich`. | **NOT IMPLEMENTED** (Backend link missing) |
| **CRM Pipeline & Tasks** | `/pipeline` (`PipelinePage.tsx`) | Stage move updates Supabase `deals`; **missing New Deal modal, Task UI, and Deal edit/delete**. | **PARTIALLY VERIFIED** |
| **Campaigns & Approvals** | `/campaigns` (`CampaignsPage.tsx`) | Approves in Supabase flag only; **no New Campaign modal, no `/approvals` queue UI, no real email send**. | **PARTIALLY VERIFIED** |
| **AI Workspace / Inbox** | `/inbox` (`InboxPage.tsx`) | `Regenerate` resets to static draft string (`L117-123`); never calls `AIGateway`. | **NOT IMPLEMENTED** |
| **Integrations (BYO Keys)** | `/integrations` (`SecondaryPages.tsx`, `store.tsx:433-463`) | Calls `PUT /api/v1/integrations/{id}/credential` when `backendOnline`; warns when backend offline (no silent discard). | **PARTIALLY VERIFIED** |
| **Workflows** | `/automations` (`AutomationsPage.tsx`) | Toggle only; **no Visual Workflow Builder or Execution History / Cancel UI**. | **PARTIALLY VERIFIED** |
| **Analytics** | `/analytics` (`SecondaryPages.tsx:99-113`) | Engine filter bug fixed (`extractor`, `browser`, `spider`, `capture`). | **VERIFIED** (Build) |
| **Orgs, Settings & Billing** | `/settings` (`SecondaryPages.tsx`) | Mode switch works; **no Org Members/Invites UI, no Usage/Billing page**. | **PARTIALLY VERIFIED** |
