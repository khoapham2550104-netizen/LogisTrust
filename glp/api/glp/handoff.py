"""Local FinTech preview. Immutable, minimised evidence and scoped demo invitations."""
import json
import re
import secrets
from datetime import timedelta, timezone
from typing import Literal

from fastapi import APIRouter, Depends, Request, Response
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from . import demo_access, reporting
from .config import settings
from .core import ApiError, audit, current_org, owned, require, sha256
from .db import get_db
from .models import CalculationRun, EvidenceRequest, Organization, PackVersion, ShareGrant, now

router = APIRouter(prefix="/api/v1")
NOTICE = "BẢN MINH HỌA · TEST / ILLUSTRATIVE ONLY · Không sử dụng để xét cấp tín dụng."
PRIVATE = {"Cache-Control": "no-store", "Referrer-Policy": "no-referrer", "X-Content-Type-Options": "nosniff"}


def local(request: Request) -> bool:
    return bool(request.client and request.client.host in {"127.0.0.1", "::1"})


def demo_available(request: Request) -> bool:
    enrolled = demo_access.has_access(request) if settings.hosted_demo else local(request)
    return settings.preview_handoff and enrolled


def enabled(request: Request):
    if not demo_available(request):
        raise ApiError(404, "preview_disabled", "Luồng chia sẻ minh họa chưa được bật.")


@router.get("/preview-handoff/status")
def status(request: Request):
    return {"enabled": demo_available(request)}


class GrantIn(BaseModel):
    recipient: str = Field(min_length=2, max_length=100)
    purpose: str = Field(min_length=5, max_length=200)
    file_keys: list[str] = Field(min_length=1, max_length=8)
    valid_minutes: int = Field(60, ge=1, le=1440)


class EvidenceIn(BaseModel):
    category: Literal["baseline", "method", "scenario", "quote"]


def serial(value: dict) -> bytes:
    return json.dumps(value, ensure_ascii=False, sort_keys=True, indent=2).encode()


def utc(value):
    return value.replace(tzinfo=timezone.utc).isoformat() if value else None


def grant_out(grant: ShareGrant) -> dict:
    status = "REVOKED" if grant.revoked_at else "EXPIRED" if grant.expires_at <= now() else "ACTIVE"
    return {"id": grant.id, "recipient": grant.recipient, "purpose": grant.purpose, "status": status,
            "file_keys": grant.file_keys, "expires_at": utc(grant.expires_at)}


FILES = {
    "baseline.json": "Baseline phát thải",
    "method.json": "Hệ số và chất lượng dữ liệu",
    "scenario.json": "Kịch bản thay xe",
}


def demo_files(run: CalculationRun, scenario_bytes: bytes) -> dict[str, bytes]:
    total = run.results["total"]
    baseline = {"period": run.period, "boundary": run.results["boundary"], "method_version": run.method_version,
                "result_sha256": run.result_hash, "snapshot_sha256": run.snapshot_hash,
                **{key: total.get(key) for key in ("kgco2e", "tkm", "intensity")}}
    factors = [{key: value.get(key) for key in ("energy", "code", "value", "unit", "version", "is_test")}
               for value in run.snapshot["factors"].values()]
    files = {"baseline.json": serial({**baseline, "notice": NOTICE}),
             "method.json": serial({"factors": factors, "dqi": run.dqi, "notice": NOTICE})}
    result = json.loads(scenario_bytes)
    if "scenario_kgco2e_per_year" in result:
        allowed = ("baseline_kgco2e_per_year", "scenario_kgco2e_per_year", "delta_kgco2e_per_year", "economics")
        files["scenario.json"] = serial({**{key: result[key] for key in allowed if key in result}, "notice": NOTICE})
    return files


def share_files(pack: PackVersion):
    if "test_factors" not in pack.blockers:
        return []
    return [{"key": item["name"], "label": FILES[item["name"]], "sha256": item["sha256"], "bytes": item["bytes"]}
            for item in pack.manifest["files"] if item["name"] in FILES]


owner_only = [Depends(enabled), Depends(require("OWNER"))]


def attachment(content: bytes, filename: str):
    return Response(content, media_type="application/json", headers={**PRIVATE, "X-Content-SHA256": sha256(content),
                    "Content-Disposition": f'attachment; filename="{filename}"'})


@router.get("/preview-handoff/packs/{pack_id}/grants", dependencies=owner_only)
def grants(pack_id: int, org: Organization = Depends(current_org), db: Session = Depends(get_db)):
    pack = owned(db, PackVersion, pack_id, org)
    items = db.scalars(select(ShareGrant).where(ShareGrant.pack_id == pack.id).order_by(ShareGrant.id.desc()))
    return [grant_out(item) for item in items]


