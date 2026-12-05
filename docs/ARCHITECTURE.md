# ARCHITECTURE — LogisTrust (GLP)

Legend: `M1`=as-is code · `TGT`=target per SPEC v1.1 · `Δ`=gap to close (task id in PLAN) · `VERIFY`=unconfirmed.

## 1. Style
- **Pattern:** modular monolith (SPEC §5): one FastAPI backend split into domain modules + separate worker for heavy jobs. Extract a service only when a metric proves the need.
- **Protocol:** REST/JSON under `/api/v1`. No WebSocket/SSE/gRPC (none needed: long jobs → job_id + polling).
- **Kernel:** `emissions`, `dqi`, `scenario` = pure libraries (no I/O) → deterministic, property-testable, extractable for SFC certification.
- **Tenancy:** every business row has `org_id`; tenant from server session. TGT adds Postgres RLS as 2nd line.

## 2. As-is (M1) runtime
```
Browser ──HTTPS──> [single container :8000]
                     FastAPI (glp.main)
                       ├─ /api/v1/*  (sync request handling, no worker)
                       └─ /          static Next.js export (glp/web/out)
                     SQLite file DATA_DIR/glp.db   (or Postgres if DATABASE_URL)
                     WeasyPrint in-process for PDF
                     ClamAV optional via CLI (VIRUS_SCAN=clamd|clamscan; default off)
```
Auth M1: no login. Cookie `glp_session` (HttpOnly, SameSite=Lax, 7 d) = anonymous tenant, role OWNER. Tester quick-login switches role (OWNER/ANALYST/VIEWER/ADMIN); ADMIN needs code whose SHA-256 is in `TESTER_ADMIN_CODE_SHA256`; 5 fails/15 min/IP → 429 (in-memory).

## 3. Target (TGT) runtime
```mermaid
flowchart LR
  U["Browser (vi/en)"] -->|HTTPS| RP["Traefik or Nginx (TLS)"]
  RP --> WEB["Next.js app"]
  RP --> API["FastAPI modular monolith /api/v1"]
  API -->|OIDC| KC["Keycloak (MFA)"]
  API --> PG[("PostgreSQL 16 + PostGIS + pgvector, RLS")]
  API -->|enqueue| RD[("Redis")]
  RD --> WK["Celery worker + beat"]
  WK --> PG
  API --> S3[("S3-compatible object storage VN, MinIO in dev")]
  WK --> S3
  WK --> AV["ClamAV"]
  API --> VA["Vault / OpenBao (secrets)"]
  API -->|create link| PAYOS["PayOS"]
  PAYOS -->|signed webhook| RP
  WK --> EINV["E-invoice provider (VERIFY which)"]
  WK -.->|after gate L3| GPS["GPS vendor APIs"]
  API -.-> OBS["OTel → Prometheus, Grafana, Loki, Tempo, Sentry self-host, Uptime Kuma"]
```
All boxes except PayOS / e-invoice / GPS vendors run on VN-hosted infra (SPEC §4.3, invariant I15).

## 4. Modules: TGT layout ↔ M1 files
TGT layout (SPEC §5.2) `glp/modules/<name>`; rule: modules talk via service interfaces, never query another module's tables.

| TGT module | Responsibility | M1 location | Status |
|---|---|---|---|
| core | auth, tenancy, audit, state machine, errors | `core.py`, `config.py`, `db.py` | PART (guest sessions, no RLS, no Alembic) |
| identity | org, member, role, verification | `core.py` ROLES, `main.py` /session,/auth,/org | PART (4 roles of 9; no members/verification) Δ T2.* |
| fleet | vehicle, depot, device, mapping | `ingestion._row_vehicles`, `main.py` /vehicles | PART (no depot table, no device map with effective dates) Δ T3.* |
| ingestion | upload, scan, import job, mapping profile | `ingestion.py` | PART (sync, no preview/mapping profile/object storage) Δ T4.* |
| operations | trip, leg, shipment, fuel & energy ledger | `models.py` TripLeg/Shipment/EnergyTx, `main.py` /periods/{p}/operations | PART (no trips table, no waybill_legs) Δ T5.* |
| quality | rules, exceptions, dqi | `quality.py`, `dqi.py` | DONE-demo (bands/DQI weights are code constants, not tables) Δ T5.7, T6.* |
| emissions | factor registry, method, calculation run | `emissions.py`, `main.py` /factors, `reporting.create_run` | DONE-demo (no factor_sets/method_versions tables) Δ T7.* |
| reporting | report, version, export, share, readiness pack | `reporting.py` | DONE-demo (no share grants) Δ T8.*, T11.* |
| billing | plan, order, payos, invoice | — (legacy: `esg-legacy/api/app/payments.py`, mock provider) | TODO Δ T9.* |
| integrations | GPS adapters, sync | `ingestion` gps_points file import only | PART Δ T10.* |
| assistant | rag, sources | `knowledge.py` (BM25, no LLM) | PART Δ T12.* |
| scenario (pure) | fleet transition simulator | `scenario.py` | DONE-demo |

