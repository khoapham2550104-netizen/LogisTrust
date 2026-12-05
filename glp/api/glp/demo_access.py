"""Entry gate for the transient, synthetic-data hosted interview demo."""
import hashlib
import hmac
import re
import secrets
import time
from collections import deque
from html import escape
from urllib.parse import parse_qs, urlsplit

from fastapi import APIRouter, Request
from fastapi.responses import HTMLResponse, JSONResponse, RedirectResponse

from .config import settings

router = APIRouter()
ACCESS_PATH = "/demo-access"
COOKIE = "__Host-logistrust-demo"
SESSION_SECONDS = 8 * 60 * 60
MAX_FORM_BYTES = 4096
FAILURE_WINDOW = 60
FAILURE_LIMIT = 15
failures: deque[float] = deque()
PRIVATE = {"Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow", "Referrer-Policy": "no-referrer"}
RETURN_PATHS = frozenset({"/", "/review", "/readiness", "/import", "/reports", "/fleet", "/operations", "/quality", "/settings", "/methods", "/legal", "/assistant"})


def normalize_code(value: str) -> str:
    # Render accepts multiline values, while HTML password fields remove CR and LF on paste.
    return value.replace("\r", "").replace("\n", "").strip()


def validate_settings() -> None:
    if settings.hosted_demo and (not 12 <= len(normalize_code(settings.demo_access_code)) <= 128 or len(settings.demo_session_secret) < 32):
        raise RuntimeError("Hosted demo requires DEMO_ACCESS_CODE (12–128 characters) and DEMO_SESSION_SECRET (minimum 32 characters).")


def signature(payload: str) -> str:
    secret = settings.demo_session_secret.encode()
    # Rotating the access code invalidates existing demo sessions as well.
    material = f"{normalize_code(settings.demo_access_code)}\0{payload}".encode()
    return hmac.new(secret, material, hashlib.sha256).hexdigest()


def has_access(request: Request) -> bool:
    token = request.cookies.get(COOKIE, "")
    match = re.fullmatch(r"(\d{1,12})\.([A-Za-z0-9_-]{16})\.([a-f0-9]{64})", token)
    if not match or not settings.hosted_demo:
        return False
    expires, nonce, mac = match.groups()
    return int(expires) > time.time() and hmac.compare_digest(mac, signature(f"{expires}.{nonce}"))


def safe_return(value: str) -> str:
    try:
        parts = urlsplit(value)
    except ValueError:
        return "/"
    if parts.scheme or parts.netloc or parts.path not in RETURN_PATHS:
        return "/"
    if parts.path == "/review" and re.fullmatch(r"[A-Za-z0-9_-]{43}", parts.fragment):
        return f"/review#{parts.fragment}"
    return parts.path


def page(status: int = 200, message: str = "", destination: str = "/") -> HTMLResponse:
    error = f'<p role="alert" class="error">{escape(message)}</p>' if message else ""
    return HTMLResponse(f"""<!doctype html>
<html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>LogisTrust | Mở bản dùng thử</title>
<style>
body{{margin:0;min-height:100vh;display:grid;place-items:center;background:#eff6f4;color:#15303a;font:16px system-ui,sans-serif}}
main{{box-sizing:border-box;width:min(93vw,480px);padding:clamp(22px,6vw,42px);background:white;border:1px solid #c8ded7;border-radius:20px}}
h1{{margin:6px 0 10px;font-size:clamp(26px,5vw,35px);line-height:1.1}} p{{line-height:1.55}}
label,input,button{{display:block;box-sizing:border-box;width:100%;font:inherit}} label{{font-weight:650;margin:24px 0 8px}}
input,button{{padding:12px;border-radius:8px;border:1px solid #729086}} button{{background:#155d56;color:white;font-weight:650;margin-top:12px;cursor:pointer}}
small{{color:#47645e}} .error{{color:#8f2020}}
</style>
<main><small>LOGISTRUST</small><h1>Mở bản dùng thử</h1>
<p>Nhập mã mà nhóm LogisTrust cung cấp. Phiên thử dùng dữ liệu đội xe mẫu.</p>{error}
<form method="post" action="{ACCESS_PATH}">
<label for="access-code">Mã vào demo</label>
<input id="access-code" name="access_code" type="password" required autocomplete="current-password">
<input id="return-to" name="return_to" type="hidden" value="{escape(destination, quote=True)}">
<button type="submit">Vào LogisTrust</button></form></main>
<script>if(location.pathname!=="{ACCESS_PATH}")document.getElementById("return-to").value=location.pathname+location.hash;</script>
</html>""", status_code=status, headers={**PRIVATE, "X-Frame-Options": "DENY", "X-Content-Type-Options": "nosniff"})


