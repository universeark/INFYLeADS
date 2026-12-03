import React, { useState } from 'react';
import {
  CheckCircle2,
  Database,
  ExternalLink,
  Search,
  Sparkles,
  Users,
  Wand2,
} from 'lucide-react';
import { useApp } from '../lib/store';
import { Prospect } from '../types/contracts';
import { Badge, Button, Card, Drawer, EmptyState, Input, PageTitle, Select } from '../components/ui/Primitives';

export const ProspectsPage: React.FC = () => {
  const { prospects, enrichProspect } = useApp();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selected, setSelected] = useState<Prospect | null>(null);

  const filtered = prospects.filter((p) => {
    const matchesSearch =
      p.full_name.toLowerCase().includes(search.toLowerCase()) ||
      p.company_name.toLowerCase().includes(search.toLowerCase()) ||
      p.ai_verdict.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'all' || p.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const activeProspect = selected
    ? prospects.find((p) => p.id === selected.id) || selected
    : null;

  return (
    <div className="space-y-5">
      <PageTitle
        title="Prospects &"
        accent="waterfall"
        subtitle="BYO-key waterfall enrichment, shared company/person warehouse, and plain-language AI verdicts."
        actions={
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative">
              <Search className="absolute left-2.5 top-3.5 sm:top-2.5 h-3.5 w-3.5 text-[var(--text-muted)]" />
              <Input
                aria-label="Search prospects"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, company, verdict..."
                className="pl-8 sm:w-56"
              />
            </div>
            <Select
              aria-label="Filter prospects by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All Statuses</option>
              <option value="new">New</option>
              <option value="enriched">Enriched</option>
              <option value="qualified">Qualified</option>
              <option value="contacted">Contacted</option>
              <option value="replied">Replied</option>
            </Select>
          </div>
        }
      />

      {/* Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)]">
                <th className="px-4 py-3 font-medium">Person & Role</th>
                <th className="px-4 py-3 font-medium">Company</th>
                <th className="px-4 py-3 font-medium">Email & Waterfall Cost</th>
                <th className="px-4 py-3 font-medium">ICP Score</th>
                <th className="px-4 py-3 font-medium">AI Verdict (Why They Fit)</th>
                <th className="px-4 py-3 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {filtered.length > 0 ? (
                filtered.map((p) => (
                  <tr
                    key={p.id}
                    tabIndex={0}
                    onClick={() => setSelected(p)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelected(p);
                      }
                    }}
                    className="hover:bg-[var(--bg-hover)] cursor-pointer transition-colors"
                  >
                    <td className="px-4 py-3">
                      <div className="font-semibold text-[var(--text-primary)]">{p.full_name}</div>
                      <div className="text-[11px] text-[var(--text-muted)]">{p.title}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-[var(--text-primary)]">{p.company_name}</div>
                      <div className="text-[11px] text-[var(--text-muted)]">{p.company_domain}</div>
                    </td>
                    <td className="px-4 py-3">
                      {p.email ? (
                        <div>
                          <div className="flex items-center gap-1.5 font-mono text-[11px] text-[var(--text-primary)]">
                            <CheckCircle2 className="h-3.5 w-3.5 text-[var(--color-success-fg)]" />
                            {p.email}
                          </div>
                          <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-[var(--text-muted)]">
                            <span>{p.email_provider}</span>
                            {p.cached_enrichment ? (
                              <Badge variant="success">Cached $0</Badge>
                            ) : (
                              <Badge variant="default">${p.enrichment_cost_usd.toFixed(2)}</Badge>
                            )}
                          </div>
                        </div>
                      ) : (
                        <Badge variant="warning">Not enriched</Badge>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-[var(--text-primary)]">
                          {p.icp_score}
                        </span>
                        <div className="h-1.5 w-14 overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                          <div
                            className={`h-full ${
                              p.icp_score >= 85 ? 'bg-emerald-400' : 'bg-[var(--accent-primary)]'
                            }`}
                            style={{ width: `${p.icp_score}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="max-w-xs px-4 py-3">
                      <p className="truncate text-[var(--text-secondary)]">{p.ai_verdict}</p>
                    </td>
                    <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                      {!p.email ? (
                        <Button size="sm" onClick={() => enrichProspect(p.id)}>
                          <Wand2 className="h-3 w-3" /> Enrich
                        </Button>
                      ) : (
                        <Button size="sm" variant="secondary" onClick={() => setSelected(p)}>
                          Inspect
                        </Button>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="p-6">
                    <EmptyState
                      icon={<Users className="h-4 w-4" />}
                      title="No matching prospects"
                      description="Try clearing your search or status filter."
                      action={
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            setSearch('');
                            setStatusFilter('all');
                          }}
                        >
                          Reset filters
                        </Button>
                      }
                    />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Accessible Slide-over Prospect Detail Drawer */}
      <Drawer
        open={Boolean(activeProspect)}
        onClose={() => setSelected(null)}
        title={activeProspect?.full_name || 'Prospect'}
        subtitle={
          activeProspect ? `${activeProspect.title} at ${activeProspect.company_name}` : undefined
        }
      >
        {activeProspect && (
          <div className="space-y-5">
            {/* AI Verdict Box */}
            <div className="rounded-xl border border-[var(--accent-primary)]/30 bg-[var(--accent-soft)] p-3.5">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-primary)]">
                  <Sparkles className="h-3.5 w-3.5" /> AI Qualification Verdict
                </span>
                <Badge variant="accent">{activeProspect.icp_score}/100</Badge>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[var(--text-primary)]">
                {activeProspect.ai_verdict}
              </p>
            </div>

            {/* Signal Proof */}
            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Verified Evidence & Signals
              </h3>
              <div className="space-y-2">
                {activeProspect.verdict_reasons.map((r, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[var(--text-primary)]">{r.signal}</span>
                      <Badge variant="default">{Math.round(r.confidence * 100)}%</Badge>
                    </div>
                    {r.source_url && (
                      <a
                        href={r.source_url}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1 inline-flex items-center gap-1 text-[11px] text-[var(--accent-primary)] hover:underline"
                      >
                        Source proof <ExternalLink className="h-2.5 w-2.5" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Waterfall & Cache Provenance */}
            <div>
              <h3 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                <Database className="h-3.5 w-3.5" /> Enrichment Provenance
              </h3>
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-[var(--text-muted)]">Email:</span>
                  <span className="font-mono text-[var(--text-primary)]">
                    {activeProspect.email || 'Pending'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--text-muted)]">Provider:</span>
                  <span className="text-[var(--text-primary)]">
                    {activeProspect.email_provider || '—'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--text-muted)]">Cache Status:</span>
                  <span className="text-[var(--color-success-fg)]">
                    {activeProspect.cached_enrichment ? 'Cached ($0.00 re-checks)' : 'Fresh lookup'}
                  </span>
                </div>
              </div>
            </div>

            {!activeProspect.email && (
              <Button className="w-full" onClick={() => enrichProspect(activeProspect.id)}>
                <Wand2 className="h-3.5 w-3.5" /> Run BYO-Key Waterfall Enrichment
              </Button>
            )}
          </div>
        )}
      </Drawer>
    </div>
  );
};
