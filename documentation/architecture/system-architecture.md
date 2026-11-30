# TechCare 360 — System & Zoho Catalyst Architecture

**Document ID:** TC360-ARCH-001  
**Version:** 1.0  
**Date:** 2026-11-29  
**Catalyst Project:** `TECH360` (`81697000000078012`) · DC: India (`.in`) · Env: `Development` (`tech360-60091650180.development`)

---

## 1. High-Level Architecture

TechCare 360 uses a **modular, API-first architecture** hosted on **Zoho Catalyst**, where a single React + TypeScript + Tailwind CSS application communicates exclusively with Catalyst backend functions via REST APIs. External Zoho services are never called directly from the browser; Catalyst acts as the security, RBAC, orchestration, and integration boundary.

```mermaid
flowchart TB
    subgraph Clients["Client Layer (Responsive Web App)"]
        UI["React + TypeScript + Tailwind CSS<br/>(Catalyst Slate / Web Client Hosting)"]
    end

    subgraph Catalyst["Zoho Catalyst Backend (Project: TECH360 · .in)"]
        Auth["Catalyst Authentication<br/>& Session / MFA"]
        APIGW["Catalyst API Gateway<br/>Rate Limiting & Routing"]
        AIO["Advanced I/O Function: techcare_api<br/>(Express REST API + RBAC + Business Logic)"]
        CronSLA["Cron Function: sla_monitor_cron<br/>(Every 5 min: 70%/85%/100% SLA checks)"]
        JobRetry["Job / Event Function: sync_worker<br/>(Async CRM/Analytics sync & retry queue)"]
        DS[("Catalyst Data Store<br/>Custom Operational & Audit Tables")]
        FS[("Catalyst File Store / Stratus<br/>Temp staging & exports")]
        Cache[("Catalyst Cache<br/>OAuth tokens & hot SLA policies")]
    end

    subgraph ZohoEcosystem["Authoritative Zoho Ecosystem Services"]
        Desk["Zoho Desk<br/>(Tickets & Threads)"]
        CRM["Zoho CRM<br/>(Accounts & Contacts)"]
        Assist["Zoho Assist<br/>(Remote Sessions)"]
        SalesIQ["Zoho SalesIQ<br/>(Live Chat)"]
        Mail["Zoho Mail<br/>(Email Workflows)"]
        Cliq["Zoho Cliq<br/>(Team Alerts)"]
        Projects["Zoho Projects<br/>(Defect/Dev Tasks)"]
        WorkDrive["Zoho WorkDrive<br/>(Docs & Attachments)"]
        Flow["Zoho Flow<br/>(Cross-App Triggers)"]
        Forms["Zoho Forms<br/>(Intake Forms)"]
        Analytics["Zoho Analytics<br/>(Executive BI)"]
    end

    UI -->|HTTPS + Catalyst Auth| APIGW
    UI -->|Authenticate| Auth
    APIGW --> AIO
    AIO --> DS
    AIO --> Cache
    AIO --> FS
    CronSLA --> DS
    CronSLA --> Cliq
    CronSLA --> Mail
    JobRetry --> DS
    AIO -->|Zoho Adapter Layer| Desk
    AIO -->|Zoho Adapter Layer| CRM
    AIO -->|Zoho Adapter Layer| Assist
    AIO -->|Zoho Adapter Layer| Projects
    AIO -->|Zoho Adapter Layer| WorkDrive
    SalesIQ -->|Webhooks| APIGW
    Forms -->|Webhooks| APIGW
    Flow -->|Webhooks| APIGW
    DS -->|Sync Job| Analytics
```

---

## 2. Authoritative Data Ownership Boundaries

To avoid split-brain state or conflicting copies of customer/ticket records, TechCare 360 enforces strict system-of-record rules:

| Domain Entity | Authoritative System | Stored in Catalyst Data Store | Sync / Reference Mechanism |
| :--- | :--- | :--- | :--- |
| **Support Tickets & Conversations** | **Zoho Desk** | Only external reference (`desk_ticket_id`, `ticket_number`), cached status/priority for SLA & queries, and links to incidents/assignments | Created/updated via Desk API first (or local adapter when Desk OAuth is not yet bound); webhooks reconcile external changes |
| **Customer Accounts & Contacts** | **Zoho CRM** | Organization tenant record (`organizations` with `crm_account_id`) and user/contact mapping (`crm_contact_id`) | Synced asynchronously via `sync_worker`; CRM remains master for commercial profile |
| **App Users, Roles & RBAC** | **Zoho Catalyst** | `app_users`, `departments`, role & org mappings linked to Catalyst Auth `zuid` | Catalyst Auth handles identity; Data Store enforces RBAC & org isolation |
| **SLA Policies, Timers & Breaches** | **Zoho Catalyst** | `sla_policies`, `sla_tracking`, business/holiday calendars | Evaluated by Catalyst API + `sla_monitor_cron` |
| **Technician Skills & Workload** | **Zoho Catalyst** | `technician_profiles`, `technician_skills`, `ticket_assignments` | Computed in real time on assignment/reassignment |
| **Incidents, Problems, RCA & KEDB** | **Zoho Catalyst** | `incidents`, `problems`, `incident_ticket_links`, `rca_records`, `known_errors` | Linked to `desk_ticket_id` and optionally `zoho_projects_task_id` |
| **Escalations, CSAT & Approvals** | **Zoho Catalyst** | `escalations`, `customer_feedback`, `change_requests`, `approval_records` | Event-driven notifications to Mail / Cliq |
| **Integration Logs, Retries & Audit** | **Zoho Catalyst** | `integration_logs`, `webhook_events`, `notification_logs`, `audit_logs` | Immutable operational telemetry |
| **Remote Support Sessions** | **Zoho Assist** | Session reference ID, ticket link, consent timestamp, status | Initiated only after verified consent & technician auth |
| **Live Chat & Intake** | **Zoho SalesIQ / Forms** | Webhook payload audit + linked `desk_ticket_id` | Converted into Desk tickets via Catalyst webhook endpoint |
| **Internal Dev Tasks** | **Zoho Projects** | External task ID linked to `problems` / defect records | Created by manager/engineer from Problem/Defect view |
| **Shared Docs & Attachments** | **Zoho WorkDrive / Desk** | Metadata & `kb_metadata` | Links & permissions managed per org |
| **Executive BI Dashboards** | **Zoho Analytics** | Source metrics exported/synced from Catalyst + Desk | Embedded reports & scheduled sync |

