# TechCare 360 Enterprise — Complete Client Project Handover & Details

**Platform:** Integrated Customer Support, IT Service Management (ITSM), Technical Diagnostics, Customer Success & Service Billing Platform  
**Live Web Application:** https://tech360-60091650180.development.catalystserverless.in/app/index.html  
**Live Catalyst API Base:** `https://tech360-60091650180.development.catalystserverless.in/server/techcare_api/api/v1`  
**GitHub Repository:** https://github.com/Hariharanravikumar001/Tech-360.git (branch `main`)  
**Catalyst Project:** `TECH360` · **Project ID:** `81697000000078012` · **Environment:** `Development` (`60091650180`) · **Region / Timezone:** `.in` / `Asia/Kolkata`

---

## 1. Executive Summary

**TechCare 360 Enterprise** is a production-structured, multi-tenant support and IT operations platform built exclusively on **Zoho Catalyst Serverless (Node.js 18)** and **React + TypeScript + Tailwind CSS**.

It combines customer-facing self-service portals with internal Tier-1/Tier-2 engineering workflows, automated business-hours SLA tracking, Major Incident War Rooms, 5-Whys RCA & KEDB, CMDB dependency mapping, guided diagnostic playbooks, explainable customer health rules, and Zoho Books service billing approvals.

---

## 2. Technology Stack & Architecture

### Frontend (`techcare360/`)
- **Framework & Language:** React `18.3.1`, TypeScript `4.9.5`
- **Styling & Motion:** Tailwind CSS `3.4.19` (Light Theme default + Dark mode toggle), Framer Motion `15.0.1`, Lucide React `0.460.0`
- **Deployment Plugin:** `zcatalyst-cli-plugin-react` (`^0.0.4`) via Zoho Catalyst Web Client Hosting
- **Session Transport:** Uses custom `X-TechCare-Token` HTTP header (instead of `Authorization: Bearer`) so Zoho Catalyst Edge Gateway never intercepts application session tokens with `INVALID_TOKEN`.

### Backend (`functions/`)
- **`techcare_api`** (`node18`, type `advancedio`, Express `4.21.2`): Main REST API (`/api/v1/*` and `/server/techcare_api/api/v1/*`), RBAC middleware, SLA engine, auto-assignment engine, Zoho adapters, and Catalyst storage bridge.
- **`sla_monitor_cron`** (`node18`, type `cron`): Scheduled SLA sweep function triggering 70% / 85% / 100% breach alerts and escalation paths.
- **`sync_worker`** (`node18`, type `job`): Background integration retry / sync queue worker.
- **Catalyst SDK Packages:** `@zcatalyst/auth`, `@zcatalyst/cache`, `@zcatalyst/datastore`, `@zcatalyst/zcql`.

### Data Persistence (`TECH360`)
- **Primary Schema:** 29 normalized Catalyst Data Store tables (ready-to-import CSV templates in [`documentation/database/catalyst-datastore-import/`](documentation/database/catalyst-datastore-import)).
- **Resilient Runtime Persistence:** On live Catalyst, the application runs cleanly with Zoho Catalyst Cache (`Default` segment) and local state persistence out of the box even before importing Data Store tables, and seamlessly integrates with Catalyst Data Store once tables are created in Catalyst Console.

---

## 3. User Roles, Access Control & Seeded Client Accounts

TechCare 360 enforces strict backend RBAC (`requireRoles(...)`), per-organization tenant boundaries (`organizationId`), internal-note redaction, and role-scoped frontend navigation across **8 canonical roles**:

