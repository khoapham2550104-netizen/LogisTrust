# PLAN — LogisTrust build plan (derived from SPEC v1.1 §7)

Status lives ONLY in `docs/CHECKPOINT.md` (single source). This file = what/how/done_when.
Columns: `id | task | deps | tools | done_when`. Owner roles: PO=Product Owner, MO=GHG Method Owner, DL=Data Lead, DPO, DEV, QA, LEG=legal, ACC=accountant.
Rule per feature (SPEC §7): migration → model → service → API(OpenAPI) → generated client → UI → tests → staging demo. Each PR: tests, no coverage drop in emissions/quality, ADR if architecture changes.

## Round 2 roadmap (team decision 2026-12, `docs/ROUND2.md`) — this ORDER wins over step numbering
Work top-down; inside a phase pick the first task whose deps are DONE. Each phase ends only when its exit evidence exists (CHECKPOINT `round2`).
| Phase | Order of tasks | Exit evidence |
|---|---|---|
| Q1 Data + Pack | T11.5 → T11.7 → T1.11 → T1.1 → T0.11 → T0.5/T0.6 (L2) → T4.12 | 6/6 fixtures, frozen pack hashes equal after edits, Linux PDF smoke in CI, GLEC label reconciled |
| Q2-S1 Migrate | T1.3 → T1.12 → T2.5 → T1.4 | tests green on Postgres; packs in private object storage; RLS on |
| Q2-S2 Identity + FR6 | T2.1 → T2.2 → T11.8 | OIDC+MFA login; FR6 worked case test |
| Q2-S3 Share + isolation | T11.9 → T11.11 → T2.9 → T13.4 | FR5 acceptance green; 0 driver ids in exports; restore drill RPO/RTO |
| Q2 product (parallel) | T0.10 (15 carriers, 3 banks, 5 pricing commitments) | interview notes + commitments |
| Q2 fix sprint | reserved | – |
| Q3 Pilot | T1.8 → T13.9 → T13.10 → pilot 4 weeks | k6 report, usability + impact results |
| Q4 Commercial | T9.9 → T9.* (L4) → T10.* (L3) | merchant/reconciliation/support sign-off |

## Milestones & gates
| Milestone | After step | Gates | Data |
|---|---|---|---|
| M1 internal demo | 8 | L0 | sample + TEST factors, on staging |
| M2 pilot real data | 8 | L0,L1,L2,L5(isolation+backup) | CSV of 1–2 carriers, approved factors |
| M3 paid | 9 | +L4 | real customers |
| M4 commercial go-live | 13 | L0–L7 (L3 only if connector on) | real customers |
Gates: L0 business model · L1 personal data · L2 methodology/factors · L3 GPS vendor · L4 payment/tax · L5 security · L6 marketing wording · L7 AI. Feature-flag off anything whose gate is not passed.
Critical path to M2: T1.1 → T1.3 → T1.4 → T2.1–T2.5 → T4.2/T4.3 → T7.6(needs L2) → T13.x security subset → pilot.

## Step 0 — Governance (no code) · owner PO
| id | task | deps | tools | done_when |
|---|---|---|---|---|
| T0.1 | PO signs D-01..D-12 (SPEC §9.2) | – | decision log `docs/decisions.md` | each D has value, owner, date |
| T0.2 | Appoint MO, DL, DPO | – | – | names recorded |
| T0.3 | Download GLEC v3.3, read licence; buy ISO 14083 / TCVN | T0.2 | – | licence evidence filed (G8) |
| T0.4 | Method crosswalk GLEC/ISO ↔ glp-method-v1 | T0.3 | – | MO-approved table |
| T0.5 | Candidate factors: QĐ 2626 (DO, TTW) + DCC grid factor; WTT uplift approach | T0.2 | – | candidate list with source + boundary |
| T0.6 | Approve dqi_v1, bands_v1, timeliness N, GPS gap % (D-12) | T0.2 | – | values signed; update constants/tables |
| T0.7 | Data map + vendor/sub-processor list; choose VN cloud provider | T0.2 | – | list + provider chosen (VERIFY candidates in INFRA) |
| T0.8 | Legal memo L0 | – | LEG | gate L0 passed |
| T0.10 | Customer interviews: 15 carriers + 3 banks; seek 5 pricing commitments (VND 4m/month, 10m/Pack) | – | `docs/phong-van-khach-hang.md` | notes filed; commitments counted |
| T0.11 | Reconcile GLEC v3.1 (Round 1) vs v3.3 (UI label) against ISO 14083:2023; fix labels | T0.3 | – | one version label everywhere, MO-signed |
| T0.9 | Send questionnaire to GPS vendors (BA GPS, Viettel V-Tracking) | – | – | sent, tracked |