@router.api_route(ACCESS_PATH, methods=["GET", "POST"], include_in_schema=False)
async def sign_in(request: Request):
    if not settings.hosted_demo:
        return JSONResponse({"code": "not_found"}, status_code=404)
    if request.method == "GET":
        return RedirectResponse("/", status_code=303, headers=PRIVATE) if has_access(request) else page()
    if request.headers.get("content-type", "").split(";", 1)[0] != "application/x-www-form-urlencoded":
        return page(415, "Dùng biểu mẫu trên trang demo để nhập mã.")
    data = bytearray()
    async for chunk in request.stream():
        if len(data) + len(chunk) > MAX_FORM_BYTES:
            return page(413, "Biểu mẫu vượt quá kích thước cho phép.")
        data.extend(chunk)
    try:
        fields = parse_qs(data.decode(), max_num_fields=2)
    except (UnicodeDecodeError, ValueError):
        return page(400, "Không đọc được biểu mẫu. Hãy nhập lại mã.")
    destination = safe_return(fields.get("return_to", ["/"])[0])
    now = time.monotonic()
    while failures and now - failures[0] >= FAILURE_WINDOW:
        failures.popleft()
    if len(failures) >= FAILURE_LIMIT:
        return page(429, "Đã có nhiều lần nhập sai. Vui lòng thử lại sau một phút.", destination)
    candidate = normalize_code(fields.get("access_code", [""])[0])
    # Compare fixed-length digests so both values use the same representation.
    actual = hashlib.sha256(candidate.encode()).digest()
    expected = hashlib.sha256(normalize_code(settings.demo_access_code).encode()).digest()
    if not hmac.compare_digest(actual, expected):
        failures.append(now)
        return page(403, "Mã vào demo chưa đúng.", destination)
    payload = f"{int(time.time()) + SESSION_SECONDS}.{secrets.token_urlsafe(12)}"
    response = RedirectResponse(destination, status_code=303, headers=PRIVATE)
    response.set_cookie(COOKIE, f"{payload}.{signature(payload)}", max_age=SESSION_SECONDS, path="/",
                        secure=True, httponly=True, samesite="lax")
    return response


async def guard(request: Request, call_next):
    if not settings.hosted_demo:
        return await call_next(request)
    path = request.url.path.rstrip("/") or "/"
    if path == ACCESS_PATH or (path == "/api/v1/health" and request.method == "GET"):
        return await call_next(request)
    if not has_access(request):
        if request.method == "GET" and not path.startswith("/api/"):
            return page()
        return JSONResponse({"code": "demo_access_required", "message": "Mở trang demo và nhập mã vào."},
                            status_code=401, headers=PRIVATE)
    method = request.method
    if (path == "/api/v1/imports" and method == "POST") or (path == "/api/v1/org" and method in {"PUT", "PATCH"}):
        return JSONResponse({"code": "sample_only", "message": "Bản demo trực tuyến dùng bộ dữ liệu mẫu của LogisTrust."},
                            status_code=403, headers=PRIVATE)
    response = await call_next(request)
    if not path.startswith("/_next/static/"):
        response.headers.update(PRIVATE)
    return response
