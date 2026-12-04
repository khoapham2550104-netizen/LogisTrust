# PART II: Technical Documentation — LogisTrust

> **Project context used throughout this part**
>
> | Item | Value |
> | --- | --- |
> | Product | **LogisTrust** (formerly *Green Logistics Platform*, GLP): a B2B SaaS that turns a road-freight carrier's fleet, trip, waybill, fuel, charging and GPS records into an auditable carbon report, a Data Quality Index (DQI) and a Green Fleet Financing Readiness Pack. |
> | Problem | Vietnamese domestic road-freight carriers, mostly SMEs, are increasingly asked by shippers, 3PLs and green-credit lenders for Scope 3 transport emissions (kgCO2e, gCO2e/tkm). Today their data sits in spreadsheets, fuel invoices and GPS exports. Producing a defensible figure takes days of manual work, and the result usually can't be traced back to its source records. |
> | Target zone | Vietnam: Vietnamese-first UI (English second), UTC+7 source data, VND, Vietnamese tax IDs, Vietnamese emission factors and legal references, data hosted in Vietnam. |
> | Business model | B2B SaaS subscription tiered by fleet size, collected through PayOS with LogisTrust as seller of record. No wallet, escrow or pass-through payments. The pilot is free; pricing tiers are hypotheses pending decision D-06. `[VERIFY-02]` |
> | Starting point | An internal demo (milestone **M1**) already exists: FastAPI + Next.js, 7 import templates, emission engine, DQI, versioned reports, Readiness Pack, and **30 automated tests, all passing**. |
> | Team & duration (assumed) | **4 people, 12 weeks** (7 Dec 2026 – 28 Feb 2027), taking M1 to a **paid-pilot-ready M3**. `[VERIFY-01]` |

> **⚠ Verification register: remove this box before submission.**
> Statements tagged `[VERIFY-xx]` are **assumptions or estimates, not facts taken from the repository**. Each must be confirmed or replaced by the author. Everything else is either evidenced in the codebase (M1) or explicitly labelled as a *proposed design* that is not yet implemented.
>
> | Tag | What needs checking | Why it is uncertain | Where it is used |
> | --- | --- | --- | --- |
> | VERIFY-01 | Team size (4), role split, 12-week window and start date | Not in the codebase; taken from the template example | Context, §4.2 |
> | VERIFY-02 | Subscription tiers and prices (990,000 / 2,900,000 VND per month) | Pricing decision D-06 is open in the spec; these figures are placeholders for a hypothesis | §1.3 US-05, §3.1 I6 |
> | VERIFY-03 | Infrastructure cost estimates (≤ 6 M VND/month) and the choice of Vietnamese cloud provider | No quote obtained; order-of-magnitude estimate only | §2.2, §2.6 |
> | VERIFY-04 | Pilot scale: 2 carriers, ≤ 100 vehicles, ~3,000 legs and ~1,200 fuel rows per month | No pilot partner is identified in the repository | §2.5 A1, §2.6, §3.1 |
> | VERIFY-05 | Manual baseline of "2–5 days" to prepare a report | Not measured; must come from carrier interviews | §3.1 H4/U1 |
> | VERIFY-06 | Lunar New Year 2027 dates (≈ 4–12 Feb) and the planned team capacity | Check against the official 2027 holiday schedule | §4.2, §4.3 O2 |
> | VERIFY-07 | Resource figures for tools (Keycloak ≈ 1 GB RAM, GlitchTip ≈ 1 GB, self-hosted Sentry ≈ 16 GB, Chromium image ≈ 300 MB) | Typical vendor guidance, not measured on this project | §2.4 |
> | VERIFY-08 | PayOS behaviour and parameters (10 s timeout, 3 retries, 7-day grace period, 5-min reconciliation) | Billing is **not implemented**; these are proposed parameters to check against PayOS documentation | §1.3 US-05, §2.5 |
> | VERIFY-09 | Legal and regulatory references (data residency, AI transparency, e-invoice rules) | Cited from the spec v1.1, which itself flags several as unverified (§9.3); needs legal review | §2.4, §2.5, §4.3 |
> | VERIFY-10 | "About 70% of the functional core already runs" | Author's estimate based on the feature list, not a measured figure | §2.6 |
> | VERIFY-11 | Performance targets (P1–P4) and accuracy targets (C4–C7, U2–U4, I1–I6) | Proposed targets; no measurement exists yet. Only C1, C2, C3, C8 and U5 have M1 evidence | §3.1 |
> | VERIFY-12 | Tooling for team communication (Slack, Zalo) and project tracking | Team preference, not in the repository | §4.1 |
> | VERIFY-13 | Availability of a WTW diesel factor source and the WTT uplift approach | Depends on the method owner and the gate L2 decision | §2.5, §4.3 T1 |
>
> **Proposed design, not yet in code** (described as target behaviour, not as existing features):
> - OIDC/MFA via Keycloak
> - PostgreSQL + Alembic in production
> - Worker queue and object storage
> - Fail-closed antivirus with error code `scan_unavailable`
> - PayOS billing and e-invoicing
> - Observability stack and CI/CD pipeline
> - Per-tenant audit chains and caching
>
> M1 currently uses anonymous cookie tenants, SQLite by default, synchronous processing, and has no CI.

---

## 1. Functional Requirements

### 1.1 Feature Prioritization (MoSCoW)

The prioritisation follows one business argument. **A carrier pays for a number that a third party (shipper, 3PL, lender) will accept.** So the Must-haves are the features without which the number is either wrong or impossible to defend: tenant isolation, traceable import, quality gating, a deterministic engine with governed emission factors, and versioned reports. Features that *monetise* or *extend* that number (billing, the financing pack, scenarios, GPS reconciliation) are Should-haves. They matter for revenue but depend on the core being trusted first. Convenience features are Could-haves. Anything that needs an unmet legal or partner gate is a Won't-have for now.

#### Must-have (pilot cannot start without them)

| ID | Feature | Purpose | Expected outcome | Why it is a Must |
| --- | --- | --- | --- | --- |
| F-01 | Multi-tenant workspace, OIDC login with TOTP MFA, 4-role RBAC (Owner, Analyst, Viewer, Factor Admin) | Real customer data enters the system in the pilot | Every query is tenant-scoped on the server; a cross-tenant ID guess returns 404 and logs a security event | M1 uses anonymous cookie tenants, which is fine for demos but unacceptable once real fuel invoices and customer names are stored. A single leak would end the pilot and the brand. |
| F-02 | Fleet registry | Canonical list of vehicles (type, payload, fuel, verified consumption rate) | Duplicate plates are rejected rather than silently overwritten; every change keeps a reason history | Every emission figure is attributed to a vehicle. Without a clean registry, allocation is meaningless. |
| F-03 | Data Import Center (7 CSV/XLSX templates) | Ingest carriers' existing exports with no API integration | Row-level errors can be downloaded as CSV; raw files are immutable and keyed by SHA-256; re-uploading the same file is idempotent; a bad import can be reverted with a reason | Carriers' data lives in Excel. File import is the cheapest acquisition channel and makes onboarding independent of GPS vendors. |
| F-04 | Normalisation and reconciliation (trip legs, fuel ledger, Tier A/B activity data) | Convert heterogeneous records into per-vehicle, per-period activity data | Tier A (measured fuel or stock reconciliation) is preferred over Tier B (km × verified rate); purchase invoices are never treated as consumption | Methodological correctness (GLEC v3.3 / ISO 14083 alignment) is the product. |
| F-05 | Data Quality Center (12 exception rules, HIGH severity blocks calculation) | Stop wrong numbers before they are computed | Missing cargo mass, missing energy data, out-of-band consumption (e.g. 400 L/250 km), negative stock and missing factors all block a run until a named person resolves them with a reason | The core promise is *defensibility*; silent auto-fixes would destroy it. |
| F-06 | DQI v1 (5 weighted components, versioned) | Tell the reader how much to trust the figure | DQI from 0 to 100 with bands at 80 and 60, weighted by kgCO2e contribution, stored with its formula version | Buyers of the report (shippers, lenders) need a quality signal. It also gives carriers a concrete improvement target. |
| F-07 | Emission engine and Factor Registry with maker-checker | Compute E = activity × EF, tkm per leg, intensity, shipment allocation | Decimal-only arithmetic; WTW + WTT double counting is blocked; TEST factors can be computed but never published; a factor creator cannot approve their own factor | One wrong published figure is the costliest defect a carbon-reporting product can ship. |
| F-08 | Calculation runs with frozen snapshot, `snapshot_hash` and `result_hash` | Reproducibility | Re-running a stored snapshot yields a byte-identical result hash | Auditors and lenders must be able to re-derive any published number. |
| F-09 | Versioned Carbon Report and dashboard (PDF/CSV/HTML with SHA-256) | Deliverable that the customer pays for | Lifecycle DRAFT → REVIEW → PUBLISHED; a correction creates v+1 and marks the old version SUPERSEDED; boundary, method, factor and DQI versions are printed on the report | This is the revenue-bearing output (Output A). |
| F-10 | Tamper-evident audit log (append-only, hash chain) | Accountability for every write and resolution | Who did what, when and why is verifiable; chain integrity is checked on read | Maker-checker and exception resolution are only meaningful if they are provable. |

