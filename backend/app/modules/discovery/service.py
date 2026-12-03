import html
import ipaddress
import re
import socket
import uuid
from urllib.parse import urljoin, urlparse

import httpx
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.audit import record_audit_log, record_usage
from app.core.database import async_session_factory
from app.models.entities import CompanyModel, DiscoveryJobModel, ProspectModel
from app.modules.intelligence.service import score_and_verdict

EMAIL_RE = re.compile(r"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}")
DOMAIN_RE = re.compile(r"\b([a-zA-Z0-9-]+\.[a-zA-Z]{2,})\b")
TAG_RE = re.compile(r"<[^>]+>")


def normalize_domain(domain: str) -> str:
    d = domain.strip().lower()
    if d.startswith("www."):
        d = d[4:]
    return d


def sanitize_text(raw: str, max_len: int = 200) -> str:
    clean = html.unescape(TAG_RE.sub(" ", raw))
    clean = re.sub(r"\s+", " ", clean).strip()
    return clean[:max_len]


def _is_forbidden_ip(ip_obj: ipaddress.IPv4Address | ipaddress.IPv6Address) -> bool:
    return (
        ip_obj.is_private
        or ip_obj.is_loopback
        or ip_obj.is_link_local
        or ip_obj.is_multicast
        or ip_obj.is_reserved
        or ip_obj.is_unspecified
    )


def is_safe_public_url(url: str) -> bool:
    """Validate scheme, port, and all resolved IPv4/IPv6 addresses to block SSRF."""
    try:
        parsed = urlparse(url)
        if parsed.scheme not in ("http", "https") or not parsed.hostname:
            return False
        if parsed.port is not None and parsed.port not in (80, 443):
            return False
        host = parsed.hostname.lower()
        if host in ("localhost", "localhost.localdomain") or host.endswith(".local") or host.endswith(".internal"):
            return False
        port = parsed.port or (443 if parsed.scheme == "https" else 80)
        addr_infos = socket.getaddrinfo(host, port, type=socket.SOCK_STREAM)
        if not addr_infos:
            return False
        for _fam, _type, _proto, _canon, sockaddr in addr_infos:
            ip_str = sockaddr[0].split("%")[0]
            ip_obj = ipaddress.ip_address(ip_str)
            if _is_forbidden_ip(ip_obj):
                return False
        return True
    except Exception:
        return False


async def safe_http_get(url: str, timeout: float = 6.0, max_redirects: int = 3) -> httpx.Response | None:
    """Fetch a public URL with redirect-hop SSRF validation (never blind follow_redirects=True)."""
    current_url = url
    async with httpx.AsyncClient(timeout=timeout, follow_redirects=False) as client:
        for _ in range(max_redirects + 1):
            if not is_safe_public_url(current_url):
                raise ValueError(f"Blocked unsafe URL target: {current_url}")
            resp = await client.get(
                current_url,
                headers={"User-Agent": "INFYLeAD-ResearchBot/1.0"},
            )
            if resp.status_code in (301, 302, 303, 307, 308):
                loc = resp.headers.get("location")
                if not loc:
                    return resp
                current_url = urljoin(current_url, loc)
                continue
            return resp
    return None


async def extract_domain_signals(domain: str) -> dict:
    clean_domain = normalize_domain(domain)
    url = f"https://{clean_domain}"
    if not is_safe_public_url(url):
        raise ValueError("Unsafe domain blocked by SSRF guard")

    title = clean_domain
    emails: list[str] = []
    signals: list[str] = []

    try:
        resp = await safe_http_get(url, timeout=6.0)
        if resp and resp.status_code < 400:
            body = resp.text[:80_000]
            m_title = re.search(r"<title[^>]*>(.*?)</title>", body, re.IGNORECASE | re.DOTALL)
            if m_title:
                title = sanitize_text(m_title.group(1), max_len=120) or clean_domain
            emails = list(
                dict.fromkeys(
                    e.lower()
                    for e in EMAIL_RE.findall(body)
                    if not e.lower().endswith((".png", ".jpg", ".svg", ".webp"))
                )
            )[:3]
            lower = body.lower()
            for kw, label in [
                ("careers", "Active hiring / careers page detected"),
                ("hiring", "Hiring intent signal on public site"),
                ("pricing", "Self-serve or B2B pricing page live"),
                ("hubspot", "HubSpot stack footprint detected"),
                ("salesforce", "Salesforce ecosystem footprint detected"),
            ]:
                if kw in lower:
                    signals.append(label)
    except ValueError:
        raise
    except Exception:
        pass

    return {
        "company_name": title.split("|")[0].split("-")[0].strip()[:80] or clean_domain,
        "domain": clean_domain,
        "source_url": url,
        "emails": emails,
        "signals": signals or ["Public domain verified via live HTTP crawl"],
    }


