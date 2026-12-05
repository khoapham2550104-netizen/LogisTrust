# INFRA — hosts, external APIs, env vars, secrets

Legend: `NOW`=needed by current code · `PILOT`=needed for M2/M3 · `LATER`=M4/after gate · `VERIFY`=unconfirmed (provider, price, API detail). Invariant I15: real customer data only on VN-hosted infra (SPEC §4.3).

## 1. Run levels
| Level | What runs | External services needed | Data allowed |
|---|---|---|---|
| A. Local demo | 1 container or `run-local.sh` (FastAPI + static web, SQLite) | none at runtime (build needs package registries, see §5) | sample only |
| B. Public demo | same image on any container host (Render/Railway/Fly/Cloud Run per README) or cloudflared tunnel | optional managed Postgres (`DATABASE_URL`) | sample only (these hosts are outside VN — Render regions include Singapore/US/EU; VERIFY current list) |
| C. Pilot (M2) | full stack §2 on VN cloud, staging + prod | §3 rows marked PILOT | real carrier data after gates L0,L1,L2,L5 |
| D. Paid / go-live (M3/M4) | C + billing + monitoring hardening | + PayOS, e-invoice, SMTP | real |

## 2. Servers / hosted components for the complete web app (level C/D)
All in a VN region. Round 2 team choice: **Viettel Cloud** (Linux VM, PostgreSQL, object storage, backup) with partner region approval — quote not yet obtained (VERIFY). Proposed infra ceiling **VND 3m/month** (pilot: 150 vehicles, 10,000 rows, 5 Mbps). Other candidates kept as fallback: FPT Cloud, VNG Cloud, CMC Cloud.
| Component | Purpose | Status | Sizing / note |
|---|---|---|---|
| App host (VM, Docker Compose; K8s later) | FastAPI API + static web (+ worker) | NOW (image exists) | app container: requests 100m CPU/256Mi, limit 1 CPU/1Gi (k8s/glp.yaml); VM size VERIFY after load test T13.2 |
| Reverse proxy + TLS | Traefik or Nginx (SPEC); Let's Encrypt or provider cert | PILOT | – |
| PostgreSQL 16 + PostGIS + pgvector | primary DB, RLS, GPS partitions, vectors | PILOT (driver works now) | managed or self-hosted; extensions must be available on chosen provider — VERIFY |
| Redis | rate limits (TX.2); Celery only if ever adopted | LATER | Round 2: not needed for pilot |
| Worker (same image) + PostgreSQL job queue | PDF/import offload | ONLY IF p95 targets miss (T1.13) | Round 2 replaces Celery+Redis default |
| S3-compatible private object storage (VN) with object lock | raw uploads, frozen Pack files (now local `DATA_DIR/packs`), reports | PILOT (T1.12) | serve by manifest id only; object-lock support must be confirmed — VERIFY |
| Keycloak | OIDC login, MFA, brute-force protection | PILOT (if D-11 = Keycloak) | needs its own DB schema + SMTP |
| ClamAV daemon (clamd) | malware scan | PILOT | signature updates need outbound access to ClamAV mirrors |
| Vault / OpenBao or VN cloud KMS | secrets: PayOS keys, GPS creds, encryption keys | PILOT/LATER | – |
| Observability: Prometheus, Grafana, Loki, Tempo, Sentry (self-hosted), Uptime Kuma | metrics, logs, traces, errors, uptime | PILOT | self-hosted to keep data in VN |
| Backup target (second VN location) | encrypted DB + object backups | PILOT | RPO ≤24h / RTO ≤8h are proposals (SPEC §4.1) |
| Container registry | store images | PILOT | GHCR (GitHub) or provider registry — VERIFY |
| CI runners | GitHub Actions (hosted, ubuntu-24.04) | NOW (`.github/workflows/ci.yml`) | synthetic data only (SPEC §8.3); no secrets used |
| Domain + DNS | public URL, email sender domain | PILOT | domain name: VERIFY |
| Mailpit | dev mail catcher | dev only | – |