#### Should-have (important for revenue; scheduled after the core is hardened)

| ID | Feature | Purpose | Expected outcome | Why Should, not Must |
| --- | --- | --- | --- | --- |
| F-11 | Green Fleet Financing Readiness Pack (ZIP + SHA-256 manifest) | Package baseline, fleet list, transition scenario and green-taxonomy cross-walk for lenders | One-click 8-part pack with no credit conclusion | It differentiates LogisTrust from generic carbon calculators, but its value depends on lender uptake, which the pilot has not yet validated. |
| F-12 | Fleet transition scenario simulator (diesel → EV) | Quantify ΔkgCO2e/year and CAPEX per tCO2e avoided | Results labelled as a scenario, with an uncertainty range and inputs taken only from the user | It strengthens the financing story; it is not needed to produce the report. |
| F-13 | SaaS billing via PayOS and e-invoice | Turn pilot users into paying customers (M3) | Signed webhook verification; PAID is set exactly once; a reconciliation job runs; e-invoice is issued per tax rules | The pilot is free, so billing is needed only at its end. Building it first would invert the risk order. |
| F-14 | GPS file reconciliation | Cross-check declared km against GPS-derived km | Legs that differ by more than 15% become a MEDIUM exception; jumps above 150 km/h are discarded; coordinates are never displayed | It improves DQI plausibility, but GPS data is not used directly in the calculation. |
| F-15 | Bilingual UI (vi/en) with locale-aware number formats | Serve Vietnamese operators and foreign-owned shippers/lenders | Vietnamese format `12.345,6` and English format `12,345.6`; machine format in the API | Most pilot users read Vietnamese; English matters for report recipients. |

#### Could-have (nice to have; only if capacity remains)

| ID | Feature | Purpose | Expected outcome |
| --- | --- | --- | --- |
| F-16 | Subcontracted transport reporting | Lets 3PL-type customers report outsourced legs | tkm = km × t; carrier-supplied intensity; reported separately from own-fleet totals |
| F-17 | Documentation assistant (BM25 retrieval) and legal library | Self-service answers about methods, templates and regulations | Every answer cites its sources; refuses to answer when evidence is missing; labelled as AI |
| F-18 | Improvement plan | Turn DQI gaps into concrete actions (e.g. "add dispensing logs for 51C-100.03") | A ranked list of actions tied to data signals |
| F-19 | OCR of fuel receipts (self-hosted) | Reduce manual entry | Deferred until import volume proves the need |

#### Won't-have for now (explicitly out of scope, with the gate that unlocks each)

| ID | Feature | Reason |
| --- | --- | --- |
| W-01 | Live GPS vendor API connectors | Needs signed API documentation and a proof of concept per vendor (legal gate L3) |
| W-02 | Share grants to identified bank recipients | Decision D-08 is open; the pilot uses a self-downloaded pack instead |
| W-03 | Industry benchmarks or averages | No representative dataset yet (D-09); showing one would be misleading |
| W-04 | Generative LLM assistant | AI-transparency and cross-border data review (gate L7) has not been passed |
| W-05 | Tier C (tkm × default intensity) for own fleet, certification claims, wallet/escrow | Methodologically weaker, legally prohibited for this product, or outside the seller-of-record model |

### 1.2 Traceability Matrix

| Feature ID | Problem Statement / User Need | Business Objective | Priority |
| --- | --- | --- | --- |
| F-01 | "Our fuel invoices and customer list must not leak to competitors using the same platform." | Earn the trust needed to receive real data; prerequisite for every paid contract | Must |
| F-02 | "We have 40 trucks across two depots; plates and payloads are inconsistent across spreadsheets." | One clean registry cuts onboarding time per customer | Must |
| F-03 | "We can export Excel from our TMS and fuel card portal, but we have no developers." | Zero-integration onboarding, so customer acquisition cost stays low | Must |
| F-04 | "Fuel is bought for the depot tank, not per truck; how do we attribute it?" | Methodologically defensible numbers, so reports are accepted by shippers | Must |
| F-05 | "We don't know which of our records are wrong until a customer challenges the figure." | Prevent costly published errors; protect the brand | Must |
| F-06 | "A lender asked how reliable our number is." | A quality signal differentiates us from spreadsheet calculators | Must |
| F-07 | "Which emission factor should we use, and who approved it?" | Governance that auditors accept; the path to SFC-style certification | Must |
| F-08 | "Can you reproduce last quarter's figure exactly?" | Auditability, which justifies a premium over consultants | Must |
| F-09 | "Our shipper wants monthly gCO2e/tkm per lane and per customer." | Core paid deliverable; drives subscription renewal | Must |
| F-10 | "Who changed this exception and why?" | Compliance evidence; supports enterprise sales | Must |
| F-11 | "The bank wants a baseline and transition plan before discussing a green loan." | Upsell, and the green-finance positioning | Should |
| F-12 | "If we replace 3 diesel trucks with EVs, what do we save, and at what CAPEX?" | Engagement beyond compliance; feeds F-11 | Should |
| F-13 | "We need a VAT e-invoice to expense the subscription." | Revenue collection (M3) | Should |
| F-14 | "Drivers' declared km look inflated." | Higher DQI; cost-control value for operators | Should |
| F-15 | "Our foreign shipper needs the report in English." | Serve multinational shippers' supply chains | Should |
| F-16 | "Half of our volume is subcontracted." | Expand the market to 3PLs | Could |
| F-17 | "What does Tier B mean? Which decree applies?" | Lower support cost per customer | Could |
| F-18 | "What should we fix first to improve our DQI?" | Retention through improvement loops | Could |
| F-19 | "We still have paper receipts." | Reduce onboarding effort for low-digitalisation carriers | Could |

### 1.3 User Stories and BDD Acceptance Criteria

Roles: **Data Analyst** (ANALYST), **Business Owner** (OWNER), **Factor Administrator** (ADMIN), **Read-only Auditor** (VIEWER), **Prospect/Guest** (anonymous demo tenant).

---

#### US-01: Import monthly fuel data (Data Analyst) — F-03, F-04

> *As a data analyst at a carrier, I want to upload our monthly fuel export as it comes from our fuel card portal, so that I can see exactly which rows are unusable and fix only those.*

```gherkin
Scenario: Valid file with one duplicated invoice
  Given my organisation has 42 vehicles in the fleet registry
    And I upload "fuel_2026-12.xlsx" for template "fuel" with 1,240 rows
    And invoice "HD-1002" appears twice in the file
  When the import job finishes
  Then the job status is "COMPLETED_WITH_WARNINGS"
    And 1,239 fuel transactions are stored and "HD-1002" exists exactly once
    And the row error list contains code "duplicate_row" for the second "HD-1002"
    And I can download the row errors as CSV
    And the raw file is stored immutably under its SHA-256 hash

Scenario: Re-uploading the same file does not duplicate data (idempotency)
  Given "fuel_2026-12.xlsx" was imported successfully as job 17
  When I upload the identical file again for template "fuel"
  Then the response returns job 17 with "reused": true
    And no new fuel transactions are written

Scenario: Macro-enabled or oversized file is rejected before parsing (negative)
  Given I select "fuel_2026-12.xlsm", which contains a VBA project
  When I upload it
  Then the API responds 422 with code "macro_found"
    And no raw file, job rows or transactions are persisted
  Given I select a 7 MB CSV and the upload limit is 5 MB
  When I upload it
  Then the API responds 413 with code "file_too_large"

Scenario: Antivirus daemon is unavailable (third-party/infra failure) [proposed; M1 currently skips the scan when no scanner is installed]
  Given virus scanning is configured as mandatory ("VIRUS_SCAN=clamd")
    And the ClamAV daemon does not respond within 120 seconds
  When I upload a valid CSV
  Then the import is rejected with code "scan_unavailable" (fail-closed)
    And an alert is raised to the on-call engineer
    And the user is told to retry later; nothing is stored
```

#### US-02: Calculate and publish a period report (Business Owner) — F-05, F-07, F-08, F-09

> *As the owner of a carrier, I want to publish an official monthly carbon report only when the data is clean and the factors are approved, so that I never send a figure to a shipper that I later have to retract.*

