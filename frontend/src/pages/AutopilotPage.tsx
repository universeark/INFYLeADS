import React, { useEffect, useMemo, useState } from 'react';
import { Activity, ArrowRight, CheckCircle2, Circle, Loader2, LockKeyhole, Play, Radar, ShieldCheck, Sparkles } from 'lucide-react';
import { useApp } from '../lib/store';
import { Badge, BentoCard, Button, Input, PageTitle, cn } from '../components/ui/Primitives';

type StepState = 'waiting' | 'running' | 'done' | 'blocked' | 'failed';
type Step = { id: string; label: string; detail: string; state: StepState };

const initialSteps: Step[] = [
  { id: 'discover', label: 'Discover leads', detail: 'Research the target and collect public signals.', state: 'waiting' },
  { id: 'enrich', label: 'Enrich contacts', detail: 'Find contact data and keep verification separate.', state: 'waiting' },
  { id: 'pipeline', label: 'Prepare CRM pipeline', detail: 'Create a qualified deal and follow-up context.', state: 'waiting' },
  { id: 'outreach', label: 'Draft outreach', detail: 'Prepare a campaign and route it to approvals.', state: 'waiting' },
  { id: 'automate', label: 'Run automations', detail: 'Evaluate enabled workflow rules for this run.', state: 'waiting' },
];

const wait = (ms: number) => new Promise(resolve => window.setTimeout(resolve, ms));

