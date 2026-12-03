import asyncio
import json
import httpx
from app.modules.ai_gateway.service import AIGateway


def test_ai_gateway_gemini_parsing_and_citation_filter():
    async def handler(request: httpx.Request) -> httpx.Response:
        assert "generativelanguage.googleapis.com" in str(request.url)
        body = {
            "candidates": [
                {
                    "content": {
                        "parts": [
                            {
                                "text": json.dumps(
                                    {
                                        "icp_score": 89,
                                        "ai_verdict": "Strong B2B buyer with active pricing page.",
                                        "reasons": [
                                            {
                                                "signal": "Pricing page live",
                                                "source_url": "https://acme.com/pricing",
                                                "confidence": 0.92,
                                            },
                                            {
                                                "signal": "Hallucinated source",
                                                "source_url": "https://evil.example/fake",
                                                "confidence": 0.99,
                                            },
                                        ],
                                    }
                                )
                            }
                        ]
                    }
                }
            ],
            "usageMetadata": {"promptTokenCount": 120, "candidatesTokenCount": 45},
        }
        return httpx.Response(200, json=body)

    async def _run():
        transport = httpx.MockTransport(handler)
        async with httpx.AsyncClient(transport=transport) as client:
            gw = AIGateway()
            res = await gw.qualify_lead(
                db=None,
                org_id="org-1",
                title="VP Growth",
                company_name="Acme",
                raw_signals=["Pricing page live"],
                allowed_source_urls={"https://acme.com"},
                tenant_keys={"gemini": "fake-gemini-key"},
                http_client=client,
            )
            assert res.provider_used == "gemini"
            assert res.icp_score == 89
            assert res.total_tokens == 165
            assert res.cost_usd > 0
            assert res.reasons[0].source_url == "https://acme.com/pricing"
            assert res.reasons[1].source_url is None

    asyncio.run(_run())


def test_ai_gateway_fallback_from_bad_gemini_to_openai_and_heuristic():
    async def handler(request: httpx.Request) -> httpx.Response:
        if "generativelanguage.googleapis.com" in str(request.url):
            return httpx.Response(500, json={"error": "upstream failure"})
        if "api.openai.com" in str(request.url):
            return httpx.Response(
                200,
                json={
                    "choices": [
                        {
                            "message": {
                                "content": json.dumps(
                                    {
                                        "icp_score": 84,
                                        "ai_verdict": "Good fit via OpenAI fallback.",
                                        "reasons": [],
                                    }
                                )
                            }
                        }
                    ],
                    "usage": {"prompt_tokens": 100, "completion_tokens": 30},
                },
            )
        return httpx.Response(404)

    async def _run():
        transport = httpx.MockTransport(handler)
        async with httpx.AsyncClient(transport=transport) as client:
            gw = AIGateway()
            res = await gw.qualify_lead(
                db=None,
                org_id="org-1",
                title="Head of Sales",
                company_name="BetaCo",
                raw_signals=["Hiring SDRs"],
                tenant_keys={"gemini": "g-key", "openai": "o-key"},
                http_client=client,
            )
            assert res.provider_used == "openai"
            assert res.icp_score == 84
            assert res.total_tokens == 130

    asyncio.run(_run())


def test_ai_gateway_rejects_invalid_schema_and_falls_back_to_heuristic():
    async def handler(_request: httpx.Request) -> httpx.Response:
        # Invalid score (>100) must be rejected by Pydantic validation
        return httpx.Response(
            200,
            json={
                "choices": [{"message": {"content": json.dumps({"icp_score": 999, "ai_verdict": "bad"})}}]
            },
        )

    async def _run():
        transport = httpx.MockTransport(handler)
        async with httpx.AsyncClient(transport=transport) as client:
            gw = AIGateway()
            res = await gw.qualify_lead(
                db=None,
                org_id="org-1",
                title="VP Engineering",
                company_name="GammaCo",
                raw_signals=["Hiring", "Pricing live"],
                tenant_keys={"openai": "o-key"},
                http_client=client,
            )
            assert res.provider_used == "deterministic-fallback"
            assert 0 <= res.icp_score <= 100

    asyncio.run(_run())