```gherkin
Scenario: Open HIGH exception blocks the calculation (negative)
  Given period "2026-12" has an exception "RATE_OUT_OF_BAND" for vehicle "51C-100.03"
    (400 L over 250 km for a TRUCK_HEAVY, band 25–40 L/100 km)
    And the exception status is "OPEN"
  When I request a calculation run for "2026-12"
  Then the API responds 409 with code "blockers_open"
    And no calculation run is created

Scenario: Clean data with approved factors is published
  Given all HIGH exceptions for "2026-12" are resolved with a reason of at least 5 characters
    And an APPROVED, non-TEST WTW diesel factor is valid for December 2026
    And the run's DQI is 86.4
  When I create a report, submit it for review and publish it
  Then the report status is "PUBLISHED" with version 1
    And the PDF export carries an "X-Content-SHA256" header
    And the report states boundary "ROAD_FREIGHT_WTW", method "glp-method-v1", the factor code and version, and "dqi_v1"

Scenario: Run that used TEST factors cannot be published (negative)
  Given the only diesel factor valid for "2026-12" is "TEST-DIESEL" (is_test = true)
  When I try to publish the report
  Then the API responds 409 with code "test_factors"
    And the report remains in status "REVIEW"

Scenario: Correction after publication (edge case)
  Given report v1 for "2026-12" is "PUBLISHED"
    And a missing waybill is imported and a new run is completed
  When I create a report from the new run
  Then report v2 is created in "DRAFT"
    And v1 transitions to "SUPERSEDED" and remains downloadable unchanged
    And both transitions are written to the audit chain
```

#### US-03: Govern emission factors (Factor Administrator) — F-07, F-10

> *As a method administrator, I want every emission factor to be created by one person and approved by another, so that no single person can change the numbers that customers publish.*

```gherkin
Scenario: Creator cannot approve their own factor (negative)
  Given I am signed in as Factor Admin "admin#31"
    And I created factor "VN-DO-WTW-2026" v1 with status "DRAFT"
  When I approve factor "VN-DO-WTW-2026" v1
  Then the API responds 409 with code "maker_checker"
    And the factor stays "DRAFT"

Scenario: Factor with wrong boundary or unit fails the approval checks (negative)
  Given factor "VN-GRID-2022" v1 has unit "kgCO2/kWh" and boundary "CHƯA PHÂN LOẠI" (unclassified), as seeded in M1
    And I am a different Factor Admin "admin#32"
  When I approve it
  Then the API responds 409 with code "factor_invalid"
    And the details list "unit must be kgCO2e/kWh" and "method computes WTW; the boundary must be WTW"

Scenario: Brute-force protection on privileged sign-in (edge case)
  Given 5 failed Factor Admin sign-in attempts from one IP within 15 minutes
  When a 6th attempt is made, even with the correct code
  Then the API responds 429 with code "too_many_attempts"
    And every attempt, successful or not, is recorded in the audit log
```

#### US-04: Inspect without modifying (Read-only Auditor) — F-01, F-10

> *As an internal auditor, I want to read every report and its evidence without being able to change anything, so that my review is independent.*

```gherkin
Scenario: Viewer cannot write, even by calling the API directly (negative)
  Given I am signed in with role "VIEWER"
  When I send POST /api/v1/calculation-runs with {"period": "2026-12"}
  Then the API responds 403 with code "forbidden_role"
    And no run is created
  When I send GET /api/v1/reports
  Then the API responds 200 with my organisation's reports

Scenario: Guessing another tenant's report ID (security edge case)
  Given report 512 belongs to organisation B
    And I belong to organisation A
  When I request GET /api/v1/reports/512/export?format=pdf
  Then the API responds 404 "not_found", indistinguishable from a non-existent ID
    And an audit event "security_cross_tenant" with target "reports:512" is written for organisation A
```

#### US-05: Pay for the subscription (Business Owner, third-party dependency) — F-13

> *Proposed behaviour; billing is not implemented in M1. Amounts and parameters: `[VERIFY-02]` `[VERIFY-08]`.*

> *As an owner, I want to pay the monthly subscription by bank QR through PayOS and receive a VAT e-invoice, so that the cost is properly expensed.*

```gherkin
Scenario: Browser shows success but the webhook has not arrived (PSP latency)
  Given I created order "LT-2027-0142" for 2,900,000 VND
    And PayOS redirects my browser to the return URL with status "PAID"
  When no verified webhook has been received
  Then the order remains "PAYMENT_PENDING"
    And the subscription is not activated from the return URL alone
    And the reconciliation job queries PayOS within 5 minutes and activates the subscription only when PayOS confirms

Scenario: Webhook replay does not double-charge (idempotency)
  Given a webhook for paymentLinkId "pl_8f2" with reference "FT2701" was processed and the order is "PAID"
  When the same signed webhook is delivered again
  Then the response is 200
    And the order transitions to PAID exactly once, and exactly one e-invoice request exists

Scenario: PayOS is unavailable when creating a payment link (outage)
  Given the PayOS API times out (no response in 10 seconds) three times with exponential backoff (1 s, 2 s, 4 s)
  When I click "Pay now"
  Then I see "Payment provider is temporarily unavailable, please retry in a few minutes"
    And the order stays "CREATED" with a single orderCode, so a later retry reuses it
    And the current subscription period is not interrupted, because service has a 7-day grace period
```

#### US-06: Try the product before signing up (Prospect/Guest) — F-09, F-05

> *As a prospect, I want to see a complete report built from realistic sample data in one click, so that I understand the value before sharing my own data.*

```gherkin
Scenario: One-click full sample
  Given I open LogisTrust for the first time and receive an empty demo workspace
  When I click "Load sample and score"
  Then 7 templates are imported through the normal import pipeline
    And report v1 shows 3,941.7 kgCO2e, 34,696 tkm, 113.6 gCO2e/tkm and DQI 89.3
    And every page is watermarked "TEST / ILLUSTRATIVE ONLY"

Scenario: Clicking again does not inflate versions (edge case)
  Given the sample has already been loaded and reported
  When I click "Load sample and score" again
  Then the import jobs are reused (identical file hashes)
    And no additional report versions are created for periods that already have one
```

---

## 2. Implementation & Architecture

### 2.1 Architectural Pattern and High-Level Diagram

**Pattern: a modular monolith with a layered core and a pure computational kernel. It is deployed as one application container plus a small number of supporting services, all inside a single Vietnamese-hosted environment.**

- **Modular:** domain modules (Identity, Import, Quality, Engine, Factor Registry, Reporting, Billing, Assistant, Audit) live in one FastAPI codebase. They interact through Python interfaces, not over the network.
- **Layered:** each request passes through four layers in order:
  1. API (validation, authorisation)
  2. Domain services (orchestration, state machines)
  3. Pure kernel (emission engine, DQI, scenario: no I/O, Decimal only)
  4. Persistence
- **Pure kernel:** the engine takes a snapshot dictionary and returns a result. This makes it deterministic, property-testable and extractable later, for example for third-party certification of the calculation engine.
- **Asynchronous edge:** heavy jobs (PDF rendering, Readiness Pack ZIP, large GPS imports) move to a worker that consumes a PostgreSQL-backed job queue. Interactive requests never wait on them.

```mermaid
flowchart LR
    subgraph CLIENT["Client tier - carrier staff on desktop and 4G mobile"]
        UI["Next.js 16 static SPA<br/>vi / en, responsive 390-1440 px"]
    end

    subgraph VNENV["Vietnam-hosted pilot environment"]
        RP["Reverse proxy<br/>Caddy - TLS, request limits"]
        subgraph API["FastAPI modular monolith - REST JSON under /api/v1"]
            IAM["Identity and RBAC<br/>tenant guard"]
            IMP["Import Center<br/>7 templates"]
            QC["Normalisation and<br/>Data Quality Center"]
            ENG["Emission engine + DQI<br/>pure library, Decimal"]
            FR["Factor Registry<br/>maker-checker"]
            REP["Runs, Reports,<br/>Readiness Pack"]
            BIL["Billing"]
            KB["Assistant and legal library<br/>BM25 retrieval"]
            AUD["Audit log<br/>hash chain"]
        end
        WK["Job worker<br/>PDF, ZIP, large imports"]
        KC["Keycloak<br/>OIDC + TOTP MFA"]
        AV["ClamAV daemon"]
        PG[("PostgreSQL 16<br/>tenant-scoped data + job queue")]
        OS[("S3-compatible object storage<br/>raw files, reports, packs")]
        OBS["Observability<br/>Prometheus, Grafana, Loki, GlitchTip, Uptime Kuma"]
    end

    PAY["PayOS<br/>payment links + webhooks"]
    EINV["E-invoice provider"]
    GPS["GPS vendor APIs<br/>post-pilot, gate L3"]

    UI -->|HTTPS| RP
    RP --> IAM
    IAM -.->|OIDC| KC
    IAM --> IMP
    IAM --> QC
    IAM --> REP
    IAM --> FR
    IAM --> BIL
    IAM --> KB
    IMP -->|scan stream| AV
    IMP -->|raw by SHA-256| OS
    IMP --> PG
    QC --> PG
    REP -->|frozen snapshot| ENG
    FR --> PG
    REP --> PG
    REP -->|enqueue job| PG
    PG -->|SKIP LOCKED poll| WK
    WK -->|PDF, ZIP + hash| OS
    BIL -->|create link| PAY
    PAY -->|signed webhook| RP
    BIL -->|issue invoice| EINV
    IMP --> AUD
    QC --> AUD
    REP --> AUD
    FR --> AUD
    AUD --> PG
    API -.->|metrics, logs, errors| OBS
    GPS -.->|future connector| IMP
```

