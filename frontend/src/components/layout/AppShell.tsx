import React, { useEffect, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  Briefcase,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Command,
  Compass,
  Inbox,
  Kanban,
  Layers,
  LogOut,
  Menu,
  Moon,
  Plug,
  Plus,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  User,
  Users,
  Workflow,
  X,
} from 'lucide-react';
import { useApp } from '../../lib/store';
import { formatRelativeTime, useLiveClock } from '../../lib/realtime';
import { Badge, Button, EmptyState, Modal, Select, Tab, Tabs, cn } from '../ui/Primitives';
import { Logo3D } from '../ui/Logo3D';
import Lightfall from '../motion/Lightfall';

interface NavItem {
  to: string;
  label: string;
  personalLabel?: string;
  icon: React.ReactNode;
  badge?: string | number;
  b2bOnly?: boolean;
}

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    theme,
    toggleTheme,
    workspaces,
    activeWorkspace,
    setActiveWorkspaceId,
    mode,
    setMode,
    user,
    signOut,
    supabaseSynced,
    realtimeConnected,
    lastSyncedAt,
    apiError,
    loadingData,
    refreshData,
    backendOnline,
    threads,
    campaigns,
    approvals,
    toasts,
    dismissToast,
  } = useApp();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');
  const [cmdActiveIdx, setCmdActiveIdx] = useState(0);
  const clock = useLiveClock(1000);
  const location = useLocation();
  const navigate = useNavigate();

  const unreadInbox = threads.filter((t) => t.unread).length;
  const pendingApprovals = campaigns.reduce((acc, c) => acc + c.pending_drafts, 0);
  const pendingApprovalQueue = approvals.filter((a) => a.status === 'pending').length;

  const navGroups: { title: string; items: NavItem[] }[] = [
    {
      title: 'Core',
      items: [
        { to: '/dashboard', label: 'Overview', icon: <Activity className="h-4 w-4" /> },
        { to: '/autopilot', label: 'Autopilot', icon: <Sparkles className="h-4 w-4" /> },
        {
          to: '/discovery',
          label: 'Lead Discovery',
          personalLabel: 'Find Leads',
          icon: <Compass className="h-4 w-4" />,
        },
        {
          to: '/prospects',
          label: 'Prospects',
          personalLabel: 'People & Leads',
          icon: <Users className="h-4 w-4" />,
        },
        {
          to: '/companies',
          label: 'Companies',
          icon: <Building2 className="h-4 w-4" />,
          b2bOnly: true,
        },
      ],
    },
    {
      title: 'Engage & Close',
      items: [
        {
          to: '/pipeline',
          label: 'CRM Pipeline',
          personalLabel: 'My Deals',
          icon: <Kanban className="h-4 w-4" />,
        },
        {
          to: '/campaigns',
          label: 'Campaigns',
          personalLabel: 'Outreach Drafts',
          icon: <Send className="h-4 w-4" />,
          badge: pendingApprovals > 0 ? pendingApprovals : undefined,
        },
        {
          to: '/inbox',
          label: 'Unified Inbox',
          icon: <Inbox className="h-4 w-4" />,
          badge: unreadInbox > 0 ? unreadInbox : undefined,
        },
        {
          to: '/approvals',
          label: 'Approvals',
          icon: <ShieldCheck className="h-4 w-4" />,
          badge: pendingApprovalQueue > 0 ? pendingApprovalQueue : undefined,
        },
      ],
    },
    {
      title: 'Scale & System',
      items: [
        { to: '/automations', label: 'Automations', icon: <Workflow className="h-4 w-4" /> },
        { to: '/analytics', label: 'Analytics', icon: <BarChart3 className="h-4 w-4" /> },
        { to: '/integrations', label: 'BYO Keys & Engines', icon: <Plug className="h-4 w-4" /> },
        { to: '/settings', label: 'Settings', icon: <Settings className="h-4 w-4" /> },
      ],
    },
  ];

  const allNavItems = navGroups.flatMap((g) => g.items);
  const currentItem = allNavItems.find((item) => item.to === location.pathname);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((v) => !v);
      } else if (e.key === 'Escape') {
        setCmdOpen(false);
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const filteredCmdItems = allNavItems.filter((item) =>
    (mode === 'personal' && item.personalLabel ? item.personalLabel : item.label)
      .toLowerCase()
      .includes(cmdQuery.toLowerCase())
  );

  const handleCmdKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (filteredCmdItems.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setCmdActiveIdx((i) => (i + 1) % filteredCmdItems.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setCmdActiveIdx((i) => (i - 1 + filteredCmdItems.length) % filteredCmdItems.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const chosen = filteredCmdItems[cmdActiveIdx] || filteredCmdItems[0];
      if (chosen) {
        navigate(chosen.to);
        setCmdOpen(false);
        setCmdQuery('');
      }
    }
  };

  const SidebarContent = (
    <div className="flex h-full flex-col justify-between">
      <div>
        {/* Brand */}
        <div className="flex h-14 items-center justify-between border-b border-[var(--border-subtle)] px-3">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <Logo3D size="sm" />
            {!collapsed && (
              <div className="truncate">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-bold tracking-tight text-[var(--text-primary)]">
                    InfinityLeads
                  </span>
                  <span className="rounded bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--accent-primary)]">
                    OS
                  </span>
                </div>
                <p className="text-[10px] text-[var(--text-muted)]">Docker-Free Lead Engine</p>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!collapsed}
            className="hidden h-8 w-8 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] lg:flex cursor-pointer"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        {/* Workspace & Mode Switcher */}
        {!collapsed && (
          <div className="space-y-2 border-b border-[var(--border-subtle)] p-3">
            <Select
              aria-label="Active workspace"
              value={activeWorkspace.id}
              onChange={(e) => setActiveWorkspaceId(e.target.value)}
              className="w-full"
            >
              {workspaces.map((ws) => (
                <option key={ws.id} value={ws.id}>
                  {ws.name}
                </option>
              ))}
            </Select>

            <Tabs
              value={mode}
              onChange={(val) => setMode(val as 'personal' | 'b2b')}
              className="grid w-full grid-cols-2"
            >
              <Tab value="personal">
                <User className="h-3 w-3" /> Personal
              </Tab>
              <Tab value="b2b">
                <Briefcase className="h-3 w-3" /> B2B Scale
              </Tab>
            </Tabs>
          </div>
        )}

        {/* Navigation Groups */}
        <nav aria-label="Main navigation" className="space-y-4 p-2.5">
          {navGroups.map((group) => {
            const visibleItems = group.items.filter((i) => !(mode === 'personal' && i.b2bOnly));
            return (
              <div key={group.title}>
                {!collapsed && (
                  <p className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    {group.title}
                  </p>
                )}
                <div className="space-y-0.5">
                  {visibleItems.map((item) => {
                    const label =
                      mode === 'personal' && item.personalLabel ? item.personalLabel : item.label;
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        onClick={() => setMobileOpen(false)}
                        className={({ isActive }) =>
                          cn(
                            'flex items-center justify-between rounded-[14px] px-3 py-2.5 sm:py-2 text-xs font-medium transition-colors',
                            isActive
                              ? 'bg-white text-[#0b0b0c] font-semibold shadow-sm'
                              : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                          )
                        }
                        title={collapsed ? label : undefined}
                      >
                        <div className="flex items-center gap-2.5 truncate">
                          {item.icon}
                          {!collapsed && <span className="truncate">{label}</span>}
                        </div>
                        {!collapsed && item.badge !== undefined && (
                          <span className="rounded-full bg-[#E8FF1F] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#0b0b0c]">
                            {item.badge}
                          </span>
                        )}
                      </NavLink>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>
      </div>

      {/* Footer Status */}
      {!collapsed && (
        <div className="border-t border-[var(--border-subtle)] p-3 space-y-2">
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-primary)] truncate">
                <span
                  className={cn(
                    'h-2 w-2 shrink-0 rounded-full',
                    supabaseSynced || backendOnline ? 'bg-emerald-400' : 'bg-amber-400'
                  )}
                />
                {supabaseSynced ? 'Supabase Live' : backendOnline ? 'FastAPI Live' : 'Auth Active'}
              </span>
              <Badge variant="default" className="shrink-0 whitespace-nowrap">
                No Docker
              </Badge>
            </div>
            <p className="mt-1 truncate text-[10px] text-[var(--text-muted)]">
              {user?.email || 'Local-First Lead OS'}
            </p>
          </div>
          <button
            type="button"
            onClick={signOut}
            className="flex w-full items-center justify-center gap-1.5 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign Out
          </button>
        </div>
      )}
    </div>
  );

  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;

  return (
    <div className="relative flex h-dvh w-screen overflow-hidden bg-[var(--bg-app)] text-[var(--text-primary)]">
      {/* Live WebGL2 Lightfall Background (adaptive DPR & bloom for fast phone + laptop rendering) */}
      <div className="pointer-events-none fixed inset-0 z-0">
        <Lightfall
          colors={['#E8FF1F', '#A9B2FF', '#ffffff']}
          backgroundColor={theme === 'light' ? '#94a3b8' : '#2e43ff'}
          lightMode={theme === 'light'}
          opacity={theme === 'light' ? 0.25 : 0.42}
          speed={0.35}
          streakCount={isMobile ? 2 : 3}
          bloom={isMobile ? 0.18 : 0.35}
          dpr={isMobile ? 1 : undefined}
        />
      </div>
      <div className="grain-overlay" aria-hidden="true" />
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'relative z-10 hidden shrink-0 border-r border-[var(--border-subtle)] bg-[var(--bg-sidebar)]/80 backdrop-blur-xl transition-all duration-200 lg:block',
          collapsed ? 'w-16' : 'w-60'
        )}
      >
        {SidebarContent}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div className="fixed inset-0 bg-black/60" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 w-64 border-r border-[var(--border-subtle)] bg-[var(--bg-sidebar)]">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation menu"
              className="absolute right-2 top-2 flex min-h-11 min-w-11 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--bg-hover)]"
            >
              <X className="h-4 w-4" />
            </button>
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="relative z-10 flex flex-1 flex-col overflow-hidden">
        {/* Topbar */}
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/85 backdrop-blur-md px-4 lg:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={mobileOpen}
              className="flex min-h-11 min-w-11 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
              <Layers className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{activeWorkspace.name}</span>
              <span className="hidden sm:inline">/</span>
              <span className="font-medium text-[var(--text-primary)]">
                {currentItem
                  ? mode === 'personal' && currentItem.personalLabel
                    ? currentItem.personalLabel
                    : currentItem.label
                  : 'Overview'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => refreshData()}
              title={
                realtimeConnected
                  ? `Realtime connected · Synced ${formatRelativeTime(lastSyncedAt, clock.now)}`
                  : `Local live clock · ${clock.fullLabel}`
              }
              className="hidden md:flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-[11px] font-mono text-[var(--text-secondary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
            >
              <span
                className={cn(
                  'h-2 w-2 rounded-full animate-pulse',
                  realtimeConnected || supabaseSynced ? 'bg-emerald-400' : 'bg-sky-400'
                )}
              />
              <span>{clock.shortDate}</span>
              <span className="text-[var(--text-muted)]">·</span>
              <span className="text-[var(--text-primary)] tabular-nums">{clock.timeLabel}</span>
              <span className="text-[10px] text-[var(--text-muted)]">{clock.timezone}</span>
            </button>

            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              aria-label="Open command palette"
              className="hidden items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs text-[var(--text-muted)] hover:border-[var(--border-strong)] sm:flex cursor-pointer"
            >
              <Search className="h-3.5 w-3.5" />
              <span>Search or jump...</span>
              <kbd className="flex items-center gap-0.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-[10px]">
                <Command className="h-2.5 w-2.5" />K
              </kbd>
            </button>

            {location.pathname !== '/discovery' && (
              <Button
                size="sm"
                aria-label={mode === 'personal' ? 'Find Leads' : 'New Discovery'}
                onClick={() => navigate('/discovery')}
              >
                <Plus className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">
                  {mode === 'personal' ? 'Find Leads' : 'New Discovery'}
                </span>
              </Button>
            )}

            <Button
              size="sm"
              variant="secondary"
              aria-label="Open in-app quick tour"
              onClick={() => setTourOpen(true)}
            >
              <Sparkles className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              <span className="hidden md:inline">Tour</span>
            </Button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="flex min-h-11 min-w-11 sm:min-h-9 sm:min-w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </header>

        {/* Page Body */}
        <main id="main" className="flex-1 overflow-y-auto p-4 lg:p-6">
          {apiError && (
            <div
              role="alert"
              className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-2.5 text-xs text-[var(--text-primary)]"
            >
              <span>Backend API notice: {apiError}</span>
              <Button size="sm" variant="secondary" loading={loadingData} onClick={() => refreshData()}>
                Retry Sync
              </Button>
            </div>
          )}
          {children}
        </main>
      </div>

      {/* Command Palette Modal */}
      <Modal
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        ariaLabel="Command palette"
      >
        <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] px-3.5 py-2.5">
          <Search className="h-4 w-4 text-[var(--text-muted)]" />
          <input
            autoFocus
            aria-label="Search pages and actions"
            value={cmdQuery}
            onChange={(e) => {
              setCmdQuery(e.target.value);
              setCmdActiveIdx(0);
            }}
            onKeyDown={handleCmdKeyDown}
            placeholder="Jump to page or action..."
            className="w-full bg-transparent text-sm text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)]"
          />
          <button
            type="button"
            onClick={() => setCmdOpen(false)}
            className="rounded px-1.5 py-0.5 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            ESC
          </button>
        </div>
        <div className="max-h-72 overflow-y-auto p-2">
          {filteredCmdItems.length > 0 ? (
            filteredCmdItems.map((item, idx) => (
              <button
                key={item.to}
                type="button"
                onClick={() => {
                  navigate(item.to);
                  setCmdOpen(false);
                  setCmdQuery('');
                }}
                className={cn(
                  'flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-medium cursor-pointer',
                  idx === cmdActiveIdx
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                )}
              >
                <span className="flex items-center gap-2.5">
                  {item.icon}
                  {mode === 'personal' && item.personalLabel ? item.personalLabel : item.label}
                </span>
                <Sparkles className="h-3 w-3 opacity-60" />
              </button>
            ))
          ) : (
            <EmptyState
              icon={<Search className="h-4 w-4" />}
              title="No matching pages"
              description={`No routes matched "${cmdQuery}".`}
            />
          )}
        </div>
      </Modal>

      {/* In-App Quick Tour Modal */}
      <Modal
        open={tourOpen}
        onClose={() => setTourOpen(false)}
        ariaLabel="InfinityLeads workspace tour"
      >
        <div className="p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div className="flex items-center gap-2.5">
              <Logo3D size="sm" interactive={false} />
              <div>
                <h2 className="text-sm font-semibold text-white">InfinityLeads Workspace Tour</h2>
                <p className="text-[11px] text-white/60">4-step workflow · Press Cmd/Ctrl+K anytime</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setTourOpen(false)}
              aria-label="Close tour"
              className="rounded-lg p-1.5 text-white/60 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 text-xs">
            <button
              type="button"
              onClick={() => { setTourOpen(false); navigate('/discovery'); }}
              className="rounded-xl border border-white/10 bg-white/5 p-3 text-left hover:border-[#E8FF1F]/50 cursor-pointer"
            >
              <p className="font-mono text-[10px] text-[#E8FF1F]">01 / DISCOVER</p>
              <p className="mt-1 font-semibold text-white">Lead Discovery</p>
              <p className="mt-0.5 text-[11px] text-white/60">Run natural-language ICP &amp; signal searches.</p>
            </button>
            <button
              type="button"
              onClick={() => { setTourOpen(false); navigate('/prospects'); }}
              className="rounded-xl border border-white/10 bg-white/5 p-3 text-left hover:border-[#E8FF1F]/50 cursor-pointer"
            >
              <p className="font-mono text-[10px] text-[#A9B2FF]">02 / ENRICH &amp; VERIFY</p>
              <p className="mt-1 font-semibold text-white">Prospects Waterfall</p>
              <p className="mt-0.5 text-[11px] text-white/60">BYO-key lookup with $0 local cache hits.</p>
            </button>
            <button
              type="button"
              onClick={() => { setTourOpen(false); navigate('/campaigns'); }}
              className="rounded-xl border border-white/10 bg-white/5 p-3 text-left hover:border-[#E8FF1F]/50 cursor-pointer"
            >
              <p className="font-mono text-[10px] text-[#FFB37A]">03 / OUTREACH</p>
              <p className="mt-1 font-semibold text-white">Approval Queue</p>
              <p className="mt-0.5 text-[11px] text-white/60">1-click human approval before emails send.</p>
            </button>
            <button
              type="button"
              onClick={() => { setTourOpen(false); navigate('/pipeline'); }}
              className="rounded-xl border border-white/10 bg-white/5 p-3 text-left hover:border-[#E8FF1F]/50 cursor-pointer"
            >
              <p className="font-mono text-[10px] text-emerald-400">04 / CLOSE</p>
              <p className="mt-1 font-semibold text-white">CRM &amp; Unified Inbox</p>
              <p className="mt-0.5 text-[11px] text-white/60">Track deals &amp; reply with AI-assisted drafts.</p>
            </button>
          </div>
          <div className="flex items-center justify-between border-t border-white/10 pt-3">
            <button
              type="button"
              onClick={() => { setTourOpen(false); navigate('/'); }}
              className="text-xs text-white/60 hover:text-white cursor-pointer"
            >
              View Public Landing Page →
            </button>
            <Button size="sm" onClick={() => setTourOpen(false)}>
              Got it
            </Button>
          </div>
        </div>
      </Modal>

      {/* Accessible Live Toast Viewport */}
      <div
        aria-live="polite"
        className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs shadow-lg animate-[var(--animate-slide-up)]"
          >
            <div className="flex items-center gap-2">
              <CheckCircle2
                className={cn(
                  'h-4 w-4 shrink-0',
                  t.tone === 'warning'
                    ? 'text-[var(--color-warning-fg)]'
                    : t.tone === 'info'
                    ? 'text-sky-400'
                    : 'text-[var(--color-success-fg)]'
                )}
              />
              <span className="text-[var(--text-primary)]">{t.message}</span>
            </div>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              aria-label="Dismiss notification"
              className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
