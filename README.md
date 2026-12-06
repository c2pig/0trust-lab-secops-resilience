# 0trust-lab-secops-resilience

**Lab 3 — AI Supply Chain & Runtime Kill Switch** for [`c2pig/0trust.dev`](https://0trust.dev) (`/secops-resilience`, Archetype B+C).

CycloneDX AI-BOM hash pinning, `CUST-CANARY-999` prompt-injection tripwire detection, and 3-Tier Agentic Kill Switch with CISO dual-custody.

- **Live Endpoint**: `https://lab.0trust.dev/secops-resilience`
- **Local Dev URL**: `http://localhost:5178/secops-resilience/`
- **API Prefix**: `/api/secops-resilience`
- **Architecture & Diagrams**: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)

## Role-Play Seats

- **Kieran Patel** (`MLSecOps · CI/CD & AI-BOM Gate`) — *Supply-Chain Admission Console*
- **Nadia Morales** (`SOC Lead · Runtime War Room`) — *Canary & Kill-Switchboard*
- **Morgan Vance** (`CISO · Dual-Custody Co-Signer`) — *Tier-3 Break-Glass Vault*

## Quick Start (Local Development)

The sandbox runs out of the box with in-memory state (`KV_BACKEND=memory`) and no external cloud secrets required:

```bash
npm ci
cp .env.example .env
npm run dev
```

This starts both the Vite frontend (`http://localhost:5178/secops-resilience/`) and the local Hono API server (`http://127.0.0.1:8080`, proxied via `/api`).

## Verification & Build

```bash
npm run typecheck
npm test
npm run build
npm run preview   # Preview built SPA on http://localhost:4178/secops-resilience/
```

## API Surface

- `/api/secops-resilience/prs`
- `/api/secops-resilience/verify-bom`
- `/api/secops-resilience/canary-probe`
- `/api/secops-resilience/kill-switch`

## Environment Variables

See [`.env.example`](.env.example) for all supported runtime, Firestore/KV, OTLP telemetry, and optional integration variables. Never commit `.env` or real credentials.
