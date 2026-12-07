import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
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
import { API_BASE_URL, apiRequest } from './api';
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
  loadingData: boolean;
  apiError: string | null;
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
  const [loadingData, setLoadingData] = useState<boolean>(false);
  const [apiError, setApiError] = useState<string | null>(null);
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
  const loadGeneration = useRef(0);

  const loadFromBackend = async (orgId: string) => {
    const generation = ++loadGeneration.current;
    setLoadingData(true);
    setApiError(null);
    try {
      const available = await apiRequest<Workspace[]>('/workspaces');
      if (generation !== loadGeneration.current) return false;
      if (!available.length) {
        setApiError('No workspace yet. Create an organization to get started.');
        return false;
      }
      setWorkspaces(available);
      const selected = available.find(w => w.id === orgId) || available[0];
      if (selected.id !== orgId) {
        setActiveWorkspaceId(selected.id);
        return false;
      }
      const [wsList, pr, dj, dl, tk, cp, th, au, ex, ap, ig, usg, mem] = await Promise.all([
        apiRequest<Workspace[]>('/workspaces'),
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
      if (generation !== loadGeneration.current) return false;
      if (wsList.length > 0) setWorkspaces(wsList);
      setProspects(pr);
      setDiscoveryJobs(dj);
      setDeals(dl);
      setTasks(tk);
      setCampaigns(cp);
      setThreads(th);
      setAutomations(au);
      setWorkflowExecutions(ex);
      setApprovals(ap);
      setIntegrations(ig);
      setUsageSummary(usg);
      setOrgMembers(mem);
      setBackendOnline(true);
      setLastSyncedAt(new Date().toISOString());
      return true;
    } catch (err: unknown) {
      if (generation !== loadGeneration.current) return false;
      const msg = err instanceof Error ? err.message : 'Unable to reach InfinityLeads backend API';
      setApiError(msg);
      return false;
    } finally {
      if (generation === loadGeneration.current) setLoadingData(false);
    }
  };

  useEffect(() => {
    const resetLocalState = () => {
      loadGeneration.current += 1;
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
      setApiError(null);
      setLastSyncedAt(null);
    };

    const probeHealth = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/health`);
        const ct = res.headers.get('content-type') || '';
        if (res.ok && ct.includes('application/json')) {
          setBackendOnline(true);
        } else {
          setBackendOnline(false);
        }
      } catch {
        setBackendOnline(false);
      }
    };
    probeHealth();

    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
      setAuthLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setAuthLoading(false);
      if (!session?.user) {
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

  const requireBackend = (): boolean => {
    if (!backendOnline) {
      pushToast('FastAPI backend is offline. Connect API server to perform this action.', 'warning');
      return false;
    }
    return true;
  };

  const setMode = (mode: WorkspaceMode) => {
    setWorkspaces((prev) => prev.map((w) => (w.id === activeWorkspace.id ? { ...w, mode } : w)));
    if (backendOnline) {
      apiRequest(`/workspaces/${activeWorkspace.id}/mode`, {
        method: 'PATCH',
        orgId: activeWorkspace.id,
        body: { mode },
      }).catch((err) => pushToast(err.message, 'warning'));
    }
    pushToast(`Switched to ${mode === 'personal' ? 'Personal / Solo' : 'B2B Scale'} mode`, 'info');
  };

  const toggleTheme = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'));

  const enrichProspect = async (id: string) => {
    if (!requireBackend()) return;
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
    if (!requireBackend()) return;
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
    } catch (err: unknown) {
      pushToast(err instanceof Error ? err.message : 'Failed to create prospect', 'warning');
    }
  };

  const runDiscoveryJob = async (
    query: string,
    targetType: 'company' | 'person' | 'signal',
    engine: string
  ) => {
    if (!requireBackend()) return;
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
    if (!requireBackend()) return;
    try {
      const created = await apiRequest<Deal>('/crm/deals', {
        method: 'POST',
        orgId: activeWorkspace.id,
        body: d,
      });
      setDeals((prev) => [created, ...prev]);
      pushToast(`Created deal "${created.title}"`);
    } catch (err: unknown) {
      pushToast(err instanceof Error ? err.message : 'Failed to create deal', 'warning');
    }
  };

  const moveDealStage = async (dealId: string, stage: DealStage) => {
    if (!requireBackend()) return;
    const deal = deals.find((d) => d.id === dealId);
    try {
      const updated = await apiRequest<Deal>(`/crm/deals/${dealId}/stage`, {
        method: 'PATCH',
        orgId: activeWorkspace.id,
        body: { stage },
      });
      setDeals((prev) => prev.map((d) => (d.id === dealId ? updated : d)));
      if (deal) pushToast(`${deal.company_name} moved to ${stage.toUpperCase()}`);
    } catch (err: unknown) {
      pushToast(err instanceof Error ? err.message : 'Failed to move deal', 'warning');
    }
  };

  const createTask = async (t: { title: string; notes?: string; deal_id?: string }) => {
    if (!requireBackend()) return;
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
    if (!requireBackend()) return;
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
    if (!requireBackend()) return;
    try {
      const created = await apiRequest<Campaign>('/campaigns', {
        method: 'POST',
        orgId: activeWorkspace.id,
        body: { ...c, requires_approval: true },
      });
      setCampaigns((prev) => [created, ...prev]);
      pushToast(`Campaign "${created.name}" created (approval required)`);
    } catch (err: unknown) {
      pushToast(err instanceof Error ? err.message : 'Failed to create campaign', 'warning');
    }
  };

  const approveCampaignDrafts = async (campaignId: string) => {
    if (!requireBackend()) return;
    const cmp = campaigns.find((c) => c.id === campaignId);
    if (!cmp) return;
    try {
      const updated = await apiRequest<Campaign>(`/campaigns/${campaignId}/approve`, {
        method: 'POST',
        orgId: activeWorkspace.id,
      });
      setCampaigns((prev) => prev.map((c) => (c.id === campaignId ? updated : c)));
      pushToast(`Queued "${cmp.name}" for worker dispatch`);
    } catch (err: unknown) {
      pushToast(err instanceof Error ? err.message : 'Approval failed', 'warning');
    }
  };

  const sendThreadReply = async (threadId: string, body: string) => {
    if (!requireBackend()) return;
    const thr = threads.find((t) => t.id === threadId);
    if (!thr) return;
    try {
      const updated = await apiRequest<InboxThread>(`/inbox/threads/${threadId}/reply`, {
        method: 'POST',
        orgId: activeWorkspace.id,
        body: { body, require_approval: true },
      });
      setThreads((prev) => prev.map((t) => (t.id === threadId ? updated : t)));
      await loadFromBackend(activeWorkspace.id);
      pushToast(`Reply queued for approval (${thr.contact_name})`, 'info');
    } catch (err: unknown) {
      pushToast(err instanceof Error ? err.message : 'Reply failed', 'warning');
    }
  };

  const toggleAutomation = async (id: string) => {
    if (!requireBackend()) return;
    const wf = automations.find((a) => a.id === id);
    if (!wf) return;
    try {
      const updated = await apiRequest<AutomationWorkflow>(`/automations/${id}/toggle`, {
        method: 'POST',
        orgId: activeWorkspace.id,
      });
      setAutomations((prev) => prev.map((a) => (a.id === id ? updated : a)));
      pushToast(`${updated.enabled ? 'Enabled' : 'Paused'} "${wf.name}"`, updated.enabled ? 'success' : 'info');
    } catch (err: unknown) {
      pushToast(err instanceof Error ? err.message : 'Toggle failed', 'warning');
    }
  };

  const executeWorkflow = async (workflowId: string, payload: Record<string, unknown> = {}) => {
    if (!requireBackend()) return;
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
    if (!requireBackend()) return;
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
    if (!requireBackend()) return;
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
    if (!requireBackend()) return;
    const item = integrations.find((i) => i.id === id);
    if (!item) return;
    try {
      if (item.configured) {
        await apiRequest(`/integrations/${id}/credential`, {
          method: 'DELETE',
          orgId: activeWorkspace.id,
        });
        setIntegrations((prev) => prev.map((i) => (i.id === id ? { ...i, configured: false } : i)));
        pushToast(`Deleted credential & disconnected ${item.name}`, 'info');
      } else {
        const updated = await apiRequest<ProviderIntegration>(`/integrations/${id}/toggle`, {
          method: 'POST',
          orgId: activeWorkspace.id,
        });
        setIntegrations((prev) => prev.map((i) => (i.id === id ? updated : i)));
        pushToast(`Updated ${item.name}`, 'success');
      }
    } catch (err: unknown) {
      pushToast(err instanceof Error ? err.message : 'Failed to update integration', 'warning');
    }
  };

  const saveIntegrationCredential = async (id: string, apiKey: string) => {
    if (!requireBackend()) return;
    const item = integrations.find((i) => i.id === id);
    if (!item || !apiKey.trim()) return;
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
    if (!requireBackend()) return;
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
        loadingData,
        apiError,
        supabaseSynced: false,
        realtimeConnected: false,
        lastSyncedAt,
        refreshData: () => loadFromBackend(activeWorkspace.id).then(() => undefined),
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
