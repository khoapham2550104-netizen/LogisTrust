# AGENTS.md — entrypoint for AI agents & collaborators (LogisTrust / GLP)

Compact by design. Legend: `M1`=current code state · `SPEC`=spec v1.1 · `VERIFY`=unconfirmed, do not treat as fact · `→`=then/produces.

## 0. Read order (stop when you have enough)
1. `docs/CHECKPOINT.md` — where we are, what to do next. ALWAYS read first.
2. `docs/PLAN.md` — task list (IDs `T<step>.<n>`), deps, done-criteria. Section "Round 2 roadmap" = the ORDER to work in.
2b. `docs/ROUND2.md` — team's Round 2 decisions: FR1–FR8 priorities, acceptance criteria, targets, infra choices, phases Q1–Q4.
3. `docs/ARCHITECTURE.md` — as-is vs target, modules, data model, API, invariants.
4. `docs/STACK.md` — tools/tech used + planned. `docs/INFRA.md` — APIs, hosts, env vars, secrets.
5. SPEC: `Green Logistics Platform — Đặc tả hoàn chỉnh & Pipeline xây dựng (v1.1).md` (Vietnamese, ~72 KB). Read only the § you need.
6. `README.md` — run/demo instructions (Vietnamese).

## 1. Source-of-truth order (on conflict, higher wins)
SPEC §3 rules & §9 gates > hard invariants below > `docs/ROUND2.md` (scope, priority, phase order, targets, infra) > `docs/ARCHITECTURE.md` > code comments > README.
If SPEC is silent/ambiguous → do NOT invent: add item to CHECKPOINT `open_questions` with tag VERIFY.

## 2. Product in one paragraph
B2B SaaS for VN domestic road-freight carriers: import fleet/trip/waybill/fuel/electricity/GPS CSV/XLSX → reconcile → quality exceptions + DQI → deterministic emission calc on frozen snapshot (GLEC v3.3 / ISO 14083 reference) → versioned reports (PDF/CSV) → Green Fleet Financing Readiness Pack. Three outputs kept separate: Carbon Report, DQI, Readiness Pack. NOT a certifier, NOT credit decision, NOT marketplace/escrow. Brand: renaming GLP → "LogisTrust" (in progress).

## 3. Repo map
```
glp/api/glp/        FastAPI app (python pkg "glp")   ← main product
  main.py           all routes /api/v1 (single file, 761 lines) + static mount
  core.py           session/tenant, roles, ApiError, audit hash-chain, state machine
  emissions.py      PURE engine (Decimal, no I/O)    dqi.py PURE   scenario.py PURE
  ingestion.py      7 templates, file gate, row validation, revert
  quality.py        period analysis, 12 exception rules, plausibility bands
  reporting.py      runs, snapshot/hash, reports, PDF/CSV/HTML, readiness pack
  knowledge.py      BM25 assistant + legal library   samples.py demo data   seed.py factors
  models.py db.py config.py
glp/api/tests/      pytest (37 tests, all pass @ 2026-12-05); test_round2.py = Round 2 acceptance
glp/web/src/        Next.js 16 static-export UI (12 pages, vi/en)
esg-legacy/         OLD ESG app, reference only (SPEC §5.3 reuse candidates). Do not modify.
k8s/ scripts/ Dockerfile docker-compose.yml   deploy/run
docs/               these docs + Part-II-Technical-Documentation.md (academic write-up)
graphify-out/       generated knowledge graph (ignored by git)
```

## 4. Commands
```bash
cd glp/api && .venv/bin/python -m pytest -q          # backend tests (must stay green)
bash scripts/dev.sh                                  # API :8000 (reload) + Next dev :3000
bash scripts/run-local.sh                            # static UI + API on :8080, prints tester admin code
docker compose up -d --build                         # :8080
cd glp/web && STATIC_EXPORT=1 npx next build         # also runs tsc
```
CI: `.github/workflows/ci.yml` (pytest on py3.12 + WeasyPrint libs; next build). No lint config yet (PLAN T1.1–T1.2).

