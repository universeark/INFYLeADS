# INFY_SECURITY_ARCHITECTURE.md — Multi-Tenant Security & Compliance Blueprint

---

## 1. Tenant Isolation & RBAC

- **Dual-Layer Isolation:**
  1. **API Layer:** Every endpoint verifies the Supabase JWT (`Authorization: Bearer`), resolves `user_id`, validates `X-Org-Id` against `memberships(org_id, user_id)`, and injects `TenantContext(org_id, user_id, role)` into every SQLAlchemy query.
  2. **Database Layer:** PostgreSQL RLS policies enforce `exists (select 1 from memberships m where m.org_id = table.org_id and m.user_id = auth.uid())`.
- **RBAC Matrix:**
  - `owner`: Billing, org deletion, key management, approvals, all CRUD.
  - `admin`: Key management, workflow publish, approvals, all CRUD.
  - `member`: Discovery, enrichment, deals, draft creation, inbox replies (gated by approval).
  - `viewer`: Read-only dashboards, leads, analytics.

---

## 2. Secret Management & BYO API Credential Encryption

- **Fixes `SEC-003` (`SecondaryPages.tsx:190-196`):** Frontend sends raw BYO keys *only* over HTTPS to `PUT /api/v1/integrations/{provider}/credential`.
- **Envelope Encryption:** Backend generates a per-record Data Encryption Key (DEK) or uses `AES-256-GCM` / Fernet wrapped by a master Key Encryption Key (KEK via KMS or `VAULT_MASTER_KEY` env secret), storing `(ciphertext, key_last4, kms_key_version)` in `api_credentials`.
- Plaintext keys are **never** returned to the frontend (`GET /integrations` returns `configured: true, key_last4: "8f2a"`), never logged, and decrypted in-memory only inside `W_Enrich` / `W_AI` / `W_Comm` at execution time.

---

## 3. SSRF, XSS, Webhook & Prompt-Injection Controls

- **SSRF Protection (`discovery/service.py`):**
  1. Allow `http`/`https` schemes and ports `80`/`443` only.
  2. Resolve all `A` and `AAAA` records via `socket.getaddrinfo()`; reject any loopback, private (`10/8`, `172.16/12`, `192.168/16`, `fc00::/7`), link-local (`169.254/16`, `fe80::/10`), multicast, or reserved IP.
  3. **Disable `follow_redirects=True`** (or validate every redirect hop through the same IPv4/IPv6 check) and pin the resolved IP to prevent DNS rebinding.
- **Webhook Verification:** Verify HMAC-SHA256 signatures + timestamp replay window (`<= 5 min`) on Stripe and email provider webhooks.
- **Consent, Suppression & Retention:** `suppression_list` checked atomically before every outbound message; one-click unsubscribe header (`List-Unsubscribe`) mandatory; org deletion cascades all tenant rows and audit-logs the erasure.
- **Backup Security:** Automated daily encrypted PostgreSQL snapshots (`AES-256` at rest) with 30-day retention and quarterly restore drills.
