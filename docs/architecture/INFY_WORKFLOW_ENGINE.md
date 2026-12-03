# INFY_WORKFLOW_ENGINE.md — Persistent Workflow Engine & Human Approval Architecture

---

## 1. Workflow Execution State Machine

```mermaid
stateDiagram-v2
  [*] --> pending : Trigger Event Matched
  pending --> running : Worker Claims Execution
  running --> waiting_delay : Delay Node (next_resume_at)
  waiting_delay --> running : Scheduler Wakes Execution
  running --> waiting_approval : External Action Node
  waiting_approval --> running : Approval Granted & SHA-256 Verified
  waiting_approval --> cancelled : Rejected / Expired / Invalidated
  running --> completed : End Node Reached
  running --> failed : Retries Exhausted -> DLQ
  running --> cancelled : User Cancelled
  waiting_delay --> cancelled : User Cancelled
```

---

## 2. Supported Node Types & Visual Builder Compilation

- **Triggers:** `lead.discovered`, `lead.qualified`, `deal.stage_changed`, `comm.reply.received`, `schedule.cron`.
- **Conditions & Filters:** AST evaluator over lead/deal/conversation fields (`icp_score >= 80 AND verification_state == 'valid'`).
- **Branches:** True/False or multi-case router edges.
- **Internal Actions:** Update `lead.status`, move `deal.stage`, assign `task`, tag contact (no approval required).
- **AI Tasks:** Summarize thread, draft reply, re-score lead via `AIGateway`.
- **Delays:** Persist `next_resume_at` in `workflow_executions` and release worker slot (zero sleep blocking).
- **Human Approval + External Actions:** Outbound email, sequence step, webhook push (`comm.send`, `webhook.post`).
- **Lifecycle Controls:** Full `pause`, `resume`, `cancel`, retry-from-failed-node, and step-by-step `activities` execution history.

---

## 3. Payload-Bound Human Approval Architecture (`modules/approvals/`)

**Core Rule:** External actions **cannot** execute without a valid `approval_requests` row whose `payload_sha256` matches the exact serialized payload at execution time.

1. **Creation:** When `WorkflowEngine` reaches an external action node (`send_email`, `post_webhook`), it serializes the canonical JSON payload (`to`, `subject`, `body`, `sender_id`, `attachments`) with sorted keys, computes `H = sha256(canonical_json)`, inserts `approval_requests(status='pending', payload_sha256=H, expires_at=now()+7d)`, and transitions `workflow_executions.status = 'waiting_approval'`.
2. **Invalidation on Edit:** If a user or upstream process modifies the draft email/payload before or after approval, `H_new != payload_sha256`. Any edit immediately marks existing approvals `status = 'invalidated'` and requires fresh human review.
3. **Execution Gate (`W_Comm`):** Before sending, `W_Comm` atomically verifies inside a DB transaction:
   - `approval.status == 'approved'`
   - `approval.expires_at > now()`
   - `sha256(canonical_json(payload)) == approval.payload_sha256`
   - Recipient is NOT in `suppression_list`.
   If any check fails, the send is aborted with `APPROVAL_PAYLOAD_MISMATCH` and logged to `audit_logs`.