export const AutopilotPage: React.FC = () => {
  const {
    backendOnline,
    refreshData,
    discoveryJobs,
    prospects,
    deals,
    campaigns,
    automations,
    runDiscoveryJob,
    enrichProspect,
    createDeal,
    createCampaign,
    executeWorkflow,
  } = useApp();
  const [target, setTarget] = useState('');
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [steps, setSteps] = useState<Step[]>(initialSteps);

  const completed = steps.filter(s => s.state === 'done').length;
  const progress = Math.round((completed / steps.length) * 100);
  const activeJob = useMemo(() => discoveryJobs.find(j => j.query === target.trim()), [discoveryJobs, target]);

  useEffect(() => {
    if (!running || !activeJob || !['completed', 'failed'].includes(activeJob.status)) return;
    setSteps(prev => prev.map(s => s.id === 'discover' ? { ...s, state: activeJob.status === 'completed' ? 'done' : 'failed' } : s));
  }, [activeJob, running]);

  const updateStep = (id: string, state: StepState) => setSteps(prev => prev.map(s => s.id === id ? { ...s, state } : s));

  const startAutopilot = async () => {
    const domain = target.trim().toLowerCase();
    if (!domain) { setError('Enter a company domain, such as acme.com.'); return; }
    if (!backendOnline) { setError('The backend is not connected. Configure VITE_API_BASE_URL before starting Autopilot.'); return; }

    setError(null);
    setRunning(true);
    setSteps(initialSteps.map(s => ({ ...s, state: 'waiting' })));
    try {
      updateStep('discover', 'running');
      await runDiscoveryJob(domain, 'company', 'live-crawl');
      // The shared store refreshes its data asynchronously; give the API background task
      // a short window before consuming the refreshed prospect list.
      for (let i = 0; i < 4; i += 1) {
        await wait(1000);
        await refreshData();
      }
      await refreshData();
      updateStep('discover', 'done');

      const prospect = prospects.find(p => p.company_domain === domain);
      if (prospect) {
        updateStep('enrich', 'running');
        await enrichProspect(prospect.id);
        updateStep('enrich', 'done');
        updateStep('pipeline', 'running');
        if (!deals.some(d => d.company_name.toLowerCase() === prospect.company_name.toLowerCase())) {
          await createDeal({ title: `${prospect.company_name} opportunity`, company_name: prospect.company_name, contact_name: prospect.full_name, value_usd: 0, priority: prospect.icp_score >= 80 ? 'high' : 'medium' });
        }
        updateStep('pipeline', 'done');
      } else {
        updateStep('enrich', 'blocked');
        updateStep('pipeline', 'blocked');
      }

      updateStep('outreach', 'running');
      if (!campaigns.some(c => c.name === `Autopilot — ${domain}`)) {
        await createCampaign({ name: `Autopilot — ${domain}`, channel: 'sequence', subject_preview: `A relevant idea for ${domain}` });
      }
      updateStep('outreach', 'done');

      updateStep('automate', 'running');
      const workflow = automations.find(a => a.enabled);
      if (workflow) await executeWorkflow(workflow.id, { source: 'autopilot', domain });
      updateStep('automate', 'done');
      await refreshData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Autopilot stopped unexpectedly.');
      const current = steps.find(s => s.state === 'running');
      if (current) updateStep(current.id, 'failed');
    } finally { setRunning(false); }
  };

  return (
    <div className="space-y-5">
      <PageTitle title="InfinityLeads" accent="Autopilot" subtitle="One guided run across discovery, enrichment, CRM, outreach and automation." />
      <BentoCard variant="blue" className="p-6 md:p-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="max-w-2xl">
            <Badge variant="accent"><Sparkles className="h-3 w-3" /> Guided workflow</Badge>
            <h2 className="mt-4 text-2xl font-semibold">Start your first revenue workflow</h2>
            <p className="mt-2 text-sm text-white/75">Enter one domain. InfinityLeads will run the connected steps and show exactly where the run is.</p>
          </div>
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white/15"><Radar className="h-8 w-8" /></div>
        </div>
        <div className="mt-7 flex flex-col gap-3 sm:flex-row">
          <Input value={target} onChange={e => setTarget(e.target.value)} placeholder="company.com" aria-label="Company domain" disabled={running} />
          <Button size="md" onClick={startAutopilot} disabled={running} className="min-w-44 bg-[#E8FF1F] text-black hover:bg-[#d8ed10]">
            {running ? <><Loader2 className="h-4 w-4 animate-spin" /> Running</> : <><Play className="h-4 w-4" /> Start Autopilot</>}
          </Button>
        </div>
        {error && <p className="mt-3 rounded-lg border border-rose-300/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">{error}</p>}
      </BentoCard>

      <BentoCard className="p-5 md:p-7">
        <div className="flex items-center justify-between gap-4">
          <div><p className="text-sm font-semibold text-[var(--text-primary)]">Live run tracker</p><p className="mt-1 text-xs text-[var(--text-muted)]">{running ? 'Working through the workflow…' : progress === 100 ? 'Run complete' : 'Ready when you are'}</p></div>
          <span className="text-2xl font-semibold text-[var(--text-primary)]">{progress}%</span>
        </div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-[var(--bg-elevated)]"><div className="h-full rounded-full bg-[#E8FF1F] transition-all duration-500" style={{ width: `${progress}%` }} /></div>
        <div className="mt-6 space-y-3">
          {steps.map((step, index) => (
            <div key={step.id} className="flex items-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
              {step.state === 'done' ? <CheckCircle2 className="h-5 w-5 text-emerald-400" /> : step.state === 'running' ? <Loader2 className="h-5 w-5 animate-spin text-[#E8FF1F]" /> : step.state === 'blocked' ? <LockKeyhole className="h-5 w-5 text-amber-300" /> : step.state === 'failed' ? <Activity className="h-5 w-5 text-rose-400" /> : <Circle className="h-5 w-5 text-[var(--text-muted)]" />}
              <div className="min-w-0 flex-1"><p className={cn('text-sm font-medium', step.state === 'blocked' ? 'text-amber-200' : 'text-[var(--text-primary)]')}>{index + 1}. {step.label}</p><p className="text-xs text-[var(--text-muted)]">{step.detail}</p></div>
              {step.state === 'done' && <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-400">Done</span>}
            </div>
          ))}
        </div>
        <div className="mt-5 flex items-center gap-2 text-xs text-[var(--text-muted)]"><ShieldCheck className="h-4 w-4 text-emerald-400" /> External messages remain approval-gated before sending.<ArrowRight className="ml-auto h-4 w-4" /></div>
      </BentoCard>
    </div>
  );
};