### 2.2 Architectural Justification (Decision Matrix)

Scores range from 1 (poor) to 5 (excellent) **for this team (4 people), this phase (pilot of 2 carriers and up to 100 vehicles) and this budget (infrastructure capped at about 6 M VND/month)** `[VERIFY-01]` `[VERIFY-03]` `[VERIFY-04]`. The scores are the author's qualitative judgement, not measurements.

| Criterion (weight) | **Modular monolith (chosen)** | Microservices (10 services, as in spec v1.0) | Serverless (FaaS + managed DB/queue) |
| --- | --- | --- | --- |
| Development speed (30%) | **5**: one repo, one deploy, in-process calls; already proven at M1 | 2: service contracts, inter-service auth and distributed tracing before any feature work | 3: fast for CRUD, but WeasyPrint and ClamAV need custom runtimes or layers |
| Cost (25%) | **5**: 1 VM + managed Postgres | 2: per-service runtime and an orchestrator (Kubernetes) from day one | 3: cheap when idle, but Vietnamese clouds offer limited FaaS, and global FaaS breaks data residency |
| Scalability (15%) | 3: vertical scaling first, then stateless horizontal replicas behind the proxy | **5**: independent scaling per service | 4: automatic, subject to cold starts and DB connection limits |
| Maintainability (20%) | **4**: module boundaries enforced by package structure and tests; the pure kernel is isolated | 3: clean boundaries but high operational surface for 4 people | 2: logic scattered across functions; local reproduction is hard |
| Latency (10%) | **5**: no network hops between modules | 3: chatty calls (quality → engine → reporting) add hops | 2: cold starts of 1–3 s for Python with native PDF dependencies |
| **Weighted score** | **4.6** | 2.6 | 2.8 |

**Decision.** The modular monolith wins because the pilot's dominant risks are *methodological correctness* and *time-to-pilot*, not throughput. Microservices would spend most of the 12 weeks on plumbing. Serverless conflicts with Vietnam data residency, because the FaaS ecosystems of domestic providers are immature, and with the native PDF/antivirus stack.

The scalability penalty is bounded by two properties. The kernel is already a pure library, so it can be extracted. Web replicas are stateless once the only in-process state is removed: the in-memory sign-in throttle moves to Postgres or Redis (§2.6).

### 2.3 Component Breakdown

| Component | Responsibility | Key design rules | Collaborates with |
| --- | --- | --- | --- |
| **Frontend** (Next.js 16, React 19, Tailwind 4, static export) | 12 screens: Overview, Import, Fleet, Trips & fuel, Data quality, Reports, Green finance, Settings, Methods & factors, Factor admin, Legal, Assistant | Display only, with no business decisions; locale-aware formats; the server's error codes (e.g. `blockers_open`) are mapped to translated messages; served as static files from the same origin, so there is no CORS and the cookie is same-site | API over same-origin REST |
| **API layer / gateway** (FastAPI) | Validation (Pydantic), authentication, RBAC, tenant scoping, standard error envelope `{code, message, details, request_id}`, `X-Request-ID` correlation | Tenant and role are always taken from the server-side session, never from the body or URL; Viewer writes are blocked centrally; `owned()` returns 404 across tenants and logs a security event | Keycloak, all domain modules |
| **Import Center** | File gate (type, size, macro, encoding, antivirus) → immutable raw by SHA-256 → per-template row validation → typed records → row error report | Units converted only through explicit mappings (kg → t), keeping the original value; UTC+7 converted to UTC on ingestion; ambiguous numbers such as "1.234,5" alongside "1,234.5" are rejected | ClamAV, object storage, Quality |
| **Normalisation and Data Quality Center** | Builds per-vehicle period activity in this order: Tier A (measured, or stock reconciliation: opening + purchases − closing), then Tier B (km × verified rate), then estimate (only with a reason); emits exceptions | 12 rules across HIGH/MEDIUM/INFO; HIGH blocks runs; no serious exception closes itself; resolutions require a reason and are audited | Engine (preview DQI), Reporting |
| **Core logic: emission engine, DQI, scenario** (pure Python library) | E = AD × EF; tkm per leg using the remaining mass on multi-drop trips; vehicle emissions allocated to legs by vehicle-km (empty legs included) and to shipments by share of tkm; intensity = N/A when tkm = 0 | `float` is refused; Decimal with ROUND_HALF_EVEN; WTW + WTT is blocked; methods versioned (`glp-method-v1`, `dqi_v1`, `bands_v1`); no I/O | Called only by Reporting with a frozen snapshot |
| **Factor Registry** | Versioned factors with unit, boundary, gas coverage, geography, validity, source and licence | Maker-checker: the approver differs from the creator; unit must match the energy type; WTW only; TEST factors cannot be published | Quality (validity check), Reporting |
| **Reporting** | Run = snapshot + `snapshot_hash` → engine → `result_hash` + DQI; report lifecycle state machine; PDF/CSV/HTML; Readiness Pack (8 parts + manifest) | Published reports are immutable; a correction creates a new version; every artefact carries a SHA-256; disclaimer forbids certification and credit wording; no industry average | Engine, worker, object storage |
| **Billing** (pilot weeks 8–10) | Orders, PayOS payment links, webhook verification, reconciliation job, e-invoice issuance | The return URL is never treated as proof of payment; uniqueness on (provider, paymentLinkId, reference); API keys never reach the frontend | PayOS, e-invoice provider |
| **Assistant and legal library** | BM25 retrieval over public method documents, templates and legal summaries | Never indexes tenant data; answers include citations; refuses below a relevance threshold; shows an "AI" notice | Static knowledge base |
| **Audit** | Append-only events chained by SHA-256 (prev_hash → hash) | Every write, resolution, sign-in and export is recorded with actor (`role#session`) | All modules |
| **Database** (PostgreSQL 16) | Tenant-scoped relational data, JSON snapshots and results, job queue | Composite indexes on `(org_id, period)`; Alembic migrations; RLS added before M4 as a second line of defence | All modules |
| **Object storage** (S3-compatible, hosted in Vietnam) | Raw uploads, generated PDFs and ZIPs | Object lock for raw files; keys are content hashes | Import, worker |
| **Third-party integrations** | PayOS, e-invoice provider, Keycloak (self-hosted), ClamAV (self-hosted), future GPS vendors | Every outbound call has a timeout, bounded retries with backoff, and an idempotency key | Billing, Identity, Import |

**Critical path: from upload to published report**

```mermaid
sequenceDiagram
    autonumber
    actor A as Analyst
    actor O as Owner
    participant API as FastAPI
    participant IMP as Import Center
    participant QC as Quality Center
    participant ENG as Engine (pure)
    participant DB as PostgreSQL
    participant W as Worker
    A->>API: POST /imports (fuel.xlsx)
    API->>IMP: file gate, AV scan, SHA-256
    IMP->>DB: raw ref, typed rows, row errors
    A->>API: GET /periods/2026-12/quality
    API->>QC: analyze period
    QC-->>A: exceptions (HIGH blocks run)
    A->>API: POST /quality/exceptions/{id}/resolve (action, reason)
    A->>API: POST /calculation-runs {period}
    API->>QC: blockers? none
    API->>ENG: frozen snapshot
    ENG-->>API: results + DQI
    API->>DB: run (snapshot_hash, result_hash)
    O->>API: POST /reports/{id}/publish
    API->>DB: check factors are not TEST and DQI band, then PUBLISHED
    O->>API: GET /reports/{id}/export?format=pdf
    API->>W: enqueue render
    W-->>O: PDF + X-Content-SHA256
```

### 2.4 Technology Stack Justification

