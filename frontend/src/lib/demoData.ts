import {
  AutomationWorkflow,
  Campaign,
  Deal,
  DiscoveryJob,
  InboxThread,
  Prospect,
  ProviderIntegration,
  Workspace,
} from '../types/contracts';

export const INITIAL_WORKSPACES: Workspace[] = [
  { id: 'ws-b2b-1', name: 'InfinityLeads Workspace', mode: 'b2b', role: 'Owner' },
  { id: 'ws-personal-1', name: 'Personal Workspace', mode: 'personal', role: 'Solo' },
];

export const INITIAL_PROSPECTS: Prospect[] = [];
export const INITIAL_DISCOVERY_JOBS: DiscoveryJob[] = [];
export const INITIAL_DEALS: Deal[] = [];
export const INITIAL_CAMPAIGNS: Campaign[] = [];
export const INITIAL_INBOX_THREADS: InboxThread[] = [];

export const INITIAL_AUTOMATIONS: AutomationWorkflow[] = [
  {
    id: 'wf-1',
    name: 'High-Intent Signal → Enrich → Draft Queue',
    enabled: false,
    trigger: 'Discovery Job Finds New Company',
    conditions_summary: 'ICP Score ≥ 80 AND Website Verified',
    actions_summary: 'Run BYO Waterfall → AI Website Research → Queue Draft for Approval',
    runs_total: 0,
    success_rate: 0,
    last_run_at: 'Never',
  },
  {
    id: 'wf-2',
    name: 'Positive Reply → Create CRM Deal & Notify',
    enabled: false,
    trigger: 'Inbox Reply Classified as Positive',
    conditions_summary: 'Sentiment = Positive AND Not Unsubscribed',
    actions_summary: 'Pause Active Sequence → Move Deal to Talking → Draft AI Reply',
    runs_total: 0,
    success_rate: 0,
    last_run_at: 'Never',
  },
];

export const INITIAL_INTEGRATIONS: ProviderIntegration[] = [
  {
    id: 'int-findymail',
    name: 'Findymail',
    category: 'enrichment',
    source_repo: 'Enrichment Waterfall',
    configured: false,
    cost_per_call_usd: 0.02,
    description: 'Primary verified B2B email finder in waterfall #1.',
  },
  {
    id: 'int-apollo',
    name: 'Apollo.io (BYO Key)',
    category: 'enrichment',
    source_repo: 'Enrichment Waterfall',
    configured: false,
    cost_per_call_usd: 0.015,
    description: 'Company & contact enrichment via your own API key.',
  },
  {
    id: 'int-hunter',
    name: 'Hunter.io',
    category: 'enrichment',
    source_repo: 'Enrichment Waterfall',
    configured: false,
    cost_per_call_usd: 0.025,
    description: 'Domain email search & fallback verification.',
  },
  {
    id: 'int-crawl4ai',
    name: 'InfinityLeads Web Extraction Engine',
    category: 'scraping',
    source_repo: 'Discovery Core',
    configured: true,
    description: 'Native web extraction, JS rendering & Markdown conversion.',
  },
  {
    id: 'int-sellbird',
    name: 'InfinityLeads AI Copilot',
    category: 'ai',
    source_repo: 'AI Intelligence',
    configured: false,
    description: 'BYO OpenAI, Claude, Gemini, or local Ollama for ICP verdicts & drafts.',
  },
  {
    id: 'int-smtp',
    name: 'Gmail / Outlook / Custom SMTP',
    category: 'email',
    source_repo: 'Outreach Core',
    configured: false,
    description: 'Direct mailbox sync, multi-sender rotation & bounce tracking.',
  },
];
