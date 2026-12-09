# TechCare 360 Enterprise (Version 2.0) — Final-Year Academic Project Report

> **Academic Note:** Template pages (Certificate / Declaration) include placeholders for institution, guide, and student details. All implemented modules, schemas, test counts, and Zoho status classifications in this report reflect verified artifacts present in the repository and connected `TECH360` Catalyst environment.

---

## Front Matter (Templates)

### 1. Title Page
**TECHCARE 360 ENTERPRISE**  
*A Multi-Tenant Customer Support, IT Service Management & INR Subscription Operations Platform Built on Zoho Catalyst and Integrated with the Zoho Ecosystem*  
- **Submitted by:** [Student Name / Roll Number]  
- **Guided by:** [Faculty Guide Name & Designation]  
- **Institution:** [Department of Computer Science / Information Technology, College Name]  
- **Academic Year:** 2026–2027  

### 2. Certificate Page Template
> Certified that this project report entitled **"TECHCARE 360 ENTERPRISE"** is the bona fide work carried out by **[Student Name]** in partial fulfillment of the requirements for the award of **[Degree Name]** during **[Academic Year]**.  
> Signature of Guide: \_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_ | Head of Department: \_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_ | Date: \_\_\_\_\_\_\_\_

### 3. Declaration Page Template
> I hereby declare that the work presented in this report has been developed independently with verifiable software implementations, tests, and documentation in the `TECH360` repository.

### 4. Acknowledgement
We express gratitude to our project guide, department faculty, and open/platform documentation teams for Zoho Catalyst, React, TypeScript, and Node.js.

### 5. Abstract
Modern SaaS and IT service organizations often suffer from fragmented ticketing channels, missed Service Level Agreement (SLA) commitments, isolated customer billing spreadsheets, and unverified manual troubleshooting. **TechCare 360 Enterprise** unifies multi-tenant customer support, ITIL-aligned incident/problem/RCA/KEDB engineering, technical endpoint diagnostics, and Indian Rupee (`INR / ₹`) subscription lifecycle management inside a single serverless architecture powered by **Zoho Catalyst** and **React + TypeScript**. It introduces deterministic business-hours SLA calculations, weighted skill-and-capacity ticket assignment, strict 8-role server-side Role-Based Access Control (RBAC), integer-paise INR and GST tax computation separated across Zoho Billing and Zoho Books, idempotent webhook ingestion, and bounded OAuth 2.0 retry recovery. Automated verification covers 15 backend unit/integration tests and 4 frontend security/currency tests.

### 6. Table of Contents
1. Introduction (Sections 7–13)
2. Requirements & System Analysis (Sections 14–17)
3. Architecture & UML Design (Sections 18–22)
4. Database, API & Subscription Design (Sections 23–28)
5. Implementation, Testing & Results (Sections 29–37)

---

## Chapter 1: Introduction & System Analysis

### 7. Introduction
TechCare 360 Enterprise bridges Customer Support portals, L1/L2 Technical Engineering workflows, Customer Success health governance, and recurring INR SaaS billing inside one cohesive web application.

### 8. Existing System & 9. Limitations
Traditional student help desks or legacy ticketing setups exhibit: (a) flat single-table CRUD tickets with no customer organization isolation, (b) clock-hour SLAs that ignore weekends/holidays or customer waiting pauses, (c) floating-point currency rounding bugs without Indian GST state logic, (d) unencrypted credentials or insecure client-side-only role hiding, and (e) missing retry/deduplication guards against Zoho API failures or duplicate webhooks.

### 10. Proposed System & 11. Problem Statement
**Problem Statement:** Design and validate a multi-tenant support & subscription platform that protects customer tenant boundaries server-side, computes exact SLA and INR/GST values deterministically, and orchestrates Zoho ecosystem APIs resiliently without duplicating authoritative systems of record.

### 12. Objectives & 13. Scope
- Enforce 8 canonical user roles with strict backend RBAC (`requireRoles`, `assertOrgAccess`) and session token revocation on logout.
- Implement Zoho Billing subscription lifecycle + Zoho Books service invoicing in whole integer paise (`en-IN`, two decimals).
- Provide transparent adapter status reporting (`LIVE`, `CONFIGURED`, `MOCKED`, `TESTED`, `UNSUPPORTED`).