## 5. HARD INVARIANTS (never break; each has a test or SPEC ref)
- I1 Engine/DQI/scenario are pure: no DB/IO; `float` refused; `Decimal` + ROUND_HALF_EVEN; write 1000 not 1,000 in code (SPEC G11).
- I2 tkm=0 → intensity None/"N/A", never 0, never divide.
- I3 Never use rated payload as cargo mass. Never split depot fuel evenly across vehicles. Purchase ≠ consumption (consumption = open + purchases − close).
- I4 Empty legs keep emissions; allocation share-of-tkm; Σ allocated == total (property test).
- I5 WTW must not be summed with WTT/TTW; missing valid factor → block (or labelled ESTIMATE).
- I6 HIGH exceptions block calculation; no serious exception auto-closes; every resolve needs reason ≥5 chars + audit.
- I7 Run = frozen snapshot + snapshot_hash + result_hash; re-run must reproduce hash. Method/DQI/bands are versioned: changing formula = new version, never edit published.
- I8 PUBLISHED report immutable; correction = new run + version, old → SUPERSEDED.
- I9 TEST factors computable but NEVER publishable. Factor approve: approver ≠ creator, unit matches energy, boundary WTW.
- I10 Tenant & role come only from server session, never body/URL. Cross-tenant id → 404 + `security_cross_tenant` audit (GLP-014). Viewer: no writes.
- I11 Audit is append-only hash chain; every write/transition logs actor + reason.
- I12 Wording: no "chứng nhận"/"certified", no "đủ điều kiện vay", no industry average (GLP-024). Disclaimer on every artefact.
- I13 Assistant never indexes tenant data / GPS / driver data (GLP-015); always shows AI notice + sources.
- I14 GPS: never used as calc km; coordinates not shown in UI; >150 km/h jumps dropped; declared vs GPS km gap >15% → exception.
- I15 Data residency (SPEC §4.3): real customer data only on VN-hosted infra. Demo hosts abroad = sample data only.
- I17 A frozen PackVersion is immutable: files stored by SHA-256, served only by manifest name, hash re-verified before serving; mismatch → `integrity_error`, never serve bytes. Draft pack (`/reports/{id}/readiness-pack.zip`) is always labelled draft. (R2-FR4 tests)
- I18 Never prefill fuel/electricity prices or CAPEX: FR6 economics only from user input; payback for savings ≤0 is null. (R2-FR6 tests)
- I16 Secrets never in repo/logs/frontend. `admin.txt`, `*admin-code*`, `.env` are ignored — keep it so.

## 6. Conventions
- API: REST `/api/v1`, JSON, error `{code,message,details,request_id}` with stable `code`; header `X-Request-ID`. User-facing messages Vietnamese; web maps codes → English (`glp/web/src/lib/api.ts`).
- Time: source = Asia/Ho_Chi_Minh (UTC+7), store UTC (`ingestion.VN_OFFSET`). Period = `YYYY-MM`.
- Numbers in API = machine format strings (`"12345.6"`); UI formats per locale (`glp/web/src/lib/fmt.ts`).
- State changes only via `core.transition()` (declared TRANSITIONS table).
- New rule/threshold → put in a versioned constant/table, never inline magic number.
- Tests: add/keep acceptance case ID (`GLP-0xx`) in test name or docstring.
- Frontend = display only; business decisions on server.

## 7. Workflow for any agent/collaborator
1. Read CHECKPOINT → pick the first `TODO` task in `next_actions` whose deps are DONE (or the one assigned to you).
2. Mark it `DOING (owner, date)` in CHECKPOINT before starting.
3. Implement: migration → model → service → API → UI → tests (SPEC §7 rule). Keep pytest green.
4. Meet the task's `done_when` in PLAN. If you could not, mark `PART` + reason.
5. Update CHECKPOINT: task status, `acceptance_cases`, `known_issues`, append one line to `handoff_log`. Update ARCHITECTURE/STACK/INFRA if you changed structure, deps, or env vars.
6. Unknown fact? Add to `open_questions` with VERIFY — never guess values (prices, legal articles, vendor APIs, factor values).
7. Commit only when the human asks. Never commit secrets. Never touch `esg-legacy/` except to read.

## 8. Don't
- Don't refactor `main.py` into modules and change behaviour in the same change.
- Don't add a foreign SaaS sub-processor (analytics, error tracking, LLM, maps) without a gate L1/L7 note.
- Don't code against GPS vendor endpoints without signed API docs (gate L3).
- Don't load real emission-factor values without gate L2 approval record.
