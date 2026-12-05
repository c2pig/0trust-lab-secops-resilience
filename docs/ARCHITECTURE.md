# Lab 3 Architecture: AI Supply Chain & Runtime Kill Switch (`0trust-lab-secops-resilience`)

Standalone Model 1 lab served at `https://lab.0trust.dev/secops-resilience` via `0trust-lab-router` (`c2pig/0trust.dev`), splitting static SPA hosting on Cloudflare Pages (`0trust-lab-secops-resilience.pages.dev`, `dist/` only) and API execution on **GCP Cloud Run** (`0trust-lab-secops-resilience`, Node 22 + Hono, `min_instance_count = 0`) backed by **GCP Firestore (Native mode)**.

## Architecture Overview

![AI Supply Chain & Runtime Kill Switch Architecture](diagrams/secops_resilience_architecture.svg)

```mermaid
flowchart LR
    Visitor["Visitor Browser (https://lab.0trust.dev/secops-resilience · Sandbox | Live GCP)"]
    Router["Cloudflare Worker: 0trust-lab-router (Injects X-Lab-Router-Secret + X-Forwarded-Host)"]
    Pages["Cloudflare Pages (Static dist/ SPA only)"]
    CloudRun["GCP Cloud Run: 0trust-lab-secops-resilience (Node 22 + Hono · /healthz + /api/secops-resilience/*)"]
    Firestore["GCP Firestore Native (kv_state · secops-resilience:<key> · synchronous expireAt TTL)"]
    GitHub["GitHub REST API (Read-Only · c2pig/0trust-lab3-agent-sample PRs & Diffs)"]
    Rekor["Sigstore Rekor API (Read-Only · rekor.sigstore.dev/api/v1/log/entries)"]
    VertexAI["GCP Vertex AI (gemini-2.5-flash-lite via ADC roles/aiplatform.user)"]
    GcpIam["GCP IAM API (disable/enable disposable AGENT_RUNTIME_SA_EMAIL)"]

    Visitor --> Router
    Router -->|"Static SPA"| Pages
    Router -->|"/api/secops-resilience/* + X-Lab-Router-Secret"| CloudRun
    CloudRun <--> Firestore
    CloudRun -->|"GET /prs (120s cache + fallback)"| GitHub
    CloudRun -->|"POST /verify-bom (300s cache + fallback)"| Rekor
    CloudRun -->|"Live mode /canary-probe"| VertexAI
    CloudRun -->|"Live mode TIER_2_IAM_DENY / RESET"| GcpIam
```

## Components & Contracts

1. **Persona Seats (3) & Immersive Enterprise Consoles (`src/pages/SecOpsResiliencePage.tsx` + `src/components/secops-resilience/`)**:
   - **Live (GCP) Execution Mode**: Defaults directly to `mode: 'live'` (displaying a `Live (GCP)` badge in the header without a Sandbox toggle) so runtime probes invoke Vertex AI Gemini and Tier-2 / Reset toggle the disposable sandbox SA via GCP IAM (falling back cleanly to deterministic simulation in local/unconfigured environments).
   - `LabBriefModal.tsx`: Interactive responsive 3-tab SVG briefing modal (`1. Scenarios`, `2. Objective`, `3. Architecture`) with a 3-bullet TL;DR summary strip and accessible `<title>`/`<desc>` metadata, triggered from `LabLeaseGuard` and the `Lab Brief` header button.
   - `mlsecops` (**Kieran Patel** — `MlSecOpsBomSeat.tsx` + `PipelineDag.tsx`): Live GitHub PR Queue from `c2pig/0trust-lab3-agent-sample` (`PR #1` drifted vs `PR #2` attested, falling back to `PR #418`/`#419` offline) with System Prompt Diff, per-PR isolated CI/CD state (`pipelineRunsByPr`), CircleCI-style 5-job diamond DAG (`signed_commit` → `cyclonedx_aibom` → [`ephemeral_oidc_build` ∥ `sigstore_cosign`] → `runtime_admission`) synced with real GitHub Actions runs/jobs, optional live PR creation (`create-pr`), and Branch Protection hash-pinning ruleset that promotes `deployedBuild` to runtime.
   - `soc-commander` (**Nadia Morales** — `SocKillSwitchSeat.tsx`): LLM Runtime Observability & Kill-Switchboard displaying Kieran's `deployedBuild`, LLM→MCP tool-call trace, realistic support ticket dispatch (`Order Status Ticket (ORD-8821)`, `Audit Dump Ticket`, `Bulk Refund Ticket`), runaway velocity guards (`>$50/min`), and the 3-Tier Kill Switchboard (disabled while the agent is healthy, activating on incident detection).
   - `ciso-cosigner` (**Morgan Vance** — `CisoDualCustodySeat.tsx`): Hardware Break-Glass Approval Vault using in-browser WebCrypto ECDSA P-256 dual-custody co-signing required for Tier 3 Global Fleet Circuit Breaker, emitting a `browser-webcrypto-fallback` span to the X-Ray Telemetry Drawer, recording monotonic `tPlusMs` audit offsets, and labeling `Kill Switch: RESET` with outcome `RESET`.