## Step 1 — Foundations · owner DEV
| id | task | deps | tools | done_when |
|---|---|---|---|---|
| T1.1 | CI pipeline: pytest, ruff, mypy, tsc, next build, gitleaks, Trivy, Semgrep | – | GitHub Actions | PR blocked on failure/secret/high vuln |
| T1.2 | Lint/format config + pre-commit | – | ruff, eslint, prettier, pre-commit | `make lint` clean |
| T1.3 | Alembic baseline from current models; Postgres as default dev DB; tests on SQLite+Postgres | – | Alembic, Testcontainers or CI service | migrations up/down on empty + M1 DB; tests green on both |
| T1.4 | Dev compose: Postgres16+PostGIS+pgvector, Redis, MinIO, Keycloak, ClamAV, Mailpit | – | Docker Compose | `make dev` brings all up |
| T1.5 | Split `main.py` into `glp/modules/*` routers + `glp/core` (no behaviour change) | T1.1 | FastAPI APIRouter | 30 tests green, endpoint list identical |
| T1.6 | OpenAPI → TS client; web uses it | T1.5 | openapi-typescript | CI fails on client drift |
| T1.7 | Structured JSON logs + correlation id + OTel traces/metrics | T1.4 | OpenTelemetry, Prometheus, Grafana, Loki | dashboard shows p95 + errors per route |
| T1.8 | Staging on VN cloud, auto-deploy on merge to main | T1.1,T0.7 | registry (GHCR VERIFY), Docker/Compose on VM | health + one page via full chain on staging |
| T1.9 | `fixtures/` with golden examples + sample CSVs; Makefile targets dev/test/lint | – | make | used by tests |
| T1.11 | Linux PDF smoke test (WeasyPrint on pinned Linux) in pytest + CI | – | pytest, GitHub Actions | `test_linux_pdf_smoke` green in CI |
| T1.12 | Private object storage for immutable exports (packs, raw files); serve by manifest id only | T1.4 | S3-compatible on VN cloud (VERIFY provider), MinIO dev | `reporting._store/_load` backed by bucket; hash re-verified on read |
| T1.13 | Bounded workers + PostgreSQL job queue for PDF/import — ONLY if T13.9 shows p95 miss | T1.3, T13.9 | Postgres `SKIP LOCKED` queue | PDF p95 ≤15 s, import ≤2 min |
| T1.10 | Commit in-progress rebrand (GLP→LogisTrust) + UI rework; decide product name in docs | – | git | working tree clean |

## Step 2 — Identity, org, RBAC, audit · DEV
| id | task | deps | tools | done_when |
|---|---|---|---|---|
| T2.1 | Login via OIDC (decide D-11: Keycloak vs legacy authlib) | T1.4, D-11 | Keycloak, authlib | login/logout/session revoke work |
| T2.2 | MFA mandatory for Owner/Admin/Support; brute-force lockout | T2.1 | Keycloak TOTP | test: no MFA → denied |
| T2.3 | org_members + 9-role permission matrix (SPEC §1.3) in code | T2.1 | – | test every role × endpoint |
| T2.4 | Organization state machine + verification (legal name, MST) | T2.3 | – | DRAFT→ACTIVE flow; screens 2,3 |
| T2.5 | Postgres RLS by org_id | T1.3 | PostgreSQL RLS | GLP-014 green with RLS on |
| T2.6 | Audit: add role, correlation_id; fix H2 (per-tenant chain or checkpoints) | T1.3 | – | chain verify O(new rows) |
| T2.7 | Terms/DPA acceptance versioned | T2.4 | – | stored with version |
| T2.9 | Isolation suite: 2 carriers × 2 reviewers; wrong tenant, out-of-scope file, expiry, revoke from an existing session | T11.9 | pytest | all deny + logged |
| T2.8 | Guest/tester login behind flag; off in prod (`TESTER_LOGIN=0`) | T2.1 | – | prod config test |