| Layer | Choice | Technical reason | Cost/business reason | Alternative considered and why it was rejected |
| --- | --- | --- | --- | --- |
| Frontend framework | **Next.js 16 + React 19 + TypeScript, static export** | Single build output served by the API, so there is no Node server in production; App Router for 12 screens | No separate frontend hosting; smaller attack surface | *Next.js with SSR on a Node server*: needs an extra runtime, and SEO only matters for a landing page, which can live separately. *Vue/Nuxt*: no advantage, and the team already knows React. |
| Styling | **Tailwind CSS 4** | Utility classes keep a consistent design across 12 screens; dark mode via a data attribute | No design-system licence cost | *MUI*: heavier bundle on 4G, and its look is harder to localise |
| Backend | **Python 3.12 + FastAPI + Pydantic v2** | Native `Decimal`, mature data tooling (openpyxl, csv), generated OpenAPI, dependency injection used for RBAC | The team's core skill; fastest path from the M1 code | *Node/NestJS*: no first-class decimal type, so emission maths would need a library. *Django*: heavier ORM conventions, and its admin is not needed. |
| Numerics | **`decimal.Decimal`, half-even rounding, `float` refused** | Exact, reproducible results that match the reference examples to every digit | Avoids costly report corrections | *float64*: tiny drift breaks `result_hash` reproducibility |
| ORM / migrations | **SQLAlchemy 2 + Alembic** | Works on SQLite (dev, tests) and Postgres (pilot); versioned, reviewable migrations | n/a | The M1 hand-written ALTER TABLE migrator only adds columns and only supports SQLite, so it must be replaced before real data arrives |
| Database | **PostgreSQL 16 (managed, Vietnam region)** | Transactional integrity for the audit chain; JSONB for snapshots; `SKIP LOCKED` job queue; RLS later; PostGIS available if GPS partitions are needed | One database serves data and queue, so there is no Redis bill during the pilot | *SQLite* (M1): single writer, no replicas, unsafe with more than one container. *MongoDB*: weak fit for relational lineage and constraints. |
| Background jobs | **Postgres-backed queue (`SELECT … FOR UPDATE SKIP LOCKED`) with one worker process** | Transactional enqueue with the business write, so no lost jobs | Avoids Redis + Celery operations for the pilot | *Celery + Redis* (spec v1.1): justified only once queue latency p95 exceeds 30 s or more than 3 workers are needed; postponed with that explicit trigger |
| Object storage | **S3-compatible storage hosted in Vietnam** (MinIO in dev) | Immutable raw files keyed by hash; object lock | Pay per GB; the pilot needs less than 20 GB | *Local volume* (M1): not durable across hosts; no object lock |
| Identity | **Keycloak (self-hosted)** with OIDC and TOTP MFA | Standard sessions, MFA, brute-force detection and SSO without writing any crypto | Free; runs on the same VM (≈1 GB RAM `[VERIFY-07]`) | *Auth0/Clerk*: foreign sub-processor holding Vietnamese personal data, so a cross-border transfer dossier would be needed `[VERIFY-09]`. *Custom auth*: security risk. |
| PDF | **WeasyPrint (HTML/CSS → PDF)** with DejaVu fonts | Pure Python, deterministic output; fonts render Vietnamese diacritics | No headless browser to patch | *Playwright Chromium*: about 300 MB image `[VERIFY-07]`, larger CVE surface |
| Antivirus | **ClamAV (clamd)** | Open-source and on-premise; files never leave Vietnam | Free | *Cloud AV APIs*: send customer documents abroad |
| Assistant | **BM25 retrieval (no LLM)** | Deterministic, cites sources, cannot hallucinate beyond its documents | No per-token cost | *LLM RAG via foreign API*: per-token cost, AI-transparency and data-transfer review (gate L7); revisited after the pilot |
| Payments | **PayOS** | Vietnamese VietQR bank-transfer rails; webhooks; LogisTrust remains seller of record | Low fees on bank transfer compared with card gateways | *VNPay/MoMo*: viable; PayOS chosen for its simple developer API, while the adapter interface keeps a switch possible |
| Infrastructure | **Docker on a VM from a Vietnamese cloud provider, Docker Compose, Caddy** | Same image locally and in production; automatic TLS | About 6 M VND/month in total (see §2.6) | *Kubernetes*: the manifest exists for later, but 1–2 nodes do not justify control-plane operations. *AWS Singapore*: breaks the data-residency default. |
| Observability | **Prometheus + Grafana + Loki, GlitchTip, Uptime Kuma** | Metrics, logs and errors correlated by `request_id` | All self-hosted and light; GlitchTip needs about 1 GB RAM versus roughly 16 GB for self-hosted Sentry `[VERIFY-07]` | *Datadog/New Relic*: foreign sub-processors and per-host pricing |
| CI/CD | **GitHub Actions** + ruff, mypy, pytest (SQLite and Postgres), `tsc`, `next build`, gitleaks, Trivy | Every pull request gets the full test run, and secrets and vulnerabilities are scanned | Free tier is enough for 4 developers | *GitLab self-hosted*: operational overhead with no benefit |

### 2.5 Constraints, Assumptions and External Dependencies

**Technical and regional constraints**

| Constraint | Evidence / context | Architectural response |
| --- | --- | --- |
| Data residency: business data, backups and logs hosted in Vietnam; no GPS or driver data processed abroad | Spec v1.1 §4.3 (decrees cited there are still pending legal review) `[VERIFY-09]` | Single Vietnamese environment; every sub-processor is self-hosted or Vietnamese; foreign services need a legal review before use |
| Users export from Excel, sometimes in legacy encodings (Windows-1258) or with Vietnamese decimal commas | Common SME practice; M1 accepts UTF-8 CSV only | Prefer XLSX; detect encoding with a clear `bad_encoding` message; reject ambiguous numbers instead of guessing |
| Operators use mid-range Android phones on 4G | Field managers away from a desk | Static SPA with no SSR round trips; responsive layout checked at 390–1440 px; target of 300 KB or less gzipped JS on first load |
| Low digital maturity: fuel is often bought into depot tanks with no per-truck dispensing log | Spec v1.1 §3.4; the sample data includes this case | Depot fuel is kept at depot level and never split evenly; stock reconciliation template; Tier B as a fallback; estimates must be labelled |
| No approved real emission factor yet; the published 2022 grid factor covers CO2 only and its boundary is unclassified | Factor registry seed | Maker-checker workflow is ready; publication is blocked until gate L2; this is a pilot dependency (risk T1) |
| Standards licensing: ISO 14083 text cannot be indexed; GLEC default values may be restricted in software | Spec v1.1 G8 | The assistant indexes only public or own documentation; default values are not bundled until the licence is checked |

**Design assumptions (each is checked during the pilot)**

| # | Assumption | How it is checked |
| --- | --- | --- |
| A1 | `[VERIFY-04]` Pilot scale is 2 carriers, 100 vehicles or fewer, about 3,000 trip legs and about 1,200 fuel transactions per month | Measured from the onboarding data audit in week 5 |
| A2 | Monthly reporting periods are sufficient for shippers and lenders | Pilot interviews |
| A3 | Carriers can provide at least purchase invoices plus opening and closing tank stock | Onboarding checklist |
| A4 | Users accept a free pilot in exchange for anonymised feedback and a case study | Signed pilot agreement |
| A5 | An approved WTW diesel factor can be produced within 5 weeks | Gate L2 sign-off date |

**External dependencies and fallback behaviour**

| Dependency | Failure mode | Built-in mitigation |
| --- | --- | --- |
| PayOS | Timeout, 5xx, delayed or replayed webhooks | `[VERIFY-08]` Proposed: 10 s timeout; 3 retries with backoff; idempotent orderCode; signed and deduplicated webhooks; reconciliation polling every 5 min; 7-day service grace period |
| E-invoice provider | API outage at period end | Queue invoice requests with retries; the order stays PAID; manual issuance fallback documented in the runbook |
| Vietnamese cloud provider | Zone outage | Nightly encrypted backups to a second Vietnamese region or provider; target RPO 24 h or less, RTO 8 h or less, rehearsed once during the pilot |
| ClamAV signatures / daemon | Daemon down | Fail-closed when scanning is mandatory; alert; health check |
| Keycloak | Identity provider down | Same VM, so it shares the app's uptime; existing sessions stay valid until expiry; restore from backup |
| Emission factor authority | Factor not published or revised | Factors are versioned and validity-dated; earlier runs keep the factor stored in their snapshot (acceptance case GLP-013) |

### 2.6 Pilot Feasibility, Scalability and Bottlenecks

**Why the design is feasible for the pilot**

1. **About 70% of the functional core already runs** `[VERIFY-10]`. M1 implements F-02 to F-12 and F-14 to F-17, and its 30 automated tests pass. The 12 weeks are spent on *hardening* (identity, Postgres, worker, CI, observability), *real data* (onboarding, factor approval) and *billing*, not on building from scratch.
2. **Capacity headroom.** At A1 volumes, one period analysis touches about 3,000 legs, 1,200 energy rows and 100 vehicles, a few megabytes in memory. A 4 vCPU / 8 GB VM is oversized by an estimated 10×.
3. **Cost envelope (pilot estimate, no provider quote yet)** `[VERIFY-03]`.

