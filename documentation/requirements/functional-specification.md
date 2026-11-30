# TechCare 360 — Functional Requirements & RBAC Specification

**Document ID:** TC360-REQ-001  
**Version:** 1.0  
**Date:** 2026-11-29  
**Milestone:** Foundation & Architecture Package  

---

## 1. Executive Summary & Scope

**TechCare 360** is a centralized, API-first IT Service Management (ITSM), Product Support, and Customer Success platform built on **React + TypeScript + Tailwind CSS** and **Zoho Catalyst**, orchestrating the Zoho product ecosystem (**Zoho Desk, Zoho CRM, Zoho Analytics, Zoho Projects, Zoho Assist, Zoho SalesIQ, Zoho Mail, Zoho Cliq, Zoho WorkDrive, Zoho Flow, Zoho Forms**).

### Core Architectural Principle (Authoritative Ownership)
- **Zoho Desk** owns the official support ticket lifecycle and ticket conversations.
- **Zoho CRM** owns customer accounts, contacts, and relationship records.
- **Zoho Catalyst** owns custom application logic, RBAC, SLA policy & breach tracking, technician skills/workload, incidents/problems/RCA/KEDB, integration health/retry queues, and audit logs.

---

## 2. User Roles & RBAC Matrix

### 2.1 Six Major Roles

| Role Key | Role Name | Primary Responsibility | Scope & Isolation |
| :--- | :--- | :--- | :--- |
| `super_admin` | **Super Admin** | System configuration, integrations, OAuth tokens, users, roles, audit logs | Global (all organizations & departments) |
| `support_manager` | **Support Manager** | Team workload, escalations, SLA monitoring, technician assignments, approvals | Department / assigned organizations |
| `support_agent` | **Support Agent** | Customer communication, ticket triage, categorization, replies, status updates | Department / assigned tickets |
| `technical_engineer` | **Technical Engineer** | Technical troubleshooting, incidents, problems, RCA, KEDB, remote sessions, defects | Assigned incidents/tickets/problems |
| `customer` | **Customer** | Submit tickets, view ticket progress, browse KB, consent to remote sessions, submit CSAT | **Strict own-organization isolation** (`organization_id`) |
| `management` | **Management** | Executive KPIs, SLA compliance, CSAT, workload, and recurring issue analytics | Read-only across dashboards & reports |

### 2.2 Permission Matrix by Module

Legend: **C** = Create, **R** = Read, **U** = Update, **D** = Delete/Archive, **A** = Approve/Assign/Administer, **Own** = Own organization/assigned only, **—** = No access.

| Module | Super Admin | Support Manager | Support Agent | Technical Engineer | Customer | Management |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **1. Customers & Organizations** | C R U D | R U | R U | R | R U (Own) | R |
| **2. Ticket Management** | C R U D A | C R U A | C R U | R U (Tech notes) | C R (Own) | R |
| **3. Automatic & Manual Assignment** | R U A | R U A | R | R | — | R |
| **4. Incidents, Problems, RCA & KEDB** | C R U D A | C R U A | R | C R U | — | R |
| **5. SLA Policies & Escalations** | C R U D A | R U A | R | R | R (Targets on own) | R |
| **6. Technician & Workforce Mgmt** | C R U D A | R U A | R (Self) | R (Self) | — | R |
| **7. Customer Escalation Mgmt** | C R U D A | R U A | C R | R | C R (Own) | R |
| **8. Knowledge Base & Portal** | C R U D A | C R U A | C R U | C R U | R + Vote (Public) | R |
| **9. Omnichannel Communication** | C R U A | R U | C R U | R U (Internal) | C R (Own) | R |
| **10. Remote Support (Zoho Assist)** | R A | R A | R (Request) | C R U (Authorized) | Consent / Join | R (Audit) |
| **11. CSAT & Quality Mgmt** | R A | R U A | R | R | C R (Own survey) | R |
| **12. AI Assistance & Recommendations** | C R U A | R U A | R (Suggestions) | R (Suggestions) | R (KB suggestions) | R |
| **13. Reporting & BI (Zoho Analytics)** | R A (Export) | R (Export) | R (Own metrics) | R (Own metrics) | — | R (Export) |
| **14. Notifications & Alerts** | C R U A | R U | R (Own) | R (Own) | R (Own) | R (Summaries) |
| **15. Integration & API Monitoring** | C R U A | R | — | R (Logs) | — | R (Health) |
| **16. Admin, Security & Audit Logs** | C R U D A | R (Dept audit) | — | — | R (Own session) | R (Summary) |

