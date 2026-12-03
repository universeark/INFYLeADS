import React, { useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { Compass, Globe, Play, Search, Sparkles, UserPlus } from 'lucide-react';
import { useApp } from '../lib/store';
import { Badge, BentoCard, Button, Card, EmptyState, Input, PageTitle, Tab, Tabs } from '../components/ui/Primitives';

gsap.registerPlugin(useGSAP);

const ENGINES = [
  { id: 'AI Web Extractor', label: 'AI Web Extractor', desc: 'Fast Markdown & signal extraction' },
  { id: 'Dynamic Browser Engine', label: 'Dynamic Browser Engine', desc: 'JS-rendered & interactive sites' },
  { id: 'Fast HTML Spider', label: 'Fast HTML Spider', desc: 'High-volume sitemaps & directories' },
];

export const DiscoveryPage: React.FC = () => {
  const { discoveryJobs, runDiscoveryJob, addProspect, mode } = useApp();
  const [query, setQuery] = useState('');
  const [targetType, setTargetType] = useState<'company' | 'person' | 'signal'>('company');
  const [engine, setEngine] = useState(ENGINES[0].id);

  const [quickName, setQuickName] = useState('');
  const [quickCompany, setQuickCompany] = useState('');
  const [quickDomain, setQuickDomain] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      gsap.from('.disc-reveal', {
        y: 14,
        opacity: 0,
        duration: 0.45,
        stagger: 0.08,
        ease: 'power2.out',
      });
    },
    { scope: containerRef }
  );

  const handleRun = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    runDiscoveryJob(query.trim(), targetType, engine);
    setQuery('');
  };

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickName.trim() || !quickCompany.trim()) return;
    addProspect({
      full_name: quickName.trim(),
      title: mode === 'personal' ? 'Contact' : 'Decision Maker',
      company_name: quickCompany.trim(),
      company_domain: quickDomain.trim() || 'example.com',
      email_verified: false,
      cached_enrichment: false,
      enrichment_cost_usd: 0,
      icp_score: 78,
      ai_verdict: 'Added manually — ready for AI website research & waterfall enrichment.',
      verdict_reasons: [{ signal: 'Manual quick-capture', confidence: 1.0 }],
      status: 'new',
      tags: ['Quick Capture'],
    });
    setQuickName('');
    setQuickCompany('');
    setQuickDomain('');
  };

  return (
    <div ref={containerRef} className="space-y-6">
      <div className="disc-reveal">
        <PageTitle
          title={mode === 'personal' ? 'Find Leads &' : 'Lead Discovery &'}
          accent={mode === 'personal' ? 'contacts' : 'signals'}
          subtitle="Describe who you want to reach in plain English. Fast, native extraction with zero containers."
        />
      </div>

      {/* Main Discovery Prompt Card */}
      <BentoCard variant="blue" className="disc-reveal p-6">
        <form onSubmit={handleRun} className="space-y-4">
          <Tabs value={targetType} onChange={(v) => setTargetType(v as 'company' | 'person' | 'signal')}>
            <Tab value="company">Company Search</Tab>
            <Tab value="person">Person Search</Tab>
            <Tab value="signal">Buying Signals</Tab>
          </Tabs>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 sm:top-2.5 h-4 w-4 text-[var(--text-muted)]" />
              <Input
                aria-label="Discovery search query"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="e.g. Series A SaaS startups in US hiring RevOps or complaining about Clay pricing..."
                className="pl-9 text-sm sm:min-h-10"
              />
            </div>
            <Button type="submit" size="md">
              <Play className="h-3.5 w-3.5" />
              Launch Discovery
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {ENGINES.map((eng) => (
              <button
                key={eng.id}
                type="button"
                onClick={() => setEngine(eng.id)}
                className={`rounded-lg border p-3 text-left transition-all cursor-pointer ${
                  engine === eng.id
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[var(--text-primary)]">
                    {eng.label}
                  </span>
                  <Globe className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                </div>
                <p className="mt-1 text-[11px] text-[var(--text-secondary)]">{eng.desc}</p>
              </button>
            ))}
          </div>
        </form>
      </BentoCard>

      {/* Quick 1-Click Capture (Folk / Personal Style) */}
      <Card className="disc-reveal p-4">
        <div className="mb-3 flex items-center gap-2">
          <UserPlus className="h-4 w-4 text-[var(--accent-primary)]" />
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Quick Capture (Personal / Warm Intro)
          </h2>
        </div>
        <form onSubmit={handleQuickAdd} className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <Input
            aria-label="Contact full name"
            value={quickName}
            onChange={(e) => setQuickName(e.target.value)}
            placeholder="Full Name (e.g. Alex Rivera)"
          />
          <Input
            aria-label="Company name"
            value={quickCompany}
            onChange={(e) => setQuickCompany(e.target.value)}
            placeholder="Company (e.g. Acme Corp)"
          />
          <Input
            aria-label="Company domain"
            value={quickDomain}
            onChange={(e) => setQuickDomain(e.target.value)}
            placeholder="Domain (e.g. acme.com)"
          />
          <Button type="submit" variant="secondary">
            <Sparkles className="h-3.5 w-3.5" /> Add to Prospects
          </Button>
        </form>
      </Card>

      {/* Discovery Jobs History */}
      <div className="disc-reveal space-y-3">
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">Discovery Runs</h2>
        {discoveryJobs.length > 0 ? (
          <div className="space-y-2.5">
            {discoveryJobs.map((job) => (
              <Card key={job.id} className="p-4">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-2.5">
                    <Compass className="h-4 w-4 text-[var(--accent-primary)]" />
                    <span className="text-sm font-medium text-[var(--text-primary)]">
                      {job.query}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="default">{job.target_type}</Badge>
                    <Badge variant={job.status === 'completed' ? 'success' : 'warning'}>
                      {job.status} ({job.progress}%)
                    </Badge>
                  </div>
                </div>
                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                  <div
                    className="h-full bg-[var(--accent-primary)] transition-all duration-500"
                    style={{ width: `${job.progress}%` }}
                  />
                </div>
                <div className="mt-2 flex items-center justify-between text-xs text-[var(--text-muted)]">
                  <span>Engine: {job.engine}</span>
                  <span>
                    {job.found_count} extracted · {job.qualified_count} AI-qualified
                  </span>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<Compass className="h-4 w-4" />}
            title="No discovery jobs yet"
            description="Enter an ICP query above and click Launch Discovery."
          />
        )}
      </div>
    </div>
  );
};
