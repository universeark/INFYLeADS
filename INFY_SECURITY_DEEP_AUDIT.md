# INFY_SECURITY_DEEP_AUDIT.md — Independent Deep Security Audit

**Audit Date:** 2026-12-03

---

## 1. Critical & High Security Findings

| ID | Severity | File & Line | Evidence & Risk | Recommended Fix |
| :--- | :---: | :--- | :--- | :--- |
| `SEC-IND-01` | **Critical** | `backend/app/core/config.py:13`, `security.py:181` | **`require_auth` defaults to `False`.** If deployed without setting `REQUIRE_AUTH=true`, all unauthenticated requests fall back to `dev-local-user` (`owner` of `ws-b2b`). | Default `require_auth = True`; allow bypass *only* when `app_env == "test"` or explicit `ALLOW_INSECURE_DEV_AUTH=true`. |
| `SEC-IND-02` | **Critical** | `backend/app/api/v1/router.py:553-555` | **Unauthenticated webhook bypass:** `if settings.email_webhook_secret and not verify_hmac_signature(...)` skips verification completely when `EMAIL_WEBHOOK_SECRET` is empty, allowing any attacker to poison any org's `suppression_list`. | Require `EMAIL_WEBHOOK_SECRET` (fail closed `503` if unconfigured) and enforce timestamp replay protection. |
| `SEC-IND-03` | **High** | `backend/app/core/security.py:39-84`, `config.py:31-39` | **Custom `SecretVault` crypto + ephemeral key loss:** Rolls custom PBKDF2 + SHA-256 CTR + HMAC instead of standard `cryptography.hazmat` `AESGCM`/`Fernet`, AND `effective_vault_key()` generates a random per-process key when `VAULT_MASTER_KEY` is unset (making stored DB credentials undecryptable after restart). | Install `cryptography`, switch `SecretVault` to `AESGCM` / `MultiFernet` (supporting key rotation), and fail startup in non-dev if `VAULT_MASTER_KEY` is missing. |
| `SEC-IND-04` | **High** | `backend/app/modules/ai_gateway/service.py:92-128` | **Live LLM methods are no-op stubs:** `_try_gemini` and `_try_openai` send HTTP requests (or fail) and unconditionally `return None` without parsing JSON responses. | Implement strict JSON extraction + Pydantic validation in `_try_gemini` / `_try_openai` and test with `respx`. |
| `SEC-IND-05` | **Medium** | `backend/app/core/security.py:143` | **Unbounded `_TOKEN_CACHE` dict:** In-memory JWT cache has no `max_size` eviction, risking unbounded memory growth under high traffic. | Replace with `cachetools.TTLCache(maxsize=2048, ttl=60)` or Redis. |
| `SEC-IND-06` | **Medium** | `backend/app/modules/discovery/service.py:48-55` | **DNS Rebinding window (TOCTOU):** `is_safe_public_url` resolves DNS separately from `httpx.AsyncClient.get()`. | Pin the validated IP on the transport connection or use an egress proxy. |

---

## 2. Verified Controls
- `SecretVault` encrypt/decrypt/masking does not leak plaintext in `PUT /integrations/{id}/credential` responses.
- `is_safe_public_url` blocks `127.0.0.1`, `::1`, `169.254.169.254`, `localhost`, `ftp://`, and non-80/443 ports; `safe_http_get` disables `follow_redirects=True`.
- `verify_approval_for_execution` rejects tampered payloads with `409 APPROVAL_PAYLOAD_MISMATCH`.