@router.get("/preview-handoff/packs/{pack_id}/requests", dependencies=owner_only)
def evidence_requests(pack_id: int, org: Organization = Depends(current_org), db: Session = Depends(get_db)):
    pack = owned(db, PackVersion, pack_id, org)
    rows = db.execute(select(EvidenceRequest, ShareGrant.recipient).join(ShareGrant)
                      .where(ShareGrant.pack_id == pack.id, EvidenceRequest.org_id == org.id)
                      .order_by(EvidenceRequest.id.desc()))
    return [{"id": item.id, "category": item.category, "recipient": recipient, "created_at": utc(item.created_at)}
            for item, recipient in rows]


@router.post("/preview-handoff/packs/{pack_id}/grants", dependencies=owner_only)
def issue(pack_id: int, body: GrantIn, response: Response, org: Organization = Depends(current_org), db: Session = Depends(get_db)):
    pack = owned(db, PackVersion, pack_id, org)
    if not set(body.file_keys) <= {file["key"] for file in share_files(pack)}:
        raise ApiError(422, "file_scope", "Chỉ chọn các tệp thuộc phiên bản đã chốt.")
    recipient, purpose = body.recipient.strip(), body.purpose.strip()
    if len(recipient) < 2 or len(purpose) < 5:
        raise ApiError(422, "grant_fields", "Nhập người nhận và mục đích chia sẻ.")
    token = secrets.token_urlsafe(32)
    grant = ShareGrant(org_id=org.id, pack_id=pack.id, recipient=recipient, purpose=purpose,
                       file_keys=sorted(set(body.file_keys)), token_hash=sha256(token.encode()),
                       expires_at=now() + timedelta(minutes=body.valid_minutes))
    db.add(grant)
    db.flush()
    audit(db, org.id, "preview_grant_issue", f"grant:{grant.id}", pack_id=pack.id, files=grant.file_keys,
          expires_at=utc(grant.expires_at))
    db.commit()
    response.headers.update(PRIVATE)
    return {**grant_out(grant), "token": token}


@router.post("/preview-handoff/grants/{grant_id}/revoke", dependencies=owner_only)
def revoke(grant_id: int, org: Organization = Depends(current_org), db: Session = Depends(get_db)):
    grant = owned(db, ShareGrant, grant_id, org)
    if not grant.revoked_at:
        grant.revoked_at = now()
        audit(db, org.id, "preview_grant_revoke", f"grant:{grant.id}")
        db.commit()
    return grant_out(grant)


def reviewer_access(request: Request, db: Session, file_key: str | None = None):
    scheme, _, token = request.headers.get("authorization", "").partition(" ")
    if scheme.lower() != "bearer" or not re.fullmatch(r"[A-Za-z0-9_-]{43}", token):
        raise ApiError(401, "invite_required", "Cần liên kết của người nhận để mở hồ sơ.")
    grant = db.scalar(select(ShareGrant).where(ShareGrant.token_hash == sha256(token.encode())))
    if grant is None:
        raise ApiError(401, "invalid_invite", "Liên kết không hợp lệ.")
    pack = db.get(PackVersion, grant.pack_id)
    permitted = (pack is not None and pack.org_id == grant.org_id and not grant.revoked_at
                 and grant.expires_at > now() and (file_key is None or file_key in FILES and file_key in grant.file_keys))
    audit(db, grant.org_id, "preview_access_allowed" if permitted else "preview_access_denied",
          f"grant:{grant.id}", actor=f"reviewer#grant:{grant.id}", action_type="download" if file_key else "open")
    db.commit()
    if not permitted:
        raise ApiError(403, "grant_denied", "Quyền đã hết hạn, đã thu hồi hoặc không bao gồm tệp này.")
    return grant, pack


@router.get("/preview-review", dependencies=[Depends(enabled)])
def review(request: Request, response: Response, db: Session = Depends(get_db)):
    grant, pack = reviewer_access(request, db)
    response.headers.update(PRIVATE)
    return {"grant": grant_out(grant), "period": pack.manifest["period"], "report_version": pack.version,
            "notice": NOTICE, "files": [file for file in share_files(pack) if file["key"] in grant.file_keys]}


@router.get("/preview-review/files/{file_key}", dependencies=[Depends(enabled)])
def file_download(file_key: str, request: Request, db: Session = Depends(get_db)):
    _, pack = reviewer_access(request, db, file_key)
    return attachment(reporting.pack_file(pack, file_key), file_key)


@router.post("/preview-review/requests", dependencies=[Depends(enabled)])
def request_evidence(body: EvidenceIn, request: Request, response: Response, db: Session = Depends(get_db)):
    grant, _ = reviewer_access(request, db)
    item = db.scalar(select(EvidenceRequest).where(EvidenceRequest.grant_id == grant.id,
                                                   EvidenceRequest.category == body.category).limit(1))
    if item is None:
        try:
            with db.begin_nested():
                db.add(EvidenceRequest(org_id=grant.org_id, grant_id=grant.id, category=body.category))
                db.flush()
        except IntegrityError:
            response.headers.update(PRIVATE)
            return {"category": body.category}
        audit(db, grant.org_id, "preview_evidence_requested", f"grant:{grant.id}",
              actor=f"reviewer#grant:{grant.id}", category=body.category)
        db.commit()
    response.headers.update(PRIVATE)
    return {"category": body.category}