Frontend pages (M1, `glp/web/src/app/`): `/` overview · `/import` · `/fleet` · `/operations` · `/quality` · `/reports` · `/readiness` · `/settings` · `/methods` · `/admin` (factor admin) · `/legal` · `/assistant`. SPEC lists 21 screens (§3.7); missing: landing(1), signup/login(2), org verification(3), depots(6), GPS integrations(7), calculation detail/lineage(13, partial), share workspace(17), billing(19), support/security admin(21 partial).

## 5. Core flow (SPEC §3.6, condensed)
```
scope period → fleet → import (raw immutable, SHA-256) → normalize (units, UTC)
→ reconcile (trip-vehicle-waybill-fuel) → exceptions → DATA_READY | NEEDS_DATA
→ run: freeze snapshot{inputs, factors, method_version, dqi_version, bands_version}
       → engine → results + result_hash + DQI
→ report DRAFT → REVIEW → PUBLISHED (OWNER) → export PDF/CSV (+SHA-256) / Readiness Pack ZIP (+manifest)
→ correction: new run + report v+1, old SUPERSEDED
```

## 6. Calculation method (glp-method-v1, M1 = SPEC §3.1)
- E[kgCO2e] = activity × EF · tkm = Σ_leg mass_t × km · I[g/tkm] = E×1000/tkm (tkm=0 → None).
- Activity tier per vehicle/period, priority: A (measured CONSUMPTION / kWh per vehicle / stock reconciliation) → B (km × verified rate_per_100km) → EST (only via resolved exception, labelled). Tier C after MVP.
- Allocation: vehicle E → legs by vehicle-km (empty legs included) → trip → shipments by share of tkm; multi-drop uses remaining mass.
- Subcontracted: tkm=km×t, E from carrier intensity; reported separately, not in fleet total.
- Plausibility bands `bands_v1` (illustrative, Data Lead to approve — D-12), DQI `dqi_v1` weights 25/20/20/10/25, bands 80/60, timeliness 30 d (proposal, D-12).

## 7. State machines
M1 declared in `core.TRANSITIONS`:
- import_job: QUEUED→SCANNING→VALIDATING→PROCESSING→COMPLETED|COMPLETED_WITH_WARNINGS|FAILED; COMPLETED*→REVERTED (M1 addition, not in SPEC)
- calculation_run: CREATED→QUEUED→RUNNING→COMPLETED|FAILED; COMPLETED→REVIEWED
- report: DRAFT→REVIEW→PUBLISHED→SUPERSEDED|CORRECTED|WITHDRAWN
- pack_version (Round 2 FR4, not in TRANSITIONS — write-once row): FROZEN → SUPERSEDED when a newer pack of the same (org, period) is frozen. Freeze allowed only from report REVIEW|PUBLISHED.
TGT adds (SPEC §3.6): Organization, Vehicle, GPS Connection, Evidence, Trip/Waybill, Payment Order, Share Grant. Rule: test every invalid pair.

## 8. Data model
M1 tables (`models.py`): organizations, guest_sessions, audit_events, vehicles, import_jobs, trip_legs, shipments, energy_transactions, quality_exceptions, emission_factors, calculation_runs, reports, gps_points, subcontracted_transport, pack_versions (2026-12-05).
`pack_versions`: org_id, report_id, run_id, period, version (unique per org+period), status, external_ok, blockers[], manifest JSON, manifest_hash, zip_hash, created_by. File bytes are NOT in the DB: `DATA_DIR/packs/<sha256>` (content-addressed, write-once; TGT private object storage T1.12). ZIP is deterministic (sorted names, fixed 1980-01-01 timestamp, mode 0644) so it is rebuilt from stored files and checked against zip_hash.
Pack blockers (→ `external_ok=false`): `report_not_published`, `test_factors`, `pdf_failed`. FR5 sharing will require `external_ok`.
Notable M1 specifics: decimals stored as strings; `calculation_runs.snapshot/results` JSON in-row; `trip_ref` string links legs/shipments (no trips table); audit chain is GLOBAL (one chain across tenants).

TGT tables to add (SPEC §6.2) → task: org_members(T2.3) · depots(T3.2) · gps_connections, gps_devices, vehicle_device_map(T3.3/T10) · gps_events partitioned (T5.1) · trips, waybill_legs(T5.4/T5.5) · evidence_documents(T4.9) · mapping_profiles(T4.5) · plausibility_bands(T5.7) · factor_sets, method_versions, dqi_methods(T7.1/T6.3) · emission_results(T7.3) · readiness_packs(T11) · share_grants, share_access_logs(T11.2) · payment_orders, payment_events, plans/subscriptions(T9).
Migration tool TGT: Alembic (M1 uses ad-hoc `db.migrate()` add-column for SQLite only).

