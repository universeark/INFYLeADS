# FRONTEND_UX_AUDIT.md — Frontend, UX & Public Website Audit

**Audit Date:** 2026-12-03  
**Scope:** React SPA (`frontend/src/`) and Public Site (`https://infyleads.vercel.app/`)

---

## 1. Page-by-Page Implementation & UX Status

| Page | File | Status | Key Gaps |
| :--- | :--- | :--- | :--- |
| **Welcome / Landing** | `frontend/src/pages/WelcomePage.tsx` | Live | Static customer quotes (`L560-579`); pricing CTAs route to `/auth` (no billing flow); missing `/privacy` & `/terms` legal pages. |
| **Login / Sign Up** | `frontend/src/pages/AuthPage.tsx` | Live (Supabase Auth) | Missing password reset ("Forgot password?"), OAuth login, and mobile `Lightfall` DPR throttling (`L79-87`). |
| **Dashboard Overview** | `frontend/src/pages/OverviewPage.tsx` | Live (Derived) | Historical chart (`L67-79`) and monthly flow (`L115-128`) are synthetic approximations from current totals rather than time-series snapshots. |
| **Lead Discovery** | `frontend/src/pages/DiscoveryPage.tsx` | **Simulated** | `runDiscoveryJob` fakes completion via `setTimeout(..., 1200)` (`store.tsx:330`); silent return on empty input (`L43, 50`). |
| **Prospects** | `frontend/src/pages/ProspectsPage.tsx` | **Simulated Enrich** | `enrichProspect` fabricates `${first}@${domain}` (`store.tsx:278`); no pagination/server search; `<tr>` needs `role="button"` (`L85-95`). |
| **Companies** | `frontend/src/pages/SecondaryPages.tsx` | In-Memory Derived | Read-only grouping by `company_domain` (`L15-84`). |
| **CRM Pipeline** | `frontend/src/pages/PipelinePage.tsx` | DB-Backed Move Only | Cannot create, edit, delete, or drag-and-drop deals; `lost` stage excluded (`L8-14`). |
| **Campaigns** | `frontend/src/pages/CampaignsPage.tsx` | **Simulated** | Cannot create campaigns or edit drafts; `approveCampaignDrafts` sends no actual emails (`store.tsx:352-368`). |
| **Unified Inbox** | `frontend/src/pages/InboxPage.tsx` | **Simulated** | `sendThreadReply` appends locally/DB only; `"Regenerate"` resets text (`L117-123`) without AI; empty state uses raw `<h1>` (`L29`). |
| **Automations** | `frontend/src/pages/AutomationsPage.tsx` | **Toggle Only** | Cannot build/edit workflows; enabling has no execution engine. |
| **Analytics** | `frontend/src/pages/SecondaryPages.tsx` | Partial / **Bug** | Engine string filters (`L99-113`) do not match `DiscoveryPage.tsx:10-14` (`'Dynamic Browser Engine'`, `'Fast HTML Spider'`), causing 0 counts. |
| **BYO Keys** | `frontend/src/pages/SecondaryPages.tsx` | **Critical Gap** | `handleSaveKey` (`L190-196`) discards the entered API key (`setApiKeyInput('')`) and only flips `configured: true`. |
| **Settings** | `frontend/src/pages/SecondaryPages.tsx` | Partial | Only workspace mode toggle works; runtime/guardrails cards are static (`L306-340`). |
| **Billing** | — | **Missing** | No billing/subscription route or Stripe integration exists. |

---

## 2. Prioritized Frontend, UX & Public Website Findings

| Issue ID | Severity | Status | File / Line | Finding |
| :--- | :--- | :--- | :--- | :--- |
| `FE-001` | **Critical** | `CONFIRMED` | `frontend/src/pages/SecondaryPages.tsx:190-196` | **API keys are discarded on save:** `IntegrationsPage` modal collects an API key and clears it without encrypting or storing it anywhere. |
| `FE-002` | **High** | `CONFIRMED` | `frontend/src/lib/store.tsx:275-368` | **Silent Supabase write failures:** `.insert()` / `.update()` calls never inspect `{ error }`, showing success toasts even if RLS or schema rejects writes. |
| `FE-003` | **High** | `CONFIRMED` | `frontend/src/pages/SecondaryPages.tsx:99-113` | **Analytics chart filter mismatch:** `'browser engine'` / `'fast spider'` filters fail to match `'Dynamic Browser Engine'` / `'Fast HTML Spider'` from `DiscoveryPage.tsx:10-14`. |
| `FE-004` | **High** | `CONFIRMED` | `frontend/src/pages/WelcomePage.tsx` | **Public website missing legal pages & real demo proof:** No Privacy Policy or Terms of Service routes; advertised $0.02 enrichment and 20+ providers are simulated in the app. |
| `FE-005` | **Medium** | `CONFIRMED` | `frontend/src/components/ui/Primitives.tsx:325-410` | **Missing modal/drawer focus trap:** `Modal` and `Drawer` lack focus trapping and focus restoration on close. |
| `FE-006` | **Medium** | `CONFIRMED` | `frontend/public/sitemap.xml:8-27`, `RouteSeo.tsx:9-70` | **Sitemap indexes auth-gated routes:** `/dashboard`, `/discovery`, `/prospects`, `/pipeline` redirect crawlers to `/auth`, while `/auth` is missing from `RouteSeo`. |
| `FE-007` | **Medium** | `CONFIRMED` | `frontend/src/components/layout/AppShell.tsx:332` | **Mobile viewport height:** Uses `h-screen` instead of `h-dvh`, risking bottom clipping on mobile Safari/Chrome. |
| `FE-008` | **Low** | `CONFIRMED` | `frontend/src/components/layout/AppShell.tsx:622-646` | **Toast icon mismatch:** All toasts render green `CheckCircle2` regardless of `tone` (`info`/`warning`). |