| Canonical Role Key | Responsibility Scope | Seeded Account Email | Organization |
| :--- | :--- | :--- | :--- |
| `customer` | Own-org tickets, Live Chat intake, KB, Service Catalogue, CMDB view, Zoho Assist consent, Approved invoices (no Drafts/internal notes) | `arjun.patel@acmefinserve.com` | Acme FinServe (`org-2`) |
| `customer` | Multi-tenant customer account (isolated to NovaMed) | `priya.sharma@novamed.io` | NovaMed Health (`org-3`) |
| `customer` | Multi-tenant customer account (isolated to Kinetic Retail) | `vikram.das@kineticretail.in` | Kinetic Retail (`org-4`) |
| `support_agent_l1` | L1 Ticket Queue, Omnichannel (`SalesIQ`/`Mail`/`Forms`), KB deflection, Escalations, L1 Diagnostics | `karthik.agent@techcare360.in` | TechCare Ops (`org-1`) |
| `support_engineer_l2` | L2 Engineering Queue, Major Incidents, Problems, 5-Whys RCA, KEDB, Defects, Guided Diagnostics, Zoho Assist, CMDB, Monitoring, Changes | `ananya.eng@techcare360.in` | TechCare Ops (`org-1`) |
| `support_team_lead` | SLA Policy & Sweeps, Escalation Approvals, CAB Change Approvals, Technician Workload & Routing, Cliq Alerts | `meera.manager@techcare360.in` | TechCare Ops (`org-1`) |
| `customer_success_exec` | Customer 360, Zoho CRM Sync, Explainable Account Health Rules, CSAT Follow-ups, Service Report Jobs | `kavya.cs@techcare360.in` | TechCare Ops (`org-1`) |
| `finance_exec` | Draft Service Invoices, Finance Approval Gates, Zoho Books Invoice Sync, Payment Settlement (`Paid`) | `rohit.finance@techcare360.in` | TechCare Ops (`org-1`) |
| `system_admin` | Full Platform Admin, User/Role Provisioning, 14-Product Integration Monitor, DLQ Retry, Catalyst Data Store Sync, Security & Audit Logs | `hari.admin@techcare360.in` | TechCare Ops (`org-1`) |
| `read_only_manager` | Executive Read-Only KPIs, SLA/CSAT Analytics, CSV Exports, Approved/All Billing Read, Audit Summaries (403 on writes) | `sanjay.vp@techcare360.in` | TechCare Ops (`org-1`) |

> **Default Seeded Password (Development/Test Environment):** `TechCare@2026`  
> **Client Go-Live Note:** Rotate all seeded passwords immediately before moving `TECH360` to Production. Public self-registration creates `customer` accounts automatically; internal staff roles require a valid `STAFF_INVITE_CODE` when enabled.

---

## 4. Complete Application Scope (Public Site & Workspace Modules)

### Public Marketing & Onboarding Portal (`/app/index.html` + Hash Routes)
- **Landing & Product Routes:** `/`, `/platform`, `/features`, `/solutions`, `/solutions/itsm`, `/solutions/it-operations`, `/solutions/product-support`, `/solutions/customer-experience`, `/ai`, `/integrations`, `/pricing`, `/about`, `/contact`, `/request-demo`, `/docs`, `/faq`, `/status`, `/security`.
- **Authentication & Recovery Flows:**
  - `/login`: Email/password login, Email Verification panel (`/auth/send-verification` & `/auth/verify-email`), and Forgot/Reset Password panel (`/auth/forgot-password` & `/auth/reset-password`).
  - `/register`: Customer self-registration (redirects to `/login` with pre-filled email & confirmation banner) plus invite-code-gated staff signup.
  - Note: Demo quick-fill credentials and mock Google Sign-In buttons remain hidden when `demoAuthEnabled` / `googleConfigured` are `false` in `/auth/meta`.