### 2.3 Security & Access Guardrails
- **Organization Isolation:** Every API endpoint handling customer-scoped entities (`tickets`, `incidents`, `assets`, `environments`, `feedback`, `notifications`) enforces `req.auth.organization_id` filtering when `role === 'customer'`. Cross-organization access returns `403 Forbidden`.
- **Department Isolation:** Agents and managers are scoped to their configured `department_id` unless granted multi-department visibility.
- **Field-Level Security:** Internal technician notes (`is_internal = true`), SLA internal escalation logs, integration error traces, and AI sentiment warnings are stripped from payloads returned to `customer` users.
- **Session & MFA:** Managed via Catalyst Authentication with configurable session timeouts, MFA enforcement for staff/admin roles, and audit logging on every privileged administrative mutation.

---

## 3. Complete Functional Requirements (16 Modules, 110+ Capabilities)

### Module 1 — Customer & Organization Management (`REQ-M01`)
- `REQ-M01.01` Customer self-registration and admin-provisioned onboarding with email verification.
- `REQ-M01.02` Secure customer login, logout, password reset, and session management.
- `REQ-M01.03` Organization registration with domain mapping, account status (`Active`, `Suspended`, `Onboarding`), and priority tier (`Standard`, `VIP`, `Enterprise`).
- `REQ-M01.04` Multiple customer contacts per organization with primary/billing/technical contact flags.
- `REQ-M01.05` Bidirectional CRM contact & account synchronization (`crm_account_id`, `crm_contact_id`).
- `REQ-M01.06` Unified Customer 360 Profile: contact history, open/unresolved tickets, historical complaints, environment profile, and rolling CSAT score.

### Module 2 — Intelligent Ticket Management (`REQ-M02`)
- `REQ-M02.01` Create, edit, filter, search, sort, assign, reassign, reopen, and archive/delete (role-gated) support tickets.
- `REQ-M02.02` Official ticket creation and unique Ticket ID backed by **Zoho Desk** (`desk_ticket_id`, `ticket_number`).
- `REQ-M02.03` Category and subcategory taxonomy, priority (`Critical`, `High`, `Medium`, `Low`), and lifecycle statuses (`Open`, `In Progress`, `Waiting on Customer`, `Escalated`, `Resolved`, `Closed`).
- `REQ-M02.04` Attachment uploads (routed to Zoho Desk / WorkDrive with size and MIME validation).
- `REQ-M02.05` Dual-stream timeline: customer-visible replies vs. internal technician notes, plus full immutable activity timeline.
- `REQ-M02.06` Customer resolution confirmation flow before permanent closure.
- `REQ-M02.07` Advanced (Release 2/3): Duplicate detection, similar issue suggestions, AI categorization & priority recommendation, sentiment escalation hints, dependency linking, bulk operations, and ticket merging with audit trail.

### Module 3 — Automatic Ticket Assignment (`REQ-M03`)
- `REQ-M03.01` Weighted scoring engine evaluating: technical skill match, category/department, availability (`Online`, `Busy`, `Offline`, `On Leave`), current active ticket workload, priority level, prior customer history, and region/timezone.
- `REQ-M03.02` Workload balancing (e.g., among available Networking-skilled engineers with `12`, `5`, and `8` active tickets, recommend/assign the `5`-ticket engineer).
- `REQ-M03.03` Manual assignment override by Support Manager / Admin with mandatory override reason logging.
- `REQ-M03.04` Full assignment history, unassigned ticket alerts, automatic reassignment on shift/availability changes, and assignment fairness metrics.

### Module 4 — Incident & Problem Management (`REQ-M04`)
- `REQ-M04.01` Incident creation, classification, severity (`SEV1`–`SEV4`), ownership, and major incident declaration.
- `REQ-M04.02` Many-to-many linking between customer support tickets and technical incidents (`incident_ticket_links`).
- `REQ-M04.03` Problem record creation for recurring underlying causes, linking multiple incidents to a single Problem.
- `REQ-M04.04` Structured Root Cause Analysis (`rca_records`): 5-Whys / contributing factors, timeline, and corrective/preventive actions.
- `REQ-M04.05` Known Error Database (`known_errors`): symptoms, root cause summary, verified workaround, permanent fix reference, and KB linkage.
- `REQ-M04.06` Recurring issue intelligence: detect clusters (e.g., 5+ customers reporting inability to access the same application) and recommend creating a Major Incident or Problem record.

### Module 5 — SLA Management & Escalation (`REQ-M05`)
- `REQ-M05.01` Configurable SLA policies by priority and customer/organization contract tier (`sla_policies`).
- `REQ-M05.02` Business-hours and holiday calendar engine for accurate deadline computation in UTC + organization timezone.
- `REQ-M05.03` Pause/resume rules (e.g., pause resolution timer while status is `Waiting on Customer`).
- `REQ-M05.04` Real-time SLA countdown badges (`First Response Due`, `Resolution Due`) in dashboards.
- `REQ-M05.05` Threshold-based escalation workflow:
  - **70% elapsed:** Warning notification to assigned technician/agent.
  - **85% elapsed:** Alert to Support Manager.
  - **100% elapsed:** Record SLA breach, capture breach reason, and execute escalation hierarchy.
