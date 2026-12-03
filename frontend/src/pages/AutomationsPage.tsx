import React from 'react';
import { ArrowRight, Pause, Play, Workflow, XCircle, Zap } from 'lucide-react';
import { useApp } from '../lib/store';
import { Badge, BentoCard, Button, Card, PageTitle } from '../components/ui/Primitives';

export const AutomationsPage: React.FC = () => {
  const { automations, toggleAutomation, workflowExecutions, executeWorkflow, cancelWorkflowExecution } = useApp();

  return (
    <div className="space-y-5">
      <PageTitle
        title="Automation"
        accent="workflows"
        subtitle="Trigger → Condition → Action workflows running natively in-process."
      />

      <div className="space-y-4">
        {automations.map((wf, idx) => (
          <BentoCard
            key={wf.id}
            variant={idx === 0 ? 'green' : idx === 1 ? 'blue' : 'glass'}
            className="p-5"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent-primary)]">
                  <Workflow className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-[var(--text-primary)]">{wf.name}</h2>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    {wf.runs_total} runs · {wf.success_rate}% success · Last run {wf.last_run_at}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={wf.enabled ? 'success' : 'default'}>
                  {wf.enabled ? 'Active' : 'Paused'}
                </Badge>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => executeWorkflow(wf.id, { triggered_by: 'manual_ui' })}
                >
                  <Zap className="h-3.5 w-3.5" /> Run
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => toggleAutomation(wf.id)}
                >
                  {wf.enabled ? (
                    <>
                      <Pause className="h-3.5 w-3.5" /> Pause
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" /> Enable
                    </>
                  )}
                </Button>
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs md:flex-row md:items-center">
              <div className="flex-1">
                <span className="text-[10px] font-semibold uppercase text-[var(--accent-primary)]">
                  Trigger
                </span>
                <p className="mt-0.5 text-[var(--text-primary)]">{wf.trigger}</p>
              </div>
              <ArrowRight className="hidden h-4 w-4 text-[var(--text-muted)] md:block" />
              <div className="flex-1">
                <span className="text-[10px] font-semibold uppercase text-[var(--color-warning-fg)]">
                  Condition
                </span>
                <p className="mt-0.5 text-[var(--text-primary)]">{wf.conditions_summary}</p>
              </div>
              <ArrowRight className="hidden h-4 w-4 text-[var(--text-muted)] md:block" />
              <div className="flex-1">
                <span className="text-[10px] font-semibold uppercase text-[var(--color-success-fg)]">
                  Actions
                </span>
                <p className="mt-0.5 text-[var(--text-primary)]">{wf.actions_summary}</p>
              </div>
            </div>
          </BentoCard>
        ))}
      </div>

      {/* Persistent Workflow Execution History */}
      <Card className="p-5 space-y-3">
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">Workflow Execution History</h2>
        {workflowExecutions.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)]">No workflow executions recorded yet.</p>
        ) : (
          <div className="space-y-2">
            {workflowExecutions.map((ex) => (
              <div
                key={ex.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs"
              >
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11px] text-[var(--text-primary)]">{ex.id}</span>
                  <Badge
                    variant={
                      ex.status === 'completed'
                        ? 'success'
                        : ex.status === 'waiting_approval'
                        ? 'warning'
                        : ex.status === 'cancelled' || ex.status === 'failed'
                        ? 'danger'
                        : 'default'
                    }
                  >
                    {ex.status}
                  </Badge>
                  <span className="text-[var(--text-muted)]">{ex.current_node_id || 'done'}</span>
                </div>
                {(ex.status === 'running' || ex.status === 'waiting_approval' || ex.status === 'waiting_delay') && (
                  <Button size="sm" variant="danger" onClick={() => cancelWorkflowExecution(ex.id)}>
                    <XCircle className="h-3.5 w-3.5" /> Cancel
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};
