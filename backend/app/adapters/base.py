from dataclasses import dataclass, field
from typing import Any, Literal, Protocol
from pydantic import BaseModel


@dataclass
class CrawlResult:
    url: str
    title: str
    text: str
    emails: list[str] = field(default_factory=list)
    signals: list[str] = field(default_factory=list)
    engine: str = "httpx"


@dataclass
class EnrichmentResult:
    email: str | None
    provider: str
    verified: bool
    cost_usd: float
    raw: dict[str, Any] = field(default_factory=dict)


@dataclass
class VerificationResult:
    email: str
    status: Literal["valid", "catch_all", "invalid", "unknown"]
    provider: str
    mx_valid: bool
    cost_usd: float = 0.0


class CrawlerAdapter(Protocol):
    async def fetch(self, url: str, *, js_required: bool = False, timeout_s: int = 10) -> CrawlResult: ...


class EnrichmentAdapter(Protocol):
    provider_id: str
    async def enrich_person(self, domain: str, full_name: str, api_key: str) -> EnrichmentResult: ...


class VerificationAdapter(Protocol):
    async def verify_email(self, email: str, api_key: str | None = None) -> VerificationResult: ...


class AIProviderAdapter(Protocol):
    provider_id: str
    async def complete_structured(
        self, prompt: str, schema: type[BaseModel], api_key: str, timeout_s: float = 15.0
    ) -> tuple[BaseModel, int, float]: ...


class CommAdapter(Protocol):
    channel: str
    async def send(self, to_email: str, subject: str, body: str, credentials: dict[str, Any]) -> str: ...
