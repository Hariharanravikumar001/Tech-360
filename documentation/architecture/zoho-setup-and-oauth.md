# TechCare 360 — Zoho Product Setup & OAuth 2.0 Architecture

**Document ID:** TC360-ARCH-002  
**Version:** 1.0  
**Date:** 2026-11-29  

---

## 1. Zoho Catalyst Environment Configuration

### 1.1 Existing Project Binding
Verified from [`.catalystrc`](file:///d:/project/Tech%20360/Techcare360/.catalystrc):
- **Project Name:** `TECH360`
- **Project ID:** `81697000000078012`
- **Data Center:** India (`api.catalyst.zoho.in`, `accounts.zoho.in`)
- **Development Domain:** `tech360-60091650180.development`
- **Environment:** `Development` (`id: 60091650180`)
- **Timezone:** `Asia/Kolkata` (application stores all Data Store timestamps in UTC and formats in user/org timezone)

### 1.2 Catalyst Services Checklist
1. **Authentication:** Enable Catalyst Hosted / Embedded Authentication, configure email verification templates, password policy, and role groups matching the 6 TechCare roles.
2. **Data Store:** Provision the 28 tables defined in [`er-diagram-and-schema.md`](file:///d:/project/Tech%20360/Techcare360/documentation/database/er-diagram-and-schema.md) with search indexes on `organization_id`, `desk_ticket_id`, `status`, and `created_at`.
3. **Functions:**
   - `techcare_api` (Advanced I/O, Node 18/20, 512 MB memory recommended for Express + SDK).
   - `sla_monitor_cron` (Cron, every 5 minutes).
   - `sync_worker` (Job/Event function for async retries).
4. **API Gateway:** Enable API Gateway (`catalyst apig:enable`), attach rate limiting (e.g., 120 req/min per user), and map `/api/v1/*` to `techcare_api`.
5. **Web Hosting (Slate / Client):** Host the React production build (`dist/`) and configure SPA fallback routing (`index.html`).

---

## 2. OAuth 2.0 Multi-DC Integration Architecture

### 2.1 Regional Data Center Discovery
Zoho accounts span multiple data centers (`.in`, `.com`, `.eu`, `.com.au`, `.jp`). TechCare 360 **never hardcodes a single API domain**. During OAuth 2.0 token exchange:
1. Zoho's authorization callback returns `location` and `api_domain` (e.g., `https://www.zohoapis.in`).
2. Catalyst resolves the service-specific base URLs per DC:
   - **India (`.in`):** Accounts `accounts.zoho.in`, Desk `desk.zoho.in/api/v1`, CRM `www.zohoapis.in/crm/v8`, Projects `projectsapi.zoho.in/api/v3`, Assist `assist.zoho.in/api/v2`, Analytics `analyticsapi.zoho.in/restapi/v2`.
   - **US (`.com`):** Accounts `accounts.zoho.com`, Desk `desk.zoho.com/api/v1`, CRM `www.zohoapis.com/crm/v8`, etc.
3. For **Zoho Desk**, every request includes the mandatory `orgId` header (`ZOHO_DESK_ORG_ID`).

### 2.2 Server-Side Token Vault & Security
- **Zero browser exposure:** `client_id`, `client_secret`, `refresh_token`, and `access_token` stay exclusively in Catalyst server-side environment variables / encrypted Data Store / Catalyst Cache.
- **Encryption at rest:** Refresh tokens stored in Catalyst are encrypted with AES-256-GCM using a Catalyst environment secret (`TOKEN_ENCRYPTION_KEY`).
- **Proactive refresh:** Before calling a Zoho API, `TokenManager` checks Catalyst Cache; if TTL < 120 seconds, it acquires a per-service refresh lock and refreshes via `POST https://accounts.zoho.{dc}/oauth/v2/token`.
- **Token health alerts:** Refresh failures write an `integration_logs` error and notify `super_admin` via Cliq/Mail/In-App Alert.

### 2.3 Minimum Required OAuth Scopes (Principle of Least Privilege)

| Zoho Product | Required Scopes | Purpose in TechCare 360 |
| :--- | :--- | :--- |
| **Zoho Desk** | `Desk.tickets.ALL`, `Desk.contacts.READ`, `Desk.contacts.CREATE`, `Desk.basic.READ`, `Desk.settings.READ` | Ticket CRUD, threads/comments, attachments, department/agent lookup |
| **Zoho CRM** | `ZohoCRM.modules.accounts.ALL`, `ZohoCRM.modules.contacts.ALL`, `ZohoCRM.coql.READ` | Sync customer accounts, contacts, and VIP/account tiers |
| **Zoho Assist** | `ZohoAssist.sessionapi.CREATE`, `ZohoAssist.sessionapi.READ` | Initiate & track authorized remote support sessions |
| **Zoho SalesIQ** | `SalesIQ.conversations.READ`, `SalesIQ.operators.READ` | Read live chat transcripts & convert chats to tickets |
| **Zoho Projects** | `ZohoProjects.portals.READ`, `ZohoProjects.projects.READ`, `ZohoProjects.tasks.ALL` | Create & track internal defect/improvement tasks |
| **Zoho Mail** | `ZohoMail.messages.CREATE`, `ZohoMail.messages.READ` | Outbound notifications & email-to-ticket ingestion |
| **Zoho Cliq** | `ZohoCliq.Webhooks.CREATE`, `ZohoCliq.Channels.READ` | Send SLA 85%/100% & Major Incident alerts to team channels |
| **Zoho WorkDrive** | `WorkDrive.files.CREATE`, `WorkDrive.files.READ` | Store RCA/KB attachments & shared technical docs |
| **Zoho Analytics** | `ZohoAnalytics.data.CREATE`, `ZohoAnalytics.modeling.READ` | Push operational tables & embed BI dashboards |

> **MCP vs. Production APIs:** Zoho MCP Servers are used **only during development and assisted troubleshooting** inside the developer IDE. All production runtime traffic flows through server-side OAuth 2.0 REST APIs inside Catalyst.

---

## 3. Resilience, Idempotency & Webhook Security

```mermaid
sequenceDiagram
    participant Client as React UI
    participant API as Catalyst techcare_api
    participant DS as Catalyst Data Store
    participant Desk as Zoho Desk API
    participant CRM as Zoho CRM API
    participant Worker as sync_worker

    Client->>API: POST /api/v1/tickets (Idempotency-Key: uuid)
    API->>DS: Check idempotency key & validate org/user
    API->>Desk: POST /api/v1/tickets (with retry + exponential backoff)
    alt Desk succeeds & CRM sync succeeds
        Desk-->>API: 200 OK (desk_ticket_id)
        API->>CRM: Sync/Link contact (optional)
        API->>DS: Save sla_tracking + ticket_assignments + audit_logs
        API-->>Client: 201 Created
    else Desk succeeds & CRM sync fails
        API->>DS: Save sla_tracking + ticket_assignments
        API->>DS: Insert integration_logs (status: PENDING_RETRY, payload)
        API->>Worker: Enqueue async retry job
        API-->>Client: 201 Created (warning: CRM sync queued)
        Worker->>CRM: Retry with backoff (1m, 5m, 15m, 60m)
        alt Max retries exceeded
            Worker->>DS: Update status = FAILED, alert Super Admin
        end
    end
```

### 3.1 Reliability Rules
1. **Idempotency Keys:** All mutating `POST` endpoints (`/tickets`, `/escalations`, `/incidents`, `/webhooks/*`) accept an `Idempotency-Key` header (or external `event_id` for webhooks) to prevent duplicate tickets or duplicate SLA records on network retries.
2. **Exponential Backoff:** Outbound API calls retry transient `429` / `5xx` responses up to 3 times synchronously (`300ms`, `900ms`, `2100ms` with jitter), respecting `Retry-After` headers. Persistent failures move to the `integration_logs` retry queue.
3. **Webhook Verification:** Incoming webhooks from Zoho Desk, SalesIQ, Forms, and Flow verify the HMAC-SHA256 signature header against the stored webhook secret, log the raw event in `webhook_events` with deduplication by `external_event_id`, and return `200 OK` fast before async processing.
4. **Rate-Limit Tracking:** `integration_logs` records response headers (`X-RateLimit-Remaining`) so the Integration Health Dashboard alerts admins before daily API quotas are exhausted.
