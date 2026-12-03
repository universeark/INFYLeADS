from fastapi.testclient import TestClient
from app.main import app


def test_health_and_seed_endpoints():
    with TestClient(app) as client:
        r = client.get("/api/v1/health")
        assert r.status_code == 200
        body = r.json()
        assert body["status"] == "ok"
        assert body["docker_required"] is False

        ws = client.get("/api/v1/workspaces")
        assert ws.status_code == 200
        assert len(ws.json()) >= 2

        kpis = client.get("/api/v1/overview/kpis")
        assert kpis.status_code == 200
        assert kpis.json()["total_leads"] >= 4


def test_prospect_create_and_enrich_waterfall():
    with TestClient(app) as client:
        created = client.post(
            "/api/v1/prospects",
            json={
                "full_name": "Test User",
                "title": "VP Growth",
                "company_name": "TestCo",
                "company_domain": "testco.example",
            },
        )
        assert created.status_code == 200
        pid = created.json()["id"]

        enriched = client.post(f"/api/v1/prospects/{pid}/enrich")
        assert enriched.status_code == 200
        ebody = enriched.json()
        assert ebody["email"] == "test@testco.example"
        assert ebody["email_verified"] is True


def test_crm_deal_stage_and_campaign_approve():
    with TestClient(app) as client:
        deals = client.get("/api/v1/crm/deals").json()
        assert len(deals) >= 1
        did = deals[0]["id"]
        moved = client.patch(f"/api/v1/crm/deals/{did}/stage", json={"stage": "proposal"})
        assert moved.status_code == 200
        assert moved.json()["stage"] == "proposal"

        cmps = client.get("/api/v1/campaigns").json()
        cid = cmps[0]["id"]
        approved = client.post(f"/api/v1/campaigns/{cid}/approve")
        assert approved.status_code == 200
        assert approved.json()["pending_drafts"] == 0
