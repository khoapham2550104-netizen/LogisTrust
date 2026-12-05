# ROUND2 — team decisions from the Round 2 rubric doc (AI-readable digest)

Source: `docs/LogisTrust_Round_2_Technical_Rescored.docx` (RMIT Hack-A-Venture 2026, Round 2, team Tứ Đại Thạch Hầu). This file = compact digest; on doubt, read the docx.
Authority (see AGENTS §1): ROUND2 decides **scope, priority, phase order, targets, infra choices**. SPEC v1.1 still decides **domain rules** (§3) and **gates** (§9). Conflict on a domain rule → SPEC wins + add VERIFY.
Legend: ✅ done in code+test · 🟡 partial · ⬜ todo · ⛔ blocked (gate/decision).

## 1. Features (priority → status → PLAN task)
| FR | Priority | What | Status | Tasks |
|---|---|---|---|---|
| FR1 Intake | High | import trip/fuel/invoice; link source; report errors; skip duplicates; missing headers → reject, 0 rows | ✅ core and keyed retries on score-refinement branch; same request returns prior job and a changed payload returns 409 | T4.6, T4.12, T4.13 |
| FR2 Reconciliation | High | stock+trips reconcile; flag estimates; DQI with component scores + rule versions; critical flag blocks; correction saves actor+reason | ✅ (I6, GLP-027 tests) | T5.*, T6.* |
| FR3 Carbon report | High | CO₂e, tkm, intensity; rerun hash match; TEST factor blocks publish | ✅ demo; real factors ⛔ L2 | T7.6, T8.* |
| FR4 Pack freeze | High | approved v1 files+manifest unchanged after fleet/profile edits | ✅ `PackVersion` (2026-12-05) | T11.7 |
| FR5 Bank handoff | High (planned) | ShareGrant: named reviewer, selected files of ONE PackVersion, purpose, expiry, approval; revoke; deny+log expired/revoked; AccessEvent per GET | 🟡 loopback TEST demo with scoped link and audit; production identity still requires T2.1 and D-08 | T11.9 |
| FR6 EV scenario | Medium | energy-cost payback + electricity-price sensitivity; savings ≤0 → no finite payback; disclose exclusions | ✅ `scenario.economics` (2026-12-05) | T11.8 |
| FR7 Workflow aids | Low | reusable evidence checklists; expiry reminders | 🟡 missing scenario flag, typed reviewer requests and visible grant expiry in demo; automatic reminders planned | T4.11, T11.10 |
| FR8 Integrations | Deferred | GPS/TMS, bank API, PayOS (conditional Q4, SaaS only) | ⛔ L3/L4 | T10.*, T9.* |
| Billing mock | Q4 | duplicate valid callbacks → exactly one paid transition; invalid signature → reject | ⬜ | T9.9 |

## 2. Acceptance criteria (copy into test names/docstrings as `R2-FRx`)
- FR1: valid+duplicate rows → source linked, duplicate skipped. Missing headers → rejected, no rows saved. Validation: required headers, unique source IDs, recognised units, nonnegative activity; record source, age, estimate flag.
- FR2: critical flag → calc blocked. Permitted correction → actor+reason saved.
- FR3: fixed inputs+versions → rerun result hash equal. TEST factor → publish blocked.
- FR4: approved v1 + fleet/profile change → v1 files and manifest identical.
- FR5 reviewer: scoped grant → allowed file returns that version; expired/revoked → deny + log. FR5 owner: reviewer + valid expiry + permitted files → issue+audit only that grant; file outside v1 → reject.
- FR6 worked case (synthetic): 100,000 km/yr; diesel 25 L/100 km × 20,000 VND/L = 500m; EV 85 kWh/100 km × 3,000 = 255m or × 4,000 = 340m; incremental CAPEX 600m → payback 2.45 / 3.75 yr. Exclusions: downtime, maintenance, finance, residual value.
- Missing factor, unit or material activity data → block publication.

## 3. Targets (evaluation plan)
| Dimension | Target | How | Status |
|---|---|---|---|
| Correctness | 6/6 fixtures (diesel 240 kg; alloc 360/300/240; empty return 270; EV 156; stock 450 L; zero tkm) ; rerun hash match; pack identical after edits | pytest | ✅ (test_engine, test_round2) |
| Access control | 0 unauthorised downloads; 0 raw driver identifiers in bank exports; every grant has recipient/purpose/scope/expiry/approval | 2 carriers × 2 reviewers; wrong tenant, out-of-scope file, expiry, revoke from live session; seeded driver fields | 🟡 tenant 404 ✅; grants ⬜; driver scan ⬜ (T11.11) |
| Performance | p95 reads ≤3 s @5 users; import ≤2 min for 150 vehicles/10,000 rows; PDF p95 ≤15 s; RPO ≤24 h; RTO ≤8 h | k6 ×3 trials, ≥30 timings/p95; JSON logs + docker stats; timed restore + hash verify | ⬜ (T13.2, T13.4, T13.9) |
| Usability | ≥4/5 finish unaided; median ease ≥4/5; reviewer traces a baseline figure + flags missing item | observe 2 operators, analyst, owner, reviewer | ⬜ (T13.10) |
| Impact/demand | prep time −50%; follow-ups −25%; ≥80% unique rows pass unaided (Q3 exit); ≥1 carrier accepts VND 4m/month | ≥10 matched tasks, counterbalanced | ⬜ (T0.10, T13.10) |
Release blockers: numeric error, Pack drift, unauthorised access.

