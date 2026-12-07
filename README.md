# TechCare 360 Enterprise — Intelligent IT Service Management & Customer Support Platform

**Catalyst Project:** `TECH360` (`81697000000078012`) · **Region:** `.in` · **Environment:** `Development` · **Live URL:** `https://tech360-60091650180.development.catalystserverless.in/app/index.html`

TechCare 360 Enterprise is an industrial-grade Customer Support, IT Service Management (ITSM), Technical Diagnostics, Customer Success, and Service Billing platform built on **React + TypeScript + Tailwind CSS + Framer Motion** and **Zoho Catalyst Node.js Functions + Catalyst Data Store**, orchestrating the Zoho ecosystem (**Zoho Catalyst, Desk, CRM, Books, Analytics, SalesIQ, Assist, Cliq, WorkDrive, Forms, Mail, Projects, Flow, Sign**) with explicit per-product status governance (`LIVE`, `CONFIGURED`, `MOCKED`, `TESTED`, `UNSUPPORTED`).

---

## Core Architecture & Implemented Modules

- **8 Canonical Enterprise Roles & Isolated Portals**:
  1. `customer` — Own-organization tickets, SalesIQ Live Chat, Service Catalogue, Remote Assist Consent, Approved Service Invoices
  2. `support_agent_l1` — L1 Queue, Omnichannel Intake (SalesIQ/Mail/Forms), KB Deflection, Escalations, L1 Diagnostics
  3. `support_engineer_l2` — L2 Engineering Queue, Major Incident War Room, 5-Whys RCA, KEDB, Guided Diagnostics, Zoho Assist & CMDB
  4. `support_team_lead` — Team SLA Sweeps, Escalation & CAB Approvals, Workforce Balancing, Playbooks
  5. `customer_success_exec` — Customer 360, Explainable Health Scorecards, CSAT Trends & Service Report Jobs
  6. `finance_exec` — Draft Service Invoices, Finance Approval Gates, Zoho Books Sync & Payment Tracking
  7. `system_admin` — User & RBAC Provisioning, Zoho OAuth/Adapter Monitoring, Retry/DLQ Recovery, Catalyst Data Store Sync & Audit Logs
  8. `read_only_manager` — Executive Read-Only KPIs, SLA/CSAT Analytics, CSV Export & Audit Summaries

- **22 Enterprise Operational Modules**: Customer Portal, Authentication (Email Verification, Recovery, Google OAuth), Omnichannel Tickets & Chat (`SalesIQ`/`Mail`/`Forms`), IT Help Desk, Incident Management, Problem Management, Guided Technical Diagnostics (`HTTP`, `DNS/DHCP/TCP-IP/VPN`, `Windows/AD`, `API Request`, `OAuth Scopes`), RCA, SLA & Escalation Engine, Knowledge Base, CRM 360, Remote Support (`Assist`), Customer Success Health Rules, CSAT & Follow-Ups, Service Billing (`Zoho Books`), Team Collaboration (`Cliq`), Notification Centre, Automation Rules & Execution Logs, Analytics & Service Reports, 14-Product Integration Monitor, Admin & RBAC Matrix, Security & Audit Trail.

---

## Quick Start (Local Development & Testing)

### 1. Run Backend Tests (14 Tests) & Start Catalyst Function Locally
```powershell
cd "d:\project\Tech 360\Techcare360\functions\techcare_api"
npm test
npm start
```
The Catalyst API listens on `http://localhost:3001/api/v1` and `/server/techcare_api/api/v1`.

### 2. Run Frontend Typecheck, Jest Tests & Production Build
```powershell
cd "d:\project\Tech 360\Techcare360\techcare360"
npx tsc --noEmit
npm test -- --watchAll=false
npm run build
```

### 3. Deploy to Zoho Catalyst
```powershell
cd "d:\project\Tech 360\Techcare360"
catalyst deploy --only "functions:techcare_api,functions:sla_monitor_cron,functions:sync_worker,client" --non-interactive
```

---

## Project Documentation & Schema Package

| Document | Scope | Link |
| :--- | :--- | :--- |
| **Client Project Handover** | Complete client-ready project details, roles, accounts, 25 modules, 14 Zoho integrations, QA summary & go-live checklist | [`CLIENT_PROJECT_DETAILS.md`](CLIENT_PROJECT_DETAILS.md) |
| **System Architecture** | Catalyst runtime topology, authoritative ownership (Desk/CRM/Books), OAuth 2.0 & honest status rules | [`system-architecture.md`](documentation/architecture/system-architecture.md) |
| **Zoho Setup & OAuth 2.0** | `TECH360` Catalyst setup, multi-DC OAuth, token vault, rate limits & webhook secrets | [`zoho-setup-and-oauth.md`](documentation/architecture/zoho-setup-and-oauth.md) |
| **ER Diagram & DB Schema** | Mermaid ER diagram + 29 Catalyst Data Store tables & import CSVs | [`er-diagram-and-schema.md`](documentation/database/er-diagram-and-schema.md) |
| **Data Store Import CSVs** | 29 ready-to-import Catalyst Console CSV templates | [`catalyst-datastore-import/`](documentation/database/catalyst-datastore-import) |
| **REST API Spec** | `/api/v1/*` contracts, `X-TechCare-Token` auth, RBAC & workflows | [`api-specification.md`](documentation/api/api-specification.md) |
| **Frontend & Dashboards** | 8 role dashboards, light-first Tailwind + Framer Motion design system | [`frontend-and-dashboards.md`](documentation/architecture/frontend-and-dashboards.md) |
| **Catalyst Console Setup** | Importing Data Store tables, Cron schedules & environment variables | [`catalyst-console-setup.md`](documentation/deployment/catalyst-console-setup.md) |
| **Recruiter Demo Guide** | End-to-end walkthrough script demonstrating Zoho TSE / PSE skills | [`recruiter-demo-walkthrough.md`](documentation/recruiter-demo-walkthrough.md) |
