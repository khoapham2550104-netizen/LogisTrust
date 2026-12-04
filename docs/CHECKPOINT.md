# CHECKPOINT — single source of progress truth

Update rules: edit statuses in place; append ONE line to `handoff_log` per work session; never delete history lines. Task ids → `docs/PLAN.md`.
Status codes: `DONE` · `PART` (partly in M1, gap noted) · `DOING(owner,date)` · `TODO` · `BLK(<gate/decision>)` · `UNK` (no evidence in repo — ask PO, VERIFY).

```yaml
snapshot:
  date: 2026-12-04
  git: {remote: "github.com/khoapham2550104-netizen/LogisTrust", branch: main, last_commit: "bd163d1 Init (2026-11-14)", uncommitted: "rebrand GLP→LogisTrust + UI rework, 28 files; .gitignore admin.txt"}
  milestone: "M1 functionally complete LOCALLY; M1 not formally met (no staging, gate L0 unknown)"
  tests: "glp/api: 30/30 pass (pytest, 2026-12-03). web: 0 tests. CI: none"
  run_modes_working: [run-local.sh, docker compose, k8s/minikube, cloudflared quick tunnel]
  demo_result_sample: "3941.7 kgCO2e, 34696 tkm, 113.6 gCO2e/tkm, DQI 89.3 (README; TEST factors)"

steps:   # summary per SPEC step
  S0_governance: UNK
  S1_foundations: PART   # Postgres via DATABASE_URL, X-Request-ID; no CI/Alembic/compose stack/staging
  S2_identity: PART      # 4 of 9 roles, anonymous tenants, no login/MFA/RLS
  S3_fleet: PART
  S4_import: PART        # sync, local raw store, no object storage/preview
  S5_normalize: PART
  S6_quality_dqi: PART   # works; config as code constants
  S7_engine_factors: PART  # engine DONE; registry DONE-demo; no factor_sets/results tables; real factors BLK(L2)
  S8_reports: PART       # DONE locally; staging demo missing
  S9_billing: TODO
  S10_gps_connectors: BLK(L3)   # file import only
  S11_readiness: PART    # pack+scenario+plan DONE; sharing BLK(D-08)
  S12_assistant: PART    # BM25 only; LLM BLK(L7)
  S13_golive: TODO

tasks:
  T0.1: UNK
  T0.2: UNK
  T0.3: UNK
  T0.4: UNK
  T0.5: PART  # candidates seeded: TEST-DIESEL, TEST-ELECTRICITY (APPROVED, is_test), VN-GRID-2022 (DRAFT, CO2-only, boundary unclassified)
  T0.6: PART  # proposed values in code: dqi_v1, bands_v1, GPS gap 15%, timeliness 30d — not signed
  T0.7: UNK
  T0.8: UNK
  T0.9: UNK
  T1.1: TODO
  T1.2: TODO
  T1.3: PART  # Postgres works via DATABASE_URL (psycopg3); no Alembic; ad-hoc SQLite add-column migrate
  T1.4: TODO
  T1.5: TODO
  T1.6: TODO
  T1.7: PART  # X-Request-ID middleware only
  T1.8: TODO
  T1.9: PART  # golden cases in main.py /golden + tests; sample data in samples.py; no fixtures/ dir, no Makefile
  T1.10: DOING(unassigned,2026-12-03)  # changes present but uncommitted
  T2.1: TODO
  T2.2: TODO
  T2.3: PART  # OWNER/ANALYST/VIEWER/ADMIN enforced server-side
  T2.4: TODO
  T2.5: TODO
  T2.6: PART  # global hash chain exists; no role/correlation_id fields
  T2.7: TODO
  T2.8: PART  # TESTER_LOGIN flag exists
  T3.1: PART  # unique plate + change history; no temporal validity
  T3.2: TODO  # depot only as string depot_ref
  T3.3: PART  # device→vehicle assignment at GPS import, remap blocked; no effective dates
  T3.4: PART  # settings: legal_name, tax_id, transport_type
  T4.1: TODO
  T4.2: TODO
  T4.3: PART  # type/size/macro/EICAR/UTF-8 checks; ClamAV optional, fail-open
  T4.4: PART  # raw saved to DATA_DIR/raw/<sha256>; no object lock
  T4.5: TODO
  T4.6: PART  # same file hash+template → reuse job (no header)
  T4.7: PART  # explicit unit map kg/t/L, original kept; no pint
  T4.8: PART  # range check implemented; GLP-002 not tagged in tests
  T4.9: TODO
  T5.1: PART  # gps_points: dup/null-island/>150km/h; no partition, no quality enum
  T5.2: TODO
  T5.3: PART  # haversine float in quality.gps_km
  T5.4: TODO
  T5.5: PART  # shipments.drop_leg; no waybill_legs table
  T5.6: PART  # /operations page, no map (coords intentionally hidden)
  T5.7: PART  # BANDS constant
  T5.8: DONE
  T6.1: PART  # RULES dict (12 rules)
  T6.2: TODO
  T6.3: PART  # DQI_METHODS constant
  T6.4: DONE
  T7.1: PART  # factor_set_version column only
  T7.2: PART  # snapshot JSON in row
  T7.3: TODO
  T7.4: TODO
  T7.5: TODO
  T7.6: BLK(L2)
  T7.7: TODO  # post-MVP
  T8.1: PART  # dashboard trend + latest run
  T8.2: TODO
  T8.3: TODO  # bug H6
  T8.4: TODO
  T8.5: TODO
  T8.6: TODO
  T9.1: BLK(D-06)
  T9.2: TODO
  T9.3: BLK(L4)
  T9.4: TODO
  T9.5: TODO
  T9.6: BLK(L4)
  T9.7: TODO
  T9.8: TODO
  T10.1: PART
  T10.2: BLK(L3)
  T10.3: BLK(L3)
  T10.4: BLK(L3)
  T11.1: PART  # 8-part ZIP + manifest exists; no quotes upload
  T11.2: BLK(D-08)
  T11.3: TODO
  T11.4: PART  # GLP-022 green; D-10 unsigned
  T12.1: PART
  T12.2: TODO
  T12.3: BLK(L7)
  T12.4: TODO
  T12.5: TODO
  T13.1: TODO
  T13.2: TODO
  T13.3: TODO
  T13.4: TODO
  T13.5: TODO
  T13.6: TODO
  T13.7: TODO
  TX.1: TODO
  TX.2: TODO
  TX.3: TODO
  TX.4: TODO

acceptance_cases:   # SPEC §8.2; GREEN = tagged test passing
  GREEN: [GLP-001, GLP-005, GLP-007, GLP-008, GLP-009, GLP-010, GLP-011, GLP-012, GLP-014, GLP-021, GLP-022, GLP-024, GLP-027]
  CLAIMED_UNTAGGED: [GLP-006, GLP-023]   # README says covered; add case id to tests (VERIFY)
  PARTIAL_NO_TEST: [GLP-002, GLP-003, GLP-015]
  TODO: [GLP-004, GLP-013, GLP-025, GLP-026]
  BLOCKED: {GLP-016: L3, GLP-017: L3, GLP-018: S9, GLP-019: S9, GLP-020: D-08}

decisions:   # SPEC §9.2 — none recorded in repo
  D-01: OPEN
  D-02: OPEN
  D-03: "IMPLEMENTED as proposed default (Tier A > B > EST); unsigned"
  D-04: OPEN
  D-05: OPEN
  D-06: OPEN   # price explicitly undecided in SPEC
  D-07: OPEN
  D-08: OPEN   # M1 = self-download pack only
  D-09: "IMPLEMENTED as proposed (no benchmark); unsigned"
  D-10: OPEN
  D-11: OPEN   # legacy esg app uses same stack (FastAPI+Next); auth via authlib/Google
  D-12: "PROPOSED values in code; unsigned"

gates:   # SPEC §9.1 — no evidence in repo for any
  L0: UNK
  L1: UNK
  L2: UNK
  L3: NOT_STARTED
  L4: NOT_STARTED
  L5: NOT_STARTED
  L6: NOT_STARTED
  L7: NOT_STARTED

known_issues:   # see ARCHITECTURE §12
  - H1 /periods recomputes analysis per period (perf)
  - H2 global audit chain; /audit verifies full table (perf, contention)
  - H3 tester admin rate limit in memory
  - H4 ClamAV fail-open when scanner absent
  - H5 sync import, 5 MB cap (GPS scale)
  - H6 DQI<60 reason read from report.note, not at publish
  - H7 /assistant/ask public, no rate limit
  - H8 Docker Python 3.12 vs local .venv Python 3.14
  - esg-legacy/api/app/llm.py imports missing llm_anthropic.py
  - .gitignore entry for admin.txt not yet committed (admin.txt itself untracked — keep it that way)

open_questions:   # VERIFY — need human answers; do not guess
  - Team members, roles (PO/MO/DL/DPO), and target dates per milestone
  - Final product name: LogisTrust vs Green Logistics Platform (code partly renamed)
  - VN cloud provider for staging/prod; budget
  - Pricing tiers (D-06); e-invoice provider; PayOS merchant account status
  - First GPS vendor (D-07) and whether API docs exist
  - Identity approach (D-11): Keycloak vs reuse legacy auth
  - Keep or delete esg-legacy/ (TX.4)
  - Is the GitHub repo private? (contains spec + legal analysis)
  - Real WTW diesel factor source and WTT method (gate L2)

next_actions:   # ordered; pick first whose deps are met
  1: "T1.10 human: review & commit rebrand/UI work (or split commits)"
  2: "T0.1/T0.2 PO: answer open_questions, sign D-01..D-12, appoint MO/DL/DPO"
  3: "T1.1+T1.2 add GitHub Actions CI + ruff/eslint configs (no behaviour change)"
  4: "T1.3 Alembic baseline + run tests on Postgres"
  5: "TX.3 pin Python version in CI; fix any 3.12/3.14 diff"
  6: "T1.4 dev docker-compose stack"
  7: "T1.5 split main.py into module routers (pure refactor, 30 tests stay green)"
  8: "T2.1 after D-11: OIDC login; then T2.2–T2.5"
  9: "T4.3 ClamAV fail-closed + T12.5 rate-limit assistant (small, security)"
  10: "T0.5/T0.6 MO+DL: factor candidates & thresholds → unblock T7.6 (L2)"

handoff_log:   # append: date | who | tasks touched | result | next
  - "2026-12-03 | Claude (AI) | audit of repo; tests run 30/30 | created docs/Part-II-Technical-Documentation.md | –"
  - "2026-12-04 | Claude (AI) | docs only | created AGENTS.md, CLAUDE.md, docs/{ARCHITECTURE,PLAN,CHECKPOINT,STACK,INFRA}.md; no code changed | next_actions #1"
```