## 4. Architecture decisions (team, Round 2)
- Next.js + FastAPI **modular monolith**, one image (matches as-is).
- PostgreSQL (replace demo SQLite) + **private object storage** for immutable exports; serve by manifest ID, never by supplied path; TLS + encryption at rest. Now: local content-addressed dir `DATA_DIR/packs/<sha256>` (🟡 → object storage at T1.12).
- Python Decimal + version register (as-is). VERIFY: reconcile Round 1 "GLEC v3.1" vs UI label "v3.3" against ISO 14083:2023 (T0.11).
- **Keycloak OIDC + MFA**; roles authorised in FastAPI (= D-11 proposed). If Keycloak+API memory exceeds the infra ceiling → evaluate partner OIDC.
- WeasyPrint, one HTML template, **pinned Linux renderer** (PDF failed on Windows in Round 1 test).
- API: POST imports with import ID (safe retry); POST approval publishes PackVersion for one CalculationRun after hashes verify; GET file checks role+tenant+active ShareGrant and logs AccessEvent; **PostgreSQL row policies** as 2nd tenant boundary; export allowlisted fields; omit precise GPS.
- Scaling: if PDF/import latency fails → bounded workers + **PostgreSQL job queue** (not Celery/Redis by default). Toward 3,000 vehicles: pool connections, cache versioned factors, grants on primary, stateless replicas by measured p95.
- Hosting: **Viettel Cloud** (Linux, PostgreSQL, storage, backup; partner region approval) — quote needed (VERIFY). Proposed ceiling **VND 3m/month**. Recovery: image redeploy + hash check.
- Legal cross-check named in doc (VERIFY text with LEG): Law 91/2025/QH15 (personal data), Decree 356/2025/NĐ-CP (minimise driver location), Circular 64/2024/TT-NHNN (Open API, bank-led). Carrier permission to share a Pack is recorded separately from any personal-data basis.

## 5. Commercial (proposal, not signed — D-06)
VND 4m/month recurring reporting at ~150 vehicles; VND 10m per financing Pack. Pilot: 1–2 VN carriers with exportable records + near-term vehicle purchase, 1 bank reviewer, one period. Bank keeps the credit decision.

## 6. Phases (process order)
| Phase | Effort | Exit evidence | PLAN tasks |
|---|---|---|---|
| Q1 Data + Pack | 8 pw (data+backend) | factors & fixtures verified; Pack frozen; Linux PDF smoke; re-export hashes equal after edits | T0.11, T0.5/T0.6, T11.7 ✅, T1.11 ✅, T1.1 ✅(min), T11.5 ✅ |
| Q2 Controlled sharing | 12 pw (backend, UI, product) | S1 migrate data (T1.3, T2.5, T1.12); S2 OIDC + FR6 (T2.1, T2.2, T11.8 ✅); S3 isolation + restore tests (T2.9, T13.4); interview 15 carriers + 3 banks; 5 pricing commitments; FR5 (T11.9, T11.11); reserve 1 fix sprint | see PLAN §Round 2 |
| Q3 Limited pilot | 8 pw | 4-week pilot after release checks; signed scope; reconciled invoicing; proxy results labelled if bank slips | T13.9, T13.10, T1.8 |
| Q4 Commercial | 6 pw | subscriptions after merchant/reconciliation/support sign-off; partner APIs only with agreed specs | T9.*, T9.9, T10.* |
Process: 2-week sprints, weekly review, GitHub Projects + Actions. Budget VND 241m–346m (reforecast if paid Q3 slips). Two-sprint overrun → defer integrations.

## 7. Risks (owner, gate)
| Risk | L/I | Mitigation |
|---|---|---|
| Scope error / disclosure | M/H | approve purpose+retention; tenant isolation tests; revoke on incident (backend+product, Q2) |
| Emissions / factor rights | H/H | verify units, scope, fixtures, factor reuse terms in Q1; hold live output if unresolved (data lead) |
| Pack drift / broken export | H/H | frozen hashes + Linux PDF; if PDF fails keep internal CSV/ZIP, block external (backend, Q1) — implemented: `pdf_failed` → `external_ok=false` |
| Bank delay / low demand | H/H | one checklist with a reviewer; WTP validation; carrier-only path (product, Q2–Q3) |
| Format drift / slow import | M/H | versioned mappings, golden-file benchmark; quarantine batch, request standard CSV (backend, Q3) |
| Billing / staff capacity | M/H | invoice manually while testing billing; defer integrations after 2-sprint overrun (product, Q3–Q4) |
