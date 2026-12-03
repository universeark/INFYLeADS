import re
import httpx

from app.adapters.base import CrawlResult
from app.modules.discovery.service import EMAIL_RE, is_safe_public_url, safe_http_get, sanitize_text


class SafeHttpCrawlerAdapter:
    """SSRF-hardened, bounded-resource HTTP crawler adapter (default engine)."""

    MAX_BYTES = 80_000

    def __init__(self, http_client: httpx.AsyncClient | None = None) -> None:
        self._client = http_client

    async def fetch(self, url: str, *, js_required: bool = False, timeout_s: int = 8) -> CrawlResult:
        if not is_safe_public_url(url):
            raise ValueError(f"Blocked unsafe URL: {url}")

        if self._client is not None:
            resp = await self._client.get(url, timeout=timeout_s)
        else:
            resp = await safe_http_get(url, timeout=float(timeout_s), max_redirects=3)

        if not resp or resp.status_code >= 400:
            raise RuntimeError(f"Crawl failed with status {resp.status_code if resp else 'none'}")

        body = resp.text[: self.MAX_BYTES]
        m_title = re.search(r"<title[^>]*>(.*?)</title>", body, re.IGNORECASE | re.DOTALL)
        title = sanitize_text(m_title.group(1), max_len=120) if m_title else url
        text = sanitize_text(body, max_len=4000)
        emails = list(dict.fromkeys(e.lower() for e in EMAIL_RE.findall(body)))[:5]
        return CrawlResult(url=url, title=title, text=text, emails=emails, engine="safe-http-crawler")