| Item | Monthly estimate (VND) |
| --- | --- |
| App VM, 4 vCPU / 8 GB (API, worker, Keycloak, ClamAV, observability) | ≈ 2,000,000 |
| Managed PostgreSQL, 2 vCPU / 4 GB, 50 GB, daily backup | ≈ 2,000,000 |
| Object storage (50 GB) and backup copy | ≈ 300,000 |
| Domain, TLS (free via Caddy), e-invoice package | ≈ 500,000 |
| Buffer | ≈ 1,200,000 |
| **Total** | **≤ 6,000,000 (≈ USD 240)** |

These are order-of-magnitude budget estimates, **not quotes**. They must be confirmed with the selected Vietnamese provider in week 1 `[VERIFY-03]`.

**Bottlenecks visible in the current code, and how each scales**

| # | Bottleneck (observed in M1) | When it bites | Scaling response |
| --- | --- | --- | --- |
| B1 | **Synchronous import in the request thread**, with a 5 MB cap | GPS files: 100 vehicles × 1 point/30 s × 10 h/day × 30 days ≈ **3.6 M points/month (~250 MB CSV)**, about 50× the cap | Move large imports to the worker with streaming parsing and chunked commits; partition `gps_points` by month and tenant; downsample to 1 point/min for reconciliation |
| B2 | **`GET /periods` re-runs full quality analysis for every period** on each call | More than 24 periods or more than 300 vehicles per tenant | Cache analysis per `(org, period, data_version)`, invalidated on import, revert or resolve; persist derived activities |
| B3 | **Global audit hash chain**: every write reads the latest hash across all tenants, and `/audit` verifies the whole chain on each read | More than about 50 writes/s, or more than 1 M events | Per-tenant chains, with a periodic Merkle anchor across tenants; incremental verification from the last checkpoint; index on `(org_id, id)` |
| B4 | **In-memory sign-in throttle** (`_FAILS` dict) | As soon as there are 2 or more replicas, or after a restart | Move to a Postgres table, or to Redis when introduced; Keycloak brute-force detection in front |
| B5 | **SQLite single writer** | Any concurrent writes from 2 or more users | Postgres from week 2 (already supported via `DATABASE_URL`) |
| B6 | **PDF rendering on the request path** | Many exports at month-end | Worker queue; cache by `(report_id, version, format)`, since the content is immutable once published |

**Scaling roadmap (triggered by metrics, not by calendar)**

| Stage | Trigger | Action |
| --- | --- | --- |
| S1 (pilot) | n/a | 1 app container + 1 worker; Postgres with composite indexes on `(org_id, period)`, `(org_id, trip_ref)`, `(org_id, vehicle_id, tx_date)` |
| S2 | API p95 above 800 ms or CPU above 70% sustained | 2–3 stateless app replicas behind Caddy/Nginx with round-robin load balancing; sessions already live in the database |
| S3 | Queue latency p95 above 30 s | Add Redis; switch to Celery or RQ; more workers |
| S4 | Read load more than 5× write load (dashboards at month-end) | Postgres read replica for dashboards and exports; HTTP caching of immutable published artefacts |
| S5 | GPS connectors enabled, or more than 1,000 vehicles | Separate ingestion service (the first module extracted from the monolith); time-partitioned GPS tables; PostGIS |

---

## 3. Evaluation Plan

### 3.1 Testable Goals, Hypotheses and Metrics

**Hypotheses**

| ID | Hypothesis (falsifiable) |
| --- | --- |
| H1 | The engine reproduces all 6 reference examples of the specification exactly, and any stored run re-executes to the same `result_hash`. |
| H2 | The quality gate detects at least 95% of seeded data defects before calculation, with no more than 5% false-positive HIGH exceptions on clean data. |
| H3 | At pilot scale, interactive API calls stay under 800 ms p95 and a monthly calculation run completes in under 10 s. |
| H4 | After template mapping, a carrier analyst can go from raw exports to a published monthly report in **2 working hours or less**, against a self-reported manual baseline of 2–5 days `[VERIFY-05]`. |
| H5 | Carriers with only invoices plus tank stocks can still reach Tier A/B coverage of 80% or more of emissions. |
| H6 | At least 1 of the 2 pilot carriers converts to a paid plan at the proposed price point. |

**Numeric targets** (all targets are proposals `[VERIFY-11]`; only rows with an M1 baseline are evidenced)

| Group | ID | Metric | Target | Baseline / status |
| --- | --- | --- | --- | --- |
| **Correctness** | C1 | Reference examples matching to the last digit | 6/6 | 6/6 at M1 |
| | C2 | Re-run reproducibility (same snapshot gives the same `result_hash`) over 50 random historical runs | 100% | Covered by a unit test at M1 |
| | C3 | Allocation conservation: Σ shipment shares = trip total, over 1,000 property-based (Hypothesis) cases | 0 difference (exact Decimal) | Property test at M1 |
| | C4 | Seeded-defect recall on a 200-row adversarial import set covering the 27 acceptance cases GLP-001 to GLP-027 | ≥ 95% | 15 cases covered by M1 tests (per README) |
| | C5 | False-positive HIGH exceptions on clean pilot months (confirmed by the carrier) | ≤ 5% | n/a |
| | C6 | Fuel reconciliation: platform Tier A litres versus the carrier's accounting fuel ledger | ≤ 1% absolute difference | n/a |
| | C7 | Tier B estimation error on vehicles that also have measured data (MAPE) | ≤ 10% | n/a |
| | C8 | Cross-tenant leakage in the automated IDOR suite (all ID-bearing endpoints × 2 tenants) | 0 | Isolation test at M1 |
| **Performance** | P1 | Read endpoint latency p95 (dashboard, quality, reports) at 100 vehicles × 12 months, 20 concurrent users | ≤ 800 ms (spec ceiling 3 s) | Not yet measured |
| | P2 | Calculation run for 100 vehicles, 3,000 legs | ≤ 10 s | Not yet measured |
| | P3 | Import of a 5 MB CSV (~50k rows) end to end | ≤ 30 s | Not yet measured |
| | P4 | PDF export p95 (worker) | ≤ 5 s | Not yet measured |
| | P5 | Monthly availability of the core app | ≥ 99.5% | n/a |
| | P6 | Backup restore drill | RPO ≤ 24 h, RTO ≤ 8 h | n/a |
| **Usability** | U1 | Time from first upload to published report for a period (taken from audit timestamps) | ≤ 2 working hours by the second pilot month | Manual baseline 2–5 days, an assumption to be measured in week 5 `[VERIFY-05]` |
| | U2 | Unaided completion of the task "import → resolve exceptions → publish" in moderated tests (n = 6) | ≥ 80% | n/a |
| | U3 | System Usability Scale (SUS) | ≥ 70 | n/a |
| | U4 | Support requests per carrier per month | ≤ 3 | n/a |
| | U5 | Layout defects (overlap, horizontal scroll) across 12 pages × 8 widths (390–1440 px) | 0 | 0 at M1 |
| **Impact** | I1 | Share of emissions computed from Tier A/B (not estimated) | ≥ 80% by month 2 | Sample data: 100% Tier A/B |
| | I2 | DQI of the pilot carriers' latest period | ≥ 80 (band "normal") by month 2 | Sample: 89.3 |
| | I3 | Reduction in report preparation effort compared with the manual baseline | ≥ 70% | n/a |
| | I4 | Reports or Readiness Packs actually sent to a shipper, 3PL or lender | ≥ 2 | n/a |
| | I5 | Pilot-to-paid conversion | ≥ 1 of 2 carriers | n/a |
| | I6 | Stated willingness to pay (Van Westendorp survey) at the proposed tiers | Median acceptable price ≥ 990,000 VND/month for ≤ 15 vehicles | Pricing hypothesis; decision D-06 open `[VERIFY-02]` |

### 3.2 Evaluation Methods

