"""Hosted sample-data demo uses a separate access gate and scoped reviewer grants."""
from fastapi.testclient import TestClient

from glp import demo_access
from glp.config import settings
from glp.main import app

ACCESS = "unit-test-interview-code"
V1 = "/api/v1"


def enter(client, destination="/"):
    return client.post("/demo-access", data={"access_code": ACCESS, "return_to": destination}, follow_redirects=False)


def test_hosted_demo_gate_and_review(monkeypatch):
    monkeypatch.setattr(settings, "hosted_demo", True)
    monkeypatch.setattr(settings, "cookie_secure", True)
    monkeypatch.setattr(settings, "tester_login", False)
    monkeypatch.setattr(settings, "preview_handoff", True)
    monkeypatch.setattr(settings, "demo_access_code", ACCESS)
    monkeypatch.setattr(settings, "demo_session_secret", "x" * 48)
    demo_access.failures.clear()
    owner = TestClient(app, base_url="https://testserver", client=("192.0.2.10", 2000))
    reviewer = TestClient(app, base_url="https://testserver", client=("192.0.2.11", 2000))

    assert owner.get(f"{V1}/health").status_code == 200
    assert "Mã vào demo" in owner.get("/readiness").text
    assert owner.post(f"{V1}/session").status_code == 401
    assert owner.post("/demo-access", data={"access_code": "wrong"}).status_code == 403
    login = enter(owner, "https://example.invalid/")
    assert (login.status_code, login.headers["location"]) == (303, "/")
    assert "Secure" in login.headers["set-cookie"] and "HttpOnly" in login.headers["set-cookie"]
    assert owner.post(f"{V1}/session").status_code == 200
    assert owner.get(f"{V1}/demo-mode").json()["hosted"] is True
    assert owner.post(f"{V1}/imports", content=b"dummy").json()["code"] == "sample_only"
    assert owner.put(f"{V1}/org", json={"legal_name": "dummy"}).status_code == 403
    assert owner.get(f"{V1}/preview-handoff/status").json()["enabled"] is True

    rid = owner.post(f"{V1}/samples/load", json={"full": True}).json()["report_id"]
    assert owner.post(f"{V1}/reports/{rid}/submit").status_code == 200
    pack = owner.post(f"{V1}/reports/{rid}/packs").json()
    grant = owner.post(f"{V1}/preview-handoff/packs/{pack['id']}/grants", json={
        "recipient": "Reviewer demo", "purpose": "Inspect synthetic baseline", "file_keys": ["baseline.json"],
        "valid_minutes": 15,
    }).json()
    header = {"Authorization": f"Bearer {grant['token']}"}
    assert reviewer.get(f"{V1}/preview-review", headers=header).status_code == 401
    destination = f"/review#{grant['token']}"
    assert enter(reviewer, destination).headers["location"] == destination
    assert reviewer.get(f"{V1}/preview-review", headers=header).json()["files"][0]["key"] == "baseline.json"
    assert reviewer.get(f"{V1}/preview-review/files/baseline.json", headers=header).status_code == 200
    assert owner.post(f"{V1}/preview-handoff/grants/{grant['id']}/revoke").status_code == 200
    assert reviewer.get(f"{V1}/preview-review", headers=header).status_code == 403

    monkeypatch.setattr(settings, "demo_access_code", "rotated-test-demo-code")
    assert owner.get(f"{V1}/demo-mode").status_code == 401
    demo_access.failures.clear()
