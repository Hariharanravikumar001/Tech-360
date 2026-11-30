# TechCare 360 — Frontend Architecture & Six Role-Specific Dashboards

**Document ID:** TC360-UI-001  
**Version:** 1.0  
**Date:** 2026-11-29  
**Stack:** React 18+ · TypeScript · Vite · Tailwind CSS · Lucide Icons · Recharts (operational charts)

---

## 1. Design System & UX Standards

- **Aesthetic Direction:** Clean, high-density enterprise SaaS interface (inspired by modern ITSM workspaces) with **Light & Dark theme** support (`class="dark"` persisted in `localStorage` + system preference fallback).
- **Color & Contrast (WCAG AA):**
  - Neutral slate canvas (`#F8FAFC` light / `#0B1120` dark), crisp card surfaces (`#FFFFFF` / `#111827`) with subtle `1px` borders.
  - Primary brand indigo/blue (`#2563EB`), semantic SLA/status tokens:
    - `Operational / Met`: Emerald (`#10B981`)
    - `70% SLA Warning`: Amber (`#F59E0B`)
    - `85% SLA Critical`: Orange (`#F97316`)
    - `100% Breached / Critical`: Rose (`#EF4444`)
- **Mandatory UX States:** Loading skeletons (no blank flashes), empty-state cards with primary CTA, inline form validation, optimistic/toast feedback, breadcrumb navigation, global `Ctrl+K` command/search bar, notification drawer, and accessible keyboard focus rings.

---

## 2. Responsive Breakpoints

| Device Class | Viewport | Navigation & Layout Behavior |
| :--- | :--- | :--- |
| **Desktop** | `>= 1280px` | Full fixed left sidebar (256px, collapsible to 72px), multi-column KPI grids, split ticket/timeline inspector |
| **Laptop** | `1024px – 1279px` | Compact sidebar, 2–3 column KPI cards, horizontally scrollable dense tables with sticky primary column |
| **Tablet** | `768px – 1023px` | Collapsible drawer sidebar, 2-column grid, responsive card-table toggle |
| **Mobile** | `< 768px` | Top bar + bottom/slide-out drawer nav, stacked ticket/SLA cards, touch-friendly forms (`min-h-11`) for customers raising tickets & technicians updating status on the go |

---

## 3. Navigation Matrix (18 Core Routes by Role)

| Navigation Item | Route | Super Admin | Support Manager | Support Agent | Tech Engineer | Customer | Management |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Dashboard** | `/dashboard` | Admin | Manager | Agent | Engineer | Customer | Executive |
| **Customers** | `/customers` | Yes | Yes | Yes | Read | Own Org | Read |
| **Organizations** | `/organizations` | Yes | Yes | Read | Read | Own Profile | Read |
| **Tickets** | `/tickets` | Yes | Yes | Yes | Yes | Own Org | Read |
| **Incidents** | `/incidents` | Yes | Yes | Read | Yes | — | Read |
| **Problems & RCA** | `/problems` | Yes | Yes | Read | Yes | — | Read |
| **SLA Management** | `/sla` | Yes | Yes | Read | Read | — | Read |
| **Escalations** | `/escalations` | Yes | Yes | Yes | Read | Own Org | Read |
| **Technicians** | `/technicians` | Yes | Yes | Self | Self | — | Read |
| **Knowledge Base** | `/knowledge` | Yes | Yes | Yes | Yes | Public KB | Read |
| **Remote Support** | `/remote-support` | Yes | Yes | Request | Yes | Consent | — |
| **Assets & Env** | `/assets` | Yes | Yes | Read | Yes | Own Org | Read |
| **Change Mgmt** | `/changes` | Yes | Approve | — | Request | — | Read |
| **Reports & BI** | `/reports` | Yes | Yes | Own | Own | — | Yes |
| **Integrations** | `/integrations` | Yes | Read | — | Read | — | Read |
| **Notifications** | `/notifications` | Yes | Yes | Yes | Yes | Yes | Yes |
| **Audit Logs** | `/audit-logs` | Yes | Dept | — | — | — | Summary |
| **Settings** | `/settings` | Yes | — | Profile | Profile | Profile | — |

---

## 4. Six Role-Specific Dashboard Specifications

### 4.1 Super Admin Dashboard
- **KPI Row:** Total Active Orgs, Open Tickets, Active SLA Breaches, Integration Health (`X/10` healthy), Pending Retries.
- **Widgets:** Zoho Integration Health Matrix (Desk, CRM, Catalyst DS, Assist, Analytics, Mail, Cliq), Recent Failed API Syncs with one-click **Retry**, User & Role Provisioning Summary, Recent Privileged Audit Events.