2. **Cloud Run API Endpoints (`server/app.ts` → synced `server/runtime.ts`, wrapping `functions/api/secops-resilience/`)**:
   - `server/app.ts` is a thin lab-specific route wrapper calling `createBaseLabApp` from the canonical synced `server/runtime.ts` (synced from `0trust.dev/templates/lab-runtime/` alongside `server/kvAdapter.ts`, `server/origin.ts`, `server/index.ts`, and the canonical multi-stage `Dockerfile`) and wiring `GITHUB_TOKEN`, `GCP_PROJECT_ID`, `GCP_REGION`, `VERTEX_MODEL`, and `AGENT_RUNTIME_SA_EMAIL`.
   - `GET /healthz`: Unauthenticated Cloud Run startup/liveness probe returning `200 { ok: true, lab: 'secops-resilience' }`.
   - `GET /api/secops-resilience/prs`: Fetches real open PR metadata, commit SHAs, unified `prompts/erp-support-system.yaml` diffs, and latest GitHub Actions DAG workflow runs/jobs from `api.github.com/repos/c2pig/0trust-lab3-agent-sample` with 120s Firestore/in-memory cache and deterministic `FALLBACK_PR_CANDIDATES` fallback.
   - `GET/POST /api/secops-resilience/pipeline-runs`: Fetches live GitHub Actions workflow run + job statuses/durations for a PR branch (and triggers workflow re-runs when `GITHUB_TOKEN` is configured).
   - `POST /api/secops-resilience/create-pr`: Opens a real PR on `c2pig/0trust-lab3-agent-sample` (triggering the GitHub Actions DAG) when `GITHUB_TOKEN` is configured, or creates an ephemeral sandbox PR candidate otherwise.
   - `POST /api/secops-resilience/verify-bom`: Evaluates CycloneDX AI-BOM hashes, optionally verifies the real Sigstore Rekor entry via `https://rekor.sigstore.dev/api/v1/log/entries/<uuid>` (300s cache + graceful fallback), and fails closed (`403 AI_BOM_HASH_MISMATCH`) on unverified prompt drift when hash pinning is enabled while keeping per-session admission decisions in Firestore.
   - `POST /api/secops-resilience/canary-probe`: Detects `CUST-CANARY-999` exfiltration (`Audit Dump Ticket`), DLP-001..003 violations, and `>$50/min` runaway cost loops (`Bulk Refund Ticket`) with `423 CANARY_TRIPWIRE_TRIGGERED`. When `mode === 'live'` and `GCP_PROJECT_ID` + `GCP_REGION` are configured, invokes Vertex AI (`VERTEX_MODEL`, default `gemini-2.5-flash-lite`) via Cloud Run ADC (`sa-lab-secops-resilience`, `roles/aiplatform.user`) and evaluates the model's `functionCall` response, falling back cleanly to sandbox mode if unconfigured.
   - `POST /api/secops-resilience/kill-switch`: Executes `TIER_1_MCP_FREEZE` (kept in Cloud Run / Firestore), `TIER_2_IAM_DENY` (calls GCP IAM `projects.serviceAccounts.disable` on `AGENT_RUNTIME_SA_EMAIL` in `live` mode via scoped `roles/iam.serviceAccountAdmin`), `TIER_3_GLOBAL_BREAKER` (fails closed `403 DUAL_CUSTODY_REQUIRED` without CISO FIDO2 assertion), and `RESET` (calls `projects.serviceAccounts.enable` in `live` mode).