### 14. Feasibility Study
- **Technical:** React 18 TypeScript SPA + Zoho Catalyst Node.js 18 Serverless I/O + Catalyst Data Store & Cache.
- **Operational:** Role-specific dashboards prevent cognitive overload while supporting end-to-end Tier-1 to Finance audits.
- **Economic:** Serverless execution on Catalyst minimizes idle compute overhead; open/sandbox Zoho adapter modes permit full local & classroom validation before paid API credentials are supplied.

### 15. Requirements Analysis, 16. Functional & 17. Non-Functional Requirements
- **Functional:** Public SaaS website & INR pricing (`/pricing`), Customer self-service portal & ticket KB deflection, L1/L2 Diagnostics Workbench (`HTTP`/`OAuth`/`DNS`/`AD`), Major Incident War Room, 5-Whys RCA & KEDB, SLA sweeps, Customer Success health engine, Subscription plan CRUD + GST configuration, Zoho Books approval workflow, Analytics CSV exports.
- **Non-Functional:** Light-theme accessible UI, responsive desktop/tablet/mobile grids, integer-paise arithmetic, salted `scrypt` password hashing, timing-safe token verification, secret redaction, idempotent mutations (`Idempotency-Key`), and duplicate webhook rejection.

---

## Chapter 2: Architecture, UML & Database Design

### 18. System Architecture & 19. Zoho Ecosystem Architecture
```mermaid
flowchart LR
  UI["React 18 + TypeScript SPA (Tailwind)"] -->|"X-TechCare-Token / REST /api/v1"| API["Catalyst Advanced I/O (techcare_api)"]
  API --> RBAC["Auth, RBAC & Entitlement Middleware"]
  RBAC --> ENGINES["SLA Engine · Assignment Engine · Currency/GST · KEDB Matching"]
  ENGINES --> STORE["Catalyst Data Store (10+ Live Tables) & Cache"]
  API --> ADAPTERS["Server-Side Zoho OAuth2 Adapters"]
  CRON["sla_monitor_cron"] --> STORE
  WORKER["sync_worker (Replay & Dead-Letter)"] --> ADAPTERS
```
- **Source-of-Truth Separation:** Zoho Catalyst (auth, SLAs, entitlements, audit logs); Zoho Desk (ticket IDs/threads); Zoho CRM (accounts/contacts); Zoho Billing (INR subscriptions, renewals, coupons); Zoho Books (approved custom service invoices); Zoho Analytics (KPIs/MRR); plus Zoho Assist, Cliq, SalesIQ, WorkDrive, Mail, Forms, Projects, Flow, Sign.

### 20. UML Use-Case Diagram
```mermaid
flowchart LR
  Cust((Customer)) --> UC1["Browse INR Plans & Subscribe"]
  Cust --> UC2["Submit Ticket & Give Assist Consent"]
  L1((Support Agent L1)) --> UC3["Triage Ticket & Internal Note"]
  L2((Support Engineer L2)) --> UC4["War Room, Diagnostics & 5-Whys RCA"]
  Lead((Team Lead)) --> UC5["Configure SLA & Assign Engineers"]
  Fin((Finance Exec)) --> UC6["Approve Books Invoices & Track GST"]
  Admin((System Admin)) --> UC7["Manage Plans, GST, RBAC & Zoho Health"]
```

### 21. Activity Diagram — Ticket & Subscription Lifecycle
```mermaid
flowchart TD
  Start([Customer Logs In]) --> CheckEnt{"Subscription Active / Quota Available?"}
  CheckEnt -->|No| RO["Return 403 SUBSCRIPTION_INACTIVE (Read-Only)"]
  CheckEnt -->|Yes| Desk["Create Zoho Desk Ticket + CRM Sync"]
  Desk --> SLA["Compute Business-Hours SLA & Auto-Assign"]
  SLA --> Triage["L1/L2 Diagnostics & Workaround / RCA"]
  Triage --> Resolve["Resolve Ticket -> Customer CSAT Survey"]
```

### 22. Sequence Diagram — Customer Upgrade & Ticket Flow
```mermaid
sequenceDiagram
  participant C as Customer UI
  participant API as Catalyst API
  participant B as Zoho Billing Adapter
  participant D as Zoho Desk Adapter
  C->>API: POST /subscriptions/change-plan (BUSINESS, INR)
  API->>API: Calculate integer paise + GST (CGST/SGST or IGST)
  API->>B: syncBillingSubscription()
  API-->>C: 200 Active Subscription + Entitlements Updated
  C->>API: POST /tickets (Subject, Priority)
  API->>API: requireActiveEntitlement('tickets')
  API->>D: createDeskTicket()
  API-->>C: 201 Ticket Created + SLA Deadlines
```

