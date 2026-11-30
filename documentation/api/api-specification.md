# TechCare 360 — REST API & Business Workflow Specification

**Document ID:** TC360-API-001  
**Version:** 1.0  
**Date:** 2026-11-29  
**Base URL (Catalyst Advanced I/O):** `/server/techcare_api/api/v1` (proxied via API Gateway as `/api/v1`)

---

## 1. API Conventions & Security Headers

### 1.1 Standard Headers
- `Authorization: Bearer <catalyst_session_jwt>` (or Catalyst Hosted Auth session cookie)
- `Content-Type: application/json`
- `Idempotency-Key: <uuid-v4>` (recommended/required on mutating `POST` requests: `/tickets`, `/escalations`, `/incidents`)
- `X-Correlation-Id: <uuid-v4>` (echoed in response and recorded in `integration_logs` / `audit_logs`)

### 1.2 Standard Response Envelope
```json
{
  "success": true,
  "data": {},
  "meta": {
    "page": 1,
    "pageSize": 25,
    "total": 142,
    "correlationId": "f47ac10b-58cc-4372-a567-0e02b2c3d479"
  }
}
```

### 1.3 Standard Error Envelope
```json
{
  "success": false,
  "error": {
    "code": "FORBIDDEN_ORG_ISOLATION",
    "message": "Customers cannot access tickets belonging to another organization.",
    "details": []
  },
  "meta": {
    "correlationId": "f47ac10b-58cc-4372-a567-0e02b2c3d479"
  }
}
```