- `REQ-M05.06` Sample demonstration SLA targets (configurable per contract):
  - `Critical`: 15 min first response / 4 hr resolution
  - `High`: 30 min first response / 8 hr resolution
  - `Medium`: 4 hr first response / 24 hr resolution
  - `Low`: 8 hr first response / 48 hr resolution

### Module 6 — Technician & Workforce Management (`REQ-M06`)
- `REQ-M06.01` Technician profiles, department mapping, skill tagging with proficiency levels, and shift/availability schedules.
- `REQ-M06.02` Live workload dashboard: active tickets, completed count, MTTR, FRT, FCR %, SLA compliance %, CSAT average, and reopen rate.
- `REQ-M06.03` Technician Performance Scorecard highlighting training needs rather than raw ticket volume alone.

### Module 7 — Customer Escalation Management (`REQ-M07`)
- `REQ-M07.01` Customer-initiated or agent-initiated escalation request with structured reason and target priority.
- `REQ-M07.02` Manager approval queue, escalation assignment, and automated VIP / repeat-complaint escalation rules.
- `REQ-M07.03` Complete escalation audit trail and escalation analytics.

### Module 8 — Knowledge Base & Self-Service Portal (`REQ-M08`)
- `REQ-M08.01` Knowledge article authoring, categorization, technical guides, attachments, approval workflow, and version history.
- `REQ-M08.02` Full-text search, helpful/not-helpful voting, view analytics, and related articles.
- `REQ-M08.03` Pre-submission deflection: recommend relevant troubleshooting articles while the customer types a new ticket.

### Module 9 — Omnichannel Communication (`REQ-M09`)
- `REQ-M09.01` Unified communication hub integrating **Zoho SalesIQ** (live chat + chat-to-ticket), **Zoho Mail** (email-to-ticket + notifications), **Zoho Desk** (ticket threads), **Zoho Cliq** (internal alerts/war-room channels), and **Zoho Forms** (structured intake).
- `REQ-M09.02` Automated ticket acknowledgements, customizable email templates, delivery status tracking, and communication audit log.

### Module 10 — Remote Technical Support (`REQ-M10`)
- `REQ-M10.01` **Zoho Assist** integration for authorized remote support sessions linked directly to a ticket ID.
- `REQ-M10.02` Mandatory **customer consent confirmation** and authorized technician verification before session launch.
- `REQ-M10.03` Session status tracking, technical resolution notes, and remote session audit log.

### Module 11 — Customer Satisfaction & Quality Management (`REQ-M11`)
- `REQ-M11.01` Automated CSAT survey (1–5 star rating + feedback comment) triggered upon ticket resolution/closure.
- `REQ-M11.02` FCR and reopened ticket tracking.
- `REQ-M11.03` Negative feedback loop: ratings $\le 2$ stars automatically trigger a manager follow-up task and alert.

### Module 12 — Intelligent Automation & AI Assistance (`REQ-M12`)
- `REQ-M12.01` AI-assisted ticket classification, priority recommendation, duplicate/similar ticket matching, ticket summarization, sentiment analysis, KB suggestions, RCA summaries, SLA breach prediction, and response drafting.
- `REQ-M12.02` **Human-in-the-loop guardrail:** AI outputs are advisory; high-impact actions (priority changes, incident closure, external customer emails) require explicit authorized user confirmation. Implemented via a separate authorized AI service adapter (not assumed built into Catalyst/MCP).

### Module 13 — Reporting & Business Intelligence (`REQ-M13`)
- `REQ-M13.01` Operational dashboards in-app + executive BI dashboards embedded/synced with **Zoho Analytics**.
- `REQ-M13.02` Core reports: ticket volume by status/priority/category, SLA compliance/breaches, FRT, MTTR, FCR, CSAT, reopen rate, escalation rate, recurring problems, customer-wise and department-wise performance.
- `REQ-M13.03` Advanced analytics (Release 3): volume forecasting, peak hours, root cause distribution, workload comparison, SLA risk analysis, and CSV/PDF export.

### Module 14 — Notification & Alert Management (`REQ-M14`)
- `REQ-M14.01` Event-driven notifications for new tickets, assignments, status updates, customer replies, SLA 70%/85%/100% alerts, escalations, major incidents, and integration failures.
- `REQ-M14.02` Multi-channel delivery (in-app notification center, Zoho Mail, Zoho Cliq) with user notification preferences and daily/manager digests.

