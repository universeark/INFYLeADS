import html
import ipaddress
import re
import socket
import uuid
from urllib.parse import urljoin, urlparse

import httpcore
import httpx
from sqlalchemy import select

from app.core.audit import record_audit_log, record_usage
from app.core.database import async_session_factory
from app.models.entities import CompanyModel, DiscoveryJobModel, ProspectModel
from app.modules.intelligence.service import score_and_verdict

EMAIL_RE = re.compile(r"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}")
DOMAIN_RE = re.compile(r"\b([a-zA-Z0-9-]+\.[a-zA-Z]{2,})\b")
TAG_RE = re.compile(r"<[^>]+>")
MAX_RESPONSE_BYTES = 80_000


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
    if isinstance(ip_obj, ipaddress.IPv6Address) and ip_obj.ipv4_mapped:
        return _is_forbidden_ip(ip_obj.ipv4_mapped)
    return (
        ip_obj.is_private
        or ip_obj.is_loopback
        or ip_obj.is_link_local
        or ip_obj.is_multicast
        or ip_obj.is_reserved
        or ip_obj.is_unspecified
    )


def resolve_and_validate_host(host: str, port: int) -> str:
    """Resolve host via getaddrinfo (IPv4+IPv6), reject if ANY returned IP is forbidden, return first safe IP."""
    hl = host.lower().strip(".")
    if not hl or hl in ("localhost", "localhost.localdomain") or hl.endswith((".local", ".internal")):
        raise ValueError("Target URL blocked by SSRF policy")

    # Handle literal IPs directly
    try:
        lit_ip = ipaddress.ip_address(hl.strip("[]"))
        if _is_forbidden_ip(lit_ip):
            raise ValueError("Target URL blocked by SSRF policy")
        return str(lit_ip)
    except ValueError as exc:
        if "SSRF" in str(exc):
            raise

    addr_infos = socket.getaddrinfo(hl, port, type=socket.SOCK_STREAM)
    if not addr_infos:
        raise ValueError("Target URL blocked by SSRF policy")

    safe_ips: list[str] = []
    for _fam, _type, _proto, _canon, sockaddr in addr_infos:
        ip_str = sockaddr[0].split("%")[0]
        ip_obj = ipaddress.ip_address(ip_str)
        if _is_forbidden_ip(ip_obj):
            # Reject mixed public/private DNS answers completely
            raise ValueError("Target URL blocked by SSRF policy")
        safe_ips.append(ip_str)
    return safe_ips[0]


def is_safe_public_url(url: str) -> bool:
    """Validate URL scheme, port, and all resolved IPv4/IPv6 addresses."""
    try:
        parsed = urlparse(url)
        if parsed.scheme not in ("http", "https") or not parsed.hostname:
            return False
        if parsed.port is not None and parsed.port not in (80, 443):
            return False
        port = parsed.port or (443 if parsed.scheme == "https" else 80)
        resolve_and_validate_host(parsed.hostname, port)
        return True
    except Exception:
        return False


class SSRFPinnedNetworkBackend(httpcore.AsyncNetworkBackend):
    """Pins TCP connection to the validated IP so DNS cannot rebind between check and connect."""

    def __init__(self, delegate: httpcore.AsyncNetworkBackend | None = None) -> None:
        self._delegate = delegate or httpcore.AnyIOBackend()

    async def connect_tcp(
        self,
        host: str,
        port: int,
        timeout: float | None = None,
        local_address: str | None = None,
        socket_options=None,
    ) -> httpcore.AsyncNetworkStream:
        if port not in (80, 443):
            raise ValueError("Target port blocked by SSRF policy")
        approved_ip = resolve_and_validate_host(host, port)
        return await self._delegate.connect_tcp(
            approved_ip,
            port,
            timeout=timeout,
            local_address=local_address,
            socket_options=socket_options,
        )


async def safe_http_get(
    url: str,
    timeout: float = 6.0,
    max_redirects: int = 3,
    http_client: httpx.AsyncClient | None = None,
) -> tuple[int, str]:
    """Fetch public URL with pinned IP transport, redirect re-validation, and byte cap."""
    current_url = url
    owns_client = http_client is None
    if owns_client:
        pool = httpcore.AsyncConnectionPool(network_backend=SSRFPinnedNetworkBackend())
        transport = httpx.AsyncHTTPTransport()
        transport._pool = pool  # noqa: SLF001 - bind pinned network backend while keeping TLS SNI
        client = httpx.AsyncClient(
            transport=transport,
            timeout=httpx.Timeout(connect=3.0, read=timeout, write=3.0, pool=3.0),
            follow_redirects=False,
        )
    else:
        client = http_client

    try:
        for _ in range(max_redirects + 1):
            if not is_safe_public_url(current_url):
                raise ValueError("Target URL blocked by SSRF policy")
            async with client.stream(
                "GET",
                current_url,
                headers={"User-Agent": "INFYLeAD-ResearchBot/1.0"},
            ) as resp:
                if resp.status_code in (301, 302, 303, 307, 308):
                    loc = resp.headers.get("location")
                    if not loc:
                        return resp.status_code, ""
                    current_url = urljoin(current_url, loc)
                    continue
                chunks: list[bytes] = []
                total = 0
                async for chunk in resp.aiter_bytes():
                    chunks.append(chunk)
                    total += len(chunk)
                    if total >= MAX_RESPONSE_BYTES:
                        break
                text = b"".join(chunks)[:MAX_RESPONSE_BYTES].decode("utf-8", errors="ignore")
                return resp.status_code, text
        raise ValueError("Redirect limit exceeded")
    finally:
        if owns_client:
            await client.aclose()


async def extract_domain_signals(domain: str) -> dict:
    clean_domain = normalize_domain(domain)
    url = f"https://{clean_domain}"
    if not is_safe_public_url(url):
        raise ValueError("Target URL blocked by SSRF policy")

    title = clean_domain
    emails: list[str] = []
    signals: list[str] = []

    try:
        status_code, body = await safe_http_get(url, timeout=6.0)
        if status_code >= 400 or not body:
            raise ValueError("Target returned no usable research evidence")
        if status_code < 400 and body:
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
    except Exception as exc:
        raise ValueError("Target crawl failed") from exc

    return {
        "company_name": title.split("|")[0].split("-")[0].strip()[:80] or clean_domain,
        "domain": clean_domain,
        "source_url": url,
        "emails": emails,
        "signals": signals,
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
                        email_verified=False,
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
        except Exception:
            job.status = "failed"
            job.error = "Target URL blocked or unreachable"
            await db.commit()
