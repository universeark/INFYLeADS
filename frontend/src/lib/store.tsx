import React, { createContext, useContext, useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  ApprovalRequest,
  AutomationWorkflow,
  Campaign,
  Deal,
  DealStage,
  DiscoveryJob,
  InboxThread,
  OrgMember,
  Prospect,
  ProviderIntegration,
  TaskItem,
  UsageSummary,
  WorkflowExecution,
  Workspace,
  WorkspaceMode,
} from '../types/contracts';
import {
  INITIAL_AUTOMATIONS,
  INITIAL_CAMPAIGNS,
  INITIAL_DEALS,
  INITIAL_DISCOVERY_JOBS,
  INITIAL_INBOX_THREADS,
  INITIAL_INTEGRATIONS,
  INITIAL_PROSPECTS,
  INITIAL_WORKSPACES,
} from './demoData';
import { apiRequest } from './api';
import { supabase } from './supabase';

export interface ToastItem {
  id: string;
  message: string;
  tone?: 'success' | 'info' | 'warning';
}

interface AppContextValue {
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  user: User | null;
  authLoading: boolean;
  signOut: () => Promise<void>;
  workspaces: Workspace[];
  activeWorkspace: Workspace;
  setActiveWorkspaceId: (id: string) => void;
  mode: WorkspaceMode;
  setMode: (mode: WorkspaceMode) => void;
  backendOnline: boolean;
  supabaseSynced: boolean;
  realtimeConnected: boolean;
  lastSyncedAt: string | null;
  refreshData: () => Promise<void>;
  toasts: ToastItem[];
  pushToast: (message: string, tone?: ToastItem['tone']) => void;
  dismissToast: (id: string) => void;
  prospects: Prospect[];
  enrichProspect: (id: string) => Promise<void>;
  addProspect: (p: Omit<Prospect, 'id' | 'updated_at'>) => Promise<void>;
  discoveryJobs: DiscoveryJob[];
  runDiscoveryJob: (query: string, targetType: 'company' | 'person' | 'signal', engine: string) => Promise<void>;
  deals: Deal[];
  createDeal: (d: {
    title: string;
    company_name: string;
    contact_name: string;
    value_usd: number;
    priority: 'low' | 'medium' | 'high';
  }) => Promise<void>;
  moveDealStage: (dealId: string, stage: DealStage) => Promise<void>;
  tasks: TaskItem[];
  createTask: (t: { title: string; notes?: string; deal_id?: string }) => Promise<void>;
  toggleTask: (taskId: string) => Promise<void>;
  campaigns: Campaign[];
  createCampaign: (c: { name: string; channel: 'email' | 'sequence' | 'newsletter'; subject_preview: string }) => Promise<void>;
  approveCampaignDrafts: (campaignId: string) => Promise<void>;
  threads: InboxThread[];
  sendThreadReply: (threadId: string, body: string) => Promise<void>;
  automations: AutomationWorkflow[];
  toggleAutomation: (id: string) => Promise<void>;
  workflowExecutions: WorkflowExecution[];
  executeWorkflow: (workflowId: string, payload?: Record<string, unknown>) => Promise<void>;
  cancelWorkflowExecution: (executionId: string) => Promise<void>;
  approvals: ApprovalRequest[];
  decideApproval: (approvalId: string, decision: 'approved' | 'rejected', expectedSha256: string) => Promise<void>;
  integrations: ProviderIntegration[];
  toggleIntegration: (id: string) => Promise<void>;
  saveIntegrationCredential: (id: string, apiKey: string) => Promise<void>;
  usageSummary: UsageSummary | null;
  orgMembers: OrgMember[];
  inviteMember: (email: string, role: 'admin' | 'member' | 'viewer') => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      return localStorage.getItem('infylead_theme') === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [workspaces, setWorkspaces] = useState<Workspace[]>(INITIAL_WORKSPACES);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string>(INITIAL_WORKSPACES[0].id);
  const [backendOnline, setBackendOnline] = useState<boolean>(false);
  const [supabaseSynced, setSupabaseSynced] = useState<boolean>(false);
  const [realtimeConnected, setRealtimeConnected] = useState<boolean>(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const [prospects, setProspects] = useState<Prospect[]>(INITIAL_PROSPECTS);
  const [discoveryJobs, setDiscoveryJobs] = useState<DiscoveryJob[]>(INITIAL_DISCOVERY_JOBS);
  const [deals, setDeals] = useState<Deal[]>(INITIAL_DEALS);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>(INITIAL_CAMPAIGNS);
  const [threads, setThreads] = useState<InboxThread[]>(INITIAL_INBOX_THREADS);
  const [automations, setAutomations] = useState<AutomationWorkflow[]>(INITIAL_AUTOMATIONS);
  const [workflowExecutions, setWorkflowExecutions] = useState<WorkflowExecution[]>([]);
  const [approvals, setApprovals] = useState<ApprovalRequest[]>([]);
  const [integrations, setIntegrations] = useState<ProviderIntegration[]>(INITIAL_INTEGRATIONS);
  const [usageSummary, setUsageSummary] = useState<UsageSummary | null>(null);
  const [orgMembers, setOrgMembers] = useState<OrgMember[]>([]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem('infylead_theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const activeWorkspace = workspaces.find((w) => w.id === activeWorkspaceId) || workspaces[0];

  const loadFromBackend = async (orgId: string) => {
    try {
      const [pr, dj, dl, tk, cp, th, au, ex, ap, ig, usg, mem] = await Promise.all([
        apiRequest<Prospect[]>('/prospects', { orgId }),
        apiRequest<DiscoveryJob[]>('/discovery/jobs', { orgId }),
        apiRequest<Deal[]>('/crm/deals', { orgId }),
        apiRequest<TaskItem[]>('/crm/tasks', { orgId }),
        apiRequest<Campaign[]>('/campaigns', { orgId }),
        apiRequest<InboxThread[]>('/inbox/threads', { orgId }),
        apiRequest<AutomationWorkflow[]>('/automations', { orgId }),
        apiRequest<WorkflowExecution[]>('/workflows/executions', { orgId }),
        apiRequest<ApprovalRequest[]>('/approvals', { orgId }),
        apiRequest<ProviderIntegration[]>('/integrations', { orgId }),
        apiRequest<UsageSummary>('/usage', { orgId }),
        apiRequest<OrgMember[]>(`/orgs/${orgId}/members`, { orgId }).catch(() => [] as OrgMember[]),
      ]);
      setProspects(pr);
      setDiscoveryJobs(dj);
      setDeals(dl);
      setTasks(tk);
      setCampaigns(cp);
      setThreads(th);
      if (au.length > 0) setAutomations(au);
      setWorkflowExecutions(ex);
      setApprovals(ap);
      if (ig.length > 0) setIntegrations(ig);
      setUsageSummary(usg);
      setOrgMembers(mem);
      setLastSyncedAt(new Date().toISOString());
      return true;
    } catch {
      return false;
    }
  };

  const loadFromSupabase = async () => {
    if (backendOnline) {
      const ok = await loadFromBackend(activeWorkspace.id);
      if (ok) return;
    }
    try {
      const [ws, pr, dj, dl, cp, th, au, ig] = await Promise.all([
        supabase.from('workspaces').select('*'),
        supabase.from('prospects').select('*').order('updated_at', { ascending: false }),
        supabase.from('discovery_jobs').select('*').order('created_at', { ascending: false }),
        supabase.from('deals').select('*'),
        supabase.from('campaigns').select('*'),
        supabase.from('inbox_threads').select('*').order('updated_at', { ascending: false }),
        supabase.from('automations').select('*'),
        supabase.from('integrations').select('*'),
      ]);

      if (!ws.error) {
        setSupabaseSynced(true);
        if (ws.data && ws.data.length > 0) {
          setWorkspaces(ws.data as Workspace[]);
        }
      }
      if (!pr.error && pr.data) {
        setSupabaseSynced(true);
        setProspects(pr.data as Prospect[]);
      }
      if (!dj.error && dj.data) setDiscoveryJobs(dj.data as DiscoveryJob[]);
      if (!dl.error && dl.data) setDeals(dl.data as Deal[]);
      if (!cp.error && cp.data) setCampaigns(cp.data as Campaign[]);
      if (!th.error && th.data) setThreads(th.data as InboxThread[]);
      if (!au.error && au.data && au.data.length > 0) setAutomations(au.data as AutomationWorkflow[]);
      if (!ig.error && ig.data && ig.data.length > 0) setIntegrations(ig.data as ProviderIntegration[]);
      setLastSyncedAt(new Date().toISOString());
    } catch {
      // Graceful fallback
    }
  };

  useEffect(() => {
    const resetLocalState = () => {
      setWorkspaces(INITIAL_WORKSPACES);
      setActiveWorkspaceId(INITIAL_WORKSPACES[0].id);
      setProspects(INITIAL_PROSPECTS);
      setDiscoveryJobs(INITIAL_DISCOVERY_JOBS);
      setDeals(INITIAL_DEALS);
      setTasks([]);
      setCampaigns(INITIAL_CAMPAIGNS);
      setThreads(INITIAL_INBOX_THREADS);
      setAutomations(INITIAL_AUTOMATIONS);
      setWorkflowExecutions([]);
      setApprovals([]);
      setIntegrations(INITIAL_INTEGRATIONS);
      setUsageSummary(null);
      setOrgMembers([]);
      setSupabaseSynced(false);
      setRealtimeConnected(false);
      setLastSyncedAt(null);
    };

    const probeHealth = async () => {
      try {
        const res = await fetch('/api/v1/health');
        const ct = res.headers.get('content-type') || '';
        if (res.ok && ct.includes('application/json')) {
          setBackendOnline(true);
        }
      } catch {
        setBackendOnline(false);
      }
    };
    probeHealth();

    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
      setAuthLoading(false);
      if (data.session?.user) {
        loadFromSupabase();
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setAuthLoading(false);
      if (session?.user) {
        loadFromSupabase();
      } else {
        resetLocalState();
      }
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (backendOnline && user) {
      loadFromBackend(activeWorkspace.id);
    }
  }, [backendOnline, user?.id, activeWorkspace.id]);

  useEffect(() => {
    if (!user) {
      setRealtimeConnected(false);
      return;
    }

    const tables = [
      'workspaces',
      'prospects',
      'discovery_jobs',
      'deals',
      'campaigns',
      'inbox_threads',
      'automations',
      'integrations',
    ];

    let channel = supabase.channel(`infylead-realtime-${user.id}`);
    tables.forEach((table) => {
      channel = channel.on('postgres_changes', { event: '*', schema: 'public', table }, () => {
        loadFromSupabase();
      });
    });

    channel.subscribe((status) => {
      setRealtimeConnected(status === 'SUBSCRIBED');
    });

    return () => {
      setRealtimeConnected(false);
      supabase.removeChannel(channel);
    };
  }, [user?.id]);

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    pushToast('Signed out', 'info');
  };

  const pushToast = (message: string, tone: ToastItem['tone'] = 'success') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  };

  const dismissToast = (id: string) => setToasts((prev) => prev.filter((t) => t.id !== id));

  const setMode = (mode: WorkspaceMode) => {
    setWorkspaces((prev) => prev.map((w) => (w.id === activeWorkspace.id ? { ...w, mode } : w)));
    if (backendOnline) {
      apiRequest(`/workspaces/${activeWorkspace.id}/mode`, {
        method: 'PATCH',
        orgId: activeWorkspace.id,
        body: { mode },
      }).catch((err) => pushToast(err.message, 'warning'));
    } else if (supabaseSynced) {
      supabase.from('workspaces').update({ mode }).eq('id', activeWorkspace.id).then(() => {});
    }
    pushToast(`Switched to ${mode === 'personal' ? 'Personal / Solo' : 'B2B Scale'} mode`, 'info');
  };

  const toggleTheme = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'));

  const enrichProspect = async (id: string) => {
    if (!backendOnline) {
      pushToast('Backend enrichment service is offline. Connect FastAPI API to run BYO-key waterfall.', 'warning');
      return;
    }
    try {
      const updated = await apiRequest<Prospect>(`/prospects/${id}/enrich`, {
        method: 'POST',
        orgId: activeWorkspace.id,
      });
      setProspects((prev) => prev.map((p) => (p.id === id ? updated : p)));
      pushToast(
        updated.email_verified
          ? `Verified ${updated.full_name} via ${updated.email_provider}`
          : `${updated.full_name}: ${updated.email_provider || 'BYO key required'}`,
        updated.email_verified ? 'success' : 'info'
      );
    } catch (err: unknown) {
      pushToast(err instanceof Error ? err.message : 'Enrichment failed', 'warning');
    }
  };

  const addProspect = async (p: Omit<Prospect, 'id' | 'updated_at'>) => {
    if (backendOnline) {
      try {
        const created = await apiRequest<Prospect>('/prospects', {
          method: 'POST',
          orgId: activeWorkspace.id,
          body: {
            full_name: p.full_name,
            title: p.title,
            company_name: p.company_name,
            company_domain: p.company_domain,
            email: p.email || null,
            tags: p.tags || [],
          },
        });
        setProspects((prev) => [created, ...prev]);
        pushToast(`Added ${created.full_name} (${created.company_name})`);
        return;
      } catch (err: unknown) {
        pushToast(err instanceof Error ? err.message : 'Failed to create prospect', 'warning');
        return;
      }
    }

    const newRow: Prospect = { ...p, id: `p-${Date.now()}`, updated_at: new Date().toISOString() };
    if (supabaseSynced) {
      const { error } = await supabase.from('prospects').insert(newRow);
      if (error) {
        pushToast(`Save failed: ${error.message}`, 'warning');
        return;
      }
    }
    setProspects((prev) => [newRow, ...prev]);
    pushToast(`Added ${p.full_name} (${p.company_name}) to Prospects`);
  };

  const runDiscoveryJob = async (
    query: string,
    targetType: 'company' | 'person' | 'signal',
    engine: string
  ) => {
    if (!backendOnline) {
      pushToast('Discovery worker requires FastAPI backend online. No fake results generated.', 'warning');
      return;
    }
    try {
      const job = await apiRequest<DiscoveryJob>('/discovery/jobs', {
        method: 'POST',
        orgId: activeWorkspace.id,
        idempotencyKey: `disc-${Date.now()}`,
        body: { query, target_type: targetType, engine },
      });
      setDiscoveryJobs((prev) => [job, ...prev]);
      pushToast(`Queued live ${engine} discovery job`, 'info');
      setTimeout(() => {
        loadFromBackend(activeWorkspace.id);
      }, 1500);
    } catch (err: unknown) {
      pushToast(err instanceof Error ? err.message : 'Discovery job failed', 'warning');
    }
  };

  const createDeal = async (d: {
    title: string;
    company_name: string;
    contact_name: string;
    value_usd: number;
    priority: 'low' | 'medium' | 'high';
  }) => {
    if (backendOnline) {
      try {
        const created = await apiRequest<Deal>('/crm/deals', {
          method: 'POST',
          orgId: activeWorkspace.id,
          body: d,
        });
        setDeals((prev) => [created, ...prev]);
        pushToast(`Created deal "${created.title}"`);
        return;
      } catch (err: unknown) {
        pushToast(err instanceof Error ? err.message : 'Failed to create deal', 'warning');
        return;
      }
    }
    const localDeal: Deal = {
      id: `deal-${Date.now()}`,
      ...d,
      stage: 'discovered',
      last_activity: 'Deal created',
    };
    if (supabaseSynced) {
      const { error } = await supabase.from('deals').insert(localDeal);
      if (error) {
        pushToast(`Deal save failed: ${error.message}`, 'warning');
        return;
      }
    }
    setDeals((prev) => [localDeal, ...prev]);
    pushToast(`Created deal "${d.title}"`);
  };

  const moveDealStage = async (dealId: string, stage: DealStage) => {
    const deal = deals.find((d) => d.id === dealId);
    if (backendOnline) {
      try {
        const updated = await apiRequest<Deal>(`/crm/deals/${dealId}/stage`, {
          method: 'PATCH',
          orgId: activeWorkspace.id,
          body: { stage },
        });
        setDeals((prev) => prev.map((d) => (d.id === dealId ? updated : d)));
        if (deal) pushToast(`${deal.company_name} moved to ${stage.toUpperCase()}`);
        return;
      } catch (err: unknown) {
        pushToast(err instanceof Error ? err.message : 'Failed to move deal', 'warning');
        return;
      }
    }
    const last_activity = `Moved to ${stage.toUpperCase()} just now`;
    setDeals((prev) => prev.map((d) => (d.id === dealId ? { ...d, stage, last_activity } : d)));
    if (supabaseSynced) {
      await supabase.from('deals').update({ stage, last_activity }).eq('id', dealId);
    }
    if (deal) pushToast(`${deal.company_name} moved to ${stage.toUpperCase()}`);
  };

  const createTask = async (t: { title: string; notes?: string; deal_id?: string }) => {
    if (!backendOnline) {
      pushToast('Tasks require FastAPI backend online.', 'warning');
      return;
    }
    try {
      const created = await apiRequest<TaskItem>('/crm/tasks', {
        method: 'POST',
        orgId: activeWorkspace.id,
        body: t,
      });
      setTasks((prev) => [created, ...prev]);
      pushToast(`Task "${created.title}" created`);
    } catch (err: unknown) {
      pushToast(err instanceof Error ? err.message : 'Failed to create task', 'warning');
    }
  };

  const toggleTask = async (taskId: string) => {
    if (!backendOnline) return;
    try {
      const updated = await apiRequest<TaskItem>(`/crm/tasks/${taskId}/complete`, {
        method: 'PATCH',
        orgId: activeWorkspace.id,
      });
      setTasks((prev) => prev.map((t) => (t.id === taskId ? updated : t)));
    } catch (err: unknown) {
      pushToast(err instanceof Error ? err.message : 'Failed to update task', 'warning');
    }
  };

  const createCampaign = async (c: {
    name: string;
    channel: 'email' | 'sequence' | 'newsletter';
    subject_preview: string;
  }) => {
    if (backendOnline) {
      try {
        const created = await apiRequest<Campaign>('/campaigns', {
          method: 'POST',
          orgId: activeWorkspace.id,
          body: { ...c, requires_approval: true },
        });
        setCampaigns((prev) => [created, ...prev]);
        pushToast(`Campaign "${created.name}" created (approval required)`);
        return;
      } catch (err: unknown) {
        pushToast(err instanceof Error ? err.message : 'Failed to create campaign', 'warning');
        return;
      }
    }
    const localCmp: Campaign = {
      id: `cmp-${Date.now()}`,
      name: c.name,
      channel: c.channel,
      subject_preview: c.subject_preview,
      status: 'pending_approval',
      sent_count: 0,
      open_rate: 0,
      reply_rate: 0,
      positive_replies: 0,
      requires_approval: true,
      pending_drafts: 1,
    };
    if (supabaseSynced) {
      const { error } = await supabase.from('campaigns').insert(localCmp);
      if (error) {
        pushToast(`Campaign save failed: ${error.message}`, 'warning');
        return;
      }
    }
    setCampaigns((prev) => [localCmp, ...prev]);
    pushToast(`Campaign "${c.name}" created`);
  };

  const approveCampaignDrafts = async (campaignId: string) => {
    const cmp = campaigns.find((c) => c.id === campaignId);
    if (!cmp) return;
    if (backendOnline) {
      try {
        const updated = await apiRequest<Campaign>(`/campaigns/${campaignId}/approve`, {
          method: 'POST',
          orgId: activeWorkspace.id,
        });
        setCampaigns((prev) => prev.map((c) => (c.id === campaignId ? updated : c)));
        pushToast(`Approved "${cmp.name}"`);
        return;
      } catch (err: unknown) {
        pushToast(err instanceof Error ? err.message : 'Approval failed', 'warning');
        return;
      }
    }
    const sent_count = cmp.sent_count + cmp.pending_drafts;
    setCampaigns((prev) =>
      prev.map((c) => (c.id === campaignId ? { ...c, status: 'active', sent_count, pending_drafts: 0 } : c))
    );
    if (supabaseSynced) {
      await supabase.from('campaigns').update({ status: 'active', sent_count, pending_drafts: 0 }).eq('id', campaignId);
    }
    pushToast(`Approved "${cmp.name}"`);
  };

  const sendThreadReply = async (threadId: string, body: string) => {
    const thr = threads.find((t) => t.id === threadId);
    if (!thr) return;
    if (backendOnline) {
      try {
        const updated = await apiRequest<InboxThread>(`/inbox/threads/${threadId}/reply`, {
          method: 'POST',
          orgId: activeWorkspace.id,
          body: { body, require_approval: true },
        });
        setThreads((prev) => prev.map((t) => (t.id === threadId ? updated : t)));
        await loadFromBackend(activeWorkspace.id);
        pushToast(`Reply queued for approval (${thr.contact_name})`, 'info');
        return;
      } catch (err: unknown) {
        pushToast(err instanceof Error ? err.message : 'Reply failed', 'warning');
        return;
      }
    }
    const newMsg = { id: `m-${Date.now()}`, sender: 'me' as const, body, timestamp: 'Just now' };
    const updatedMessages = [...thr.messages, newMsg];
    setThreads((prev) =>
      prev.map((t) =>
        t.id === threadId ? { ...t, unread: false, last_message_preview: body, messages: updatedMessages } : t
      )
    );
    if (supabaseSynced) {
      await supabase
        .from('inbox_threads')
        .update({ unread: false, last_message_preview: body, messages: updatedMessages, updated_at: new Date().toISOString() })
        .eq('id', threadId);
    }
    pushToast(`Reply recorded for ${thr.contact_name}`);
  };

  const toggleAutomation = async (id: string) => {
    const wf = automations.find((a) => a.id === id);
    if (!wf) return;
    if (backendOnline) {
      try {
        const updated = await apiRequest<AutomationWorkflow>(`/automations/${id}/toggle`, {
          method: 'POST',
          orgId: activeWorkspace.id,
        });
        setAutomations((prev) => prev.map((a) => (a.id === id ? updated : a)));
        pushToast(`${updated.enabled ? 'Enabled' : 'Paused'} "${wf.name}"`, updated.enabled ? 'success' : 'info');
        return;
      } catch (err: unknown) {
        pushToast(err instanceof Error ? err.message : 'Toggle failed', 'warning');
        return;
      }
    }
    const enabled = !wf.enabled;
    setAutomations((prev) => prev.map((a) => (a.id === id ? { ...a, enabled } : a)));
    if (supabaseSynced) {
      await supabase.from('automations').update({ enabled }).eq('id', id);
    }
    pushToast(`${wf.enabled ? 'Paused' : 'Enabled'} workflow "${wf.name}"`, wf.enabled ? 'info' : 'success');
  };

  const executeWorkflow = async (workflowId: string, payload: Record<string, unknown> = {}) => {
    if (!backendOnline) {
      pushToast('Workflow execution requires FastAPI backend online.', 'warning');
      return;
    }
    try {
      const exec = await apiRequest<WorkflowExecution>(`/workflows/${workflowId}/execute`, {
        method: 'POST',
        orgId: activeWorkspace.id,
        idempotencyKey: `wf-${workflowId}-${Date.now()}`,
        body: payload,
      });
      setWorkflowExecutions((prev) => [exec, ...prev]);
      await loadFromBackend(activeWorkspace.id);
      pushToast(`Workflow execution ${exec.status.replace('_', ' ')}`, 'info');
    } catch (err: unknown) {
      pushToast(err instanceof Error ? err.message : 'Workflow execution failed', 'warning');
    }
  };

  const cancelWorkflowExecution = async (executionId: string) => {
    if (!backendOnline) return;
    try {
      const updated = await apiRequest<WorkflowExecution>(`/workflows/executions/${executionId}/cancel`, {
        method: 'POST',
        orgId: activeWorkspace.id,
      });
      setWorkflowExecutions((prev) => prev.map((e) => (e.id === executionId ? updated : e)));
      pushToast('Workflow execution cancelled', 'info');
    } catch (err: unknown) {
      pushToast(err instanceof Error ? err.message : 'Cancel failed', 'warning');
    }
  };

  const decideApproval = async (
    approvalId: string,
    decision: 'approved' | 'rejected',
    expectedSha256: string
  ) => {
    if (!backendOnline) {
      pushToast('Approval decisions require FastAPI backend online.', 'warning');
      return;
    }
    try {
      const updated = await apiRequest<ApprovalRequest>(`/approvals/${approvalId}/decision`, {
        method: 'POST',
        orgId: activeWorkspace.id,
        body: { decision, expected_sha256: expectedSha256 },
      });
      setApprovals((prev) => prev.map((a) => (a.id === approvalId ? updated : a)));
      pushToast(`Approval ${decision}`, decision === 'approved' ? 'success' : 'info');
    } catch (err: unknown) {
      pushToast(err instanceof Error ? err.message : 'Approval decision failed', 'warning');
    }
  };

  const toggleIntegration = async (id: string) => {
    const item = integrations.find((i) => i.id === id);
    if (!item) return;
    if (backendOnline && item.configured) {
      try {
        await apiRequest(`/integrations/${id}/credential`, {
          method: 'DELETE',
          orgId: activeWorkspace.id,
        });
        setIntegrations((prev) => prev.map((i) => (i.id === id ? { ...i, configured: false } : i)));
        pushToast(`Deleted credential & disconnected ${item.name}`, 'info');
        return;
      } catch (err: unknown) {
        pushToast(err instanceof Error ? err.message : 'Failed to disconnect', 'warning');
        return;
      }
    }
    const configured = !item.configured;
    setIntegrations((prev) => prev.map((i) => (i.id === id ? { ...i, configured } : i)));
    if (supabaseSynced) {
      const { error } = await supabase.from('integrations').update({ configured }).eq('id', id);
      if (error) {
        pushToast(`Sync error: ${error.message}`, 'warning');
        return;
      }
    }
    pushToast(`${item.configured ? 'Disconnected' : 'Connected'} ${item.name}`, item.configured ? 'info' : 'success');
  };

  const saveIntegrationCredential = async (id: string, apiKey: string) => {
    const item = integrations.find((i) => i.id === id);
    if (!item || !apiKey.trim()) return;
    if (!backendOnline) {
      pushToast(
        `Backend vault offline: ${item.name} key not persisted. Start FastAPI backend to store encrypted BYO keys.`,
        'warning'
      );
      return;
    }
    try {
      const json = await apiRequest<{ key_last4: string }>(`/integrations/${id}/credential`, {
        method: 'PUT',
        orgId: activeWorkspace.id,
        body: { api_key: apiKey.trim() },
      });
      setIntegrations((prev) => prev.map((i) => (i.id === id ? { ...i, configured: true } : i)));
      pushToast(`Encrypted & saved ${item.name} (${json.key_last4})`, 'success');
    } catch (err: unknown) {
      pushToast(err instanceof Error ? err.message : `Vault rejected key for ${item.name}`, 'warning');
    }
  };

  const inviteMember = async (email: string, role: 'admin' | 'member' | 'viewer') => {
    if (!backendOnline) {
      pushToast('Invitations require FastAPI backend online.', 'warning');
      return;
    }
    try {
      await apiRequest(`/orgs/${activeWorkspace.id}/invitations`, {
        method: 'POST',
        orgId: activeWorkspace.id,
        body: { email, role },
      });
      pushToast(`Invited ${email} as ${role}`);
    } catch (err: unknown) {
      pushToast(err instanceof Error ? err.message : 'Invitation failed', 'warning');
    }
  };

  return (
    <AppContext.Provider
      value={{
        theme,
        toggleTheme,
        user,
        authLoading,
        signOut,
        workspaces,
        activeWorkspace,
        setActiveWorkspaceId,
        mode: activeWorkspace.mode,
        setMode,
        backendOnline,
        supabaseSynced,
        realtimeConnected,
        lastSyncedAt,
        refreshData: loadFromSupabase,
        toasts,
        pushToast,
        dismissToast,
        prospects,
        enrichProspect,
        addProspect,
        discoveryJobs,
        runDiscoveryJob,
        deals,
        createDeal,
        moveDealStage,
        tasks,
        createTask,
        toggleTask,
        campaigns,
        createCampaign,
        approveCampaignDrafts,
        threads,
        sendThreadReply,
        automations,
        toggleAutomation,
        workflowExecutions,
        executeWorkflow,
        cancelWorkflowExecution,
        approvals,
        decideApproval,
        integrations,
        toggleIntegration,
        saveIntegrationCredential,
        usageSummary,
        orgMembers,
        inviteMember,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