## Step 3 — Fleet, depot, devices · DEV
| id | task | deps | tools | done_when |
|---|---|---|---|---|
| T3.1 | Vehicles temporal (valid_from/to), plate unique among active registrations | T1.3 | – | GLP-001 green (exists in M1) |
| T3.5 | Evidence for "verified consumption rate" (Tier B): attachment, source, approver (interview G8) | T1.12 | – | rate change requires evidence |
| T3.2 | Depots/facilities table + screen 6 | T1.3 | – | CRUD + audit |
| T3.3 | gps_devices + vehicle_device_map effective_from/to, overlap rejected | T1.3 | – | overlap test |
| T3.4 | Org profile screen 4 (transport type, routes, depots, period) | T2.4 | – | fields with source + checked_at |

## Step 4 — Data Import Center · DEV
| id | task | deps | tools | done_when |
|---|---|---|---|---|
| T4.1 | Pre-signed upload to quarantine bucket | T1.4 | MinIO/S3, boto3 | file never parsed before scan |
| T4.2 | Async import job (job_id + polling) | T1.4 | Celery+Redis | API returns <1 s for 5 MB file |
| T4.3 | File gate: python-magic MIME, archive bomb, page count; ClamAV fail-closed (fix H4) | T4.1 | ClamAV clamd, python-magic | EICAR blocked; scanner down → reject |
| T4.4 | Raw immutable with object lock | T4.1 | S3 object lock | overwrite attempt fails |
| T4.5 | Mapping profiles + preview before commit | T4.2 | – | saved profile reused |
| T4.6 | `Idempotency-Key` on import | T4.2 | – | replay → same job |
| T4.7 | Units via pint, keep original value/unit | – | pint | GLP-007 green |
| T4.8 | Lat/lon range check + row errors | – | – | GLP-002 green |
| T4.9 | evidence_documents lifecycle (SPEC §3.6) | T4.1 | – | states tested |

Added (interview + Round 2): **T4.10** encoding detection / XLSX guidance (G4) · **T4.11** data-readiness self-check for carriers (G5, FR7) · **T4.12** FR1 validation: unique source IDs, recognised units, nonnegative activity; record source/age/estimate per accepted row (deps T4.6) · **T4.13** import ID (client-supplied idempotency key) for safe retries.

## Step 5 — Normalize & reconcile · DEV + DL
| id | task | deps | tools | done_when |
|---|---|---|---|---|
| T5.1 | gps_events canonical (quality flags VALID/SUSPECT/DUPLICATE/OUT_OF_ORDER/GAP), partition by month | T3.3,T4.2 | PostGIS | GLP-003 green |
| T5.2 | Odometer decrease rule | T5.1 | – | GLP-004 green |
| T5.3 | GPS distance via PostGIS | T5.1 | PostGIS | matches M1 haversine within tolerance |
| T5.4 | trips table (trip → legs) | T1.3 | – | M1 data migrated |
| T5.5 | waybill_legs for multi-drop | T5.4 | – | GLP-008 green |
| T5.6 | Screens 9,10 + route map, coords rounded on display (G9) | T5.4 | MapLibre GL, self-host/VN tiles (VERIFY) | no raw coords in UI |
| T5.7 | plausibility_bands table versioned (DL-approved) | T0.6 | – | GLP-027 green from table |
| T5.8 | Depot fuel stays at depot; stock reconciliation | – | – | GLP-006 + example 5 green (exists M1) |

## Step 6 — Data Quality Center & DQI · DEV + DL
| id | task | deps | tools | done_when |
|---|---|---|---|---|
| T6.1 | Declarative rule registry (code, severity, VN message) | – | – | rules listed via API |
| T6.2 | Exception assignment, evidence attach, comments | T4.9 | – | audit on every action |
| T6.3 | dqi_methods table (move constants) | T1.3,T0.6 | – | report shows dqi_version |
| T6.4 | Property tests: DQI∈[0,100], adding error never raises DQI, deterministic | – | Hypothesis | green (partly M1) |

