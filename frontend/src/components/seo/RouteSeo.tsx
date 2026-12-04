import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

interface MetaEntry {
  title: string;
  description: string;
}

const ROUTE_META: Record<string, MetaEntry> = {
  '/': {
    title: 'InfinityLeads — AI Lead Generation, Enrichment & CRM OS',
    description:
      'Discover verified B2B leads, run 20+ BYO-key enrichment waterfalls at vendor cost, and close deals in one unified AI workspace.',
  },
  '/auth': {
    title: 'Sign In or Create Workspace | InfinityLeads',
    description:
      'Sign in or create your multi-tenant InfinityLeads workspace with Supabase Auth and Row-Level Security.',
  },
  '/dashboard': {
    title: 'Overview Dashboard — Pipeline & Lead Telemetry | InfinityLeads',
    description:
      'Monitor live lead discovery, enrichment cache savings, ICP qualification splits, outreach flow, and weekly revenue activity.',
  },
  '/discovery': {
    title: 'Lead Discovery & Buying Signals Engine | InfinityLeads',
    description:
      'Find target companies, decision-makers, and live buying signals from natural-language ICP queries in seconds.',
  },
  '/prospects': {
    title: 'Prospects & Waterfall Enrichment Table | InfinityLeads',
    description:
      'Inspect verified B2B contacts, BYO-key waterfall provenance, zero-waste cache hits, and plain-language AI fit verdicts.',
  },
  '/companies': {
    title: 'Company Warehouse & Account Intelligence | InfinityLeads',
    description:
      'Explore shared company records, accepted facts, ICP scores, and linked decision-maker profiles.',
  },
  '/pipeline': {
    title: 'CRM Kanban Pipeline & Deal Tracking | InfinityLeads',
    description:
      'Manage deals from discovery to closed-won with priority badges, follow-up dates, and inbox activity sync.',
  },
  '/campaigns': {
    title: 'Outreach Campaigns & Human Approval Queue | InfinityLeads',
    description:
      'Launch personalized sequences and newsletters with mandatory 1-click human approval before every send.',
  },
  '/inbox': {
    title: 'Unified Omnichannel Reply Inbox | InfinityLeads',
    description:
      'Triage positive replies with AI sentiment classification, contact context, and editable smart reply drafts.',
  },
  '/automations': {
    title: 'Trigger-Condition-Action Automation Workflows | InfinityLeads',
    description:
      'Automate lead enrichment, AI qualification, and CRM deal updates with event-driven workflows.',
  },
  '/analytics': {
    title: 'Revenue & Attribution Analytics | InfinityLeads',
    description:
      'Track outreach volume, positive reply conversions, discovery engine ROI, and average enrichment cost per lead.',
  },
  '/integrations': {
    title: 'BYO API Keys & Waterfall Providers | InfinityLeads',
    description:
      'Connect your own enrichment, AI copilot, and email provider keys at vendor cost with zero per-lead markup.',
  },
  '/settings': {
    title: 'Workspace Settings & Mode Preferences | InfinityLeads',
    description:
      'Configure Personal vs. B2B Scale mode, local storage preferences, and human-in-the-loop outreach guardrails.',
  },
};

export const RouteSeo: React.FC = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    const entry = ROUTE_META[pathname] || ROUTE_META['/'];
    document.title = entry.title;

    const descEl = document.querySelector('meta[name="description"]');
    if (descEl) descEl.setAttribute('content', entry.description);

    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute('content', entry.title);

    const ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc) ogDesc.setAttribute('content', entry.description);

    const canonical = document.querySelector('link[rel="canonical"]');
    if (canonical) canonical.setAttribute('href', `https://infyleads.vercel.app${pathname}`);

    const ogUrl = document.querySelector('meta[property="og:url"]');
    if (ogUrl) ogUrl.setAttribute('content', `https://infyleads.vercel.app${pathname}`);
  }, [pathname]);

  return null;
};
