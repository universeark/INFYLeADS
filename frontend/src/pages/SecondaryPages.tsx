import React, { useState } from 'react';
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Building2, CheckCircle2, Database, KeyRound, Plug, Shield } from 'lucide-react';
import { useApp } from '../lib/store';
import { Badge, BentoCard, Button, Card, EmptyState, Input, Modal, PageTitle, Tab, Tabs } from '../components/ui/Primitives';
import { CountUpNumber } from '../components/motion/ReactBits';

export const CompaniesPage: React.FC = () => {
  const { prospects } = useApp();

  const companies = Array.from(
    new Map(
      prospects.map((p) => [
        p.company_domain,
        {
          name: p.company_name,
          domain: p.company_domain,
          industry: p.industry || 'B2B',
          location: p.location || 'Global',
          contacts: prospects.filter((x) => x.company_domain === p.company_domain).length,
          topScore: Math.max(
            ...prospects
              .filter((x) => x.company_domain === p.company_domain)
              .map((x) => x.icp_score)
          ),
        },
      ])
    ).values()
  );

  return (
    <div className="space-y-5">
      <PageTitle
        title="Company"
        accent="warehouse"
        subtitle="Shared company entities with accepted facts, observations, and linked employment records."
      />

      {companies.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {companies.map((c, idx) => (
            <BentoCard
              key={c.domain}
              variant={idx % 3 === 0 ? 'blue' : idx % 3 === 1 ? 'graphite' : 'glass'}
              className="p-5 space-y-3"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent-primary)]">
                    <Building2 className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-[var(--text-primary)]">{c.name}</h2>
                    <p className="font-mono text-[11px] text-[var(--text-muted)]">{c.domain}</p>
                  </div>
                </div>
                <Badge variant="success">ICP {c.topScore}</Badge>
              </div>
              <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-2.5 text-xs text-[var(--text-secondary)]">
                <span>{c.industry}</span>
                <span>
                  {c.location} · {c.contacts} contact(s)
                </span>
              </div>
            </BentoCard>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<Building2 className="h-5 w-5" />}
          title="No companies in warehouse"
          description="Discover or capture prospects to populate shared company records."
        />
      )}
    </div>
  );
};

export const AnalyticsPage: React.FC = () => {
  const { prospects, campaigns, discoveryJobs } = useApp();
  const totalSent = campaigns.reduce((s, c) => s + c.sent_count, 0);
  const totalPos = campaigns.reduce((s, c) => s + c.positive_replies, 0);
  const sourcePerf = [
    {
      source: 'AI Web Extractor',
      qualified: discoveryJobs
        .filter(j => j.engine.toLowerCase().includes('extractor') || j.engine.toLowerCase().includes('ai web'))
        .reduce((s, j) => s + j.qualified_count, 0),
    },
    {
      source: 'Browser Engine',
      qualified: discoveryJobs
        .filter(j => j.engine.toLowerCase().includes('browser'))
        .reduce((s, j) => s + j.qualified_count, 0),
    },
    {
      source: 'Fast Spider',
      qualified: discoveryJobs
        .filter(j => j.engine.toLowerCase().includes('spider') || j.engine.toLowerCase().includes('html'))
        .reduce((s, j) => s + j.qualified_count, 0),
    },
    {
      source: 'Quick Capture',
      qualified: discoveryJobs
        .filter(j => j.engine.toLowerCase().includes('capture'))
        .reduce((s, j) => s + j.qualified_count, 0),
    },
  ];

  return (
    <div className="space-y-5">
      <PageTitle
        title="Performance"
        accent="analytics"
        subtitle="Real attribution across discovery engines, BYO-key enrichment cost, and reply conversions."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <BentoCard variant="blue" className="p-5">
          <p className="text-xs text-white/70">Total Outreach Sent</p>
          <p className="mt-1 text-3xl font-extralight text-white">
            <CountUpNumber target={totalSent} />
          </p>
        </BentoCard>
        <BentoCard variant="green" className="p-5">
          <p className="text-xs text-white/70">Positive Replies</p>
          <p className="mt-1 text-3xl font-extralight text-[#E8FF1F]">
            <CountUpNumber target={totalPos} />
          </p>
        </BentoCard>
        <BentoCard variant="copper" className="p-5">
          <p className="text-xs text-white/70">Avg Enrichment Cost / Lead</p>
          <p className="mt-1 text-3xl font-extralight text-white">
            ${(
              prospects.reduce((s, p) => s + p.enrichment_cost_usd, 0) /
              Math.max(prospects.length, 1)
            ).toFixed(3)}
          </p>
        </BentoCard>
      </div>

      <Card className="p-4">
        <h2 className="mb-3 text-sm font-semibold text-[var(--text-primary)]">
          Qualified Leads by Discovery Engine
        </h2>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={sourcePerf}>
              <XAxis dataKey="source" stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-strong)',
                  borderRadius: '8px',
                  fontSize: '12px',
                  color: 'var(--text-primary)',
                }}
              />
              <Bar dataKey="qualified" fill="#7c3aed" radius={[6, 6, 0, 0]} barSize={36} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
};