### 23. Database Design & 24. Data Dictionary
Catalyst Data Store holds 33 schema mappings (including 10 live provisioned tables on `TECH360`: `organizations`, `app_users`, `subscription_plans`, `subscription_mappings`, `sla_tracking`, `service_invoices`, `payment_event_mappings`, `webhook_events`, `audit_logs`, `integration_logs`) backed by Cloud Cache chunked snapshots. Detailed column definitions live in [`er-diagram-and-schema.md`](database/er-diagram-and-schema.md).

### 25. API Design, 26. UI Screen Specs, 27. Subscription/INR/GST & 28. Security Design
- **Currency & GST (`utils/currency.js` / `currency.ts`):** Base values stored in integer paise; formatted with `en-IN` grouping (`₹1,25,000.00`). Same-state billing splits rate evenly into `CGST` + `SGST`; inter-state applies `IGST`.
- **Security:** `crypto.scryptSync` + HMAC-SHA256 `jti` revocation on `/auth/logout`; production password reset never leaks recovery tokens in JSON; duplicate invoices blocked with `409 DUPLICATE_INVOICE`; duplicate webhooks ignored idempotently via `dedupKey`.

---

## Chapter 3: Implementation, Testing & Results

### 29. Implementation Summary
Modular backend routers under `functions/techcare_api/src/routes/` (`auth.js`, `customers.js`, `tickets.js`, `incidents.js`, `operations.js`, `governance.js`, `enterprise.js`, `operationsSuite.js`, `subscriptions.js`) paired with TypeScript React pages under `techcare360/src/pages/`.

### 30. Testing Methodology & 31. Actual Test Results (Verified)
- **Backend Automated Tests (`cd functions/techcare_api && npm test`):** `15/15` passed (covering Google sign-in & registration, 401/403 tenant isolation, Desk/CRM ticket creation & idempotency, CSAT low-rating alerts, Problem/RCA/KEDB/Defect, SLA math & sweeps, weighted assignment, integer paise & GST math, Zoho Billing upgrade/cancel/reactivate, backend `403 SUBSCRIPTION_INACTIVE` guard, `409 DUPLICATE_INVOICE`, webhook deduplication, and `logout` session revocation).
- **Frontend Automated Tests (`cd techcare360 && npx tsc --noEmit && npm test -- --watchAll=false`):** TypeScript check passed with 0 errors; Jest suite (`src/App.test.tsx`) passed `4/4` tests (demo auth hiding, staff invite guard, read-only manager write restriction, INR formatting & intra-state GST calculation).

### 32. Implementation Screenshots
Real browser verification screenshots of live deployed pages on `tech360-60091650180.development.catalystserverless.in` are captured during Stage 10 browser verification.

### 33. Results & Discussion, 34. Limitations & 35. Future Enhancements
- **Implemented:** Full-stack role isolation, deterministic SLA/assignment engines, INR/GST integer-paise ledger, entitlement middleware, live Catalyst Data Store table schemas, and automated tests.
- **Configured / Sandbox Adapters:** External Zoho org webhooks (`Desk`, `CRM`, `Billing`, `Books`, `Analytics`, `Mail`, `Assist`, `Cliq`) run transparently in `MOCKED` / `CONFIGURED` mode when external Zoho org OAuth tokens/scopes (e.g., `SCOPE_MISMATCH` observed on Zoho Desk MCP) are not provisioned, never fabricating live remote mutations.
- **Future Enhancements:** Provision live Zoho Billing hosted payment page credentials, Zoho Mail SMTP/API credentials, and end-to-end Playwright CI visual regression tests.

### 36. Conclusion
TechCare 360 Enterprise satisfies both academic engineering rigor and enterprise SaaS architectural expectations through deterministic algorithms, multi-tenant RBAC isolation, integer-paise INR/GST handling, and resilient Catalyst serverless execution.

### 37. References
1. Zoho Catalyst Documentation — Node.js Functions, Data Store, ZCQL, Authentication & Cache.
2. Zoho Billing & Zoho Books API v1/v3 India Edition GST Documentation.
3. Zoho Desk v1 & Zoho CRM v8 REST API Reference.
4. React 18, TypeScript 4/5 & Tailwind CSS Documentation.
