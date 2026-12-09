# TechCare 360 Enterprise — Unified Customer Support, ITSM & Subscription Operations Platform

**Catalyst Project:** `TECH360` (`81697000000078012`) · **Region:** `.in` · **Environment:** `Development` · **Live URL:** https://tech360-60091650180.development.catalystserverless.in/app/index.html

TechCare 360 Enterprise (Version 2.0) is an integrated Customer Support, IT Service Management (ITSM), Technical Diagnostics, Customer Success, and INR Subscription Operations platform built with **React + TypeScript + Tailwind CSS + Framer Motion** and **Zoho Catalyst Node.js Functions + Catalyst Data Store**, orchestrating **15 Zoho ecosystem adapters** (**Zoho Catalyst, Desk, CRM, Billing, Books, Analytics, SalesIQ, Assist, Cliq, WorkDrive, Forms, Mail, Projects, Flow, Sign**) with explicit per-product status governance (`LIVE`, `CONFIGURED`, `MOCKED`, `TESTED`, `UNSUPPORTED`).

---

## Core Architecture & Implemented Capabilities

- **Single Product Identity & Light-First Design System**:
  - Public routes follow one consolidated sitemap (`/`, `/platform`, `/integrations`, `/pricing`, `/security`, `/docs`, `/contact`, `/login`, `/register`) with dynamic admin-configured INR pricing plans and contact enquiry persistence.
- **8 Canonical Enterprise Roles & Backend RBAC**:
  1. `customer` — Own-organization tickets, KB deflection, Live Chat, Service Catalogue, Zoho Assist consent, INR Subscription management, Approved Books Invoices
  2. `support_agent_l1` — L1 Queue, Omnichannel Intake (`SalesIQ`/`Mail`/`Forms`), Replies vs Internal Notes, Guided HTTP/OAuth Diagnostics
  3. `support_engineer_l2` — L2 Engineering Queue, Major Incident War Room, 5-Whys RCA, KEDB, Deep Diagnostics, Zoho Assist & CMDB
  4. `support_team_lead` — Business-hours SLA Sweeps, Escalation & CAB Approvals, Skill & Load Auto-Routing
  5. `customer_success_exec` — Customer 360, Explainable Account Health Scorecards, CSAT Follow-ups & Service Reports
  6. `finance_exec` — Service Invoices in Zoho Books (`₹` INR), Finance Approval Gate, Subscriptions & GST Reconciliation
  7. `system_admin` — Users & RBAC, INR Plan & GST Configuration, Tenant Entitlement Overrides, 15-Product Zoho Health, Replay Queue & Audit Logs
  8. `read_only_manager` — Strict GET-only Executive KPIs, SLA/CSAT/MRR Analytics, CSV Export & Audit Summaries
- **Indian Rupee (INR / ₹) & GST Billing Architecture**:
  - Integer-paise calculations across `functions/techcare_api/src/utils/currency.js` and `techcare360/src/utils/currency.ts` formatted in `en-IN` two-decimal precision (`₹1,25,000.00`).
  - Strict system separation: **Zoho Billing** manages recurring subscriptions (`Starter`, `Professional`, `Business`, `Enterprise`), trials, upgrades/downgrades, cancellations, and coupons; **Zoho Books** handles approved custom service invoices with duplicate guards.
  - Place-of-supply GST split (**CGST + SGST** intra-state vs. **IGST** inter-state) configured dynamically by Administrators.
- **Hardened Catalyst Security & Resilience**:
  - Salted `crypto.scryptSync` password verification, `jti`-backed session revocation on logout, server-side subscription entitlement middleware (`403 SUBSCRIPTION_INACTIVE` / `QUOTA_EXCEEDED`), idempotent webhook deduplication (`webhook_events`), and live Catalyst Data Store tables provisioned on `TECH360`.

---

## Quick Start (Local Development & Testing)

### 1. Run Backend Tests (15 Tests) & Start Catalyst Function Locally
```powershell
cd "d:\project\Tech 360\Techcare360\functions\techcare_api"
npm test
npm start
```
The Catalyst API listens on `http://localhost:3001/api/v1` and `/server/techcare_api/api/v1`.

### 2. Run Frontend Typecheck, Jest Tests (4 Tests) & Production Build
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

## Documentation Index

| Document | Scope | Link |
| :--- | :--- | :--- |
| **Final-Year Academic Project Report** | Formal 37-section academic report, UML diagrams, ER schema & test results | [`FINAL_YEAR_PROJECT_REPORT.md`](documentation/FINAL_YEAR_PROJECT_REPORT.md) |
| **Interview & Recruiter Demo Guide** | 5–7 minute SaaS INR evaluation walkthrough, security proofs & Q&A | [`INTERVIEW_AND_REVIEW_GUIDE.md`](INTERVIEW_AND_REVIEW_GUIDE.md) |
| **Client & Architecture Details** | Role boundaries, module inventory, 15 Zoho adapters & deployment checklist | [`CLIENT_PROJECT_DETAILS.md`](CLIENT_PROJECT_DETAILS.md) |
| **System Architecture** | Catalyst runtime topology, authoritative ownership (Desk/CRM/Billing/Books) & OAuth 2.0 | [`system-architecture.md`](documentation/architecture/system-architecture.md) |
| **ER Diagram & DB Schema** | Catalyst Data Store schema & import CSVs | [`er-diagram-and-schema.md`](documentation/database/er-diagram-and-schema.md) |
| **REST API Spec** | `/api/v1/*` contracts, `X-TechCare-Token` auth, RBAC & workflows | [`api-specification.md`](documentation/api/api-specification.md) |