## 9. API
M1 endpoints (`main.py`, prefix `/api/v1`; role restriction in []; all others need a session except where marked public):
```
health(public) · POST session · POST session/reset · GET auth/me · POST auth/tester · POST auth/logout
GET org · PUT org[OWNER,ADMIN] · GET meta(public)
GET/POST vehicles · PATCH vehicles/{id}
GET templates/{name}.csv(public) · POST/GET imports · POST imports/{id}/revert · GET imports/{id}/errors.csv
GET samples.zip(public) · POST samples/load
GET periods · GET periods/{p}/operations · GET periods/{p}/quality · POST quality/exceptions/{id}/resolve
POST/GET calculation-runs · GET calculation-runs/{id} · POST calculation-runs/{id}/review
POST/GET reports · POST reports/{id}/submit · POST reports/{id}/publish[OWNER]
GET reports/{id}/export?format=pdf|csv|html · GET reports/{id}/readiness-pack.zip (DRAFT, rebuilt each time) · GET dashboard
POST reports/{id}/packs[OWNER] (freeze) · GET packs · GET packs/{id} · GET packs/{id}/files/{name} (manifest names only; audit pack_file_access) · GET packs/{id}/pack.zip (audit pack_download; X-Content-SHA256)
GET scenario/defaults · POST scenario (+ optional FR6 economics: diesel_price_vnd_per_l, electricity_price_vnd_per_kwh, electricity_price_high_vnd_per_kwh, incremental_capex_per_vehicle_vnd)
GET factors(public) · POST factors[ADMIN] · POST factors/{id}/approve[ADMIN] · POST factors/{id}/retire[ADMIN]
GET golden(public) · GET legal(public) · POST assistant/ask(public) · GET audit
```
TGT conventions to add (SPEC §6.3): OpenAPI-generated TS client; cursor pagination; async job endpoints returning job_id; `Idempotency-Key` on import/calc/payment; CSRF protection for cookie auth; rate limit per tenant+route. TGT endpoint catalogue: SPEC §6.4.

## 10. Cross-cutting
| Concern | M1 | TGT |
|---|---|---|
| AuthN | anonymous cookie + tester login | Keycloak OIDC + MFA (Round 2 proposed D-11); fallback partner OIDC if co-hosting exceeds VND 3m/month ceiling |
| AuthZ | 4 roles, `require()` + viewer write block | 9 roles permission matrix + PostgreSQL row policies (2nd tenant boundary) + ShareGrant for bank reviewers (FR5) |
| Audit | global SHA-256 chain, verify scans all rows | keep append-only; add role, correlation_id; consider per-tenant chain/checkpoints (perf) |
| Files | bytes in request, SHA-256 dedupe, macro/EICAR checks | pre-signed upload → quarantine bucket → worker scan → object lock |
| Jobs | synchronous | Round 2: stay synchronous; add bounded workers + PostgreSQL job queue only if T13.9 misses p95 (supersedes SPEC Celery+Redis default — ADR-004) |
| PDF | WeasyPrint | Round 2 decided: WeasyPrint, one HTML template, pinned Linux renderer (CI smoke test). PDF failure → HTML fallback + pack blocked externally |
| i18n | custom context (`lib/i18n.tsx`), vi default, en | SPEC names next-intl; migration optional (decision needed) |
| Observability | `X-Request-ID`, `/health`, Docker/k8s probes | OTel, Prometheus, Grafana, Loki, Tempo, Sentry self-host, Uptime Kuma |
| Secrets | env vars | Vault/OpenBao or VN cloud KMS |

## 11. Deviations M1 vs SPEC (keep until a PLAN task changes them)
SQLite default · sync processing · single `main.py` routes · custom i18n (not next-intl) · no shadcn/ECharts/TanStack/MapLibre · no OpenAPI client generation · npm (not pnpm/Turborepo) · repo layout `glp/api`,`glp/web` (not `apps/*`) · `import_job` REVERTED state added · Readiness Pack before identity (demo order).

## 12. Known architectural hot spots (from code review, 2026-12-03)
H1 `GET /periods` runs full `quality.analyze` per period per call · H2 audit chain global: each write reads last hash across tenants; `/audit` verifies whole table · H3 tester rate limiter in process memory (breaks with >1 replica / restart) · H4 ClamAV fail-open when scanner missing · H5 imports sync with 5 MB cap (GPS volumes will exceed) · H6 publish "DQI<60 needs reason" checks `report.note` from creation, publish endpoint takes no reason · H7 `/assistant/ask` public with no rate limit · H8 Dockerfile Python 3.12 vs local venv 3.14 (VERIFY compatibility in CI).

## 13. ADR index (create under `docs/adr/`)
Round 2 (`docs/ROUND2.md` §4) already fixes: ADR-001 monolith ✔, ADR-003 Keycloak (proposed), ADR-004 Postgres queue-if-needed, ADR-005 WeasyPrint Linux. Write them down.
Planned: ADR-001 modular monolith (SPEC §5) · ADR-002 repo layout migration (keep `glp/api` vs `apps/*`) · ADR-003 identity: Keycloak vs reuse legacy authlib (D-11) · ADR-004 job queue Celery+Redis timing · ADR-005 PDF engine · ADR-006 i18n lib · ADR-007 audit chain scope. None written yet.
