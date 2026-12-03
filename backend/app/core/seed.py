from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.entities import (
    AutomationWorkflowModel,
    CampaignModel,
    DealModel,
    DiscoveryJobModel,
    InboxMessageModel,
    InboxThreadModel,
    ProspectModel,
    ProviderIntegrationModel,
    WorkspaceModel,
)


async def seed_initial_data(db: AsyncSession) -> None:
    existing = await db.scalar(select(WorkspaceModel.id).limit(1))
    if existing:
        return

    db.add_all([
        WorkspaceModel(id="ws-b2b-1", name="INFYLeAD Growth Lab", mode="b2b", role="Owner"),
        WorkspaceModel(id="ws-personal-1", name="Personal Workspace", mode="personal", role="Solo"),
    ])

    db.add_all([
        ProspectModel(
            id="p-1",
            full_name="Elena Rostova",
            title="VP of Revenue Operations",
            company_name="Veloce Cloud",
            company_domain="velocecloud.io",
            email="elena@velocecloud.io",
            email_verified=True,
            email_provider="Findymail (Waterfall #1)",
            cached_enrichment=True,
            enrichment_cost_usd=0.0,
            linkedin_url="https://linkedin.com/in/elenarostova",
            location="San Francisco, CA",
            industry="B2B SaaS / DevTools",
            icp_score=94,
            ai_verdict="Strong Fit — Actively scaling outbound RevOps & replacing legacy CRM stack.",
            verdict_reasons=[
                {"signal": "Hiring 3 SDRs + RevOps Lead on careers page", "source_url": "https://velocecloud.io/careers", "confidence": 0.96},
                {"signal": "Series A ($14M) announced 3 months ago", "source_url": "https://velocecloud.io/blog/series-a", "confidence": 0.92},
                {"signal": "Tech stack: HubSpot + Segment detected", "confidence": 0.88},
            ],
            status="qualified",
            tags=["Series A", "RevOps", "High Intent"],
        ),
        ProspectModel(
            id="p-2",
            full_name="Marcus Vance",
            title="Head of Growth",
            company_name="Kinetix AI",
            company_domain="kinetix.ai",
            email="marcus@kinetix.ai",
            email_verified=True,
            email_provider="Prospeo (Waterfall #2)",
            cached_enrichment=False,
            enrichment_cost_usd=0.02,
            linkedin_url="https://linkedin.com/in/marcusvance",
            location="New York, NY",
            industry="AI Infrastructure",
            icp_score=89,
            ai_verdict="Strong Fit — Published post seeking Clay alternative with BYO API keys.",
            verdict_reasons=[
                {"signal": 'LinkedIn post: "Spending $1,400/mo on enrichment credits"', "confidence": 0.95},
                {"signal": "Team size: 42 employees (+38% YoY)", "confidence": 0.90},
            ],
            status="replied",
            tags=["AI", "Signal Match", "Warm"],
        ),
        ProspectModel(
            id="p-3",
            full_name="Priya Nair",
            title="Founder & CEO",
            company_name="FinPulse Labs",
            company_domain="finpulselabs.com",
            email="priya@finpulselabs.com",
            email_verified=True,
            email_provider="Hunter (Waterfall #3)",
            cached_enrichment=True,
            enrichment_cost_usd=0.0,
            linkedin_url="https://linkedin.com/in/priyanair",
            location="London, UK",
            industry="FinTech",
            icp_score=84,
            ai_verdict="Good Fit — Lean 18-person FinTech needing unified outreach + inbox.",
            verdict_reasons=[
                {"signal": "No dedicated SDR team; founder handles outbound", "confidence": 0.87},
                {"signal": "Launched UK B2B product tier last week", "confidence": 0.91},
            ],
            status="contacted",
            tags=["Founder-Led", "FinTech"],
        ),
        ProspectModel(
            id="p-4",
            full_name="Lucas Meyer",
            title="Director of Partnerships",
            company_name="Nordic Commerce",
            company_domain="nordiccommerce.eu",
            email=None,
            email_verified=False,
            email_provider=None,
            cached_enrichment=False,
            enrichment_cost_usd=0.0,
            location="Berlin, DE",
            industry="E-Commerce SaaS",
            icp_score=76,
            ai_verdict="Moderate Fit — Relevant ICP, awaiting waterfall email verification.",
            verdict_reasons=[
                {"signal": "Expanding agency partner program in DACH", "confidence": 0.81},
            ],
            status="new",
            tags=["DACH", "Needs Enrichment"],
        ),
    ])

    db.add_all([
        DiscoveryJobModel(
            id="job-101",
            query="Series A B2B SaaS companies hiring SDRs or RevOps in US/UK",
            target_type="company",
            engine="AI Web Extractor",
            status="completed",
            progress=100,
            found_count=48,
            qualified_count=31,
        ),
        DiscoveryJobModel(
            id="job-102",
            query="Founders posting about Clay / Apollo enrichment cost on LinkedIn",
            target_type="signal",
            engine="Dynamic Browser Engine",
            status="completed",
            progress=100,
            found_count=19,
            qualified_count=14,
        ),
    ])

    db.add_all([
        DealModel(
            id="d-1",
            title="Veloce Cloud — Annual Growth Seat",
            company_name="Veloce Cloud",
            contact_name="Elena Rostova",
            value_usd=14400,
            stage="qualified",
            priority="high",
            next_follow_up="2026-12-04",
            last_activity="AI Verdict scored 94/100; draft queued for approval",
        ),
        DealModel(
            id="d-2",
            title="Kinetix AI — Team + BYO Waterfall",
            company_name="Kinetix AI",
            contact_name="Marcus Vance",
            value_usd=9600,
            stage="talking",
            priority="high",
            next_follow_up="2026-12-03",
            last_activity="Replied positively asking for self-hosted setup",
        ),
        DealModel(
            id="d-3",
            title="FinPulse Labs — Starter Workspace",
            company_name="FinPulse Labs",
            contact_name="Priya Nair",
            value_usd=3600,
            stage="proposal",
            priority="medium",
            next_follow_up="2026-12-05",
            last_activity="Sent interactive walkthrough + pricing sheet",
        ),
        DealModel(
            id="d-4",
            title="Atlas Logistics — Custom Scraper",
            company_name="Atlas Logistics",
            contact_name="Daniel Cho",
            value_usd=18000,
            stage="won",
            priority="high",
            last_activity="Signed annual contract",
        ),
    ])

    db.add_all([
        CampaignModel(
            id="cmp-1",
            name="Series A RevOps — Zero-Markup Enrichment",
            status="active",
            channel="sequence",
            sent_count=142,
            open_rate=68.4,
            reply_rate=14.8,
            positive_replies=11,
            requires_approval=True,
            pending_drafts=4,
            subject_preview="Quick question on Veloce Cloud SDR hiring + enrichment spend",
        ),
        CampaignModel(
            id="cmp-2",
            name="LinkedIn Signal — Clay Cost Switchers",
            status="pending_approval",
            channel="email",
            sent_count=38,
            open_rate=76.3,
            reply_rate=21.0,
            positive_replies=6,
            requires_approval=True,
            pending_drafts=7,
            subject_preview="Saw your post on enrichment credits — built a BYO-key alternative",
        ),
        CampaignModel(
            id="cmp-3",
            name="Monthly Product Changelog (Newsletter Engine)",
            status="draft",
            channel="newsletter",
            sent_count=0,
            open_rate=0.0,
            reply_rate=0.0,
            positive_replies=0,
            requires_approval=True,
            pending_drafts=1,
            subject_preview="INFYLeAD December Release: Docker-Free Local Copilot",
        ),
    ])

    thr1 = InboxThreadModel(
        id="thr-1",
        contact_name="Marcus Vance",
        company_name="Kinetix AI",
        contact_email="marcus@kinetix.ai",
        channel="email",
        subject="Re: Saw your post on enrichment credits",
        last_message_preview="Interesting — does this run locally without Docker and let us plug in our own Findymail + OpenAI keys?",
        sentiment="positive",
        unread=True,
        ai_draft_reply="Hi Marcus — yes, 100% Docker-free. You can run it locally on SQLite or connect Postgres, plug in your own Findymail/Prospeo + OpenAI/Claude keys, and every enriched lead is cached so re-checks cost $0. Want me to send a 3-minute walkthrough or hop on a quick call Thursday?",
    )
    thr1.messages = [
        InboxMessageModel(
            id="m-1",
            sender="me",
            body="Hey Marcus, saw your LinkedIn post about enrichment credit markups. We built INFYLeAD so teams can run 20+ BYO-key waterfalls at vendor cost with local caching.",
            timestamp="10:15 AM",
        ),
        InboxMessageModel(
            id="m-2",
            sender="them",
            body="Interesting — does this run locally without Docker and let us plug in our own Findymail + OpenAI keys?",
            timestamp="3:12 PM",
        ),
    ]

    thr2 = InboxThreadModel(
        id="thr-2",
        contact_name="Priya Nair",
        company_name="FinPulse Labs",
        contact_email="priya@finpulselabs.com",
        channel="email",
        subject="Re: Founder-led outbound for FinPulse",
        last_message_preview="Can we test this on 50 UK FinTech prospects first before rolling out to the team?",
        sentiment="positive",
        unread=False,
        ai_draft_reply="Absolutely, Priya. I can spin up a Personal/Starter workspace for those 50 UK FinTech prospects with human-approval enabled on every draft before anything sends.",
    )
    thr2.messages = [
        InboxMessageModel(
            id="m-3",
            sender="me",
            body="Congrats on launching the UK B2B tier at FinPulse! Happy to share how solo founders use our approval-gated outreach.",
            timestamp="Yesterday",
        ),
        InboxMessageModel(
            id="m-4",
            sender="them",
            body="Can we test this on 50 UK FinTech prospects first before rolling out to the team?",
            timestamp="12:05 PM",
        ),
    ]
    db.add_all([thr1, thr2])

    db.add_all([
        AutomationWorkflowModel(
            id="wf-1",
            name="High-Intent Signal → Enrich → Draft Queue",
            enabled=True,
            trigger="Discovery Job Finds New Company",
            conditions_summary="ICP Score ≥ 80 AND Website Verified",
            actions_summary="Run BYO Waterfall → AI Website Research → Queue Draft for Approval",
            runs_total=124,
            success_rate=98.4,
            last_run_at="14 mins ago",
        ),
        AutomationWorkflowModel(
            id="wf-2",
            name="Positive Reply → Create CRM Deal & Notify",
            enabled=True,
            trigger="Inbox Reply Classified as Positive",
            conditions_summary="Sentiment = Positive AND Not Unsubscribed",
            actions_summary="Pause Active Sequence → Move Deal to Talking → Draft AI Reply",
            runs_total=29,
            success_rate=100.0,
            last_run_at="1 hr ago",
        ),
        AutomationWorkflowModel(
            id="wf-3",
            name="Stale Lead Follow-Up Nudge (Personal Mode)",
            enabled=False,
            trigger="No Reply After 4 Days",
            conditions_summary="Stage = Contacted AND Follow-ups < 2",
            actions_summary="Generate Gentle Bump Draft → Add to Approval Queue",
            runs_total=41,
            success_rate=95.1,
            last_run_at="Yesterday",
        ),
    ])

    db.add_all([
        ProviderIntegrationModel(
            id="int-findymail",
            name="Findymail",
            category="enrichment",
            source_repo="Enrichment Waterfall",
            configured=True,
            cost_per_call_usd=0.02,
            description="Primary verified B2B email finder in waterfall #1.",
        ),
        ProviderIntegrationModel(
            id="int-apollo",
            name="Apollo.io (BYO Key)",
            category="enrichment",
            source_repo="Enrichment Waterfall",
            configured=True,
            cost_per_call_usd=0.015,
            description="Company & contact enrichment via your own API key.",
        ),
        ProviderIntegrationModel(
            id="int-hunter",
            name="Hunter.io",
            category="enrichment",
            source_repo="Enrichment Waterfall",
            configured=False,
            cost_per_call_usd=0.025,
            description="Domain email search & fallback verification.",
        ),
        ProviderIntegrationModel(
            id="int-crawl4ai",
            name="INFYLeAD Web Extraction Engine",
            category="scraping",
            source_repo="Discovery Core",
            configured=True,
            description="Native web extraction, JS rendering & Markdown conversion.",
        ),
        ProviderIntegrationModel(
            id="int-sellbird",
            name="INFYLeAD AI Copilot",
            category="ai",
            source_repo="AI Intelligence",
            configured=True,
            description="BYO OpenAI, Claude, Gemini, or local Ollama for ICP verdicts & drafts.",
        ),
        ProviderIntegrationModel(
            id="int-smtp",
            name="Gmail / Outlook / Custom SMTP",
            category="email",
            source_repo="Outreach Core",
            configured=True,
            description="Direct mailbox sync, multi-sender rotation & bounce tracking.",
        ),
    ])

    await db.commit()