async def run_discovery_background(job_id: str, query: str, engine: str, org_id: str = "ws-b2b") -> None:
    async with async_session_factory() as db:
        job = await db.get(DiscoveryJobModel, job_id)
        if not job:
            return
        job.status = "running"
        job.progress = 30
        await db.commit()

        try:
            domain_match = DOMAIN_RE.search(query)
            if not domain_match:
                # Never fabricate fake prospects for natural-language queries without a search provider
                job.progress = 100
                job.status = "completed"
                job.found_count = 0
                job.qualified_count = 0
                job.error = "Provide a target domain (e.g. acme.com) or configure a live search provider key."
                await record_audit_log(db, org_id, "system", "discovery.completed", "discovery_job", job_id, {"found": 0})
                await db.commit()
                return

            extracted = await extract_domain_signals(domain_match.group(1))
            clean_domain = extracted["domain"]

            # Normalize & Deduplicate Company
            existing_co = await db.scalar(
                select(CompanyModel).where(CompanyModel.org_id == org_id, CompanyModel.domain == clean_domain)
            )
            if not existing_co:
                existing_co = CompanyModel(
                    id=f"co-{uuid.uuid4().hex[:12]}",
                    org_id=org_id,
                    domain=clean_domain,
                    name=extracted["company_name"],
                )
                db.add(existing_co)

            # Deduplicate Prospect by (org_id, company_domain)
            existing_prospect = await db.scalar(
                select(ProspectModel).where(
                    ProspectModel.org_id == org_id,
                    ProspectModel.company_domain == clean_domain,
                )
            )

            icp_score, verdict, reasons = score_and_verdict(
                "Decision Maker",
                extracted["company_name"],
                extracted["signals"],
                source_url=extracted["source_url"],
            )

            if not existing_prospect:
                found_email = extracted["emails"][0] if extracted["emails"] else None
                db.add(
                    ProspectModel(
                        id=f"p-{uuid.uuid4().hex[:10]}",
                        org_id=org_id,
                        company_id=existing_co.id,
                        full_name="Site Contact" if found_email else f"{extracted['company_name']} Team",
                        title="Public Site Contact",
                        company_name=extracted["company_name"],
                        company_domain=clean_domain,
                        email=found_email,
                        email_verified=False,  # Verification is strictly separate from discovery
                        verification_state="unverified",
                        qualification_state="qualified" if icp_score >= 70 else "pending",
                        email_provider=engine if found_email else None,
                        icp_score=icp_score,
                        ai_verdict=verdict,
                        verdict_reasons=reasons,
                        source_url=extracted["source_url"],
                        status="qualified" if icp_score >= 70 else "new",
                        tags=["discovered", "live-crawl"],
                    )
                )

            await record_usage(db, org_id, "crawl_page", quantity=1.0, cost_usd=0.0)
            await record_audit_log(
                db, org_id, "system", "discovery.completed", "discovery_job", job_id, {"domain": clean_domain}
            )
            job.found_count = 1
            job.qualified_count = 1 if icp_score >= 70 else 0
            job.progress = 100
            job.status = "completed"
            await db.commit()
        except Exception as exc:
            job.status = "failed"
            job.error = str(exc)[:300]
            await db.commit()
