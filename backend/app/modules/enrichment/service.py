import re
import uuid
import httpx
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.audit import record_audit_log, record_usage
from app.core.config import settings
from app.core.security import SecretVault
from app.models.entities import ApiCredentialModel, ProspectModel, VerificationRecordModel

EMAIL_SYNTAX_RE = re.compile(r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$")


async def verify_email_address(
    db: AsyncSession,
    org_id: str,
    prospect: ProspectModel,
    email: str,
    provider: str = "native-syntax",
    assumed_valid: bool = False,
) -> VerificationRecordModel:
    """Separate Data Verification from Business Qualification."""
    syntax_ok = bool(EMAIL_SYNTAX_RE.match(email.strip()))
    status = "valid" if (syntax_ok and assumed_valid) else ("unknown" if syntax_ok else "invalid")
    rec = VerificationRecordModel(
        id=f"ver-{uuid.uuid4().hex[:12]}",
        org_id=org_id,
        prospect_id=prospect.id,
        email=email.lower().strip(),
        status=status,
        provider=provider,
        mx_valid=syntax_ok and assumed_valid,
        cost_usd=0.0,
    )
    db.add(rec)
    prospect.verification_state = status
    prospect.email_verified = status == "valid"
    return rec


async def _try_hunter_domain_search(domain: str, full_name: str, api_key: str) -> str | None:
    parts = full_name.strip().split()
    first = parts[0] if parts else ""
    last = parts[-1] if len(parts) > 1 else ""
    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            r = await client.get(
                "https://api.hunter.io/v2/email-finder",
                params={"domain": domain, "first_name": first, "last_name": last, "api_key": api_key},
            )
        if r.status_code == 200:
            data = r.json().get("data", {})
            return data.get("email")
    except Exception:
        return None
    return None


async def enrich_prospect_waterfall(db: AsyncSession, prospect: ProspectModel) -> ProspectModel:
    """Zero-waste local cache -> Tenant BYO-key waterfall -> Explicit dev-only .example stub."""
    org_id = prospect.org_id

    # 1. Local cache hit ($0.00)
    if prospect.email and prospect.email_verified:
        prospect.cached_enrichment = True
        prospect.enrichment_cost_usd = 0.0
        return prospect

    cached = await db.scalar(
        select(ProspectModel).where(
            ProspectModel.org_id == org_id,
            ProspectModel.company_domain == prospect.company_domain,
            ProspectModel.email_verified.is_(True),
            ProspectModel.id != prospect.id,
        )
    )
    if cached and cached.email and prospect.email == cached.email:
        prospect.email_verified = True
        prospect.verification_state = "valid"
        prospect.email_provider = "Local Cache ($0)"
        prospect.cached_enrichment = True
        prospect.enrichment_cost_usd = 0.0
        await db.commit()
        await db.refresh(prospect)
        return prospect

    # 2. Check encrypted BYO credentials for this org
    cred = await db.scalar(
        select(ApiCredentialModel).where(
            ApiCredentialModel.org_id == org_id,
            ApiCredentialModel.provider_id.in_(["int-hunter", "int-findymail"]),
        )
    )
    if cred:
        api_key = SecretVault.decrypt(cred.ciphertext)
        if cred.provider_id == "int-hunter":
            found = await _try_hunter_domain_search(prospect.company_domain, prospect.full_name, api_key)
            if found:
                prospect.email = found
                prospect.email_provider = "Hunter.io (BYO Key)"
                prospect.cached_enrichment = False
                prospect.enrichment_cost_usd = 0.02
                await verify_email_address(db, org_id, prospect, found, provider="Hunter.io", assumed_valid=True)
                await record_usage(db, org_id, "enrich_call", quantity=1.0, cost_usd=0.02)
                await record_audit_log(db, org_id, "system", "prospect.enriched", "prospect", prospect.id)
                await db.commit()
                await db.refresh(prospect)
                return prospect

    # 3. Development/Test-only deterministic stub for `.example` synthetic domains
    if settings.app_env in ("development", "test") and prospect.company_domain.endswith(".example"):
        first = (prospect.full_name.split()[0] if prospect.full_name else "contact").lower()
        clean_first = "".join(ch for ch in first if ch.isalnum()) or "contact"
        prospect.email = prospect.email or f"{clean_first}@{prospect.company_domain}"
        prospect.email_provider = "Dev Test Stub (.example only)"
        prospect.cached_enrichment = False
        prospect.enrichment_cost_usd = 0.02
        await verify_email_address(db, org_id, prospect, prospect.email, provider="dev-stub", assumed_valid=True)
        if prospect.status == "new":
            prospect.status = "enriched"
        await db.commit()
        await db.refresh(prospect)
        return prospect

    # 4. Real domain without BYO key: NEVER fabricate verified contact details
    if prospect.email:
        await verify_email_address(db, org_id, prospect, prospect.email, provider="syntax-only", assumed_valid=False)
    else:
        prospect.verification_state = "unverified"
        prospect.email_verified = False
        prospect.email_provider = "BYO Key Required"
    await record_audit_log(
        db, org_id, "system", "prospect.enrich_skipped_no_key", "prospect", prospect.id
    )
    await db.commit()
    await db.refresh(prospect)
    return prospect