## 3. External APIs / third-party services
| Service | Why | Needed at | API facts known (source) | Open items (VERIFY) |
|---|---|---|---|---|
| **PayOS** | SaaS subscription payment (VietQR bank transfer) | M3 (S9) | create link `POST /v2/payment-requests` at `api-merchant.payos.vn`; headers `x-client-id`, `x-api-key`; server-side signature; signed webhook (SPEC §3.9; docs https://payos.vn/docs/api/) | merchant account, licence status, fees (SPEC §9.3); exact credential set (likely client id + api key + checksum key — confirm in PayOS docs); sandbox availability |
| **E-invoice provider** | VAT e-invoice per tax law (SPEC §3.9) | M3 | none in repo | which provider (choose with accountant); API; cost |
| **SMTP / transactional email** | Keycloak invites, password reset, notifications | M2 | none | provider; must satisfy data-residency review if foreign |
| **GPS / telematics vendors** (BA GPS, Viettel V-Tracking named in SPEC) | auto-sync trips/GPS | LATER, gate L3 | **no verified API docs** (SPEC §3.5, §9.3) — do not code against guesses | API spec, auth, rate limits, sandbox, contract |
| **LLM API or self-hosted model** | generative assistant answers | LATER, gate L7 | none used (BM25 only) | provider; no personal data abroad (SPEC §3.10) |
| **Embedding model** | pgvector retrieval | LATER (T12.2) | none | self-host choice |
| **Map tiles** | route map display (screen 10) | LATER (T5.6) | SPEC: self-hosted or VN provider | provider |
| **Business registration / MST lookup** | org verification (screen 3) | M2 (T2.4) | SPEC requires source + checked_at | official source/API, if any |
| Cloudflare Quick Tunnel | temporary demo link | demo only | `cloudflared tunnel --url` (scripts/public-link.sh) | not for real data |

Non-API data sources (manual, versioned in Factor Registry / legal library): emission factors (QĐ 2626/QĐ-BTNMT; DCC grid factor, 2022 = 0.6766 tCO2/MWh; 2023/2024 values VERIFY), GLEC Framework v3.3 (licence VERIFY), ISO 14083 / TCVN (purchase), legal texts (Công báo links partly missing).

## 4. Ports
| Port | Service |
|---|---|
| 8000 | API (+static web) inside container; `PORT` overrides |
| 8080 | host port in compose / run-local default |
| 3000 | Next dev server (dev only) |
| 30080 | k8s NodePort |
| 5432 / 6379 / 9000 / 8080(Keycloak) / 3310(clamd) | planned Postgres / Redis / MinIO / Keycloak / ClamAV (standard defaults; set in T1.4) |

## 5. Build/install-time network dependencies
`registry.npmjs.org` (npm ci) · `pypi.org`, `files.pythonhosted.org` (uv sync) · `fonts.googleapis.com`, `fonts.gstatic.com` (next/font Inter at build) · Docker Hub (`node:22-alpine`, `python:3.12-slim`) · `deb.debian.org` (Pango, fonts) · `github.com` (cloudflared binary, optional). Air-gapped builds need mirrors for these.

## 6. Environment variables
### Current (read by code)
| Var | Default | Used by | Meaning |
|---|---|---|---|
| `DATABASE_URL` | – (SQLite at `DATA_DIR/glp.db`) | config.py | `postgres://`/`postgresql://` auto-converted to psycopg3 |
| `DATA_DIR` | `glp/api/data` (`/data` in image) | config.py | SQLite file, raw uploads `raw/`, tester code file |
| `HOSTED_DEMO` | `0` | config.py | Enables the HTTPS interview gate and synthetic-data mode with company-profile and file uploads blocked |
| `DEMO_ACCESS_CODE` | Render secret | demo_access.py | Interview code of 12–128 characters, required in hosted mode |
| `DEMO_SESSION_SECRET` | Render-generated secret | demo_access.py | Signing material of at least 32 characters for the hosted demo session cookie |
| `STATIC_DIR` | – (`/app/static` in image) | main.py | serve built web if `index.html` exists |
| `COOKIE_SECURE` | `0` | core.py | set `1` behind HTTPS |
| `SESSION_DAYS` | `7` | core.py | session lifetime |
| `MAX_UPLOAD_MB` | `5` | ingestion.py | upload cap |
| `TESTER_LOGIN` | `1` | main.py | `0` disables tester quick-login (prod) |
| `TESTER_ADMIN_CODE_SHA256` | – | main.py | SHA-256 hex of admin tester code; empty → ADMIN unreachable |
| `VIRUS_SCAN` | `0` | ingestion.py | `clamd` / `clamscan` |
| `PORT`, `HOST` | `8000`/`8080`, `0.0.0.0` | Dockerfile, run-local.sh | listen address |
| `REBUILD` | `0` | run-local.sh | force web rebuild |
| `TARGET` | `http://localhost:8080` | public-link.sh | tunnel target |
| `API_URL` | `http://127.0.0.1:8000` | web next.config.ts | dev proxy target |
| `STATIC_EXPORT` | – | web build | `1` = static export |
| `NEXT_TELEMETRY_DISABLED` | `1` in Dockerfile | build | – |

### Planned (names PROPOSED — finalize in T1.4/T2.1/T9.3; not read by code yet)
`REDIS_URL` · `S3_ENDPOINT`, `S3_BUCKET_RAW`, `S3_BUCKET_REPORTS`, `S3_ACCESS_KEY`, `S3_SECRET_KEY` · `OIDC_ISSUER_URL`, `OIDC_CLIENT_ID`, `OIDC_CLIENT_SECRET` · `CLAMD_HOST`, `CLAMD_PORT` · `PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, `PAYOS_CHECKSUM_KEY` (VERIFY credential names) · `EINVOICE_*` (provider-specific) · `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM` · `OTEL_EXPORTER_OTLP_ENDPOINT` · `SENTRY_DSN` · `VAULT_ADDR`.

## 7. Secrets inventory (never in repo / logs / frontend)
Tester admin code (plain code only in `DATA_DIR/tester-admin-code.txt` mode 600 or `admin.txt`, both git-ignored; server keeps SHA-256) · DB credentials · S3 keys · OIDC client secret · PayOS keys + webhook checksum · e-invoice credentials · SMTP password · GPS vendor tokens (Vault) · encryption/KMS keys · Grafana/Keycloak admin passwords.

## 8. Minimum to run the COMPLETE product (checklist)
- [ ] VN cloud account + VM(s) + domain/DNS + TLS
- [ ] PostgreSQL 16 (+PostGIS, pgvector), Redis, S3 storage with object lock, backups to 2nd location
- [ ] Keycloak (or chosen IdP) + SMTP provider
- [ ] ClamAV daemon with signature updates
- [ ] Secrets store (Vault/OpenBao/KMS)
- [ ] Observability stack + uptime monitor
- [ ] GitHub Actions + container registry
- [ ] PayOS merchant account (prod + sandbox keys) — M3
- [ ] E-invoice provider contract + API keys — M3
- [ ] Approved real emission factors (gate L2) — before publishing real reports
- [ ] (Later) GPS vendor API contracts (L3), LLM/embedding host (L7), map tiles
