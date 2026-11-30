# TechCare 360 — Intelligent IT Service Management & Customer Support Platform

**Catalyst Project:** `TECH360` (`81697000000078012`) · **Region:** `.in` · **Environment:** `Development`

TechCare 360 is a centralized, API-first IT Service Management (ITSM), Product Support, and Customer Success platform built with **React + TypeScript + Tailwind CSS** and **Zoho Catalyst**, designed to orchestrate the Zoho ecosystem (**Zoho Desk, Zoho CRM, Zoho Analytics, Zoho Projects, Zoho Assist, Zoho SalesIQ, Zoho Mail, Zoho Cliq, Zoho WorkDrive, Zoho Flow, Zoho Forms**).

---

## Implemented Structure

- [`catalyst.json`](catalyst.json) & [`.catalystrc`](.catalystrc) — Zoho Catalyst project manifest (`TECH360`, `.in` DC)
- [`functions/techcare_api/`](functions/techcare_api/index.js) — Catalyst Advanced I/O Express REST API (`/api/v1/*` and `/server/techcare_api/api/v1/*`)
- [`functions/sla_monitor_cron/`](functions/sla_monitor_cron/index.js) — Catalyst Cron Function (70% / 85% / 100% SLA threshold & breach escalation sweep)
- [`functions/sync_worker/`](functions/sync_worker/index.js) — Catalyst Job Function (async retry queue & CRM/Analytics recovery)
- [`techcare360/`](techcare360/src/App.tsx) — Catalyst React + TypeScript + Tailwind CSS web client with 6 role-specific dashboards and full ITSM modules

---

## Quick Start (Local Development & Verification)

### 1. Run Backend Tests & Start Catalyst API
```powershell
cd "d:\project\Tech 360\Techcare360\functions\techcare_api"
npm test
npm start
```
The API listens on `http://localhost:3001/api/v1`.

### 2. Start React + TypeScript + Tailwind Client
```powershell
cd "d:\project\Tech 360\Techcare360\techcare360"
npm start
```
(Proxies `/api/v1/*` to `http://localhost:3001`.)

### 3. Run via Zoho Catalyst CLI
```powershell
cd "d:\project\Tech 360\Techcare360"
catalyst serve
```

---

## Foundation & Architecture Package

| Document | Scope | Link |
| :--- | :--- | :--- |
| **Functional & RBAC Spec** | 6 roles, RBAC matrix, 16 modules (110+ features), KPIs, Release 1–3 roadmap | [`functional-specification.md`](documentation/requirements/functional-specification.md) |
| **System Architecture** | Catalyst runtime topology, authoritative ownership rules, Zoho Adapter pattern | [`system-architecture.md`](documentation/architecture/system-architecture.md) |
| **Zoho Setup & OAuth 2.0** | `TECH360` Catalyst setup, multi-DC OAuth, token vault, retries & webhooks | [`zoho-setup-and-oauth.md`](documentation/architecture/zoho-setup-and-oauth.md) |
| **ER Diagram & DB Schema** | Mermaid ER diagram + 28 Catalyst Data Store tables, indexes & isolation | [`er-diagram-and-schema.md`](documentation/database/er-diagram-and-schema.md) |
| **REST API & Workflows** | Complete `/api/v1/*` contracts, error codes, Workflows A–D | [`api-specification.md`](documentation/api/api-specification.md) |
| **Frontend & Dashboards** | 6 role-specific dashboards, 18 nav routes, responsive & Tailwind design system | [`frontend-and-dashboards.md`](documentation/architecture/frontend-and-dashboards.md) |