### Authenticated Workspace Modules (25 Navigation Sections)
1. **Role-Specific Dashboards (`dashboard`)** — Distinct KPIs and quick actions tailored to each of the 8 roles.
2. **Omnichannel Ticketing (`tickets`)** — Ticket creation, priority/category routing, business-hours SLA countdowns, public/internal comment isolation, reopen, escalation, and CSAT feedback (`<= 2` stars auto-creates follow-up alerts).
3. **Live Chat & Omnichannel Intake (`omnichannel`)** — Zoho SalesIQ, Zoho Mail, and Zoho Forms event ingestion with 1-click chat-to-ticket conversion + Zoho Cliq alert dispatch.
4. **Customers & CRM 360 (`customers`)** — Organization directory, multi-tenant customer 360 profiles, and Zoho CRM sync triggers.
5. **Customer Success & Health (`customer-success`)** — Explainable rule-based account health scoring (SLA breaches, critical tickets, CSAT averages) with manual recalculation.
6. **Major Incident War Room (`incidents`)** — Major incident lifecycle, ticket linking, cluster detection, and status transitions.
7. **Problems, 5-Whys RCA, KEDB & Defects (`problems`)** — Root-cause documentation, Known Error Database workarounds, and Zoho Projects defect logging.
8. **Guided Technical Diagnostics Workbench (`diagnostics`)** — Playbooks for `HTTP`, `NETWORK_DNS_VPN`, `WINDOWS_AD`, `API_REQUEST`, and `OAUTH_PERMISSIONS`, plus live HTTP/OAuth endpoint analyzer and run logging.
9. **SLA Management (`sla`)** — Customer-specific and global business-hours SLA policies plus manual/cron SLA sweep execution.
10. **Escalation Queue (`escalations`)** — Tiered escalation approvals and breach tracking.
11. **Technician Workforce (`technicians`)** — Capacity/skills workload tracking, availability status toggles, and routing recommendations.
12. **Knowledge Management (`knowledge`)** — Article authoring, manager publishing workflow, helpfulness voting, and ticket-form self-service deflection.
13. **Remote Support (`remote-support`)** — Consent-gated Zoho Assist remote session workflow (`Awaiting Consent` -> Customer Consent -> Session Completion).
14. **Service Billing & Books Invoices (`billing`)** — Draft invoice creation (`finance_exec` / `system_admin`), Finance Approval gate (syncs to Zoho Books and reveals invoice to customer), and settlement tracking (`Paid`).
15. **IT Service Catalogue (`service-catalogue`)** — Predefined IT service requests (`Account`, `Access`, `Laptop`, `Software`, `VPN`, `Mailbox`, `MFA`, `Server`) with approval workflow.
16. **CMDB & Assets (`assets`)** — Hardware/software/server assets, customer environments, and service-to-infrastructure dependency health.
17. **Infrastructure Monitoring & Alert Correlation (`monitoring`)** — Host telemetry, maintenance mode toggles, alert acknowledgment, and 1-click alert-to-incident conversion.
18. **Change & Release Management (`changes`)** — Normal/Standard/Emergency change requests, rollback plans, and Change Approval Board (CAB) approvals.
19. **Intelligent Ops & Automation (`enterprise-ops`)** — Security Ops, BCDR DR drills, DevOps release rollbacks, Vendor SLAs, Automation rule toggles, Multi-tenant subscriptions, and Rule-Based Advisory Copilot.
20. **Reports & Analytics (`reports`)** — Performance KPIs, SLA/CSAT summaries, CSV exports, and scheduled customer report jobs.
21. **Integrations & Catalyst DB Health (`integrations`)** — Live health status for all 14 Zoho products, sync logs, retry/DLQ triggers, and Catalyst Data Store verification.
22. **Notifications Centre (`notifications`)** — In-app unread counters, SLA/consent/billing alerts, mark-read actions.
23. **Security & Audit Logs (`audit-logs`)** — Immutable actor/entity/action audit trail.
24. **Admin & RBAC (`settings`)** — User provisioning, role assignment, organization creation, and 8-role permission visibility (`system_admin` only).
25. **My Profile (`profile`)** — Locked to the logged-in user's role with safe profile updates and clean logout.

---

## 5. Zoho Ecosystem Integration Status Matrix (14 Products)

