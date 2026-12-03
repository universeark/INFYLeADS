# SECURITY_FINDINGS.md — Threat Model & Prioritized Security Findings

**Audit Date:** 2026-12-03

---

## 1. Confirmed Security Findings

| ID | Severity | Status | Exact Location | Evidence & Technical Risk | Remediation |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `SEC-001` | **Critical** | `CONFIRMED` | `backend/app/api/v1/router.py:44-286` | All 19 endpoints lack JWT authentication, RBAC, and tenant filtering; any caller can read/write/approve any record. | Add Supabase JWT verification + `org_id` membership check on every route. |
| `SEC-002` | **Critical** | `CONFIRMED` | `backend/app/modules/discovery/service.py:18-57` | `is_safe_public_url` resolves IPv4 only (`gethostbyname`) and `httpx.AsyncClient(follow_redirects=True)` follows 302 redirects without re-validating target IPs (bypass to `169.254.169.254`, `::1`, `127.0.0.1`). | Use `getaddrinfo()` (IPv4+IPv6), reject private/reserved CIDRs, disable `follow_redirects`, pin resolved IP. |
| `SEC-003` | **High** | `CONFIRMED` | `frontend/src/pages/SecondaryPages.tsx:190-196` | BYO API keys entered in Integrations modal are discarded (`setApiKeyInput('')`); no encrypted credential vault exists. | Build `api_credentials` table with `AES-256-GCM`/Fernet envelope encryption; return `key_last4` only. |
| `SEC-004` | **High** | `CONFIRMED` | `backend/app/modules/discovery/service.py:44-49` | Untrusted `<title>`/emails stored unescaped; no HTML sanitization or prompt-injection delimiters before future LLM use. | Strip HTML, sanitize text, isolate inside `<untrusted_source_data>` delimiters, enforce Pydantic output schemas. |
| `SEC-005` | **High** | `CONFIRMED` | `backend/app/main.py:27-33` | `allow_credentials=True` with `allow_methods=["*"]`, `allow_headers=["*"]` and no rate limiting (`router.py:114`). | Restrict methods/headers, use Bearer JWT (no cookies), add `slowapi` Redis rate limits. |
| `SEC-006` | **Medium** | `CONFIRMED` | `backend/supabase_schema.sql:126-135` | RLS uses `user_id` only; no `organizations`/`memberships` RBAC or `audit_logs` table. | Migrate to `org_id` membership-based RLS + `audit_logs`. |
| `SEC-007` | **Medium** | `CONFIRMED` | `backend/app/core/database.py` & `supabase_schema.sql` | No `suppression_list`, consent tracking, or org data-deletion cascade audit. | Add `suppression_list` checked atomically before every send + GDPR delete endpoint. |
