# CHECKPOINT — single source of progress truth

Update rules: edit statuses in place; append ONE line to `handoff_log` per work session; never delete history lines. Task ids → `docs/PLAN.md`.
Status codes: `DONE` · `PART` (partly in M1, gap noted) · `DOING(owner,date)` · `TODO` · `BLK(<gate/decision>)` · `UNK` (no evidence in repo — ask PO, VERIFY).

```yaml
snapshot:
  date: 2026-12-05
  git: {remote: "github.com/khoapham2550104-netizen/LogisTrust", branch: main, last_commit: "581fc2f push specification", uncommitted: "Round 2 Q1 build: PackVersion freeze, FR6 payback, CI, docs (see handoff_log 2026-12-05)"}
  milestone: "M1 functionally complete LOCALLY; Round 2 phase Q1 in progress (code exit items done; data/factor items open)"
  tests: "glp/api: 37/37 pass (pytest, 2026-12-05, local py3.14). web: 0 tests; next build+tsc OK. CI: .github/workflows/ci.yml (py3.12 + node22) — not yet run on GitHub"
  run_modes_working: [run-local.sh, docker compose, k8s/minikube, cloudflared quick tunnel]
  demo_result_sample: "3941.7 kgCO2e, 34696 tkm, 113.6 gCO2e/tkm, DQI 89.3 (README; TEST factors)"

round2:   # docs/ROUND2.md — phase order from PLAN "Round 2 roadmap"
  current_phase: Q1
  Q1_exit:
    fixtures_6_of_6: DONE        # tests/test_engine.py
    pack_frozen_hash_equal_after_edits: DONE   # tests/test_round2.py::test_fr4_*
    linux_pdf_smoke: DONE        # test_linux_pdf_smoke; CI on ubuntu-24.04 pending first run
    factors_verified: BLK(L2)    # T0.5/T0.6
    glec_label_reconciled: TODO  # T0.11 VERIFY v3.1 vs v3.3
  FR: {FR1: PART, FR2: DONE, FR3: PART, FR4: DONE, FR5: TODO, FR6: DONE, FR7: TODO, FR8: BLK, billing_mock: TODO}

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
  render_demo_code: DONE  # Hosted form accepts Render copy/paste formatting; live access needs owner code.
  ui_visual_refinement: DONE(Codex,2026-12-07)
  ui_forest_scroll: DONE(Codex,2026-12-07)
  ui_bilingual_motion: DONE(Codex,2026-12-07)
  ui_plain_language: DONE(Codex,2026-12-07)
  T0.1: UNK
  T0.2: UNK
  T0.3: UNK
  T0.4: UNK
  T0.5: PART  # candidates seeded: TEST-DIESEL, TEST-ELECTRICITY (APPROVED, is_test), VN-GRID-2022 (DRAFT, CO2-only, boundary unclassified)
  T0.6: PART  # proposed values in code: dqi_v1, bands_v1, GPS gap 15%, timeliness 30d — not signed
  T0.7: UNK
  T0.8: UNK
  T0.9: UNK
  T0.10: TODO  # 15 carriers + 3 banks; 5 pricing commitments (Q2)
  T0.11: TODO  # VERIFY GLEC v3.1 vs v3.3
  T1.1: PART  # minimal CI (pytest + next build/tsc). Missing: ruff, mypy, gitleaks, Trivy, Semgrep
  T1.2: TODO
  T1.3: PART  # Postgres works via DATABASE_URL (psycopg3); no Alembic; ad-hoc SQLite add-column migrate
  T1.4: TODO
  T1.5: TODO
  T1.6: TODO
  T1.7: PART  # X-Request-ID middleware only
  T1.8: TODO
  T1.9: PART  # golden cases in main.py /golden + tests; sample data in samples.py; no fixtures/ dir, no Makefile
  T1.10: DONE  # committed in 581fc2f
  T1.11: DONE  # test_linux_pdf_smoke + CI apt libs
  T1.12: PART  # content-addressed local dir DATA_DIR/packs/<sha256>, hash re-verified on read; no object storage yet
  T1.13: TODO  # conditional on T13.9
  T2.1: TODO
  T2.2: TODO
  T2.3: PART  # OWNER/ANALYST/VIEWER/ADMIN enforced server-side
  T2.4: TODO
  T2.5: TODO
  T2.6: PART  # global hash chain exists; no role/correlation_id fields
  T2.7: TODO
  T2.8: PART  # TESTER_LOGIN flag exists
  T2.9: TODO
  T3.1: PART  # unique plate + change history; no temporal validity
  T3.2: TODO  # depot only as string depot_ref
  T3.3: PART  # device→vehicle assignment at GPS import, remap blocked; no effective dates
  T3.4: PART  # settings: legal_name, tax_id, transport_type
  T3.5: TODO
  T4.1: TODO
  T4.2: TODO
  T4.3: PART  # type/size/macro/EICAR/UTF-8 checks; ClamAV optional, fail-open
  T4.4: PART  # raw saved to DATA_DIR/raw/<sha256>; no object lock
  T4.5: TODO
  T4.6: PART  # same file hash+template → reuse job (no header)
  T4.7: PART  # explicit unit map kg/t/L, original kept; no pint
  T4.8: PART  # range check implemented; GLP-002 not tagged in tests
  T4.9: TODO
  T4.10: TODO
  T4.11: TODO
  T4.12: PART  # required headers ✅ (missing → FAILED, 0 rows, test_fr1_*); duplicates skipped ✅; unit map ✅; nonnegative 🟡; per-row source/age VERIFY
  T4.13: PART  # same file hash reuses job; no client import-ID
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
  T8.7: TODO  # P1 per-customer extract
  T8.8: TODO
  T9.1: BLK(D-06)
  T9.2: TODO
  T9.3: BLK(L4)
  T9.4: TODO
  T9.5: TODO
  T9.6: BLK(L4)
  T9.7: TODO
  T9.8: TODO
  T9.9: TODO
  T10.1: PART
  T10.2: BLK(L3)
  T10.3: BLK(L3)
  T10.4: BLK(L3)
  T10.5: TODO
  T11.1: PART  # 8-part ZIP + manifest exists; no quotes upload
  T11.2: SUPERSEDED  # → T11.9
  T11.3: TODO
  T11.4: PART  # GLP-022 green; D-10 unsigned
  T11.5: DONE  # draft filename -BAN-NHAP, manifest DRAFT_PREVIEW + draft_notice; frozen pack external_ok/blockers
  T11.6: TODO
  T11.7: DONE  # PackVersion model, POST /reports/{id}/packs (OWNER), GET /packs, /packs/{id}, /packs/{id}/files/{name}, /packs/{id}/pack.zip; UI on /readiness
  T11.8: DONE  # scenario.economics, method energy-only-payback-v1; UI fields; prices never prefilled
  T11.9: PART  # scope, expiry, revocation and audit in loopback TEST demo; production remains gated by T2.1 and D-08
  T11.10: PART  # local evidence checklist, requests and visible expiry warning; automated reminders remain planned
  T11.11: TODO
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
  T13.8: TODO
  T13.9: TODO
  T13.10: TODO
  TX.1: TODO
  TX.2: TODO
  TX.3: PART  # CI pins 3.12 (Dockerfile); local 3.14 also green; no matrix yet
  TX.4: TODO

acceptance_cases:   # SPEC §8.2; GREEN = tagged test passing
  GREEN: [GLP-001, GLP-005, GLP-007, GLP-008, GLP-009, GLP-010, GLP-011, GLP-012, GLP-014, GLP-021, GLP-022, GLP-024, GLP-027]
  CLAIMED_UNTAGGED: [GLP-006, GLP-023]   # README says covered; add case id to tests (VERIFY)
  PARTIAL_NO_TEST: [GLP-002, GLP-003, GLP-015]
  ROUND2_GREEN: [R2-FR1-missing-headers, R2-FR4-freeze, R2-FR4-tamper, R2-FR4-roles-tenant, R2-FR6-worked-case, R2-FR6-nonpositive, R2-Q1-linux-pdf]
  ROUND2_TODO: [R2-FR5-owner, R2-FR5-reviewer, R2-driver-id-scan, R2-perf, R2-restore, R2-billing-mock]
  TODO: [GLP-004, GLP-013, GLP-025, GLP-026]
  BLOCKED: {GLP-016: L3, GLP-017: L3, GLP-018: S9, GLP-019: S9, GLP-020: D-08}

decisions:   # SPEC §9.2 — none recorded in repo
  D-01: OPEN
  D-02: OPEN
  D-03: "IMPLEMENTED as proposed default (Tier A > B > EST); unsigned"
  D-04: OPEN
  D-05: OPEN
  D-06: PROPOSED  # Round 2: VND 4m/month (~150 vehicles) + VND 10m/Pack — to validate (T0.10), not signed
  D-07: OPEN
  D-08: PROPOSED  # Round 2: named reviewer + scoped files + purpose + expiry + revoke + AccessEvent; recorded transfer fallback
  D-09: "IMPLEMENTED as proposed (no benchmark); unsigned"
  D-10: OPEN
  D-11: PROPOSED  # Round 2: Keycloak OIDC + MFA, roles in FastAPI; fallback partner OIDC if > 3m/month ceiling
  R2-infra: PROPOSED  # Viettel Cloud; PostgreSQL + private object storage; Postgres job queue (only if p95 fails); WeasyPrint pinned Linux; RLS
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
  - Frozen pack files live on local disk DATA_DIR/packs; losing the volume = integrity_error on download (by design: never serve wrong bytes). Needs backup (T13.4) / object storage (T1.12)
  - Pack content 01-ho-so-doanh-nghiep.json includes tax_id; 02 includes plates — allowlist review needed before bank sharing (T11.11)
  - docs/Part-II-Technical-Documentation.md pricing/infra statements conflict with ROUND2 (4m/month, Viettel Cloud, Keycloak) — reconcile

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
  - GLEC version: Round 1 doc says v3.1, UI says v3.3 — which is used? (T0.11)
  - Viettel Cloud quote vs VND 3m/month ceiling; partner region approval
  - Exact legal text of Law 91/2025/QH15, Decree 356/2025/NĐ-CP, Circular 64/2024/TT-NHNN as cited in Round 2 (LEG verify)
  - Who approves a pack for external use when report is PUBLISHED but issues exist (e.g. pdf_failed)? Currently blocked automatically

next_actions:   # ordered by PLAN "Round 2 roadmap"; pick first whose deps are met
  1: "human: review + commit Round 2 Q1 changes; push → confirm CI green on GitHub (T1.1/T1.11)"
  2: "T0.11 data lead: reconcile GLEC v3.1 vs v3.3 label (VERIFY) ; T0.5/T0.6 factors → L2"
  3: "T4.12 FR1 validation gaps: nonnegative activity everywhere, per-row source/age/estimate fields + tests"
  4: "T1.1 complete CI: ruff + gitleaks (+ Trivy/Semgrep)"
  5: "Q2-S1: T1.3 Alembic + Postgres tests → T1.12 object storage → T2.5 RLS"
  6: "Q2-S2: T2.1/T2.2 Keycloak OIDC + MFA (D-11 proposed)"
  7: "Q2-S3: T11.9 FR5 ShareGrant/AccessEvent → T11.11 driver-id scan → T2.9 isolation → T13.4 restore"
  8: "T0.10 product: interviews 15 carriers + 3 banks, 5 pricing commitments (parallel, Q2)"
  9: "T4.3 ClamAV fail-closed + T12.5 rate-limit assistant (small, security)"

handoff_log:   # append: date | who | tasks touched | result | next
  - "2026-12-03 | Claude (AI) | audit of repo; tests run 30/30 | created docs/Part-II-Technical-Documentation.md | –"
  - "2026-12-04 | Claude (AI) | docs only | created AGENTS.md, CLAUDE.md, docs/{ARCHITECTURE,PLAN,CHECKPOINT,STACK,INFRA}.md; no code changed | next_actions #1"
  - "2026-12-05 | Claude (AI) | ROUND2 digest; T11.5,T11.7,T11.8,T1.11 DONE; T1.1,T4.12 PART | docs/ROUND2.md; PLAN Round 2 roadmap + new tasks; PackVersion freeze API+UI; FR6 payback; .github/workflows/ci.yml; tests 37/37 | next_actions #1"
  - "2026-12-05 | Codex + Antigravity | score-refinement | local FR5/FR7 handoff, import IDs and 38 Windows API tests; production identity and staging stay open | keep D-08 and T2.1 pending"
  - "2026-12-06 | Codex | Render demo code | normalize browser paste and Render environment value consistently; 40 Windows API tests pass | verify live entry with the owner"
  - "2026-12-07 | Codex | UI visual refinement from main eb2bdf5 | original light/dark palette, responsive dashboard/forms/tables, static build and tsc pass, 38 Windows API tests pass, browser checks 320–1440 px | local preview"
  - "2026-12-07 | Codex | Forest background and scroll presentation | original 57 color declarations, existing interaction and API expressions matched, static build and tsc pass, 38 Windows API tests pass, verified 320–1440 px | local preview on 8095"
  - "2026-12-07 | Codex | Bilingual UI and motion | 507 matching VI/EN keys, 57 colors and 69 API/file expressions preserved, 26 route-language checks at 320 px, report state and scroll retained, build and TypeScript pass, 38 Windows API tests pass | local preview on 8096"
  - "2026-12-07 | Codex | Plain-language UI | document checklist and hidden exact CSV headers, grouped quality issues and next steps, clearer report and EV messages; static build, TypeScript, 38 Windows API tests and browser sample checks pass | local preview on 8096; hosted demo unchanged"
```
