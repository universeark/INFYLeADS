import React, { useState } from 'react';
import { ArrowRight, Calendar, CheckSquare, DollarSign, Plus, Square } from 'lucide-react';
import { useApp } from '../lib/store';
import { DealStage } from '../types/contracts';
import { Badge, Button, Card, Input, Modal, PageTitle, Select } from '../components/ui/Primitives';
import { CountUpNumber } from '../components/motion/ReactBits';

const STAGES: { key: DealStage; label: string }[] = [
  { key: 'discovered', label: 'Discovered' },
  { key: 'qualified', label: 'Qualified' },
  { key: 'talking', label: 'Talking' },
  { key: 'proposal', label: 'Proposal' },
  { key: 'won', label: 'Won' },
];

export const PipelinePage: React.FC = () => {
  const { deals, moveDealStage, createDeal, tasks, createTask, toggleTask, mode } = useApp();
  const [dealModalOpen, setDealModalOpen] = useState(false);
  const [dealTitle, setDealTitle] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [contactName, setContactName] = useState('');
  const [valueUsd, setValueUsd] = useState('5000');
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [taskTitle, setTaskTitle] = useState('');

  const handleCreateDeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dealTitle.trim() || !companyName.trim() || !contactName.trim()) return;
    await createDeal({
      title: dealTitle.trim(),
      company_name: companyName.trim(),
      contact_name: contactName.trim(),
      value_usd: Number(valueUsd) || 0,
      priority,
    });
    setDealModalOpen(false);
    setDealTitle('');
    setCompanyName('');
    setContactName('');
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    await createTask({ title: taskTitle.trim() });
    setTaskTitle('');
  };

  const totalPipeline = deals
    .filter((d) => d.stage !== 'lost')
    .reduce((sum, d) => sum + d.value_usd, 0);

  return (
    <div className="space-y-5">
      <PageTitle
        title={mode === 'personal' ? 'My Deals &' : 'CRM Kanban'}
        accent={mode === 'personal' ? 'follow-ups' : 'pipeline'}
        subtitle="Relational deal pipeline synced with AI outreach and your Unified Inbox."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="success" className="text-xs px-3 py-1.5">
              <DollarSign className="h-3.5 w-3.5" /> Total Pipeline: $
              <CountUpNumber target={totalPipeline} />
            </Badge>
            <Button size="sm" onClick={() => setDealModalOpen(true)}>
              <Plus className="h-3.5 w-3.5" /> New Deal
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3 xl:grid-cols-5">
        {STAGES.map((stage, idx) => {
          const stageDeals = deals.filter((d) => d.stage === stage.key);
          const stageVal = stageDeals.reduce((s, d) => s + d.value_usd, 0);
          const nextStage = STAGES[idx + 1]?.key;

          return (
            <div
              key={stage.key}
              className="flex flex-col rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-sidebar)] p-3"
            >
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-[var(--text-primary)]">
                    {stage.label}
                  </span>
                  <span className="rounded-full bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px] text-[var(--text-muted)]">
                    {stageDeals.length}
                  </span>
                </div>
                <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                  ${stageVal.toLocaleString()}
                </span>
              </div>

              <div className="space-y-2.5">
                {stageDeals.map((deal) => (
                  <Card key={deal.id} className="p-3 hover:border-[var(--border-strong)]">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-xs font-semibold text-[var(--text-primary)]">
                        {deal.title}
                      </h3>
                      <Badge
                        variant={
                          deal.priority === 'high'
                            ? 'danger'
                            : deal.priority === 'medium'
                            ? 'warning'
                            : 'default'
                        }
                      >
                        {deal.priority}
                      </Badge>
                    </div>
                    <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                      {deal.contact_name} · {deal.company_name}
                    </p>
                    <p className="mt-2 text-[11px] text-[var(--text-muted)] line-clamp-2">
                      {deal.last_activity}
                    </p>
                    <div className="mt-3 flex items-center justify-between border-t border-[var(--border-subtle)] pt-2">
                      <span className="text-xs font-semibold text-[var(--color-success-fg)]">
                        ${deal.value_usd.toLocaleString()}
                      </span>
                      {deal.next_follow_up && (
                        <span className="flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
                          <Calendar className="h-3 w-3" /> {deal.next_follow_up}
                        </span>
                      )}
                    </div>
                    {nextStage && (
                      <button
                        type="button"
                        onClick={() => moveDealStage(deal.id, nextStage)}
                        className="mt-2 flex min-h-10 sm:min-h-7 w-full items-center justify-center gap-1 rounded-md bg-[var(--bg-elevated)] py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent-primary)] cursor-pointer"
                      >
                        Advance to {STAGES[idx + 1].label} <ArrowRight className="h-3 w-3" />
                      </button>
                    )}
                  </Card>
                ))}
                {stageDeals.length === 0 && (
                  <div className="rounded-lg border border-dashed border-[var(--border-subtle)] py-6 text-center text-[11px] text-[var(--text-muted)]">
                    No deals in {stage.label}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* CRM Tasks Panel */}
      <Card className="p-5 space-y-3">
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">CRM Follow-Up Tasks</h2>
        <form onSubmit={handleCreateTask} className="flex gap-2">
          <Input
            value={taskTitle}
            onChange={(e) => setTaskTitle(e.target.value)}
            placeholder="Add follow-up task (e.g. Send pricing deck to Acme)..."
          />
          <Button type="submit" size="sm">
            <Plus className="h-3.5 w-3.5" /> Add Task
          </Button>
        </form>
        {tasks.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)]">No CRM tasks yet.</p>
        ) : (
          <div className="space-y-1.5">
            {tasks.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => toggleTask(t.id)}
                className="flex w-full items-center gap-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-left text-xs hover:border-[var(--border-strong)] cursor-pointer"
              >
                {t.completed ? (
                  <CheckSquare className="h-4 w-4 text-[var(--color-success-fg)]" />
                ) : (
                  <Square className="h-4 w-4 text-[var(--text-muted)]" />
                )}
                <span className={t.completed ? 'line-through text-[var(--text-muted)]' : 'text-[var(--text-primary)]'}>
                  {t.title}
                </span>
              </button>
            ))}
          </div>
        )}
      </Card>

      <Modal open={dealModalOpen} onClose={() => setDealModalOpen(false)} ariaLabel="Create New Deal">
        <form onSubmit={handleCreateDeal} className="space-y-3">
          <h2 className="text-base font-semibold text-white">Create New Deal</h2>
          <div>
            <label htmlFor="deal-title" className="mb-1 block text-xs font-medium text-white/80">Deal Title</label>
            <Input id="deal-title" required value={dealTitle} onChange={(e) => setDealTitle(e.target.value)} placeholder="Acme Annual Enterprise" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="deal-co" className="mb-1 block text-xs font-medium text-white/80">Company</label>
              <Input id="deal-co" required value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="Acme Corp" />
            </div>
            <div>
              <label htmlFor="deal-contact" className="mb-1 block text-xs font-medium text-white/80">Contact</label>
              <Input id="deal-contact" required value={contactName} onChange={(e) => setContactName(e.target.value)} placeholder="Jordan Lee" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="deal-val" className="mb-1 block text-xs font-medium text-white/80">Value (USD)</label>
              <Input id="deal-val" type="number" min={0} value={valueUsd} onChange={(e) => setValueUsd(e.target.value)} />
            </div>
            <div>
              <label htmlFor="deal-prio" className="mb-1 block text-xs font-medium text-white/80">Priority</label>
              <Select id="deal-prio" value={priority} onChange={(e) => setPriority(e.target.value as 'low' | 'medium' | 'high')}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </Select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" size="sm" onClick={() => setDealModalOpen(false)}>Cancel</Button>
            <Button type="submit" size="sm">Create Deal</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
