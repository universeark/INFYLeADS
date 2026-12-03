import React, { useState } from 'react';
import { CheckCircle2, Mail, Plus, ShieldCheck } from 'lucide-react';
import { useApp } from '../lib/store';
import { Badge, BentoCard, Button, EmptyState, Input, Modal, PageTitle, Select } from '../components/ui/Primitives';

export const CampaignsPage: React.FC = () => {
  const { campaigns, createCampaign, approveCampaignDrafts } = useApp();
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [channel, setChannel] = useState<'email' | 'sequence' | 'newsletter'>('sequence');
  const [subject, setSubject] = useState('');

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await createCampaign({ name: name.trim(), channel, subject_preview: subject.trim() });
    setModalOpen(false);
    setName('');
    setSubject('');
  };

  return (
    <div className="space-y-5">
      <PageTitle
        title="Campaigns &"
        accent="approvals"
        subtitle="Bulk newsletters and 1:1 AI-personalized sequences with mandatory human approval."
        actions={
          <div className="flex items-center gap-2">
            <Badge variant="accent" className="px-3 py-1">
              <ShieldCheck className="h-3.5 w-3.5" /> Human-in-the-Loop
            </Badge>
            <Button size="sm" onClick={() => setModalOpen(true)}>
              <Plus className="h-3.5 w-3.5" /> New Campaign
            </Button>
          </div>
        }
      />

      {campaigns.length === 0 ? (
        <EmptyState
          icon={<Mail className="h-5 w-5" />}
          title="No outreach campaigns yet"
          description="Launch a discovery scan and enrich prospects first, then create an AI-assisted email or sequence campaign."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {campaigns.map((c, idx) => (
          <BentoCard
            key={c.id}
            variant={idx === 0 ? 'pink' : idx === 1 ? 'copper' : 'graphite'}
            className="p-6 flex flex-col justify-between space-y-4"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-[var(--accent-primary)]" />
                    <h2 className="text-sm font-semibold text-[var(--text-primary)]">{c.name}</h2>
                  </div>
                  <p className="mt-1 text-xs text-[var(--text-muted)]">
                    Subject: <span className="text-[var(--text-secondary)]">{c.subject_preview}</span>
                  </p>
                </div>
                <Badge
                  variant={
                    c.status === 'active'
                      ? 'success'
                      : c.status === 'pending_approval'
                      ? 'warning'
                      : 'default'
                  }
                >
                  {c.status.replace('_', ' ')}
                </Badge>
              </div>

              <div className="mt-4 grid grid-cols-4 gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-center">
                <div>
                  <p className="text-[10px] text-[var(--text-muted)]">Sent</p>
                  <p className="mt-0.5 text-sm font-semibold text-[var(--text-primary)]">
                    {c.sent_count}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-[var(--text-muted)]">Open Rate</p>
                  <p className="mt-0.5 text-sm font-semibold text-[var(--text-primary)]">
                    {c.open_rate}%
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-[var(--text-muted)]">Reply Rate</p>
                  <p className="mt-0.5 text-sm font-semibold text-[var(--color-success-fg)]">
                    {c.reply_rate}%
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-[var(--text-muted)]">Positive</p>
                  <p className="mt-0.5 text-sm font-semibold text-[var(--accent-primary)]">
                    {c.positive_replies}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-3">
              <span className="text-xs text-[var(--text-secondary)]">
                Channel: <span className="font-medium capitalize">{c.channel}</span>
              </span>
              {c.pending_drafts > 0 ? (
                <Button size="sm" onClick={() => approveCampaignDrafts(c.id)}>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Approve & Send ({c.pending_drafts} drafts)
                </Button>
              ) : (
                <Badge variant="success">All drafts approved</Badge>
              )}
            </div>
          </BentoCard>
        ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} ariaLabel="Create Outreach Campaign">
        <form onSubmit={handleCreate} className="space-y-3">
          <h2 className="text-base font-semibold text-white">Create Outreach Campaign</h2>
          <div>
            <label htmlFor="cmp-name" className="mb-1 block text-xs font-medium text-white/80">Campaign Name</label>
            <Input id="cmp-name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Q1 SaaS Founders Outreach" />
          </div>
          <div>
            <label htmlFor="cmp-channel" className="mb-1 block text-xs font-medium text-white/80">Channel</label>
            <Select id="cmp-channel" value={channel} onChange={(e) => setChannel(e.target.value as 'email' | 'sequence' | 'newsletter')}>
              <option value="sequence">1:1 AI Sequence</option>
              <option value="email">Single Email</option>
              <option value="newsletter">Newsletter</option>
            </Select>
          </div>
          <div>
            <label htmlFor="cmp-subj" className="mb-1 block text-xs font-medium text-white/80">Subject Preview</label>
            <Input id="cmp-subj" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Quick question about {{company}}" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" size="sm" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" size="sm">Create Campaign</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
