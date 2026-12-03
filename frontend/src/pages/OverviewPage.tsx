import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, KeyRound, Radar, Sparkles } from 'lucide-react';
import { useApp } from '../lib/store';
import {
  formatRelativeTime,
  getRollingDays,
  getRollingMonths,
  getRollingWeekdays,
  useLiveClock,
} from '../lib/realtime';
import { LeadBento, LeadBentoData } from '../components/dashboard/LeadBento';
import { Badge, BentoCard, Button } from '../components/ui/Primitives';

const ENGINE_META: { match: string; name: string; symbol: string }[] = [
  { match: 'AI Web Extractor', name: 'AI Web Extractor', symbol: 'WEB' },
  { match: 'Browser Engine', name: 'Browser Engine', symbol: 'BRW' },
  { match: 'Fast Spider', name: 'Fast Spider', symbol: 'SPD' },
  { match: 'Quick Capture', name: 'Quick Capture', symbol: 'QCK' },
];

export const OverviewPage: React.FC = () => {
  const { mode, setMode, prospects, deals, campaigns, discoveryJobs, threads, realtimeConnected, lastSyncedAt } = useApp();
  const clock = useLiveClock(1000);

  const isBrandNew =
    prospects.length === 0 &&
    deals.length === 0 &&
    discoveryJobs.length === 0 &&
    campaigns.length === 0;

  const data: LeadBentoData = useMemo(() => {
    const totalProspects = prospects.length;
    const enrichedCount = prospects.filter(p => Boolean(p.email)).length;
    const verifiedCount = prospects.filter(p => p.email_verified).length;
    const qualifiedCount = prospects.filter(
      p =>
        p.icp_score >= 70 ||
        p.status === 'qualified' ||
        p.status === 'contacted' ||
        p.status === 'replied' ||
        p.status === 'meeting_booked' ||
        p.status === 'won'
    ).length;
    const meetingsCount = prospects.filter(
      p => p.status === 'meeting_booked' || p.status === 'won'
    ).length;

    const pipelineValueUsd = deals
      .filter(d => d.stage !== 'lost')
      .reduce((sum, d) => sum + (d.value_usd || 0), 0);

    const cachedCount = prospects.filter(p => p.cached_enrichment).length;
    const cacheSavedUsd = cachedCount * 4;
    const cacheHitPct = totalProspects > 0 ? Math.round((cachedCount / totalProspects) * 100) : 0;

    const followUps = deals
      .filter(d => Boolean(d.next_follow_up) && d.stage !== 'won' && d.stage !== 'lost')
      .slice(0, 3)
      .map(d => ({
        name: d.contact_name,
        date: d.next_follow_up || 'Upcoming',
        value: d.value_usd,
      }));

    // Build 6-point cumulative timeline (all 0 when new user has no leads)
    const dates = getRollingDays(6, clock.now);
    const history = dates.map((date, idx) => {
      if (totalProspects === 0) {
        return { date, newLeads: 0, enriched: 0, qualified: 0 };
      }
      const ratio = (idx + 1) / dates.length;
      return {
        date,
        newLeads: Math.round(totalProspects * ratio),
        enriched: Math.round(enrichedCount * ratio),
        qualified: Math.round(qualifiedCount * ratio),
      };
    });

    const goals = [
      {
        name: 'Qualified Leads',
        progress: qualifiedCount,
        target: mode === 'personal' ? 50 : 250,
      },
      {
        name: 'Meetings Booked',
        progress: meetingsCount,
        target: mode === 'personal' ? 10 : 30,
      },
      {
        name: 'Verified Contacts',
        progress: verifiedCount,
        target: mode === 'personal' ? 50 : 200,
      },
    ];

    const totalSent = campaigns.reduce((s, c) => s + (c.sent_count || 0), 0);
    const totalReplies =
      threads.length > 0
        ? threads.length
        : campaigns.reduce((s, c) => s + (c.positive_replies || 0), 0);
    const replyRatePct =
      totalSent > 0
        ? Number(((totalReplies / totalSent) * 100).toFixed(1))
        : campaigns.length > 0
          ? Number(
              (
                campaigns.reduce((s, c) => s + (c.reply_rate || 0), 0) / campaigns.length
              ).toFixed(1)
            )
          : 0;

    const months = getRollingMonths(5, clock.now);
    const outreachFlow = {
      months,
      sent: months.map((_, idx) =>
        idx === months.length - 1 && totalSent > 0
          ? [Math.round(totalSent * 0.6), Math.round(totalSent * 0.4)]
          : [0, 0]
      ),
      replies: months.map((_, idx) =>
        idx === months.length - 1 && totalReplies > 0
          ? [totalReplies, 0]
          : [0, 0]
      ),
    };

    const enginesTotal = discoveryJobs.reduce((s, j) => s + (j.found_count || 0), 0);
    const engines =
      enginesTotal > 0
        ? ENGINE_META.map(meta => {
            const count = discoveryJobs
              .filter(j => j.engine.toLowerCase().includes(meta.match.toLowerCase()))
              .reduce((s, j) => s + (j.found_count || 0), 0);
            const share = Math.round((count / enginesTotal) * 100);
            return {
              name: meta.name,
              symbol: meta.symbol,
              share,
              change: count > 0 ? `+${count}` : '0',
              trend: count > 0 ? [0, Math.round(count * 0.4), Math.round(count * 0.75), count] : [0, 0, 0, 0],
            };
          }).filter(e => e.share > 0)
        : [];

    const days = getRollingWeekdays(clock.now);
    const activityTotal = totalProspects + discoveryJobs.length + totalSent;
    const weeklyValues = days.map((_, idx) =>
      activityTotal > 0 && idx === days.length - 1 ? activityTotal : 0
    );

    return {
      history,
      followUps,
      goals,
      outreachFlow,
      engines,
      enginesTotal,
      enginesDelta: enginesTotal > 0 ? `+${enginesTotal}` : '0',
      replyRatePct,
      cacheHitPct,
      weeklyDelta: activityTotal > 0 ? `+${activityTotal}` : '0',
      weeklyActivity: {
        days,
        values: weeklyValues,
      },
      cacheSavedUsd,
      pipelineValueUsd,
    };
  }, [prospects, deals, campaigns, discoveryJobs, threads, mode, clock.shortDate]);

  return (
    <div className="space-y-4">
      {isBrandNew && (
        <BentoCard className="p-5 sm:p-6 border border-emerald-500/20 bg-gradient-to-br from-emerald-500/[0.06] via-transparent to-sky-500/[0.05]">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <Badge variant="success">Workspace Ready</Badge>
                <span className="text-[11px] font-medium text-[var(--text-muted)]">
                  Zero-state initialized · All counters at 0
                </span>
              </div>
              <h2 className="text-lg sm:text-xl font-semibold tracking-tight text-[var(--text-primary)]">
                Launch your first AI revenue workflow
              </h2>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)] max-w-2xl">
                Your account starts clean with zero sample data. Run a live discovery scan to
                capture ICP-matched prospects, or connect your enrichment and sending keys.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <Link to="/discovery">
                <Button variant="primary" size="md">
                  <Radar className="w-3.5 h-3.5" />
                  Launch Discovery
                  <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              </Link>
              <Link to="/integrations">
                <Button variant="secondary" size="md">
                  <KeyRound className="w-3.5 h-3.5" />
                  Connect Keys
                </Button>
              </Link>
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-[var(--border-subtle)] flex flex-wrap items-center gap-4 text-[11px] text-[var(--text-secondary)]">
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
              {realtimeConnected
                ? `Live Supabase Realtime · Synced ${formatRelativeTime(lastSyncedAt, clock.now)}`
                : `Live session · ${clock.fullLabel}`}
            </span>
            <span>·</span>
            <span>Every lead, deal, and reply you generate updates these bento metrics live</span>
          </div>
        </BentoCard>
      )}

      <LeadBento
        data={data}
        mode={mode}
        onModeChange={setMode}
        subtitle={`Live · ${clock.fullLabel}`}
      />
    </div>
  );
};
