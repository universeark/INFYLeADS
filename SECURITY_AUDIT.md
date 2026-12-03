# SECURITY_AUDIT.md — Defensive Application & AI Security Audit

**Audit Date:** 2026-12-03  
**Note:** No secrets were printed; no intrusive exploitation or destructive testing was performed.

---

## 1. Critical & High Security Findings

| Issue ID | Severity | Status | File / Line | Finding & Technical Explanation |
| :--- | :--- | :--- | :--- | :--- |
| `SEC-001` | **Critical** | `CONFIRMED` | `backend/app/api/v1/router.py:44-286` | **Unauthenticated Backend API:** Every FastAPI route lacks authentication, RBAC, and tenant isolation. Anyone with network access to the backend port can read, modify, or approve all leads, deals, and campaigns. |
| `SEC-002` | **Critical** | `CONFIRMED` | `backend/app/modules/discovery/service.py:18-57` | **Redirect & IPv6 SSRF Bypass:** `is_safe_public_url` (`L18-31`) only checks IPv4 via `socket.gethostbyname()`, missing IPv6 (`::1`, `fe80::`, `fc00::`) and DNS rebinding. Worse, `httpx.AsyncClient(follow_redirects=True)` (`L41`) follows `301`/`302` redirects without re-checking the redirect destination, allowing an attacker-controlled URL to redirect into `169.254.169.254` or `127.0.0.1`. |
| `SEC-003` | **High** | `CONFIRMED` | `frontend/src/pages/SecondaryPages.tsx:190-196` | **Unsafe / Non-functional BYO API Key Handling:** UI prompts users for provider API keys (`Findymail`, `Hunter`, `OpenAI`, etc.) and immediately discards them. If wired naively to Supabase tables without server-side envelope encryption (KMS/Vault/Fernet), tenant keys would be exposed in plaintext to client queries. |
| `SEC-004` | **High** | `CONFIRMED` | `backend/app/modules/discovery/service.py:44-49` | **Untrusted HTML / Stored XSS & Prompt-Injection Surface:** Raw `<title>` and regex-extracted strings from external websites are stored unescaped. When later fed to LLM prompts (qualification/drafting) without structural delimiters or sanitization, malicious webpages can inject arbitrary instructions (indirect prompt injection). |
| `SEC-005` | **High** | `CONFIRMED` | `backend/app/main.py:27-33` | **Overly Permissive CORS Methods/Headers:** `allow_credentials=True` paired with `allow_methods=["*"]` and `allow_headers=["*"]` (no CSRF token protection for cookie-based flows). |
| `SEC-006` | **Medium** | `CONFIRMED` | `frontend/src/lib/supabase.ts:3-7` | **Hardcoded Fallback Supabase URL & Publishable Key:** Publishable keys are safe in client bundles *only* when RLS is strictly enforced; however, relying on hardcoded fallbacks risks pointing dev/staging builds at production. |
| `SEC-007` | **Medium** | `CONFIRMED` | `backend/supabase_schema.sql:126-135` | **Missing Role & Organization Checks in RLS:** Current RLS uses `auth.uid() = user_id` (single-user ownership) with no `organizations`/`memberships` role enforcement for B2B team mode. |
| `SEC-008` | **Low** | `RECOMMENDATION` | `backend/` & `frontend/` | **Missing Dependency Vulnerability Scanning & Audit Logs:** Neither `pip-audit` nor `npm audit` is wired in CI, and there is no `audit_logs` table recording key access, campaign approvals, or data exports/deletions. |

---

## 2. Crawling & AI Security Checklist

- **URL Egress Restrictions:** `is_safe_public_url` MUST disable `follow_redirects` (or validate every hop via `httpx` event hook), resolve both IPv4 & IPv6 via `socket.getaddrinfo()`, pin the resolved IP on the connection to defeat DNS rebinding, and restrict ports to `80`/`443` only.
- **Prompt Injection Defense:** Strip HTML/script tags, isolate untrusted webpage text inside XML/JSON data blocks (`<untrusted_web_content>`), enforce strict Pydantic JSON output schemas, and never allow scraped text to trigger tool calls directly.
- **Data Deletion / GDPR:** Provide user account + workspace cascade deletion endpoints and an audit log of data exports.