---

## 3. Zoho Catalyst Runtime Topology

### 3.1 Catalyst Components Used in `TECH360`

| Catalyst Service | Resource Name | Runtime / Purpose |
| :--- | :--- | :--- |
| **Web Hosting (Slate / Client)** | `frontend` (Slate React App or `client/`) | Hosts the compiled React + TypeScript + Tailwind SPA on `tech360-60091650180.development.catalystserverless.in` |
| **Advanced I/O Function** | `techcare_api` (`node18` / Express) | Single modular REST backend serving `/api/v1/*` routes, middleware, RBAC, SLA engine, assignment engine, and Zoho adapters |
| **Cron Function** | `sla_monitor_cron` (`node18`) | Scheduled every 5 minutes to scan active `sla_tracking` rows, compute business-hours consumption, fire 70%/85%/100% warnings & breach escalations |
| **Job / Event Function** | `sync_worker` (`node18`) | Processes `integration_logs` retry queue with exponential backoff, CRM syncs, and Analytics metric push |
| **Catalyst Data Store** | `TechCare360` schema | 28 relational tables with foreign keys, indexed lookup columns, and UTC timestamps |
| **Catalyst Authentication** | Built-in Auth | User signup, email verification, login, JWT/session management, and Catalyst `zcatalyst-sdk-node` `req.catalystApp.userManagement()` |
| **Catalyst Cache** | `tokens` & `sla_cache` segments | Short-lived OAuth access tokens (never stored in client) and cached SLA policy lookup tables |
| **Catalyst API Gateway** | Managed Gateway | HTTPS termination, CORS policy, throttling, and route mapping to `/server/techcare_api/*` |

### 3.2 Zoho Adapter Pattern (Release 1 Readiness)
Because live Zoho Desk, CRM, and auxiliary product OAuth credentials are provisioned per customer/developer environment:
- Catalyst backend services communicate with external Zoho apps through an **`IntegrationAdapter` interface** (`DeskAdapter`, `CrmAdapter`, `AssistAdapter`, `NotificationAdapter`, `AnalyticsAdapter`).
- Each adapter checks whether live OAuth tokens and regional `api_domain` configuration exist in Catalyst Environment / Token Vault:
  - **Live Mode (`ZOHO_INTEGRATION_MODE=live`)**: Executes authenticated REST calls to Zoho Desk / Zoho CRM using the DC-specific domain returned by OAuth (e.g., `desk.zoho.in`, `www.zohoapis.in`), logs every request/response to `integration_logs`, and queues failures for retry.
  - **Sandbox / Local Mode (`ZOHO_INTEGRATION_MODE=sandbox`)**: Uses a deterministic Catalyst-backed adapter so all Release 1 UI flows, ticket lifecycles, SLA countdowns, auto-assignment, escalations, and incident links operate end-to-end immediately, while preserving the exact same `desk_ticket_id` / `crm_account_id` contract and `integration_logs` telemetry.

---

## 4. Catalyst Project Layout Alignment

The workspace root `d:\project\Tech 360\Techcare360` will follow official `zcatalyst-cli` conventions:

```text
Techcare360/
├── .catalystrc                  # Active Catalyst project binding (TECH360, .in DC, Development)
├── catalyst.json                # Catalyst CLI manifest (functions, client/slate targets)
├── README.md                    # Project overview & setup guide
├── frontend/                    # React + TypeScript + Tailwind CSS SPA (built to Catalyst client/Slate)
├── functions/
│   ├── techcare_api/            # Catalyst Advanced I/O Function (Express + TypeScript/Node)
│   │   ├── src/
│   │   │   ├── middleware/      # Catalyst auth, RBAC, org isolation, idempotency, error handler
│   │   │   ├── routes/          # /auth, /users, /organizations, /customers, /tickets, /incidents, /sla, ...
│   │   │   ├── services/        # SLA calculator, auto-assignment engine, escalation workflow
│   │   │   ├── adapters/        # Zoho Desk, CRM, Cliq, Mail adapters (live + sandbox)
│   │   │   └── repositories/    # Catalyst Data Store ZCQL / Table wrappers
│   │   └── catalyst-config.json
│   ├── sla_monitor_cron/        # Catalyst Cron Function (SLA threshold & breach scanner)
│   └── sync_worker/             # Catalyst Job/Event Function (Retry queue & CRM/Analytics sync)
└── documentation/               # Foundation & Architecture Package
    ├── requirements/
    ├── architecture/
    ├── database/
    ├── api/
    ├── testing/
    └── deployment/
```

> **Note on existing folder:** `Techcare360\Techcare360\.catalystrc` is a duplicate nested config generated during an earlier `catalyst init` run; it should be removed once confirmed before scaffolding `catalyst.json` at `Techcare360\`.
