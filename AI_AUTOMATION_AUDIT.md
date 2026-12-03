# AI_AUTOMATION_AUDIT.md — AI Systems & Automation Audit

**Audit Date:** 2026-12-03

---

## 1. Current AI & Automation Reality Check

| Capability | Claimed / UI Surface | Actual Implementation | Status |
| :--- | :--- | :--- | :--- |
| **Company & Lead Discovery** | `DiscoveryPage.tsx` (AI Web Extractor, Browser Engine, Fast Spider) | Backend (`discovery/service.py:34-103`) does basic `httpx` regex on domain queries and returns 2 hardcoded fake prospects (`Jordan Blake`, `Sana Verma`) otherwise. Frontend (`store.tsx:308-338`) uses `setTimeout(1200)` simulation. | **Partially Simulated** |
| **Lead Qualification & Scoring** | `ProspectsPage.tsx` (AI Fit Verdicts + ICP Score) | `backend/app/modules/intelligence/service.py:1-17` uses static keyword rules (`"vp"`, `"head"`, `"director"`, `"founder"`). Zero LLM calls. | **Heuristic Only** |
| **Waterfall Enrichment** | `ProspectsPage.tsx` (20+ providers, $0.02/lead) | `backend/app/modules/enrichment/service.py:40-62` and `store.tsx:275-293` synthesize `${first}@${domain}` locally. Zero provider APIs called. | **100% Simulated** |
| **AI Reply Drafting** | `InboxPage.tsx` (`Regenerate` button, `L117-123`) | Resets input box to static `activeThread.ai_draft_reply`. Zero LLM calls. | **100% Simulated** |
| **Workflow Automations** | `AutomationsPage.tsx` (Trigger → Condition → Action) | `backend/app/modules/automation/service.py:7-16` only increments `runs_total`. Conditions and actions are never executed. | **Counter Only** |
| **LLM Providers** | `.env.example` lists OpenAI, Anthropic, Gemini, Ollama | `config.py` ignores these keys (`extra="ignore"`); no LLM SDK (`openai`, `anthropic`, `google-genai`, `litellm`) is in `pyproject.toml`. | **Not Wired** |

---

## 2. Prioritized AI & Automation Findings

| Issue ID | Severity | Status | File / Line | Finding |
| :--- | :--- | :--- | :--- | :--- |
| `AI-001` | **High** | `CONFIRMED` | `backend/app/modules/intelligence/service.py:1-17` | **No real AI gateway or provider switching:** Qualification/drafting rely on static keyword rules and hardcoded strings. |
| `AI-002` | **High** | `CONFIRMED` | `backend/app/modules/enrichment/service.py:40-62` | **No real verification or waterfall:** Synthesized emails are marked `email_verified=True` without MX/SMTP or provider verification. |
| `AI-003` | **Medium** | `CONFIRMED` | `backend/app/modules/automation/service.py:7-16` | **Non-executing automation engine:** Toggling workflows has no effect; conditions/actions are not evaluated. |
| `AI-004` | **Medium** | `RECOMMENDATION` | — | **Missing AI cost tracking & evidence validation:** No `usage_records` token/cost ledger or Pydantic schema validation enforcing clickable `source_url` citations on AI verdicts. |

---

## 3. Recommended AI Gateway & Provider Interface

Introduce a unified `AIGateway` interface in `backend/app/modules/intelligence/gateway.py`:
- **Provider Interface:** `generate_structured(prompt, schema: BaseModel, tenant_keys, fallback_chain=["gemini", "openai", "anthropic", "ollama"])` using `litellm` or official SDKs.
- **Evidence Grounding:** Every AI verdict must return `VerdictReason(signal, source_url, confidence)` validated against actual fetched URLs (`source_url` must belong to the fetched domain/sources).
- **Cost & Reliability:** Enforce 15s timeouts, exponential backoff, fallback to deterministic heuristic scoring if all LLMs fail, and log `prompt_tokens`, `completion_tokens`, and `cost_usd` into `usage_records`.