3. **Security, State & Observability**:
   - **Direct Origin Blocking (`server/runtime.ts`)**: All `/api/*` requests fail closed with `403 FORBIDDEN_DIRECT_ORIGIN` when `LAB_ROUTER_SECRET` is missing in production or when `X-Lab-Router-Secret` fails SHA-256 digest `crypto.timingSafeEqual` verification; `server/index.ts` enforces bounded OTLP flush and `closeIdleConnections()` on shutdown, while `server/origin.ts` restricts localhost origin fallback to dev mode.
   - **Firestore Native State (`server/kvAdapter.ts`)**: Session-scoped `kv_state` documents (`secops-resilience:<encodedKey>`, `1h TTL`) with synchronous `expireAt?.toMillis()` expiry guard (`<= Date.now()`) and local `MemoryKvAdapter` fallback in `npm run dev` (Vite `:5178` proxying `/api` to `127.0.0.1:8080`, zero GCP/Wrangler credentials required).
   - **Observability (`functions/api/_middleware.ts` + `_telemetry.ts`)**: Injects W3C `traceparent`, `X-Edge-Latency-Ms`, and `_telemetry` spans into JSON responses for `XRayTelemetryDrawer`, while handling null-body/error telemetry, stripping sensitive headers, redacting auth tokens/JWT signatures in `_telemetry.ts`, and never exposing `X-Lab-Router-Secret` or `OTLP_AUTH_HEADER`.
   - **Infrastructure (`infra/terraform`)**: Composes `managed-infrastructure//modules/cloudflare-pages-lab?ref=v1.0.0` (static SPA) and `managed-infrastructure//modules/cloud-run-lab?ref=v1.1.0` (Cloud Run v2, least-privilege runtime SA, `enable_vertex_ai = true`, `enable_quarantine_target_sa = true`, `GCP_PROJECT_ID`/`GCP_REGION`/`VERTEX_MODEL`/`AGENT_RUNTIME_SA_EMAIL` env vars, Secret Manager mounts: `LAB_ROUTER_SECRET` via `lab-router-secret`, `GITHUB_TOKEN` via `lab3-github-token`, and optional `OTLP_AUTH_HEADER` via `grafana-otlp-auth-header`), with all `c2pig/managed-infrastructure` module sources pinned to immutable release tags (never floating `?ref=main`). Remote state is declared in `infra/terraform/backend.tf` (`backend "gcs"`, bucket `0trust-dev-tfstate`, prefix `labs/secops-resilience`); local `*.tfstate*` and `.terraform/` are gitignored. Operators migrating from local state should provision the GCS state bucket once (Uniform Bucket-Level Access, versioning enabled, `public_access_prevention = "enforced"`) and run `terraform init -migrate-state`.
   - **Grafana Cloud Observability (OTLP `/v1/traces` + `/v1/logs`)**: `functions/api/_middleware.ts`, `functions/api/_telemetry.ts`, and `server/runtime.ts` export non-blocking OTLP/HTTP `/v1/traces` and `/v1/logs` spans via `waitUntil` with `OTEL_SERVICE_NAME=zerotrust-lab-secops-resilience` (resolved via `resolveServiceName(env)`), W3C `traceparent` 2-hop correlation (`0trust-lab-router` → `zerotrust-lab-secops-resilience`), pathname-only `http.target`, and `0trust.redaction_applied` JWT signature redaction. `OTLP_AUTH_HEADER` is mounted from GCP Secret Manager secret `grafana-otlp-auth-header`, and `XRayTelemetryDrawer.tsx` includes the `"Global Live Dashboard ↗"` link to `https://0trust.dev/observability`.

