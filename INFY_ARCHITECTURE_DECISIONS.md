# INFY_ARCHITECTURE_DECISIONS.md — Architecture Decision Records (ADRs) & Uncertainties

---

## ADR-001: Hybrid Modular Monolith + Specialized Workers (vs. 13 Microservices)
- **Status:** Accepted
- **Context:** The project root contains 11 unextracted `.zip` repositories spanning Ruby/Rails (`Chatwoot`), PHP/Symfony (`Mautic`), Go (`Listmonk`), NestJS (`Twenty`), Node (`Crawlee`), and Python (`Crawl4AI`, `Scrapy`).
- **Decision:** Build the core platform as a **Python FastAPI Modular Monolith** with **independently scalable Python worker pools** (`W_Crawl`, `W_Browser`, `W_Enrich`, `W_AI`, `W_Comm`, `W_Analytics`), retiring `Mautic` and `Crawlee` and treating `Listmonk`/`Twenty` as optional external adapters.
- **Consequences:** Single canonical database, shared auth/RBAC, free-first deployability, and isolated Chromium memory spikes.

## ADR-002: Single Canonical PostgreSQL Schema (Retiring SQLite/Supabase Drift)
- **Status:** Accepted
- **Context:** Audit confirmed drift between 9 SQLite tables (`entities.py`) and 8 Supabase tables (`supabase_schema.sql`), plus global text PK collisions.
- **Decision:** Standardize on **PostgreSQL (Supabase)** with UUID primary keys, `org_id` multi-tenant RLS, and **Alembic** migrations. Retire `Base.metadata.create_all` and `seed_initial_data` in production.

## ADR-003: Separation of Data Verification from Business Qualification
- **Status:** Accepted
- **Context:** Previously, simulated enrichment hardcoded `email_verified=True` alongside `icp_score`.
- **Decision:** Separate `verification_records` (syntax, MX, SMTP deliverability) from `leads.qualification_state` / `icp_score` (evidence-cited ICP fit) so invalid emails never waste AI research tokens and valid emails with poor ICP fit are still cleanly categorized.

## ADR-004: Cryptographic Payload-Bound Human Approval Gate
- **Status:** Accepted
- **Context:** Product policy requires human approval before external actions.
- **Decision:** Bind every `approval_requests` row to `sha256(canonical_json(payload))`. Any payload mutation invalidates prior approval (`status='invalidated'`).

---

## Documented Uncertainties & Alternatives

1. **`LeadX` and `Sellbird (Harvey)` Source Absence (`UNVERIFIED`):**
   - *Uncertainty:* Neither directory or archive exists in the workspace, so their exact schemas/capabilities cannot be audited.
   - *Alternative:* Proceed without them using `Scrapy`/`Crawl4AI` + `OpenProspector`/`OpenOutreach` patterns; if their source is supplied later, evaluate them strictly as `EnrichmentAdapter` or `CrawlerAdapter` plugins.
2. **Email Sending Transport Selection:**
   - *Uncertainty:* Preferred transactional ESP (Resend, AWS SES, Postmark, or user BYO SMTP) is not yet configured.
   - *Alternative:* Implement `ResendAdapter` + generic `SMTPAdapter` behind `CommAdapter` first; add `SESAdapter` / `ListmonkAdapter` for high-volume senders.
3. **Production Queue Broker at Free Tier:**
   - *Uncertainty:* Expected initial daily job volume is unknown.
   - *Alternative:* Default to **Upstash Redis Streams** (free tier 10K cmds/day); if Redis is undesired in early dev, **PostgreSQL `SKIP LOCKED` (`PgQueuer`)** can serve as a zero-extra-service fallback queue with the same worker contract.
