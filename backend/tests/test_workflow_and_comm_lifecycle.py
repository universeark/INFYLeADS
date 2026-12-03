import asyncio
import pytest
from fastapi.testclient import TestClient

from app.adapters.comm import MockCommAdapter, dispatch_approved_email
from app.core.database import async_session_factory
from app.core.security import TenantContext
from app.main import app
from app.models.entities import CampaignModel, OutboundMessageModel
from app.modules.approvals.service import create_approval_request, decide_approval
from app.modules.workflow.service import evaluate_condition


def test_workflow_validation_idempotency_and_condition_allowlist():
    with TestClient(app) as client:
        # Unknown condition operator -> 422 (never defaults to True!)
        bad_wf = client.post(
            "/api/v1/workflows",
            json={
                "name": "Bad Op WF",
                "trigger": "Manual",
                "definition": {"condition": {"field": "score", "op": "regex_eval", "value": ".*"}},
            },
        ).json()
        r_bad_op = client.post(
            f"/api/v1/workflows/{bad_wf['id']}/execute",
            headers={"Idempotency-Key": "bad-op-1"},
            json={"score": 90},
        )
        assert r_bad_op.status_code == 422

        # Missing Idempotency-Key -> 400
        good_wf = client.post(
            "/api/v1/workflows",
            json={"name": "Good WF", "trigger": "Manual", "definition": {"action_type": "external_outreach"}},
        ).json()
        r_no_key = client.post(f"/api/v1/workflows/{good_wf['id']}/execute", json={"to": "a@example.com"})
        assert r_no_key.status_code == 400

        # Same Idempotency-Key + same payload -> idempotent replay
        r1 = client.post(
            f"/api/v1/workflows/{good_wf['id']}/execute",
            headers={"Idempotency-Key": "k-idem-1"},
            json={"to": "a@example.com"},
        )
        r2 = client.post(
            f"/api/v1/workflows/{good_wf['id']}/execute",
            headers={"Idempotency-Key": "k-idem-1"},
            json={"to": "a@example.com"},
        )
        assert r1.status_code == 200
        assert r1.json()["id"] == r2.json()["id"]

        # Same Idempotency-Key + DIFFERENT payload -> 409 conflict
        r_conflict = client.post(
            f"/api/v1/workflows/{good_wf['id']}/execute",
            headers={"Idempotency-Key": "k-idem-1"},
            json={"to": "b@example.com"},
        )
        assert r_conflict.status_code == 409

        # Disabled workflow -> 409 WORKFLOW_DISABLED
        client.post(f"/api/v1/automations/{good_wf['id']}/toggle")
        r_dis = client.post(
            f"/api/v1/workflows/{good_wf['id']}/execute",
            headers={"Idempotency-Key": "k-dis-1"},
            json={"to": "a@example.com"},
        )
        assert r_dis.status_code == 409

    with pytest.raises(ValueError, match="Unsupported"):
        evaluate_condition({"x": 1}, {"field": "x", "op": "unknown_op", "value": 1})


def test_comm_lifecycle_approval_consumed_and_failure_tracking():
    async def _run():
        async with async_session_factory() as db:
            cmp = CampaignModel(
                id="cmp-life-1",
                org_id="ws-b2b-1",
                name="Lifecycle Campaign",
                status="approved",
                channel="email",
                sent_count=0,
                pending_drafts=0,
                subject_preview="Hello",
            )
            db.add(cmp)
            payload = {"to": "lead@example.com", "subject": "Hello", "body": "Body", "campaign_id": "cmp-life-1"}
            apr = await create_approval_request(db, "ws-b2b-1", "external_outreach", payload)
            await db.commit()

            tenant = TenantContext(user_id="admin-1", org_id="ws-b2b-1", role="admin")
            await decide_approval(db, tenant, apr.id, "approved", apr.payload_sha256, auto_dispatch=False)

            # 1. Provider failure -> marks failed and does NOT increment sent_count
            fail_adapter = MockCommAdapter()
            try:
                await dispatch_approved_email(
                    db, "ws-b2b-1", "admin-1", apr.id, payload, fail_adapter, {"force_fail": True}
                )
                assert False, "Expected provider failure"
            except RuntimeError:
                pass
            await db.refresh(cmp)
            assert cmp.sent_count == 0

            # 2. Approval was consumed on execution attempt -> reuse is blocked (403)
            try:
                await dispatch_approved_email(
                    db, "ws-b2b-1", "admin-1", apr.id, payload, MockCommAdapter(), {}
                )
                assert False, "Expected consumed approval reuse block"
            except Exception as exc:
                assert getattr(exc, "status_code", None) == 403

            # 3. Fresh approval + successful mock provider -> provider_accepted & sent_count == 1
            apr2 = await create_approval_request(db, "ws-b2b-1", "external_outreach", payload)
            await db.commit()
            await decide_approval(db, tenant, apr2.id, "approved", apr2.payload_sha256, auto_dispatch=False)
            msg_id = await dispatch_approved_email(
                db, "ws-b2b-1", "admin-1", apr2.id, payload, MockCommAdapter(), {}
            )
            assert msg_id.startswith("mock_msg_")
            await db.refresh(cmp)
            assert cmp.sent_count == 1

    with TestClient(app):
        asyncio.run(_run())