| HTTP Status | Error Code | Meaning |
| :--- | :--- | :--- |
| `400` | `VALIDATION_ERROR` | Missing or invalid request payload fields |
| `401` | `UNAUTHORIZED` | Missing/expired Catalyst session |
| `403` | `FORBIDDEN_ROLE` / `FORBIDDEN_ORG_ISOLATION` | Role not permitted or cross-org access attempt |
| `404` | `RESOURCE_NOT_FOUND` | Record does not exist (within caller's scope) |
| `409` | `IDEMPOTENCY_CONFLICT` / `STATE_CONFLICT` | Duplicate submission or invalid workflow state transition |
| `429` | `RATE_LIMITED` | API Gateway throttle exceeded |
| `502` | `UPSTREAM_ZOHO_ERROR` | Zoho Desk/CRM API failed (logged & queued if recoverable) |

---

## 2. Complete Endpoint Catalog

### 2.1 Authentication & Profile (`/api/v1/auth`)
| Method | Endpoint | Roles | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/auth/me` | All authenticated | Returns current user, role, `organization_id`, department, permissions |
| `POST` | `/auth/register-customer` | Public | Self-registration for customer contact + verification trigger |
| `POST` | `/auth/logout` | All authenticated | Invalidates Catalyst session and logs audit event |

### 2.2 Users & Organizations (`/api/v1/users`, `/api/v1/organizations`, `/api/v1/customers`)
| Method | Endpoint | Roles | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/users` | `super_admin`, `support_manager` | List users with role/department/org filters |
| `POST` | `/users` | `super_admin` | Provision user & assign role/department/org |
| `PATCH` | `/users/:userId` | `super_admin` | Update role, status, department |
| `GET` | `/organizations` | Staff (`super_admin`..`management`) | List organizations (`customer` sees only own org) |
| `POST` | `/organizations` | `super_admin`, `support_manager` | Register org + sync/link Zoho CRM account |
| `GET` | `/customers/:orgId/360` | Staff, `customer` (own org) | Unified Customer 360: contacts, open tickets, history, env, CSAT |
| `POST` | `/customers/:orgId/sync-crm` | `super_admin`, `support_manager` | Trigger on-demand Zoho CRM contact/account sync |

### 2.3 Tickets (`/api/v1/tickets`)
| Method | Endpoint | Roles | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/tickets` | All (org-scoped for `customer`) | Paginated list (`status`, `priority`, `category`, `assignedTo`, `slaBreached`, `q`, `sort`) |
| `POST` | `/tickets` | All except `management` | Create ticket in Zoho Desk + compute SLA + recommend/auto-assign technician |
| `GET` | `/tickets/:ticketId` | All (org-scoped for `customer`) | Full ticket detail, Desk thread (internal notes stripped for `customer`), SLA countdown |
| `PATCH` | `/tickets/:ticketId` | Staff (assigned / manager / admin) | Update status, priority, category (pauses SLA on `Waiting on Customer`) |
| `POST` | `/tickets/:ticketId/comments` | All except `management` | Add public reply or internal note (`isInternal: true` restricted to staff) |
| `POST` | `/tickets/:ticketId/assign` | `super_admin`, `support_manager` | Auto-assign or manual override (`overrideReason` required on override) |
| `POST` | `/tickets/:ticketId/escalate` | `customer` (own), Staff | Create escalation request or trigger escalation level |
| `POST` | `/tickets/:ticketId/reopen` | `customer` (own), Staff | Reopen resolved ticket & increment `reopen_count` |
| `POST` | `/tickets/:ticketId/csat` | `customer` (own) | Submit 1–5 star CSAT rating & comments |

#### Sample Request & Response: `POST /api/v1/tickets`
```json
// Request
{
  "organizationId": "8169700000102001",
  "subject": "VPN gateway disconnects every 15 minutes for remote branch",
  "description": "Users in Bangalore office lose VPN tunnel after 15m idle.",
  "category": "Networking",
  "subcategory": "VPN",
  "priority": "High",
  "autoAssign": true
}

// Response (201 Created)
{
  "success": true,
  "data": {
    "deskTicketId": "DSK-904821",
    "ticketNumber": "TC-1042",
    "status": "Open",
    "priority": "High",
    "sla": {
      "policyName": "Enterprise High SLA",
      "responseDueAt": "2026-11-29T07:25:00Z",
      "resolutionDueAt": "2026-11-29T14:55:00Z"
    },
    "assignment": {
      "mode": "AUTO",
      "technicianId": "8169700000105003",
      "technicianName": "Ananya Rao",
      "reason": "Matched skill 'Networking' (5/5) with lowest active workload (5 tickets)"
    },
    "recommendedKbArticles": [
      { "articleCode": "KB-108", "title": "Resolving IKEv2 VPN Keepalive Drops" }
    ]
  }
}
```

### 2.4 Incidents, Problems, RCA & KEDB (`/api/v1/incidents`, `/problems`, `/rca`, `/known-errors`)
| Method | Endpoint | Roles | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/incidents` | Staff | List incidents (`severity`, `isMajor`, `status`) |
| `POST` | `/incidents` | `super_admin`, `support_manager`, `technical_engineer` | Create incident & optionally link multiple tickets |
| `PATCH` | `/incidents/:incidentId` | `super_admin`, `support_manager`, `technical_engineer` | Update severity, status, owner, or promote to Major Incident |
| `POST` | `/incidents/:incidentId/link-tickets` | Staff (non-customer) | Link support tickets to incident (`incident_ticket_links`) |
| `GET` | `/problems` | Staff | List problem records & linked incident counts |
| `POST` | `/problems` | `super_admin`, `support_manager`, `technical_engineer` | Create Problem record (with optional Zoho Projects task creation) |
| `POST` | `/rca` | `super_admin`, `support_manager`, `technical_engineer` | Record RCA findings, 5-Whys, corrective/preventive actions |
| `GET` | `/known-errors` | Staff (`customer` sees published workarounds) | Search Known Error Database (`symptoms` match) |
| `POST` | `/known-errors` | `super_admin`, `support_manager`, `technical_engineer` | Publish KEDB entry |

### 2.5 SLA, Escalations & Technicians (`/api/v1/sla`, `/escalations`, `/technicians`)
| Method | Endpoint | Roles | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/sla/policies` | Staff | List global & customer-specific SLA policies |
| `POST` | `/sla/policies` | `super_admin` | Create/update SLA policy + business hours |
| `GET` | `/sla/dashboard` | `super_admin`, `support_manager`, `management` | Active timers, approaching 70%/85% warnings, breached tickets |
| `GET` | `/escalations` | Staff, `customer` (own) | List escalation requests & approvals |
| `PATCH` | `/escalations/:id/decision` | `super_admin`, `support_manager` | Approve/reject escalation & assign level owner |
| `GET` | `/technicians/workload` | `super_admin`, `support_manager`, `management` | Live active tickets, capacity, skills, scorecard metrics |
| `POST` | `/technicians/:techId/recommend` | `super_admin`, `support_manager`, `support_agent` | Dry-run auto-assignment recommendation with score breakdown |
| `PATCH` | `/technicians/:techId/availability` | `super_admin`, `support_manager`, self | Update `Online` / `Busy` / `Offline` / `On Leave` |

### 2.6 Knowledge Base, Remote Support, Analytics & Governance
| Group | Key Endpoints | Roles |
| :--- | :--- | :--- |
| **Knowledge** | `GET /knowledge/articles`, `GET /knowledge/suggest?q=...`, `POST /knowledge/articles`, `POST /knowledge/articles/:id/vote` | Read/suggest/vote: All; Author/Approve: Staff/Manager |
| **Remote Support** | `POST /remote-support/sessions` (initiate Zoho Assist), `POST /remote-support/sessions/:id/consent` (customer consent), `GET /remote-support/sessions/:id` | Engineer initiates; Customer consents; Audited |
| **Analytics** | `GET /analytics/performance`, `GET /analytics/kpi-summary`, `GET /analytics/export?format=csv` | `super_admin`, `support_manager`, `management` |
| **Integrations** | `GET /integrations/health`, `GET /integrations/logs`, `POST /integrations/logs/:id/retry`, `POST /webhooks/:source` | Admin views/retries; Webhooks HMAC-verified |
| **Notifications** | `GET /notifications`, `PATCH /notifications/:id/read`, `POST /notifications/mark-all-read` | All authenticated (own notifications) |
| **Audit** | `GET /audit/logs` | `super_admin`, `support_manager` (dept), `management` (summary) |
| **Assets & Changes** | `GET/POST /assets`, `GET/POST /changes`, `POST /changes/:id/approve` *(Release 3)* | Staff / Manager / Admin |

---

## 3. Core Business Workflows

### Workflow A — Customer Ticket Creation & Intelligent Routing
1. Customer types subject/category $\rightarrow$ frontend calls `GET /api/v1/knowledge/suggest` to offer instant KB self-service deflection.
2. Customer submits `POST /api/v1/tickets` with `Idempotency-Key`.
3. Catalyst validates session, `organization_id`, and checks for similar open tickets.
4. `DeskAdapter.createTicket()` creates the official ticket in Zoho Desk (returning `desk_ticket_id`).
5. `SlaService.calculateDeadlines()` resolves customer-specific or default `sla_policies` using business hours + holidays and stores `sla_tracking`.
6. `AssignmentEngine.scoreTechnicians()` evaluates skill match, department, availability, active workload, priority, and region; creates `ticket_assignments` and updates `technician_profiles.active_ticket_count`.
7. `NotificationService` dispatches confirmation to customer and assignment alert to technician.

### Workflow B — Automated SLA Escalation (`sla_monitor_cron`)
1. Runs every 5 minutes in Catalyst.
2. Queries `sla_tracking` where `status NOT IN ('Resolved', 'Closed', 'Waiting on Customer')`.
3. Computes elapsed business minutes vs. `resolution_due_at` (and `response_due_at` if `first_responded_at IS NULL`):
   - `>= 70%` and `!warning_70_sent` $\rightarrow$ Notify assigned technician (`SLA_WARNING_70`), set `warning_70_sent = true`.
   - `>= 85%` and `!warning_85_sent` $\rightarrow$ Alert Support Manager + Cliq (`SLA_WARNING_85`), set `warning_85_sent = true`.
   - `>= 100%` and `!breached` $\rightarrow$ Set `breached = true`, insert `escalations` (`trigger_source = 'SLA_BREACH'`), notify manager & update ticket priority/escalation status.

### Workflow C — Recurring Problem & KEDB Lifecycle
1. Multiple tickets report matching symptoms/affected service $\rightarrow$ Support Manager or Engineer links them into an Incident (`POST /api/v1/incidents/:id/link-tickets`).
2. Engineer promotes recurring incidents to a Problem (`POST /api/v1/problems`), optionally creating a Zoho Projects defect task.
3. Engineer submits RCA (`POST /api/v1/rca`) and publishes a Known Error (`POST /api/v1/known-errors`) + KB article.
4. Subsequent tickets with matching symptoms surface the KEDB workaround automatically.

### Workflow D — Resolution Verification & CSAT Loop
1. Engineer logs resolution notes & marks ticket `Resolved` via `PATCH /api/v1/tickets/:id`.
2. Customer receives resolution notification and either confirms closure (`Closed`) or reopens (`POST /tickets/:id/reopen`).
3. On resolution/closure, customer submits `POST /api/v1/tickets/:id/csat`.
4. If `rating <= 2`, Catalyst automatically creates a manager follow-up alert/task and flags `followup_created = true`.
