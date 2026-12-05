# LogisTrust on Render Free Tier (Public Demo)

Deploy the single-container LogisTrust image (`Dockerfile` at repo root) as **one Render Free Docker Web Service** in the **Singapore** region from branch `rescore-render-free`.

> **Sample data only (Invariant I15):** Render Singapore is hosted outside Vietnam. This deployment is strictly for public demo and evaluation with **sample/synthetic data only**. Never upload real carrier, customer, driver, or GPS data.

## 1. Architecture & Free-Tier Constraints

- **Single Free service:** One Render `web` service (`runtime: docker`, `plan: free`), with no database, persistent disk or paid add-ons. Render's workspace usage limits still apply.
- **15-minute idle sleep:** Render Free Web Services spin down after **15 minutes** of no inbound HTTP traffic. The next request triggers a cold start (~30–60 s) before `/api/v1/health` responds.
- **Ephemeral SQLite & files:** Without a disk or external database, SQLite, sample data, generated reports and packs under `/data` can reset on sleep, restart or redeploy. Load sample data again at the start of a session when needed.
- **Port & health check:** Render injects `PORT` automatically (`Dockerfile` binds `0.0.0.0:${PORT:-8000}` with proxy headers). Render probes `/api/v1/health`. Deploys are started manually between interviews.

## 2. Environment Variables

| Variable | Value / Source | Purpose |
|---|---|---|
| `HOSTED_DEMO` | `1` | Requires the demo code and disables personal-file upload and company-profile writes |
| `COOKIE_SECURE` | `1` | Sets `Secure` flag on session cookies behind Render HTTPS |
| `TESTER_LOGIN` | `0` | Disables unauthenticated/quick tester login |
| `PREVIEW_HANDOFF` | `1` | Enables demo preview handoff flow |
| `DATA_DIR` | `/data` | Ephemeral container path for SQLite DB and runtime files |
| `DEMO_ACCESS_CODE` | Set in Render Dashboard (`sync: false`) | Private access code required to enter the demo (**12–128 characters**) |
| `DEMO_SESSION_SECRET` | Auto-generated (`generateValue: true`) | Secret key for signing demo session cookies. Never commit to Git |

No credentials or placeholder secrets are stored in `render.yaml` or the repository.

## 3. Option A — Deploy via Blueprint (`render.yaml`)

1. Open the [preconfigured Render Blueprint](https://render.com/deploy?repo=https%3A%2F%2Fgithub.com%2Fkhoapham2550104-netizen%2FLogisTrust%2Ftree%2Frescore-render-free), or choose **New + → Blueprint** in the Render Dashboard.
2. Connect the Git repository and select branch **`rescore-render-free`**.
3. Render reads the root `render.yaml` (single `logistrust-demo` Docker Web Service, `plan: free`, `region: singapore`, root `./Dockerfile`, health check `/api/v1/health`).
4. When prompted for `DEMO_ACCESS_CODE` (`sync: false`), enter a strong random code of **at least 12 characters** and save it securely outside the repo. `DEMO_SESSION_SECRET` is generated automatically.
5. Click **Apply** and wait for the Docker build (Next.js static export + FastAPI + WeasyPrint) and initial health check to turn **Live**.

## 4. Option B — Manual Web Service (Without Blueprint)

Use this if you prefer creating the service directly in the Render Dashboard:

1. Choose **New + → Web Service** and connect the repository.
2. Configure the service with the exact free-tier settings:
   - **Branch:** `rescore-render-free`
   - **Runtime:** `Docker`
   - **Region:** `Singapore`
   - **Instance Type / Plan:** `Free`
   - **Root Directory:** *(leave blank / repo root)*
   - **Dockerfile Path:** `./Dockerfile`
   - **Health Check Path:** `/api/v1/health`
   - **Database / Persistent Disk:** None (do not attach paid resources)
3. Under **Environment Variables**, add:
   - `HOSTED_DEMO` = `1`
   - `COOKIE_SECURE` = `1`
   - `TESTER_LOGIN` = `0`
   - `PREVIEW_HANDOFF` = `1`
   - `DATA_DIR` = `/data`
   - `DEMO_ACCESS_CODE` = *(enter a strong random string, minimum 12 characters)*
   - `DEMO_SESSION_SECRET` = *(enter a freshly generated high-entropy random secret, minimum 32 characters)*
4. Click **Create Web Service** and wait for the deploy to become **Live**.

## 5. Verification from an External Browser

Verify from a clean or private/incognito browser window on an external network (not `localhost`):

1. **Health check:** Open `https://<service-name>.onrender.com/api/v1/health` and confirm HTTP `200` JSON response (allow up to ~60 s if waking from 15-minute sleep).
2. **HTTPS & UI load:** Open `https://<service-name>.onrender.com/` and verify the web app loads cleanly over HTTPS with no mixed-content or console errors.
3. **Access code & auth hardening:**
   - Confirm tester quick-login is not exposed (`TESTER_LOGIN=0`).
   - Submit an invalid code and confirm access is denied.
   - Enter the configured `DEMO_ACCESS_CODE` (≥12 chars) and confirm login succeeds, a `Secure` session cookie is set in browser DevTools, and navigation persists across reloads.
4. **Sample-data & preview handoff smoke test:** Load the built-in sample data, submit the report and freeze a pack. In a separate browser session, open a reviewer invite and enter the demo access code if prompted. Verify the selected file, then revoke the invite from the owner's session and confirm subsequent access is denied.
5. **Ephemeral state expectation:** Confirm team members and reviewers know that any changes in `/data` (SQLite/files) reset after a redeploy, restart, or 15-minute idle spin-down.