### 4.2 Support Manager Dashboard
- **KPI Row:** Team Open Tickets, SLA Compliance %, At-Risk Tickets (70%/85% threshold), Pending Escalation Approvals, Avg FRT & MTTR.
- **Widgets:** Escalation Approval Queue (Approve/Reassign), Technician Workload & Utilization Bars (showing capacity vs active tickets), Live SLA Countdown Watchlist, Negative CSAT ($\le 2\star$) Follow-up Queue.

### 4.3 Support Agent Dashboard
- **KPI Row:** My Assigned Tickets, Unassigned Queue, Replies Awaiting Action, My FCR %, My CSAT.
- **Widgets:** Priority Inbox (filterable by `Critical`/`High`, `Waiting on Customer`, `SLA Warning`), Quick Reply & KEDB/KB Snippet Drawer, Customer 360 Context Panel (org tier, recent tickets, environment).

### 4.4 Technical Engineer Dashboard
- **KPI Row:** Assigned Technical Tickets, Active Incidents (`SEV1`–`SEV4`), Open Problems / RCAs, Pending Fix Verifications.
- **Widgets:** Incident & Major Incident War Room Feed, Ticket-to-Incident Clustering Suggestions, KEDB & Reproduction Template Panel, Authorized Zoho Assist Session Launcher, Zoho Projects Defect Tracker Links.

### 4.5 Customer Portal Dashboard
- **KPI Row:** My Organization's Open Tickets, Awaiting My Reply, Resolved This Month, Active Service Announcements.
- **Widgets:** Prominent **Raise a Support Ticket** wizard (with live KB self-service deflection as they type), My Organization Ticket Tracker with live status & SLA target visibility, Consent prompt for Remote Support sessions, CSAT Rating Cards on resolved tickets, Self-Service Knowledge Base search.

### 4.6 Management Executive Dashboard (Read-Only)
- **KPI Row:** Overall SLA Compliance %, MTTR, FRT, FCR %, Overall CSAT, Recurring Incident Rate.
- **Widgets:** Ticket Volume & Resolution Trend Chart, Category & Root Cause Distribution, Customer Health Score Leaderboard (at-risk VIP accounts), Department & Technician Performance Comparison, CSV/PDF Report Export.

---

## 5. React + TypeScript Folder Structure (`frontend/`)

```text
frontend/
├── index.html
├── package.json
├── tailwind.config.ts
├── tsconfig.json
├── vite.config.ts
└── src/
    ├── main.tsx
    ├── App.tsx
    ├── context/
    │   ├── AuthContext.tsx         # Catalyst user session, active role, org_id, permission helper
    │   ├── ThemeContext.tsx        # Light/Dark mode toggle
    │   └── NotificationContext.tsx # Unread badge & notification drawer state
    ├── types/
    │   ├── auth.ts                 # RoleKey, UserProfile, Organization
    │   ├── ticket.ts               # Ticket, Comment, SlaTracking, Escalation
    │   ├── incident.ts             # Incident, Problem, RcaRecord, KnownError
    │   └── api.ts                  # ApiResponse<T>, PaginatedMeta, ApiError
    ├── services/
    │   ├── apiClient.ts            # Fetch wrapper with Catalyst auth, correlation ID, error normalization
    │   ├── ticketService.ts
    │   ├── slaService.ts
    │   ├── incidentService.ts
    │   ├── customerService.ts
    │   ├── technicianService.ts
    │   ├── knowledgeService.ts
    │   └── adminService.ts
    ├── hooks/
    │   ├── usePermissions.ts
    │   ├── useSlaCountdown.ts      # Live mm:ss / hh:mm countdown hook
    │   └── useDebounce.ts
    ├── components/
    │   ├── layout/                 # AppShell, Sidebar, Topbar, MobileNav, Breadcrumbs
    │   ├── common/                 # StatusBadge, PriorityPill, SlaTimerBadge, Skeleton, EmptyState, DataTable
    │   ├── tickets/                # CreateTicketModal (with KB deflection), TicketTimeline, AssignModal
    │   └── dashboards/             # Role-specific KPI & widget components
    └── pages/
        ├── auth/                   # LoginPage, RegisterCustomerPage
        ├── admin/                  # AdminDashboard, UsersPage, IntegrationsPage, AuditLogsPage, SettingsPage
        ├── manager/                # ManagerDashboard, SlaPage, EscalationsPage, TechniciansPage
        ├── agent/                  # AgentDashboard, TicketsPage, TicketDetailPage
        ├── technician/             # EngineerDashboard, IncidentsPage, ProblemsPage, RemoteSupportPage
        ├── customer/               # CustomerDashboard, Customer360Page, KnowledgePage
        └── management/             # ManagementDashboard, ReportsPage
```