## Step 7 — Factor Registry & engine · DEV + MO
| id | task | deps | tools | done_when |
|---|---|---|---|---|
| T7.1 | factor_sets + method_versions tables | T1.3 | – | run stores factor_set_version |
| T7.2 | Snapshot stored as object (S3) + hash ref | T4.1 | – | run reproducible from ref |
| T7.3 | emission_results table by dimension (vehicle/trip/customer/lane) | T7.1 | – | dashboard reads table |
| T7.4 | Lineage endpoint + screen 13 | T7.3 | – | result → inputs → raw hash |
| T7.5 | GLP-013 test (factor change after publish) | – | – | green |
| T7.6 | Load real factors after L2 via maker-checker | L2 | – | publish works w/o TEST |
| T7.7 | Tier C (post-MVP) | MO approval | – | – |

## Step 8 — Dashboard & versioned reports · DEV
| id | task | deps | tools | done_when |
|---|---|---|---|---|
| T8.1 | Dashboard by period/vehicle/trip/lane/customer/fuel; always show period, run id, method, factor set, boundary, DQI, estimated share | T7.3 | ECharts (SPEC) | screen 12 criteria |
| T8.2 | GLP-026 warning when estimated share > threshold (threshold VERIFY, PO) | – | – | green |
| T8.3 | Publish takes `reason` when DQI<60 (fix H6) | – | – | API test |
| T8.4 | Banned-words test on UI/PDF ("chứng nhận", "đạt chuẩn GLEC", "đủ điều kiện vay") | – | pytest | green |
| T8.5 | PDF snapshot test | – | pytest | green |
| T8.6 | M1 on staging with sample data + TEST factors | T1.8 | – | demo recorded → milestone M1 |

Added (interview): **T8.7** per-customer report extract (shipper sees only own shipments, G2, P1) · **T8.8** English report PDF/CSV (G3).

## Step 9 — Billing & e-invoice · DEV + ACC
| id | task | deps | tools | done_when |
|---|---|---|---|---|
| T9.1 | Plans/subscriptions (prices = D-06, VERIFY) | D-06 | – | plans from config, not code |
| T9.2 | payment_orders state machine (SPEC §3.6) | T1.3 | – | every invalid pair tested |
| T9.3 | PayOS payment link server-side; keys never in frontend | T9.2,L4 | PayOS API | sandbox link works |
| T9.4 | Webhook: verify signature, unique fingerprint, PAID once | T9.3 | – | GLP-018 green |
| T9.5 | Reconciliation job vs PayOS status | T4.2 | Celery beat | GLP-019 green |
| T9.6 | E-invoice provider integration (provider VERIFY) | L4 | provider API | ACC signs sample invoice |
| T9.7 | Refunds via ticket, PSP-confirmed | T9.4 | – | states tested |
| T9.8 | Screen 19 billing | T9.1 | – | – |
Reuse candidate: `esg-legacy/api/app/payments.py` webhook flow (D-11).

Added (Round 2): **T9.9** billing mock — duplicate valid callbacks → exactly one PAID transition; invalid signature → reject + audit (no real PSP until L4).

## Step 10 — GPS connectors (parallel, blocked by L3) · DEV
| id | task | deps | tools | done_when |
|---|---|---|---|---|
| T10.1 | ProviderAdapter interface + FILE_IMPORT adapter (wrap M1 gps import) | T5.1 | – | file path unchanged |
| T10.2 | First vendor adapter (D-07) | L3 + signed API doc | httpx | GLP-016/017 green vs mock per vendor doc |
| T10.3 | Secrets in Vault; cursor advances only after durable write; backoff; DLQ; silence alert | T10.2 | Vault/OpenBao, Celery | – |
| T10.4 | Screen 7 integrations | T10.2 | – | secrets hidden, revoke works |

Added (interview): **T10.5** mapping templates for common GPS/TMS export files (G4).

