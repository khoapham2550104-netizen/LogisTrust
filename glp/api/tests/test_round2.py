"""Ca nghiệm thu Round 2 (docs/ROUND2.md): FR1 thiếu cột, FR4 gói đã chốt bất biến, PDF trên Linux."""
import hashlib
import io
import json
import zipfile

from fastapi.testclient import TestClient

from glp import reporting
from glp.main import app

V = "/api/v1"


def _frozen(client):
    """Nạp mẫu đầy đủ, đưa báo cáo mới nhất sang REVIEW, rồi chốt gói v1."""
    out = client.post(f"{V}/samples/load", json={"full": True}).json()
    rid = out["report_id"]
    assert client.post(f"{V}/reports/{rid}/submit").json()["status"] == "REVIEW"
    r = client.post(f"{V}/reports/{rid}/packs")
    assert r.status_code == 200, r.text
    return out, r.json()


def test_fr4_frozen_pack_survives_profile_and_fleet_edits(client):
    """FR4: Given approved v1, when fleet data or the organisation profile changes, then its files and manifest still match."""
    _, pv = _frozen(client)
    assert pv["version"] == 1 and pv["status"] == "FROZEN"
    assert pv["external_ok"] is False and "test_factors" in pv["blockers"]  # hệ số TEST: chỉ rà soát nội bộ (I9)
    z1 = client.get(f"{V}/packs/{pv['id']}/pack.zip")
    assert z1.status_code == 200 and z1.headers["x-content-sha256"] == hashlib.sha256(z1.content).hexdigest() == pv["zip_sha256"]
    m1 = client.get(f"{V}/packs/{pv['id']}/files/08-manifest.json").content

    assert client.put(f"{V}/org", json={"legal_name": "Tên đã sửa sau khi chốt", "tax_id": "0312345678"}).status_code == 200
    v = client.get(f"{V}/vehicles").json()[0]
    assert client.patch(f"{V}/vehicles/{v['id']}", json={"rate_per_100km": "99", "reason": "Sửa định mức sau khi chốt"}).status_code == 200

    z2 = client.get(f"{V}/packs/{pv['id']}/pack.zip")
    assert z2.content == z1.content and client.get(f"{V}/packs/{pv['id']}/files/08-manifest.json").content == m1
    profile = json.loads(zipfile.ZipFile(io.BytesIO(z2.content)).read("01-ho-so-doanh-nghiep.json"))
    assert profile["legal_name"] != "Tên đã sửa sau khi chốt"
    for f in pv["files"]:  # từng tệp khớp hash trong manifest
        b = client.get(f"{V}/packs/{pv['id']}/files/{f['name']}").content
        assert hashlib.sha256(b).hexdigest() == f["sha256"]

    # Bản nháp thì đổi theo dữ liệu hiện tại và ghi rõ là nháp
    draft = client.get(f"{V}/reports/{pv['report_id']}/readiness-pack.zip")
    assert "BAN-NHAP" in draft.headers["content-disposition"]
    dm = json.loads(zipfile.ZipFile(io.BytesIO(draft.content)).read("08-manifest.json"))
    assert dm["pack_status"] == "DRAFT_PREVIEW" and dm["organization"] == "Tên đã sửa sau khi chốt"

    # Chốt lần nữa: v2, v1 thành SUPERSEDED nhưng vẫn tải được nguyên vẹn
    pv2 = client.post(f"{V}/reports/{pv['report_id']}/packs").json()
    assert pv2["version"] == 2
    st = {p["version"]: p["status"] for p in client.get(f"{V}/packs").json()}
    assert st == {1: "SUPERSEDED", 2: "FROZEN"}
    assert client.get(f"{V}/packs/{pv['id']}/pack.zip").content == z1.content
    actions = [e["action"] for e in client.get(f"{V}/audit").json()["events"]]
    assert "pack_freeze" in actions and "pack_download" in actions and "pack_file_access" in actions


def test_fr4_serves_only_manifest_names_and_detects_tamper(client):
    _, pv = _frozen(client)
    for bad in ["../../etc/passwd", "khong-co.csv", "%2e%2e%2fconfig.py"]:
        r = client.get(f"{V}/packs/{pv['id']}/files/{bad}")
        assert r.status_code == 404, bad
    target = next(f for f in pv["files"] if f["name"].endswith(".csv"))
    p = reporting._pack_dir() / target["sha256"]
    original = p.read_bytes()
    try:
        p.write_bytes(original + b"sua-trom")
        r = client.get(f"{V}/packs/{pv['id']}/files/{target['name']}")
        assert r.status_code == 500 and r.json()["code"] == "integrity_error"
        assert client.get(f"{V}/packs/{pv['id']}/pack.zip").json()["code"] == "integrity_error"
    finally:
        p.write_bytes(original)


