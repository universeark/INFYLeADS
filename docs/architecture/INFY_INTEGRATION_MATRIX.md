# INFY_INTEGRATION_MATRIX.md — Standardized Integration Adapter Interfaces

All external engines and providers sit behind strict Python `Protocol` / ABC interfaces in `backend/app/adapters/` so providers can be swapped without touching core domain logic.

---

## 1. Adapter Interfaces

```python
class CrawlerAdapter(Protocol):
    async def fetch(self, url: str, *, js_required: bool, timeout_s: int = 20) -> CrawlResult: ...

class EnrichmentAdapter(Protocol):
    provider_id: str
    async def enrich_person(self, domain: str, full_name: str, api_key: str) -> EnrichmentResult: ...

class VerificationAdapter(Protocol):
    async def verify_email(self, email: str, api_key: str | None = None) -> VerificationResult: ...

class AIProviderAdapter(Protocol):
    provider_id: str
    async def complete_structured(self, prompt: str, schema: type[BaseModel], api_key: str) -> BaseModel: ...

class CommAdapter(Protocol):
    channel: Literal["email", "newsletter"]
    async def send(self, msg: OutboundMessage, credentials: dict) -> SendReceipt: ...

class CRMAdapter(Protocol):
    async def sync_lead_and_deal(self, lead: Lead, deal: Deal, credentials: dict) -> ExternalRef: ...
```

---

## 2. Adapter Mapping Matrix

| Category | Interface | Concrete Adapters (v1 / v2) | Auth / Secret Source | Failure Mode |
| :--- | :--- | :--- | :--- | :--- |
| **Static Crawl** | `CrawlerAdapter` | `ScrapyAdapter` (`scrapy-master`) | None (egress-filtered) | Retry 3x -> escalate to `Crawl4AIAdapter` |
| **JS / AI Crawl** | `CrawlerAdapter` | `Crawl4AIAdapter` + `Playwright` | Optional Crawl4AI Cloud key | Timeout 30s -> `job.failed` |
| **Enrichment** | `EnrichmentAdapter` | `FindymailAdapter`, `HunterAdapter`, `ApolloAdapter`, `ClearbitAdapter` (BYO-key waterfall) | `api_credentials` vault | Waterfall advances to next configured provider |
| **Verification** | `VerificationAdapter` | `NativeMXSMTPVerifier`, `ZeroBounceAdapter`, `NeverBounceAdapter` | Vault or native DNS | Mark `unknown` on greylist; never fake `valid` |
| **AI Gateway** | `AIProviderAdapter` | `GeminiAdapter`, `OpenAIAdapter`, `AnthropicAdapter`, `OllamaAdapter` | Vault or platform key | Circuit breaker -> next provider -> heuristic fallback |
| **1:1 Outreach** | `CommAdapter` | `ResendAdapter`, `SESAdapter`, `SMTPAdapter` | Vault / OAuth | Bounce webhook -> `suppression_list` |
| **Bulk Newsletter** | `CommAdapter` | `ListmonkAdapter` (optional external) | Vault API token | Isolated from 1:1 domain reputation |
| **External CRM** | `CRMAdapter` | `TwentyCRMAdapter` (optional), `HubSpotAdapter` | Vault API token | Idempotent upsert by `(org_id, email)` |
| **Billing** | `BillingAdapter` | `StripeBillingAdapter` | Platform `STRIPE_SECRET_KEY` | Signed webhook reconciliation |