TechCare 360 strictly separates **live runtime capabilities** from **sandbox-mocked adapters** (`zohoOAuthManager.js`) so no unconfigured integration is misreported as live:

| Zoho Product | Tier | Current Live Catalyst Status | Purpose & Required Environment Variables for Live OAuth Cutover |
| :--- | :--- | :--- | :--- |
| **Zoho Catalyst** | CORE | `LIVE` | Serverless Node.js functions (`techcare_api`, `sla_monitor_cron`, `sync_worker`), Cloud Cache, Web Hosting, Data Store / ZCQL |
| **Zoho Desk** | CORE | `MOCKED` (Sandbox Adapter) | Authoritative tickets & SLAs (`ZOHO_DESK_ORG_ID` + `ZOHO_DESK_ACCESS_TOKEN` or `ZOHO_CLIENT_ID`/`ZOHO_CLIENT_SECRET`/`ZOHO_REFRESH_TOKEN`) |
| **Zoho CRM** | CORE | `MOCKED` (Sandbox Adapter) | Customer accounts & contacts (`ZOHO_CRM_ACCESS_TOKEN` or `ZOHO_CRM_REFRESH_TOKEN` + `ZOHO_CLIENT_ID`/`ZOHO_CLIENT_SECRET`) |
| **Zoho Analytics** | CORE | `MOCKED` (Sandbox Adapter) | SLA & CSAT BI snapshots (`ZOHO_ANALYTICS_WORKSPACE_ID` + OAuth credentials) |
| **Zoho Books** | CORE | `MOCKED` (Sandbox Adapter) | Service billing & invoice sync (`ZOHO_BOOKS_ORG_ID` + `ZOHO_BOOKS_ACCESS_TOKEN` or `ZOHO_BOOKS_REFRESH_TOKEN`) |
| **Zoho SalesIQ** | ADDITIONAL | `MOCKED` (Sandbox Adapter) | Live chat-to-ticket intake (`ZOHO_SALESIQ_APP_ID` + OAuth token + `ZOHO_WEBHOOK_SECRET`) |
| **Zoho Assist** | ADDITIONAL | `MOCKED` (Sandbox Adapter) | Consent-gated remote support (`ZOHO_ASSIST_ACCESS_TOKEN` or `ZOHO_ASSIST_REFRESH_TOKEN`) |
| **Zoho Cliq** | ADDITIONAL | `MOCKED` (Sandbox Adapter) | War room / breach alerts (`ZOHO_CLIQ_WEBHOOK_URL` or `ZOHO_CLIQ_ACCESS_TOKEN`) |
| **Zoho WorkDrive** | ADDITIONAL | `MOCKED` (Sandbox Adapter) | Diagnostic evidence packets & runbooks (`ZOHO_WORKDRIVE_FOLDER_ID` + OAuth credentials) |
| **Zoho Forms** | ADDITIONAL | `MOCKED` (Sandbox Adapter) | Structured incident intake webhooks (`ZOHO_FORMS_WEBHOOK_SECRET` or `ZOHO_FORMS_ACCESS_TOKEN`) |
| **Zoho Mail** | ADDITIONAL | `MOCKED` (Sandbox Adapter) | Verification/recovery emails & replies (`ZOHO_MAIL_ACCOUNT_ID` + `ZOHO_MAIL_ACCESS_TOKEN`) |
| **Zoho Projects** | ADDITIONAL | `MOCKED` (Sandbox Adapter) | Defect & problem task linking (`ZOHO_PROJECTS_PORTAL_ID` + OAuth credentials) |
| **Zoho Flow** | OPTIONAL | `UNSUPPORTED` (Until configured) | Optional cross-product outbound webhook (`ZOHO_FLOW_WEBHOOK_URL`) |
| **Zoho Sign** | OPTIONAL | `UNSUPPORTED` (Until configured) | Optional SLA / MSA e-signature workflows (`ZOHO_SIGN_ACCESS_TOKEN`) |