def test_fr4_roles_state_and_tenant(client):
    out = client.post(f"{V}/samples/load", json={"full": True}).json()
    rid = out["report_id"]
    r = client.post(f"{V}/reports/{rid}/packs")
    assert r.status_code == 409 and r.json()["code"] == "report_not_reviewed"  # DRAFT không chốt được
    client.post(f"{V}/reports/{rid}/submit")
    for role in ("ANALYST", "VIEWER"):
        client.post(f"{V}/auth/tester", json={"role": role})
        r = client.post(f"{V}/reports/{rid}/packs")
        assert r.status_code == 403 and r.json()["code"] == "forbidden_role", role
    client.post(f"{V}/auth/tester", json={"role": "OWNER"})
    pv = client.post(f"{V}/reports/{rid}/packs").json()
    other = TestClient(app)
    other.post(f"{V}/session")
    assert other.get(f"{V}/packs/{pv['id']}").status_code == 404  # GLP-014
    assert other.get(f"{V}/packs/{pv['id']}/pack.zip").status_code == 404
    assert other.get(f"{V}/packs").json() == []


def test_linux_pdf_smoke():
    """Q1 gate: WeasyPrint phải chạy trên máy Linux dùng để dựng gói (Round 2: PDF từng lỗi trên Windows)."""
    from weasyprint import HTML

    assert HTML(string="<p>LogisTrust</p>").write_pdf()[:5] == b"%PDF-"


def test_fr1_missing_headers_saves_no_rows(client):
    """FR1: Given missing headers, when parsed, then reject with no rows saved."""
    r = client.post(f"{V}/imports", data={"template": "vehicles"},
                    files={"file": ("v.csv", b"plate,vehicle_type\n51C-001.01,VAN\n51C-001.02,VAN\n", "text/csv")}).json()
    assert r["status"] == "FAILED" and r["errors"][0]["code"] == "missing_columns"
    assert client.get(f"{V}/vehicles").json() == []


FR6_CASE = {"vehicles": "1", "km_per_year": "100000", "diesel_l_per_100km": "25", "ev_kwh_per_100km": "85", "diesel_ef": "3", "grid_ef": "0.6",
            "capex_per_vehicle_vnd": "1", "diesel_price_vnd_per_l": "20000", "electricity_price_vnd_per_kwh": "3000",
            "electricity_price_high_vnd_per_kwh": "4000", "incremental_capex_per_vehicle_vnd": "600000000"}


def test_fr6_energy_only_payback_worked_case():
    """FR6: điện 3.000 → 4.000 VND/kWh thì hoàn vốn 2,45 → 3,75 năm (ca tổng hợp trong tài liệu Round 2)."""
    from glp import scenario

    e = scenario.simulate(FR6_CASE)["economics"]
    assert e["diesel_cost_vnd_per_year"] == "500000000" and e["incremental_capex_vnd"] == "600000000"
    lo, hi = e["cases"]
    assert (lo["electricity_cost_vnd_per_year"], lo["energy_saving_vnd_per_year"], lo["payback_years"]) == ("255000000", "245000000", "2.45")
    assert (hi["electricity_cost_vnd_per_year"], hi["energy_saving_vnd_per_year"], hi["payback_years"]) == ("340000000", "160000000", "3.75")
    assert len(e["excludes"]) == 4 and e["method_version"]


def test_fr6_nonpositive_savings_and_partial_inputs(client):
    from glp import scenario

    none = scenario.simulate({**FR6_CASE, "electricity_price_vnd_per_kwh": "5882.36", "electricity_price_high_vnd_per_kwh": ""})["economics"]
    assert none["cases"][0]["payback_years"] is None  # tiết kiệm âm → không có hoàn vốn hữu hạn
    zero = scenario.simulate({**FR6_CASE, "diesel_price_vnd_per_l": "10200", "electricity_price_vnd_per_kwh": "3000",
                              "electricity_price_high_vnd_per_kwh": ""})["economics"]
    assert zero["cases"][0]["energy_saving_vnd_per_year"] == "0" and zero["cases"][0]["payback_years"] is None
    assert scenario.simulate({k: v for k, v in FR6_CASE.items() if k not in scenario.ECON_KEYS})["economics"] is None
    r = client.post(f"{V}/scenario", json={**FR6_CASE, "incremental_capex_per_vehicle_vnd": ""})
    assert r.status_code == 422 and r.json()["code"] == "missing_inputs"
    r = client.post(f"{V}/scenario", json=FR6_CASE).json()
    assert [c["payback_years"] for c in r["economics"]["cases"]] == ["2.45", "3.75"]