| Method | Tools | Scope and coverage | Exit criterion |
| --- | --- | --- | --- |
| **Unit and property-based tests** | pytest, Hypothesis | Engine, allocation, unit mapping, DQI monotonicity ("adding an error never raises DQI"), state machines, factor checks; mandatory 90% line coverage on `emissions.py`, `dqi.py`, `scenario.py` | Green on every pull request |
| **Golden fixtures (offline accuracy benchmark)** | pytest + the `/golden` endpoint | 6 reference examples plus the sample dataset's expected totals (3,941.7 kgCO2e; 34,696 tkm; 113.6 g/tkm; DQI 89.3) | Exact match; any change requires a new method version |
| **Integration tests** | pytest + FastAPI TestClient against SQLite **and** Postgres 16 (service container in CI) | Full flow import → exceptions → run → report → correction → Readiness Pack; revert; maker-checker; tenant isolation; PayOS webhook simulation | Green on both databases |
| **Adversarial data benchmark** | 200-row seeded CSV set | Measures C4/C5: duplicates, unit errors, empty legs, multi-drop, out-of-band rates, null-island GPS, special cargo | C4 ≥ 95%, C5 ≤ 5% |
| **API contract tests** | Schemathesis on the OpenAPI schema | Every endpoint returns a documented status, schema and error code | 0 undocumented 500s |
| **Security tests** | Custom IDOR suite, OWASP ZAP baseline, gitleaks, Trivy | Cross-tenant access, role escalation, upload abuse (EICAR, macro, oversize) | 0 high findings before pilot data arrives |
| **Load and stress tests** | k6 on staging with a synthetic tenant of 100 vehicles × 12 months | Load: 20 virtual users, 15 min, mixed read/write. Stress: ramp to 100 VUs to find the knee. Soak: 2 h at 10 VUs to catch leaks. | P1–P4 met; knee point recorded for S2 planning |
| **Frontend checks** | `tsc`, `next build`, Playwright smoke test (5 critical paths), layout checks at 8 widths | Navigation, import UX, number formats in vi/en | No type errors; smoke green |
| **User acceptance testing (UAT)** | Moderated sessions with each pilot carrier (2 rounds: weeks 7 and 12), SUS questionnaire, task timing | Roles Analyst and Owner on their *own* data | U1–U3 met; every P0/P1 defect closed |
| **Backup and recovery drill** | Restore into a clean environment | Database, object storage, Keycloak realm | P6 met |

### 3.3 Data Capture, Analysis and Iteration Loop

**What is captured and where (all hosted in Vietnam)**

| Signal | Source | Content | Privacy rule |
| --- | --- | --- | --- |
| Request telemetry | FastAPI middleware → Prometheus | Route, status, latency histogram, `request_id`, tenant hash | No payloads; tenant ID hashed |
| Structured logs | JSON logs → Loki | Error code, module, `request_id`, job IDs, queue latency | No coordinates, no customer names |
| Exceptions and errors | GlitchTip | Stack traces linked by `request_id` | Personal data scrubbed before sending |
| Product funnel | **Derived from the existing audit chain**: `session_start`, import, exception resolve, `run_create`, `report_publish`, `report_export` | Time per funnel step (U1), resolution rates by rule (C5), export volume (I4) | Aggregated per tenant |
| Data quality | Run results | DQI and its components, Tier mix (I1), exception counts by rule | Per tenant only |
| Qualitative feedback | In-app feedback button; biweekly 30-min interviews; SUS survey | Friction points, feature requests, willingness to pay | Consent recorded in the pilot agreement |
| Uptime | Uptime Kuma probing `/api/v1/health` every 60 s | Availability (P5) | n/a |

Reusing the audit log as the product-analytics source is deliberate. It already records actor, action and timestamp for every meaningful step, and its hash chain means the usability metrics are themselves tamper-evident. No third-party analytics SDK, and therefore no foreign sub-processor, is required.

**Analysis and iteration loop**

```mermaid
flowchart LR
    C["Capture<br/>metrics, logs, audit funnel,<br/>feedback"] --> A["Analyse weekly<br/>Grafana: P1-P5<br/>Funnel: U1, I1, I2<br/>Exception FP review: C5"]
    A --> T["Triage<br/>metric breach or top-3 friction<br/>becomes a backlog item with an expected metric delta"]
    T --> P["Plan<br/>sprint planning ranks by<br/>impact on target metrics"]
    P --> B["Build and test<br/>regression test added first,<br/>CI gates"]
    B --> R["Release to staging, UAT,<br/>then production"]
    R --> V["Verify<br/>did the metric move?<br/>Keep, iterate or roll back"]
    V --> C
```

**Decision rules that close the loop**

| Situation | Response |
| --- | --- |
| A HIGH-exception rule shows more than 5% false positives over two periods (C5) | Its band or threshold is re-proposed as a **new versioned rule set** (e.g. `bands_v2`) approved by the method owner. Published reports are never edited in place. |
| API p95 exceeds 800 ms for 3 consecutive days (P1) | Profiling ticket; apply the matching scaling stage from §2.6 |
| An exception rule takes more than 10 min median to resolve | UX ticket: clearer message, or suggested action |
| U1 is above 2 h for a carrier | Shadow session to find the slowest funnel step |
| Monthly review | Metrics are reported against §3.1 targets at each sprint review, and the pilot go/no-go for M3 (week 12) uses the C, P, U and I tables as its checklist |

---

## 4. Project Management & Risk Management

### 4.1 Development Methodology and Tooling

**Method: Scrum with 2-week sprints (6 sprints, 12 weeks)**, adapted for a 4-person team:

- **Ceremonies**
  - Planning: 1 h
  - Daily stand-up: 15 min, asynchronous on two days a week
  - Review with the pilot carrier from sprint 3 onwards
  - Retrospective: 45 min
- **Definition of Done**
  - Code reviewed by one other engineer
  - CI green (lint, type checks, tests on SQLite and Postgres, security scans)
  - Acceptance scenario automated where feasible
  - Docs and changelog updated
  - Deployed to staging
- **Governance gates** (legal and method sign-offs L0, L1, L2, L4, L5) are tracked as backlog items with owners and due dates, because they gate releases as hard as code does.

| Purpose | Tool | Why |
| --- | --- | --- |
| Source control and code review | GitHub (trunk-based, short-lived branches, protected `main`) | Pull requests with required checks |
| CI/CD | GitHub Actions → container registry → staging (automatic) → production (manual approval, same image) | Reproducible releases; rollback by redeploying the previous image tag |
| Quality gates | ruff, mypy, pytest + Hypothesis, `tsc`, Schemathesis, gitleaks, Trivy, k6 (nightly) | Automates the evaluation methods in §3.2 |
| Backlog and roadmap | GitHub Projects (board + roadmap view) | Same place as the code; issues are linked to pull requests |
| Documentation | Markdown in the repo (`docs/`), ADRs for architecture decisions | Versioned with the code |
| Team communication | Slack (internal) `[VERIFY-12]` | Threads per workstream |
| Pilot customer communication | `[VERIFY-12]` Zalo group with each carrier (operational coordination only, no data files) | Zalo is the default business messenger in Vietnam; data exchange stays inside LogisTrust |
| Monitoring | Grafana, GlitchTip, Uptime Kuma | §3.3 |

### 4.2 Project Timeline and Resource Allocation

**Team roles (assumed, 4 people)** `[VERIFY-01]`

| Role | Person | Primary ownership |
| --- | --- | --- |
| R1 – Tech Lead / Backend Engineer | Member 1 | Architecture, Postgres + Alembic migration, identity integration, worker, security, scaling |
| R2 – Full-stack Engineer | Member 2 | Frontend, import UX, billing (PayOS + e-invoice), observability dashboards |
| R3 – Data & Methodology Engineer / QA | Member 3 | Emission factors (gate L2), DQI and bands, adversarial benchmark, test automation, pilot data mapping |
| R4 – Product Owner / Partnerships & Compliance | Member 4 | Pilot recruitment and agreements, legal gates, pricing research (D-06), UAT, evaluation report |

**Gantt chart**

The plan runs from 7 Dec 2026 to 28 Feb 2027. Lunar New Year (Tết) 2027 falls around 4–12 Feb `[VERIFY-06]`, so sprint 5 is planned at about 50% capacity.

