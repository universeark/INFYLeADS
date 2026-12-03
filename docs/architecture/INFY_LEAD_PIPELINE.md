# INFY_LEAD_PIPELINE.md — 10-Stage Lead Intelligence Pipeline

**Design Principle:** **Data Verification** (technical truth: syntax, MX, SMTP, deliverability) is strictly separated from **Business Qualification** (ICP fit, buying signals, AI research verdict).

---

## 1. End-to-End Pipeline Flow

```mermaid
flowchart LR
  S1["1. Search Config"] --> S2["2. Discovery\n(Scrapy / Crawl4AI)"]
  S2 --> S3["3. Normalization"]
  S3 --> S4["4. Deduplication"]
  S4 --> S5["5. Enrichment\n(BYO Waterfall + Cache)"]
  S5 --> S6["6. Data Verification\n(MX / SMTP / Bounce Check)"]
  S6 --> S7["7. AI Research\n(Evidence-Cited)"]
  S7 --> S8["8. Business Qualification\n(ICP Score & Verdict)"]
  S8 --> S9["9. Human Review\n(Approval Gate)"]
  S9 --> S10["10. CRM Sync\n(Deals / Twenty)"]
```

---

## 2. Stage-by-Stage Engineering Contract

| Stage | Inputs | Outputs | Validation & State Transition | Error / Retry / Idempotency | Audit & Cost Tracking |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1. Search Config** | `query`, `target_type`, `engine`, `max_results`, `icp_criteria` | Validated `DiscoveryJob(queued)` | Pydantic bounds (`query` 2–500 chars); plan quota check | `Idempotency-Key` prevents duplicate job creation | `audit_logs(discovery.requested)`; `$0` |
| **2. Discovery** | `DiscoveryJob` | Raw `sources[]` + extracted candidate records | SSRF-safe URL check; non-empty extracted domain/entity; `queued -> running -> completed\|failed` | 3x exp backoff on 5xx/timeout; static -> `Scrapy`, JS -> `Crawl4AI+Playwright` | `usage_records(crawl_page \| browser_render)` |
| **3. Normalization** | Raw candidate JSON | Canonical `domain` (lowercase, punycode, no `www.`), trimmed `full_name`, lowercase `email` | Strict domain regex & RFC 5322 email syntax check | Deterministic pure function; safe to replay | Logged on `sources.content_hash` |
| **4. Deduplication** | Normalized company & contact | Existing or newly upserted `companies`, `contacts`, `leads` | `ON CONFLICT (org_id, domain)` & `ON CONFLICT (org_id, email)` | Idempotent upserts; merges new `sources` without overwriting verified fields | `activities(lead.deduplicated)` |
| **5. Enrichment** | `contact_id`, `company_domain` | `enrichment_records` + populated `email`/`linkedin_url`/`title` | Check `enrichment_records` cache (`expires_at > now()`) **first** ($0); otherwise run BYO waterfall | 4x backoff; advances to next provider on 404/429; key `(org_id, contact_id, provider)` | `usage_records(enrich_call, cost_usd)` |
| **6. Data Verification** | `contact.email` | `verification_records(valid\|catch_all\|invalid)` + `leads.verification_state` | Syntax + DNS MX + SMTP/provider check; **does not touch `icp_score`** | 3x backoff on DNS/SMTP greylist; idempotent per `(org_id, email, day)` | `usage_records(verify_call, cost_usd)` |
| **7. AI Research** | `company`, `contact`, `sources[]` | Structured `verdict_evidence[]` with `source_url` | Rejects claims lacking a verified `source_url` from `sources[]`; prompt-injection sanitization | 3x backoff + model fallback (`Gemini -> OpenAI -> Anthropic`) | `usage_records(ai_tokens, cost_usd)` |
| **8. Qualification** | Research evidence + `icp_criteria` | `icp_score (0-100)`, `qualification_state (qualified\|disqualified)` | Only runs on `verification_state != 'invalid'`; deterministic + LLM rubric | Re-runnable with `model_version` tag; deterministic fallback if LLMs down | `activities(lead.qualified)` |
| **9. Human Review** | Qualified lead + drafted outreach | `approval_requests(approved\|rejected)` | Mandatory before any external send/CRM export; bound to `payload_sha256` | Expired/edited payloads transition to `invalidated` | `audit_logs(approval.decision)` |
| **10. CRM Sync** | Approved lead | `deals` record (+ optional `TwentyCRMAdapter` push) | `ON CONFLICT (org_id, lead_id)` for active deal check | Idempotency key `(org_id, lead_id, target_crm)` | `activities(crm.synced)` |
