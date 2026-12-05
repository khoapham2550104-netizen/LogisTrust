# STACK — technologies & tools (used vs planned)

Legend: `USED`=in repo now (evidence file) · `PLAN`=SPEC §5.1 target, not yet in repo · `OPT`=optional/runtime flag · `VERIFY`=unconfirmed. Versions = locked versions where a lockfile exists.

## 1. Used now (M1)
### Backend — `glp/api/pyproject.toml`, `glp/api/uv.lock`
| Tech | Version | Role | Evidence |
|---|---|---|---|
| Python | ≥3.12 (Docker 3.12-slim; local .venv 3.14.7) | language | pyproject, Dockerfile |
| FastAPI | 0.162.5 | REST API, DI for RBAC, static mount | main.py |
| Uvicorn[standard] | 0.54.0 | ASGI server (`--proxy-headers`) | Dockerfile CMD |
| Pydantic | 2.14.3 | request validation | main.py models |
| SQLAlchemy | 2.1.8 | ORM | models.py, db.py |
| SQLite | stdlib | default DB (`DATA_DIR/glp.db`) | config.py |
| psycopg[binary] | 3.3.9 | PostgreSQL driver when `DATABASE_URL` set | config.py |
| python-multipart | 0.0.33 | file upload | /imports |
| openpyxl | 3.1.5 | XLSX parsing | ingestion.py |
| WeasyPrint | 70.0 | HTML→PDF reports (needs Pango, HarfBuzz; DejaVu fonts for Vietnamese) | reporting.py, Dockerfile apt |
| decimal / hashlib / csv / zipfile (stdlib) | – | exact math, SHA-256, CSV, ZIP packs | emissions.py, reporting.py |
| ClamAV (clamdscan/clamscan) | OPT `VIRUS_SCAN` | malware scan | ingestion.py |
| BM25 (own impl) | – | assistant retrieval, no LLM | knowledge.py |
| uv | 0.13.5 | Python package/env manager | Dockerfile |

### Frontend — `glp/web/package.json`
| Tech | Version | Role |
|---|---|---|
| Node.js | 22 (Docker node:22-alpine; local v22.22.1) | build |
| Next.js | 16.4.6 | App Router, static export (`STATIC_EXPORT=1`), dev rewrite `/api`→FastAPI |
| React / React DOM | 19.3.0 | UI |
| TypeScript | ^5 (strict) | types; checked by `next build` |
| Tailwind CSS + @tailwindcss/turbopack | 4.3.3 | styling, dark mode via `data-theme` |
| next/font (Inter, latin+vietnamese) | – | font downloaded from Google Fonts at BUILD time, self-hosted at runtime |
| Own i18n (`lib/i18n.tsx`), formatter (`lib/fmt.ts`) | – | vi/en, vi-VN / en-GB number formats |
| npm (package-lock.json) | – | package manager |

### Testing
| Tool | Version | Use |
|---|---|---|
| pytest | 9.2.0 | 37 backend tests (incl. `test_round2.py`) |
| Hypothesis | 6.170.15 | property tests (DQI, allocation) |
| httpx + FastAPI TestClient | 0.28.1 | API flow tests |
| Frontend tests | none | – |

### Packaging / ops / dev tooling
| Tool | Use | Evidence |
|---|---|---|
| Docker (multi-stage: node build → python runtime, non-root uid 1000, HEALTHCHECK) | single image web+API | Dockerfile |
| Docker Compose | local/server run :8080, volume `/data` | docker-compose.yml |
| Kubernetes / minikube | 1 replica, PVC 2Gi, NodePort 30080, probes | k8s/glp.yaml |
| cloudflared (Quick Tunnel) | temporary public https link `*.trycloudflare.com` | scripts/public-link.sh |
| Bash scripts | dev / run-local / public-link | scripts/ |
| GitHub Actions | CI: pytest (py3.12, uv 0.13.5, pango libs) + Next static build/tsc (node 22) | .github/workflows/ci.yml |
| GitHub Projects | sprint board (Round 2: 2-week sprints) | VERIFY board exists |
| Git + GitHub | remote `khoapham2550104-netizen/LogisTrust` | `git remote -v` |
| Render (documented, not configured in repo) | optional fixed demo host | README |
| Claude Code (AI coding agent) | development assistance, docs | `.claude/launch.json`, these docs. Which model(s)/how much code was AI-written: VERIFY |
| graphify | codebase knowledge graph (`graphify-out/`, git-ignored) | graphify-out/ |
| VS Code | IDE | session context. Other IDEs: VERIFY |

### Legacy app (`esg-legacy/`, reference only)
FastAPI + Next.js 16 (same stack) + authlib (Google OAuth), itsdangerous, PyMuPDF, python-docx, segno (QR), WeasyPrint; optional Anthropic LLM (`LLM_PROVIDER`, model `claude-sonnet-5-5`) but `llm_anthropic.py` missing; mock payment provider + bank QR.

## 2. Planned (SPEC §5.1) — status
| Layer | SPEC choice | Status | Note |
|---|---|---|---|
| UI kit | shadcn/ui, TanStack Table, React Hook Form + Zod | PLAN | not adopted; Tailwind only |
| Charts / maps | Apache ECharts; MapLibre GL + self-hosted/VN tiles | PLAN | M1 charts hand-made; no map by design |
| API client | TanStack Query + openapi-typescript | PLAN | T1.6 |
| i18n | next-intl | PLAN (decision) | M1 custom i18n works; ADR-006 |
| Migrations | Alembic | PLAN | T1.3 |
| Data processing | Polars, pint | PLAN | M1 csv/openpyxl + explicit unit map |
| Queue | Celery + Redis (+ beat) | PLAN | T4.2, T9.5 |
| DB | PostgreSQL 16+, PostGIS, pgvector, RLS, partitions | PART | Postgres driver works; extensions/RLS not used |
| Object storage | S3-compatible in VN, MinIO dev, object lock | PLAN | T4.1, T4.4 |
| Identity | Keycloak (OIDC, TOTP MFA) or legacy auth (D-11) | PLAN | T2.1 |
| Secrets | OpenBao/HashiCorp Vault or cloud KMS | PLAN | T10.3 |
| File safety | ClamAV + python-magic | PART | ClamAV optional |
| OCR | PaddleOCR or Tesseract (vie), self-hosted | PLAN (post-MVP) | – |
| PDF | Jinja2 → Playwright Chromium (or WeasyPrint) | PART | WeasyPrint used |
| Assistant | pgvector + embeddings; LLM after gate L7 | PART | BM25 only |
| Payments | PayOS API + webhook; e-invoice provider | PLAN | S9 |
| Observability | OpenTelemetry → Prometheus, Grafana, Loki, Tempo; Sentry self-host; Uptime Kuma | PLAN | T1.7 |
| Infra | Docker; Compose dev; VN cloud VM (+K8s later); Terraform/Ansible; Traefik or Nginx | PART | Docker/Compose/K8s manifest exist |
| CI/CD | GitHub Actions; registry; Trivy, Semgrep, Bandit, gitleaks, Renovate | PLAN | T1.1 |
| Tests | pytest + Hypothesis (USED), Schemathesis, Vitest + Testing Library, Playwright, k6, OWASP ZAP | PART | – |
| Repo | Monorepo pnpm workspaces + Turborepo (web), uv (Python) | PART | uv used; npm not pnpm; ADR-002 |
| Dev mail | Mailpit | PLAN | T1.4 |
