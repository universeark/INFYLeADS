import { describe, expect, it, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ApiError, apiRequest } from '../lib/api';
import { ApprovalsPage } from '../pages/ApprovalsPage';
import { CampaignsPage } from '../pages/CampaignsPage';
import { AutomationsPage } from '../pages/AutomationsPage';

const mockStore = {
  approvals: [
    {
      id: 'apr-1',
      org_id: 'ws-b2b-1',
      action_type: 'external_outreach',
      payload: { to: 'buyer@acme.example', subject: 'Hello' },
      payload_sha256: 'a'.repeat(64),
      status: 'pending' as const,
      expires_at: '2026-12-10T00:00:00Z',
      created_at: '2026-12-03T00:00:00Z',
    },
  ],
  decideApproval: vi.fn().mockResolvedValue(undefined),
  campaigns: [],
  createCampaign: vi.fn().mockResolvedValue(undefined),
  approveCampaignDrafts: vi.fn().mockResolvedValue(undefined),
  automations: [
    {
      id: 'auto-1',
      name: 'Auto Qualify',
      enabled: true,
      trigger: 'Discovery Job',
      conditions_summary: 'ICP >= 75',
      actions_summary: 'Queue approval',
      runs_total: 2,
      success_rate: 100,
      last_run_at: 'Just now',
    },
  ],
  toggleAutomation: vi.fn().mockResolvedValue(undefined),
  workflowExecutions: [
    {
      id: 'wfx-1',
      org_id: 'ws-b2b-1',
      workflow_id: 'auto-1',
      status: 'waiting_approval',
      current_node_id: 'approval_gate',
      context: {},
      started_at: '2026-12-03T00:00:00Z',
    },
  ],
  executeWorkflow: vi.fn().mockResolvedValue(undefined),
  cancelWorkflowExecution: vi.fn().mockResolvedValue(undefined),
};

vi.mock('../lib/store', () => ({
  useApp: () => mockStore,
}));

vi.mock('../lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn().mockResolvedValue({ data: { session: { access_token: 'jwt-test-token' } } }),
    },
  },
}));

describe('API Client & Core Product Components', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('attaches Bearer JWT, X-Org-Id, Idempotency-Key and throws ApiError on failure', async () => {
    const fetchSpy = vi.fn().mockResolvedValue({
      ok: false,
      status: 409,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => ({ detail: { code: 'APPROVAL_PAYLOAD_MISMATCH', message: 'Payload changed' } }),
    });
    vi.stubGlobal('fetch', fetchSpy);

    await expect(
      apiRequest('/approvals/apr-1/decision', {
        method: 'POST',
        orgId: 'org-123',
        idempotencyKey: 'idem-abc',
        body: { decision: 'approved' },
      })
    ).rejects.toBeInstanceOf(ApiError);

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [, init] = fetchSpy.mock.calls[0];
    expect(init.headers.Authorization).toBe('Bearer jwt-test-token');
    expect(init.headers['X-Org-Id']).toBe('org-123');
    expect(init.headers['Idempotency-Key']).toBe('idem-abc');
  });

  it('renders ApprovalsPage and submits SHA-256 bound decision', async () => {
    render(<ApprovalsPage />);
    expect(screen.getByText('external outreach')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Approve & Bind Payload/i }));
    await waitFor(() => {
      expect(mockStore.decideApproval).toHaveBeenCalledWith('apr-1', 'approved', 'a'.repeat(64));
    });
  });

  it('renders CampaignsPage empty state and creates a new campaign', async () => {
    render(<CampaignsPage />);
    expect(screen.getByText(/No outreach campaigns yet/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /New Campaign/i }));
    fireEvent.change(screen.getByLabelText(/Campaign Name/i), { target: { value: 'Q1 Founders' } });
    fireEvent.click(screen.getByRole('button', { name: /Create Campaign/i }));
    await waitFor(() => {
      expect(mockStore.createCampaign).toHaveBeenCalledWith({
        name: 'Q1 Founders',
        channel: 'sequence',
        subject_preview: '',
      });
    });
  });

  it('renders AutomationsPage workflow execution history and cancels waiting execution', async () => {
    render(<AutomationsPage />);
    expect(screen.getByText('wfx-1')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Cancel/i }));
    await waitFor(() => {
      expect(mockStore.cancelWorkflowExecution).toHaveBeenCalledWith('wfx-1');
    });
  });
});
