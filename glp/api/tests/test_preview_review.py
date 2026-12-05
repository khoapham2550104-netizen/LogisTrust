"""R2-FR5/FR7, internal review on frozen TEST data."""
import hashlib
from datetime import timedelta

from fastapi.testclient import TestClient

from glp.config import settings
from glp.db import SessionLocal
from glp.main import app
from glp.models import ShareGrant, now


V1 = "/api/v1"


def test_import_id_replays_failed_validation_and_rejects_different_content(client):
    payload = {"template": "vehicles", "import_id": "test-request-id"}
    def submit(data):
        return client.post(f"{V1}/imports", data=payload, files={"file": ("sample.csv", data, "text/csv")})

    first = submit(b"bad_column\nvalue\n").json()
    retry = submit(b"bad_column\nvalue\n").json()
    assert first["status"] == "FAILED" and retry["id"] == first["id"] and retry["reused"]
    assert submit(b"other_column\nvalue\n").status_code == 409
    assert len(client.get(f"{V1}/imports").json()) == 1


def test_scoped_preview_review(monkeypatch):
    monkeypatch.setattr(settings, "preview_handoff", True)
    owner = TestClient(app, client=("127.0.0.1", 2001))
    reviewer = TestClient(app, client=("127.0.0.1", 2002))
    off_machine = TestClient(app, client=("192.0.2.10", 2003))
    for session in (owner, reviewer):
        assert session.post(f"{V1}/session").status_code == 200
    rid = owner.post(f"{V1}/samples/load", json={"full": True}).json()["report_id"]
    assert owner.post(f"{V1}/reports/{rid}/submit").status_code == 200
    pack = owner.post(f"{V1}/reports/{rid}/packs").json()
    path = f"{V1}/preview-handoff/packs/{pack['id']}"
    assert not pack["external_ok"]
    assert reviewer.get(path + "/grants").status_code == 404
    body = {"recipient": "Reviewer demo", "purpose": "Review fixed baseline", "file_keys": ["baseline.json"], "valid_minutes": 60}
    assert owner.post(path + "/grants", json={**body, "file_keys": ["02-baseline-doi-xe.csv"]}).status_code == 422
    grant = owner.post(path + "/grants", json=body).json()
    headers = {"Authorization": "Bearer " + grant["token"]}
    assert off_machine.get(V1 + "/preview-review", headers=headers).status_code == 404
    view = reviewer.get(V1 + "/preview-review", headers=headers)
    assert view.headers["cache-control"] == "no-store"
    assert [file["key"] for file in view.json()["files"]] == ["baseline.json"]
    assert view.json()["report_version"] == pack["version"]
    file_url = V1 + "/preview-review/files/baseline.json"
    file = reviewer.get(file_url, headers=headers)
    assert file.headers["x-content-sha256"] == hashlib.sha256(file.content).hexdigest() == view.json()["files"][0]["sha256"]
    assert file.json()["kgco2e"] == "3941.65"
    assert set(file.json()) == {"boundary", "intensity", "kgco2e", "method_version", "notice", "period", "result_sha256", "snapshot_sha256", "tkm"}
    assert reviewer.get(V1 + "/preview-review/files/method.json", headers=headers).status_code == 403
    for _ in range(2):
        assert reviewer.post(V1 + "/preview-review/requests", headers=headers, json={"category": "scenario"}).status_code == 200
    assert [item["category"] for item in owner.get(path + "/requests").json()] == ["scenario"]

    assert owner.post(f"{V1}/reports/{rid}/packs").json()["version"] == 2
    assert reviewer.get(file_url, headers=headers).content == file.content
    assert owner.post(f"{V1}/preview-handoff/grants/{grant['id']}/revoke").json()["status"] == "REVOKED"
    assert reviewer.get(file_url, headers=headers).status_code == 403
    expiring = owner.post(path + "/grants", json=body).json()
    with SessionLocal() as db:
        db.get(ShareGrant, expiring["id"]).expires_at = now() - timedelta(seconds=1)
        db.commit()
    assert reviewer.get(V1 + "/preview-review", headers={"Authorization": "Bearer " + expiring["token"]}).status_code == 403
    events = {row["action"] for row in owner.get(V1 + "/audit").json()["events"]}
    assert {"preview_grant_issue", "preview_access_allowed", "preview_access_denied", "preview_grant_revoke", "preview_evidence_requested"} <= events