### Module 15 — Integration & API Monitoring (`REQ-M15`)
- `REQ-M15.01` Real-time health dashboard for Zoho Desk, CRM, Analytics, Assist, SalesIQ, Projects, Cliq, Mail, WorkDrive, and Flow.
- `REQ-M15.02` API request/response logging, OAuth token expiry alerts, rate-limit monitoring, webhook event verification logs, and duplicate-event idempotency protection.
- `REQ-M15.03` Dead-letter / retry queue with automatic exponential backoff and manual admin reprocessing (e.g., if Desk ticket succeeds but CRM sync fails, record failure, retry safely, and alert Super Admin).

### Module 16 — Administration, Security & Audit Management (`REQ-M16`)
- `REQ-M16.01` Management UI for users, roles, permissions, departments, categories, priorities, SLA policies, notifications, and integrations.
- `REQ-M16.02` Immutable audit logs for logins, user actions, ticket mutations, data exports, and admin configuration changes.

---

## 4. Premium & Portfolio-Differentiating Features

All 20 premium capabilities from the proposal are scheduled across Releases 2 and 3, anchored by four signature workflows:

1. **Product Defect Lifecycle:** Ticket $\rightarrow$ Reproduction Steps & Logs $\rightarrow$ Defect Record $\rightarrow$ **Zoho Projects** dev task $\rightarrow$ Fix Verification $\rightarrow$ Customer Confirmation $\rightarrow$ Closure.
2. **Customer Environment Management:** Per-organization/contact environment registry (OS, browser, app version, device, network, server config, integration details, last maintenance date).
3. **Known Error Database (KEDB):** Structured symptoms, root cause, workaround, permanent fix, auto-recommended on matching tickets.
4. **Major Incident War Room & Command Center:** Unified workspace showing affected services (Service Health Dashboard), linked tickets, assigned engineers, investigation updates, and Customer Announcement Center broadcasts.
5. **Additional Enterprise Capabilities:** Customer SLA contracts, Customer Asset & Configuration Item (CI) management, Change & Release management, Maintenance scheduling, Service Request Catalogue with Approval Workflows, Customer Health Score, Support Workload Forecasting, Multi-org/Multi-department isolation, and PDF/CSV Report Exports.

---

## 5. KPI Definitions & Measurement Rules

| KPI | Formula / Rule | Clock Basis |
| :--- | :--- | :--- |
| **FRT (First Response Time)** | `mean(first_public_agent_reply_at - created_at)` | Business hours per SLA policy |
| **MTTR (Mean Time to Resolution)** | `mean(resolved_at - created_at - paused_duration)` | Business hours (elapsed also tracked separately) |
| **FCR (First Contact Resolution)** | `(tickets resolved with <= 1 agent reply and 0 reopens) / total resolved * 100` | Ticket count |
| **SLA Compliance %** | `(tickets meeting both FRT and Resolution targets) / total SLA-tracked tickets * 100` | Business hours |
| **CSAT Score** | `mean(rating_1_to_5)` and `% positive (4 or 5 stars)` | Survey submissions |
| **Reopen Rate %** | `(tickets reopened at least once) / total resolved * 100` | Ticket count |
| **Escalation Rate %** | `(tickets with >= 1 escalation event) / total tickets * 100` | Ticket count |
| **Technician Utilization %** | `(active assigned ticket load / max_concurrent_capacity) * 100` | Real-time / daily snapshot |
| **Recurring Incident Rate** | `(incidents linked to a Problem record) / total incidents * 100` | Weekly / monthly |

---

## 6. Release Roadmap

| Release | Target Scope | Included Modules & Features |
| :--- | :--- | :--- |
| **Release 1 — Core Platform** | Production MVP on Zoho Catalyst | Auth & RBAC (6 roles), Organizations & Customers, Ticket Management (Desk adapter + Catalyst store), CRM sync adapter, Skill/Workload Auto-Assignment, SLA Policy & Countdown/Breach Engine, Customer Escalations, Incident Management, Customer Portal, Basic Operational Reports, Audit & Integration Logging |
| **Release 2 — Advanced Support Operations** | Full Support & Omnichannel | Problem Management & RCA, KEDB, Knowledge Base + Pre-submit Deflection, Zoho Assist Remote Support, SalesIQ + Zoho Mail + Cliq + Forms, CSAT & FCR Follow-up Tasks, Technician Scorecard, Integration Retry Dashboard, Zoho Analytics Sync, Zoho Projects Defect Link |
| **Release 3 — Intelligent Enterprise** | AI & Enterprise ITSM | AI Classification/Summarization/Sentiment/Drafts (human-approved), Duplicate & Recurring Issue Clustering, Predictive SLA Risk, Major Incident War Room, Service Health Dashboard, Customer Environments, Assets/CIs, Change/Release/Maintenance, Service Catalogue & Approvals, Customer Health Score, PDF/CSV Exports |