---

## Turnstile & 5-Minute Single-Session Lease Gate
- **Frontend Guard (`src/components/LabLeaseGuard.tsx`, re-exported via `src/shell/index.ts`)**: `src/App.tsx` wraps `<SecOpsResiliencePage>` with `<LabLeaseGuard labSlug="secops-resilience" labTitle="AI Supply Chain & Runtime Kill Switch" onOpenLabFlow={...}>` so `LabBriefModal` is accessible both before starting and while locked/occupied. Fails closed while `status === null` and on non-localhost network/5xx/non-JSON errors (with a **Retry** button), uses server-relative `retryAfterSec` countdowns, clears any active `driver.js` overlay on lease end/expiry, and displays an expiration notice on the Turnstile gate.
- **Edge Enforcement (`0trust-lab-router` + `LabLeaseDO`)**: Queries `GET /api/lease/secops-resilience/status`, renders the explicit Cloudflare Turnstile widget (`0x4AAAAAAGVF1oWC5CsFWn-J`) when available, acquires an `HttpOnly; Secure; SameSite=Lax` lease cookie (`lab_lease_secops-resilience`) via `POST /api/lease/secops-resilience/acquire` (300s hard cap, 25 calls/lease, 200 calls/UTC day), shows a countdown lock screen when occupied, and renders a sticky top `Session MM:SS | End Lab` utility bar while active (avoiding overlap with the X-Ray Telemetry Drawer).
- **Zero Engine Changes**: All existing same-origin `/api/secops-resilience/*` requests carry the `HttpOnly` lease cookie automatically; local development (`localhost` / `127.0.0.1`) and disabled lease configs pass through transparently.
- **Bounded Fallback & CI/CD Gates**: Unit-test / unbound-KV fallback maps in `functions/api/secops-resilience/*` are bounded (`MAX_EPHEMERAL_ENTRIES = 256`) with `1h` TTL eviction and are never written when `STATE_KV` is bound. `.github/workflows/ci.yml` gates PRs with `verify` (`tsc --noEmit`, `tsc -p tsconfig.server.json --noEmit`, `npm test`, `npm run build`) and `terraform-validate` (`terraform fmt -check`, `terraform init -backend=false -input=false`, `terraform validate` with Terraform `1.11.4` and multi-platform `.terraform.lock.hcl`), and `.github/workflows/deploy.yml` gates both `deploy-pages` and `deploy-cloudrun` behind `needs: test-and-build`.

- **X-Ray Telemetry Drawer Theme**: Uses Chrome DevTools Light Mode palette (`#ffffff` / `#f1f3f4` surfaces, `#dadce0` borders, `#202124` / `#5f6368` text, `#1a73e8` active indicators) for high-contrast readability.
- **3-Layer Unit Testing (`tests/*.test.ts`)**: `tsx --test` (`node:test`) covers Layer 1 Cloud Run adapter invariants (`tests/server.test.ts`), Layer 2 API route contracts with `MemoryKvAdapter` (`tests/api.test.ts`), and Layer 3 DOM-free engine + pure UI selectors (`src/engine/secopsResilienceSelectors.ts`, `tests/engine.test.ts`, `tests/selectors.test.ts`).

- **Lease-Boundary Lifecycle (`LabLeaseGuard`)**: Synced `src/components/LabLeaseGuard.tsx` with `onLeaseEnded?: () => void` callback invoked on **End Lab** (`handleRelease()`) and lease expiry transitions.

<!-- lab-shell sync: RoleSwitcherBar personalization (Phase 3) -->