```mermaid
gantt
    title LogisTrust - 12-week path from M1 demo to paid-pilot readiness (M3)
    dateFormat YYYY-MM-DD
    axisFormat %d/%m

    section Governance (R4, R3)
    Gate L0 scope sign-off and pilot recruitment   :g1, 2026-12-07, 14d
    Pilot agreements and data-sharing consent signed :g2, after g1, 14d
    Gate L2 approve real WTW emission factors      :crit, g3, 2026-12-07, 35d
    Gate L4 tax and e-invoice review               :g4, 2027-01-11, 21d

    section Platform hardening (R1, R2)
    CI pipeline, lint, type checks, Postgres in CI :crit, p1, 2026-12-07, 7d
    Postgres 16 + Alembic migration                :crit, p2, after p1, 10d
    Keycloak OIDC + MFA, RBAC migration            :crit, p3, 2026-12-14, 14d
    Object storage + worker queue (PDF, ZIP, imports) :p4, 2026-12-28, 14d
    Observability stack + backups                  :p5, 2027-01-04, 10d
    Security tests, IDOR suite, ZAP baseline       :p6, 2027-01-11, 7d

    section Data and methodology (R3)
    Adversarial benchmark, 27 acceptance cases     :d1, 2026-12-14, 21d
    Import hardening, encodings, fail-closed AV    :d2, 2026-12-21, 14d
    k6 load and stress tests on staging            :d3, 2027-01-11, 7d

    section Pilot (all)
    M2 pilot start                                 :milestone, m2, 2027-01-18, 0d
    Onboard carrier A and B, map templates         :crit, o1, 2027-01-18, 10d
    Pilot run 1 period Dec-2026, UAT round 1       :o2, after o1, 7d
    Tet holiday reduced capacity                   :o3, 2027-02-04, 9d
    Pilot run 2 period Jan-2027, UAT round 2       :crit, o4, 2027-02-15, 10d

    section Billing (R2, R4)
    PayOS sandbox, webhooks, reconciliation job    :b1, 2027-01-25, 14d
    E-invoice provider integration                 :b2, 2027-02-13, 9d

    section Evaluation and decision (R4, R3)
    Metrics review and evaluation report           :e1, 2027-02-22, 6d
    M3 go/no-go paid pilot                         :milestone, m3, 2027-02-28, 0d
```

**Sprint goals and dependencies**

| Sprint | Dates | Goal | Depends on | Milestone |
| --- | --- | --- | --- | --- |
| S1 | 07–20 Dec | CI gates; Postgres + Alembic; Keycloak started; benchmark set designed | none | n/a |
| S2 | 21 Dec–03 Jan | Identity done; worker + object storage; import hardening | S1 Postgres (the worker queue lives in Postgres) | Staging live |
| S3 | 04–17 Jan | Observability, backups, security tests, load tests; pilot agreements signed | S2 identity (real data requires MFA); L0 | **Gate L2** sign-off targeted by 10 Jan |
| S4 | 18–31 Jan | Onboard 2 carriers; run December 2026; UAT 1; PayOS sandbox | L2 factor (otherwise reports stay DRAFT); signed agreements | **M2 pilot start (18 Jan)** |
| S5 | 01–14 Feb (Tết, ~50% capacity) | Fix UAT 1 findings; billing reconciliation; buffer | UAT 1 results | n/a |
| S6 | 15–28 Feb | Run January 2027 period; UAT 2; e-invoice; evaluation report | L4 review; January data closed by carriers | **M3 go/no-go (28 Feb)** |

**Effort allocation (% of each person's time per phase)**

| Role | S1–S2 Hardening | S3 Readiness | S4–S5 Pilot + Tết | S6 Evaluation |
| --- | --- | --- | --- | --- |
| R1 Tech Lead / Backend | 90% platform, 10% review | 60% security and performance, 40% onboarding support | 50% pilot fixes, 50% billing backend | 40% fixes, 60% scaling notes and ADRs |
| R2 Full-stack | 60% identity UI, 40% import UX | 50% observability, 50% UI polish | 60% billing, 40% UAT fixes | 70% e-invoice + UI, 30% fixes |
| R3 Data & Methodology / QA | 50% factors (L2), 50% benchmark | 40% factors, 60% load and security tests | 70% data mapping and quality triage, 30% tests | 50% metrics analysis, 50% regression |
| R4 Product & Compliance | 70% recruitment and L0, 30% pricing research | 60% agreements, 40% UAT design | 60% UAT, 40% L4 and pricing interviews | 80% evaluation and go/no-go, 20% sales collateral |

### 4.3 Risk Assessment Matrix and Mitigation Plan

Likelihood (L) and Impact (I) are scored from 1 to 5. **Score = L × I**: 15 or more is Critical, 8–14 is High, 7 or less is Moderate.

| ID | Category | Risk | L | I | Score | Mitigation (prevent → reduce → contingency) | Phase / owner |
| --- | --- | --- | --- | --- | --- | --- | --- |
| T1 | Technical / methodology | `[VERIFY-13]` No approved real WTW factor in time; the only Vietnamese candidates are TTW (fuel combustion) or CO2-only grid factors | 4 | 5 | **20 Critical** | Start gate L2 in week 1 with a named method owner. Document the WTT uplift source and get it approved through maker-checker. **Contingency:** run the pilot with reports held in REVIEW (internal use) and a dated plan to publish. | S1–S3 · R3 |
| T2 | Technical / data | Pilot data poorer than assumed (no dispensing logs, missing waybill masses), so the share of estimated emissions is high | 4 | 4 | **16 Critical** | Data audit in onboarding week; tank-stock reconciliation template; Tier B with verified rates; improvement plan shared with the carrier. **Contingency:** report I1 honestly and use the gap as product evidence. | S4–S6 · R3 |
| T3 | Technical | SQLite → Postgres migration introduces regressions (types, string lengths, transaction semantics) | 3 | 3 | 9 High | Run the full test suite on both databases in CI from S1; Alembic baseline taken from the current models | S1–S2 · R1 |
| T4 | Technical / security | Cross-tenant data exposure once real data is stored | 2 | 5 | 10 High | Server-side tenant guard (exists); automated IDOR suite; ZAP before M2; RLS before M4. **Contingency:** incident runbook with customer notification within 72 h. | S3 · R1 |
| T5 | Technical / scale | GPS files exceed the synchronous import path (B1) | 3 | 3 | 9 High | Worker-based streaming import and downsampling in S2; GPS stays optional (Should-have) | S2 · R1 |
| O1 | Operational | Key-person dependency: engine and methodology knowledge concentrated in one or two people | 3 | 4 | 12 High | Pair programming on the engine; ADRs; the specification and golden tests serve as executable documentation | All · R1 |
| O2 | Operational / regional | Tết 2027 (around 4–12 Feb) reduces team and customer availability; carriers close January data late | 5 | 2 | 10 High | Sprint 5 planned at 50% capacity as a buffer; pilot run 2 scheduled after Tết; data deadlines agreed in the pilot contract | S5 · R4 |
| O3 | Operational | Production incident during pilot month-end close | 2 | 4 | 8 High | Uptime alerts; backup restore drill in S3; on-call rota (R1/R2) in the last and first week of each month | S3–S6 · R1 |
| B1 | Business | Willingness to pay unproven; pricing (D-06) undecided | 3 | 5 | **15 Critical** | Van Westendorp interviews with 10+ carriers outside the pilot; price-anchor with the cost of consultant-made reports. **Contingency:** usage-based price per vehicle. | S3–S6 · R4 |
| B2 | Business / market | Shippers and 3PLs do not yet require Scope 3 data from carriers, so demand is weak | 3 | 4 | 12 High | Recruit one shipper as a co-sponsor of the pilot; position the Readiness Pack toward green-credit lenders as a second pull | S1–S4 · R4 |
| B3 | Business / trust | Report misread as a certification or credit approval, creating liability | 2 | 4 | 8 High | Mandatory disclaimer on every artefact (already in place); "certified" is banned in UI and PDF; legal review of templates | S3 · R4 |
| E1 | External / regulatory | `[VERIFY-09]` Legal references cited in the spec are unverified (spec §9.3) or change during the pilot | 3 | 4 | 12 High | Versioned legal library with "unverified" flags; lawyer review at gates L0/L4; no legal advice in the assistant | S1, S5 · R4 |
| E2 | External / dependency | PayOS or e-invoice API change or outage | 2 | 3 | 6 Moderate | Adapter interface; idempotent webhooks; reconciliation job; manual invoicing fallback | S4–S6 · R2 |
| E3 | External / regional | A data-residency breach caused by an unvetted foreign sub-processor (analytics SDK, error tracker, AI API) | 2 | 4 | 8 High | Self-hosted observability; dependency allow-list reviewed in each PR; no third-party analytics | All · R1 |
| E4 | External / licensing | GLEC default values or ISO text cannot be embedded in software or the assistant | 3 | 3 | 9 High | Do not bundle defaults until the licence is confirmed; index only own and public documents; budget for the ISO purchase | S1 · R3 |

**Heat map (risk IDs placed by likelihood and impact)**

| Likelihood ↓ / Impact → | 2 Minor | 3 Moderate | 4 Major | 5 Severe |
| --- | --- | --- | --- | --- |
| **5 Almost certain** | O2 | | | |
| **4 Likely** | | | T2 | T1 |
| **3 Possible** | | T3, T5, E4 | O1, B2, E1 | B1 |
| **2 Unlikely** | | E2 | O3, B3, E3 | T4 |

**Risk governance.** The register is reviewed at every sprint review. Any risk whose score rises to 15 or more triggers an explicit scope trade-off at the next planning, and Could-have items are dropped first. Three conditions are hard blockers for the M3 go/no-go:

- T1 is unresolved
- C8 (cross-tenant leakage) is above 0
- B1 has no positive willingness-to-pay evidence
