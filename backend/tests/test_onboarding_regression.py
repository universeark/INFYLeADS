import uuid

from fastapi.testclient import TestClient

from app.core.config import settings
from app.core.security import sign_local_token
from app.main import app


def test_new_identity_can_create_first_workspace(monkeypatch):
    monkeypatch.setattr(settings, "require_auth", True)
    headers = {"Authorization": f"Bearer {sign_local_token('new-' + uuid.uuid4().hex)}"}
    with TestClient(app) as client:
        assert client.get('/api/v1/workspaces', headers=headers).json() == []
        assert client.get('/api/v1/prospects', headers=headers).status_code == 403
        created = client.post('/api/v1/orgs', headers=headers, json={"name": "First workspace", "mode": "b2b"})
        assert created.status_code == 201
        org_id = created.json()['id']
        listed = client.get('/api/v1/workspaces', headers=headers)
        assert [w['id'] for w in listed.json()] == [org_id]
        assert client.get('/api/v1/prospects', headers={**headers, 'X-Org-Id': org_id}).status_code == 200