## Step 11 — Readiness Pack, scenarios, sharing · DEV + LEG
| id | task | deps | tools | done_when |
|---|---|---|---|---|
| T11.5 | Draft pack clearly labelled; block external use of DRAFT/TEST packs (interview G1) | – | – | draft filename + manifest `DRAFT_PREVIEW`; frozen pack `external_ok=false` with blockers |
| T11.7 | FR4 frozen `PackVersion`: files+manifest stored by SHA-256 outside DB, deterministic ZIP, hash verified before serve, serve by manifest name only, versions v1..n, older → SUPERSEDED, audit freeze/download | – | – | R2-FR4 test: zip + manifest byte-identical after org/vehicle edits |
| T11.8 | FR6 energy-only payback + electricity sensitivity, exclusions disclosed, versioned method | – | Decimal | worked case 2.45/3.75; savings ≤0 → null |
| T11.9 | FR5 ShareGrant + AccessEvent: owner picks reviewer, files of ONE PackVersion with `external_ok`, purpose, expiry; approval audited; revoke; GET checks role+tenant+active grant | T2.1, T11.7, D-08 | – | R2-FR5 owner + reviewer criteria green |
| T11.10 | FR7 evidence checklist per pack + grant-expiry reminders | T11.9 | – | checklist in pack; reminder job |
| T11.11 | Export allowlist + scan: 0 raw driver identifiers / precise GPS in any pack file | T11.7 | pytest | seeded driver fields absent from all pack files |
| T11.6 | Evidence bundle with original source files under access control (interview G9) | T11.9, T1.12 | – | files linked to manifest |
| T11.1 | Investment plan section (vehicles, chargers, quotes upload) | T4.9 | – | 8 sections complete |
| T11.2 | Share grants (D-08): identified recipient, OTP/MFA, TTL, watermark, access log, revoke | D-08,T2.* | – | GLP-020 green, no anonymous path |
| T11.3 | Legal review of pack wording | – | LEG | approved |
| T11.4 | Scenario uses approved factors only (D-10) | T7.6 | – | GLP-022 green (exists M1) |

Note T11.2 is superseded by T11.9 (same goal, Round 2 wording).

## Step 12 — AI assistant · DEV + LEG
| id | task | deps | tools | done_when |
|---|---|---|---|---|
| T12.1 | Source registry (owner, licence, version, URL, checked_at) | – | – | every chunk has metadata |
| T12.2 | Embeddings in pgvector (hybrid with BM25) | T1.4 | pgvector, embedding model (VERIFY self-host) | retrieval eval ≥ PO threshold |
| T12.3 | LLM answer generation | L7 | LLM self-host or API w/o personal data (VERIFY) | AI label, sources, refusal on no evidence |
| T12.4 | Golden Q&A set + eval script | – | pytest | GLP-015 green |
| T12.5 | Rate limit `/assistant/ask` (fix H7) | – | – | 429 test |

## Step 13 — Landing, hardening, go-live · all
| id | task | deps | tools | done_when |
|---|---|---|---|---|
| T13.1 | Landing page (screen 1), L6-approved copy | L6 | Next.js | no banned claims |
| T13.2 | Load test p95 < 3 s on benchmark dataset | T1.8 | k6 | report filed |
| T13.3 | Security: ZAP, IDOR suite, third-party pen test | T2.* | OWASP ZAP | 0 open P0 |
| T13.4 | Backup + restore drill (RPO≤24h, RTO≤8h proposed) | T1.8 | – | minutes signed |
| T13.5 | Runbooks, incident + customer notification process, status page | – | Uptime Kuma | – |
| T13.6 | GLP-025 data deletion workflow | T2.* | – | ticket → legal review → delete/anonymise |
| T13.7 | All GLP-001..027 green on staging | all | CI | milestone M4 |
| T13.8 | Third-party verifier support (role + evidence export) (interview G13) | T11.9 | – | verifier can trace a figure |
| T13.9 | Round 2 perf: p95 reads ≤3 s @5 users; import ≤2 min (150 vehicles, 10,000 rows); PDF p95 ≤15 s; 3 trials, ≥30 timings each | T1.8 | k6, docker stats, JSON logs | report filed |
| T13.10 | Usability (≥4/5 unaided, ease ≥4/5) + impact study (≥10 matched tasks, −50% prep, −25% follow-ups) | pilot | – | results with sample limits flagged |

## Cross-cutting fixes (from code review) — schedule early
**TX.1** cache period analysis per (org, period, data_version) (H1) · **TX.2** move tester rate limiter to DB/Redis (H3) · **TX.3** pin CI Python to Dockerfile version 3.12 and test 3.14 (H8) · **TX.4** decide fate of `esg-legacy/` (keep as reference vs delete; missing `llm_anthropic.py`).