export const IntegrationsPage: React.FC = () => {
  const { integrations, toggleIntegration, saveIntegrationCredential } = useApp();
  const [modalItem, setModalItem] = useState<{ id: string; name: string } | null>(null);
  const [apiKeyInput, setApiKeyInput] = useState('');

  const handleAction = (item: { id: string; name: string; configured: boolean }) => {
    if (item.configured) {
      toggleIntegration(item.id);
    } else {
      setApiKeyInput('');
      setModalItem({ id: item.id, name: item.name });
    }
  };

  const handleSaveKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalItem || !apiKeyInput.trim()) return;
    await saveIntegrationCredential(modalItem.id, apiKeyInput.trim());
    setModalItem(null);
    setApiKeyInput('');
  };

  return (
    <div className="space-y-5">
      <PageTitle
        title="BYO Keys &"
        accent="engines"
        subtitle="Bring your own provider keys at vendor cost — zero markup, cached locally."
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {integrations.map((item, idx) => (
          <BentoCard
            key={item.id}
            variant={item.configured ? (idx % 2 === 0 ? 'graphite' : 'glass') : 'copper'}
            className="p-5 flex flex-col justify-between space-y-3"
          >
            <div>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <Plug className="h-4 w-4 text-[var(--accent-primary)]" />
                  <h2 className="text-sm font-semibold text-[var(--text-primary)]">{item.name}</h2>
                </div>
                <Badge variant={item.configured ? 'success' : 'warning'}>
                  {item.configured ? 'Connected' : 'Needs Key'}
                </Badge>
              </div>
              <p className="mt-1.5 text-xs text-[var(--text-secondary)]">{item.description}</p>
            </div>
            <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 text-xs">
              <span className="text-[var(--text-muted)]">
                Module: <span className="text-[var(--text-primary)]">{item.source_repo}</span>
              </span>
              <Button size="sm" variant="secondary" onClick={() => handleAction(item)}>
                <KeyRound className="h-3 w-3" />
                {item.configured ? 'Disconnect' : 'Connect Key'}
              </Button>
            </div>
          </BentoCard>
        ))}
      </div>

      {/* API Key Input Modal */}
      <Modal
        open={Boolean(modalItem)}
        onClose={() => setModalItem(null)}
        ariaLabel={`Connect ${modalItem?.name || 'Provider'} API Key`}
      >
        <form onSubmit={handleSaveKey} className="p-6 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-white">
              Connect {modalItem?.name}
            </h2>
            <p className="mt-1 text-xs text-white/60">
              Your key is stored locally in your workspace and never leaves your instance.
            </p>
          </div>
          <div>
            <label htmlFor="provider-api-key" className="mb-1.5 block text-xs font-medium text-white/80">
              API Key / Credential
            </label>
            <Input
              id="provider-api-key"
              autoFocus
              type="password"
              required
              value={apiKeyInput}
              onChange={(e) => setApiKeyInput(e.target.value)}
              placeholder="Paste your provider API key (e.g. sk-...)"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" size="sm" onClick={() => setModalItem(null)}>
              Cancel
            </Button>
            <Button type="submit" size="sm">
              Save &amp; Connect
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export const SettingsPage: React.FC = () => {
  const { mode, setMode, backendOnline, usageSummary, orgMembers, inviteMember } = useApp();
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'admin' | 'member' | 'viewer'>('member');

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    await inviteMember(inviteEmail.trim(), inviteRole);
    setInviteEmail('');
  };

  return (
    <div className="space-y-5 max-w-3xl">
      <PageTitle
        title="Workspace"
        accent="settings"
        subtitle="Configure Personal vs. B2B mode, Docker-free database storage, and outreach safety gates."
      />

      <Card className="p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">Experience Mode</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Switch between lightweight Personal CRM and full B2B Waterfall/Agency mode.
            </p>
          </div>
          <Tabs value={mode} onChange={(v) => setMode(v as 'personal' | 'b2b')}>
            <Tab value="personal">Personal</Tab>
            <Tab value="b2b">B2B Scale</Tab>
          </Tabs>
        </div>
      </Card>

      <Card className="p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Database className="h-4 w-4 text-[var(--color-success-fg)]" />
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Docker-Free Runtime Architecture
          </h2>
        </div>
        <div className="space-y-2 text-xs text-[var(--text-secondary)]">
          <div className="flex items-center justify-between rounded-lg bg-[var(--bg-elevated)] p-2.5">
            <span>Database Engine</span>
            <Badge variant="success">SQLite (WAL Mode) · Postgres Optional</Badge>
          </div>
          <div className="flex items-center justify-between rounded-lg bg-[var(--bg-elevated)] p-2.5">
            <span>Container Requirement</span>
            <Badge variant="success">Zero Docker Required</Badge>
          </div>
          <div className="flex items-center justify-between rounded-lg bg-[var(--bg-elevated)] p-2.5">
            <span>FastAPI Backend Status</span>
            <Badge variant={backendOnline ? 'success' : 'warning'}>
              {backendOnline ? 'Online (:8000)' : 'UI Design Mode (Ready to wire)'}
            </Badge>
          </div>
        </div>
      </Card>

      <Card className="p-5">
        <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
          <Shield className="h-4 w-4 text-[var(--accent-primary)]" />
          <span>Human Approval & Anti-Spam Guardrails</span>
        </div>
        <p className="mt-1.5 flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
          <CheckCircle2 className="h-3.5 w-3.5 text-[var(--color-success-fg)]" />
          All AI-generated outbound emails require 1-click human approval before dispatch.
        </p>
      </Card>

      {/* Organization Members & Invitations */}
      <Card className="p-5 space-y-3">
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">Organization Members &amp; Invitations</h2>
        <form onSubmit={handleInvite} className="flex flex-col sm:flex-row gap-2">
          <Input
            type="email"
            required
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            placeholder="teammate@company.com"
          />
          <select
            aria-label="Member role"
            value={inviteRole}
            onChange={(e) => setInviteRole(e.target.value as 'admin' | 'member' | 'viewer')}
            className="rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs text-[var(--text-primary)]"
          >
            <option value="member">Member</option>
            <option value="admin">Admin</option>
            <option value="viewer">Viewer</option>
          </select>
          <Button type="submit" size="sm">Invite</Button>
        </form>
        {orgMembers.length > 0 && (
          <div className="space-y-1.5 pt-1">
            {orgMembers.map((m) => (
              <div key={m.id} className="flex items-center justify-between rounded-lg bg-[var(--bg-elevated)] px-3 py-2 text-xs">
                <span className="text-[var(--text-primary)]">{m.email || m.user_id}</span>
                <Badge>{m.role}</Badge>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Usage & Metering */}
      <Card className="p-5 space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">Usage &amp; Metering</h2>
          <Badge variant="success">Total Cost: ${(usageSummary?.total_cost_usd ?? 0).toFixed(4)}</Badge>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
          {Object.entries(usageSummary?.by_metric ?? {}).length === 0 ? (
            <p className="col-span-full text-[var(--text-muted)]">No metered usage recorded yet.</p>
          ) : (
            Object.entries(usageSummary?.by_metric ?? {}).map(([metric, qty]) => (
              <div key={metric} className="rounded-lg bg-[var(--bg-elevated)] p-2.5">
                <p className="text-[10px] uppercase text-[var(--text-muted)]">{metric.replace('_', ' ')}</p>
                <p className="mt-0.5 font-mono font-semibold text-[var(--text-primary)]">{qty}</p>
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );
};