---

## 6. 29 Catalyst Data Store Tables (Ready for Console Import)

All 29 schema CSVs are located in [`documentation/database/catalyst-datastore-import/`](documentation/database/catalyst-datastore-import) and documented in [`er-diagram-and-schema.md`](documentation/database/er-diagram-and-schema.md):

`app_users`, `assets`, `audit_logs`, `automation_rules`, `bcdr_plans`, `change_requests`, `csat_submissions`, `customer_environments`, `customer_report_jobs`, `defects`, `devops_releases`, `diagnostic_runs`, `escalations`, `incidents`, `integration_logs`, `known_errors`, `notification_jobs`, `organizations`, `problems`, `remote_session_metadata`, `service_invoices`, `service_requests`, `sla_policies`, `sla_tracking`, `support_channel_events`, `support_playbooks`, `sync_checkpoints`, `vendors`, `workflow_execution_logs`.

---

## 7. Verification Summary (Pre-Handover Sign-Off)

| Verification Layer | Scope | Observed Result |
| :--- | :--- | :--- |
| **Backend Unit Tests** (`functions/techcare_api`) | Auth, Google/Invite/RBAC boundaries, SLA business-hours engine, auto-assignment, intelligence, Catalyst Bridge | **14 / 14 passed** (`npm test`) |
| **Frontend Static & Unit Checks** (`techcare360`) | TypeScript (`tsc --noEmit`), Jest security/RBAC UI specs (`App.test.tsx`), production React build | **0 TS errors · 3 / 3 tests passed · Clean build** (`main.9a46331e.js`) |
| **Live Catalyst API E2E** | Public routes, full Customer register/verify/reset/login/profile/logout lifecycle, all 8 canonical roles, negative `403`/isolation rules, ITSM/SLA/Billing/CS/Diagnostics/Integrations | **24 / 24 checks passed** against live Catalyst URL |
| **Live Browser E2E (`1280x800` & `390x844`)** | All public marketing pages, customer portal isolation, Finance billing lifecycle, L2 Diagnostics, Admin Search & 14-product status page, remaining roles (`L1`, `Team Lead`, `CS Exec`, `Read-Only Manager`), zero overflow on mobile | **0 console errors · 0 4xx/5xx network errors** |

---

## 8. Client Production Go-Live Checklist

1. **Import Data Store Tables:** Upload the 29 CSVs from `documentation/database/catalyst-datastore-import/` into **Catalyst Console -> Cloud Scale -> Data Store** (see [`catalyst-console-setup.md`](documentation/deployment/catalyst-console-setup.md)).
2. **Configure Zoho OAuth Credentials:** Add `ZOHO_DC=in` (or `com`/`eu`/`au`) and the required Zoho product tokens/org IDs into **Catalyst Console -> Serverless -> Functions -> `techcare_api` -> Environment Variables**, then redeploy.
3. **Enable Cron & Worker Schedules:** Confirm `sla_monitor_cron` schedule is enabled in **Catalyst Console -> Job Scheduling**.
4. **Rotate Passwords & Secrets:** Replace default `TechCare@2026` credentials on seeded accounts and set `STAFF_INVITE_CODE` & `TECHCARE_TOKEN_SECRET` in environment variables before Production deployment.
5. **Detailed Technical References:**
   - [System Architecture](documentation/architecture/system-architecture.md)
   - [Zoho Setup & OAuth 2.0](documentation/architecture/zoho-setup-and-oauth.md)
   - [REST API Specification](documentation/api/api-specification.md)
   - [ER Diagram & Schema](documentation/database/er-diagram-and-schema.md)
   - [Frontend & Dashboards](documentation/architecture/frontend-and-dashboards.md)
   - [Catalyst Console Setup](documentation/deployment/catalyst-console-setup.md)
   - [Recruiter & Stakeholder Demo Walkthrough](documentation/recruiter-demo-walkthrough.md)
