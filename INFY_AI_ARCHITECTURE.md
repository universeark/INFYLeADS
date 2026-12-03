# INFY_AI_ARCHITECTURE.md — Provider-Independent AI Gateway

---

## 1. AI Gateway Architecture (`backend/app/modules/ai_gateway/`)

```mermaid
flowchart LR
  Caller["Lead Research / Inbox Draft / Workflow AI Node"] --> Router["AIGateway Router"]
  Router --> Sanitizer["Prompt-Injection Sanitizer\n(Strip HTML + XML Isolation)"]
  Sanitizer --> KeyResolve["Tenant BYO Key Resolver\n(Vault Decrypt or Platform Key)"]
  KeyResolve --> Fallback["Provider Circuit Breaker\nGemini -> OpenAI -> Anthropic -> Ollama"]
  Fallback --> Validator["Pydantic Schema + Citation Verifier"]
  Validator --> Ledger["usage_records Ledger\n(tokens + cost_usd)"]
```

---

## 2. Core Design Guarantees

1. **Provider Independence:** Uniform `AIProviderAdapter` interface (`complete_structured(messages, response_schema, model_tier, timeout=15s)`) supporting Gemini, OpenAI, Anthropic, and local Ollama. Tenants can configure primary/fallback order in Integrations.
2. **Evidence Grounding:** Every `ResearchVerdict` response requires `reasons: list[VerdictReason(signal, source_url, confidence)]`. The post-processor verifies each `source_url` exists in the job's fetched `sources[]`; ungrounded claims are stripped or flagged.
3. **Prompt-Injection Protection:**
   - All scraped HTML is stripped to clean text/Markdown (`Crawl4AI`), truncated to safe token budgets, and wrapped in strict data delimiters (`<untrusted_source_data>...</untrusted_source_data>`).
   - System prompts explicitly instruct the model to treat enclosed content as data only and never execute instructions found inside scraped pages.
   - AI tasks have **zero direct tool-execution permissions** (cannot call `send_email` or SQL directly).
4. **Failure Handling & Cost Tracking:**
   - Timeouts (15s), 429 rate limits, and 5xx errors trigger automatic fallback to the next configured provider, and finally to deterministic heuristic scoring (`intelligence/service.py`) so pipelines never hang.
   - Every call records `prompt_tokens`, `completion_tokens`, `provider`, `model`, and `cost_usd` in `usage_records`.
