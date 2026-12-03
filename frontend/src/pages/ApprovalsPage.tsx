import React from 'react';
import { CheckCircle2, ShieldAlert, ShieldCheck, XCircle } from 'lucide-react';
import { useApp } from '../lib/store';
import { Badge, BentoCard, Button, EmptyState, PageTitle } from '../components/ui/Primitives';

export const ApprovalsPage: React.FC = () => {
  const { approvals, decideApproval } = useApp();

  return (
    <div className="space-y-5">
      <PageTitle
        title="Approval"
        accent="queue"
        subtitle="Cryptographically payload-bound human review required before any external outreach or webhook executes."
        actions={
          <Badge variant="accent" className="px-3 py-1">
            <ShieldCheck className="h-3.5 w-3.5" /> SHA-256 Payload Bound
          </Badge>
        }
      />

      {approvals.length === 0 ? (
        <BentoCard className="p-8">
          <EmptyState
            icon={<ShieldAlert className="h-5 w-5" />}
            title="No approval requests"
            description="When workflows or outbound replies reach an external action gate, they will appear here with their immutable SHA-256 payload hash."
          />
        </BentoCard>
      ) : (
        <div className="space-y-3">
          {approvals.map((apr) => (
            <BentoCard key={apr.id} className="p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-[var(--text-primary)]">
                    {apr.action_type.replace('_', ' ')}
                  </span>
                  <Badge
                    variant={
                      apr.status === 'approved'
                        ? 'success'
                        : apr.status === 'pending'
                        ? 'warning'
                        : 'danger'
                    }
                  >
                    {apr.status}
                  </Badge>
                </div>
                <span className="font-mono text-[10px] text-[var(--text-muted)]">
                  SHA-256: {apr.payload_sha256.slice(0, 16)}…
                </span>
              </div>

              <pre className="overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 font-mono text-[11px] text-[var(--text-secondary)]">
                {JSON.stringify(apr.payload, null, 2)}
              </pre>

              {apr.status === 'pending' && (
                <div className="flex items-center justify-end gap-2 pt-1">
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() => decideApproval(apr.id, 'rejected', apr.payload_sha256)}
                  >
                    <XCircle className="h-3.5 w-3.5" /> Reject
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => decideApproval(apr.id, 'approved', apr.payload_sha256)}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Approve &amp; Bind Payload
                  </Button>
                </div>
              )}
            </BentoCard>
          ))}
        </div>
      )}
    </div>
  );
};
