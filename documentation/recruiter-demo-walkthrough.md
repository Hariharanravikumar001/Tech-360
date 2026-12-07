# TechCare 360 Enterprise — Recruiter & Technical Architecture Walkthrough

This guide walks through a 10-minute live demonstration tailored for **Zoho Technical Support Engineer (TSE)** and **Product Support Engineer (PSE)** reviews.

## Demo Environment
- **Live Catalyst URL**: `https://tech360-60091650180.development.catalystserverless.in/app/index.html`
- **Sandbox Credentials**: Configured via `ALLOW_DEMO_AUTH=true` in development sandboxes only; production requires registered passwords or verified Google OAuth ID tokens.

---

## Recommended 6-Step Demonstration Workflow

### Step 1: Public Architecture & Trust Website
- Open the Landing Page (`/`) and navigate to **Pricing**, **System Status** (live `/public/status`), **Security**, and **Sign In** (`/login`).
- Notice the default light enterprise UI, responsive drawer navigation, **Forgot Password / Account Recovery**, and **Email Verification** flows.

### Step 2: Customer Self-Service & Omnichannel Intake (`customer` — `arjun.patel@acmefinserve.com`)
1. Open **Live Chat & Omnichannel** -> submit a Zoho SalesIQ chat describing `"OAuth 2.0 callback returning INVALID_TOKEN across EU DC"` with **Auto-convert into Zoho Desk ticket** checked.
2. Confirm the newly created ticket appears immediately in **Tickets** (`TC-1052+`) with SLA countdown timers.
3. Open **Billing & Books Invoices** (`My Invoices`) -> confirm the customer sees **only** Acme FinServe's **Finance Approved** invoice (`INV-TC-2026-0101`), never NovaMed records or unapproved drafts.

### Step 3: L2 Technical Diagnostics & Incident Response (`support_engineer_l2` — `ananya.eng@techcare360.in`)
1. Open **Diagnostics Workbench** -> select **OAuth Expiry & Permissions** or **HTTP Error Triage** (`502` / `401`) -> run the analyzer and save a structured diagnostic run linked to the ticket.
2. Open **Incidents & War Room** -> escalate multi-org symptoms into a Major Incident and post a **Zoho Cliq** notification via **Live Chat & Omnichannel -> Cliq Alert**.
3. Open **Problems, RCA & KEDB** -> capture a 5-Whys Root Cause Analysis (`PRB-*`) and link a KEDB workaround (`KEDB-*`).

### Step 4: Customer Success Explainable Health (`customer_success_exec` — `kavya.cs@techcare360.in`)
1. Open **Customer Success** -> click **Recalculate Score** on Acme FinServe (`org-2`) to inspect exact deductions from open critical tickets, SLA breaches, escalations, and CSAT ratings.
2. Open **Reports & Analytics** -> generate a **Monthly SLA & Health** report job (`POST /reports/jobs`) and export CSV metrics.

### Step 5: Finance Executive Billing Governance (`finance_exec` — `rohit.finance@techcare360.in`)
1. Open **Billing & Books Invoices** -> create a **Draft** service invoice -> confirm the draft triggers a **Confirm Approval** dialog before transitioning to **Finance Approved**, syncing via Zoho Books adapter, and unlocking customer portal visibility.

### Step 6: System Administrator Integration Monitoring & RBAC (`system_admin` — `hari.admin@techcare360.in`)
1. Open **Integrations & Health** -> inspect all **14 Zoho Products** displaying honest status badges (`LIVE`, `CONFIGURED`, `MOCKED`, `TESTED`, `UNSUPPORTED`), required OAuth scopes, configuration hints, Sync Checkpoints, Workflow Execution Logs, and **Zoho Catalyst Cloud Storage** (29 Data Store tables + Catalyst Cache status).
2. Open **Admin & RBAC** -> inspect the 8-Role RBAC Permissions Matrix and user role/suspension controls (every privileged action recorded in **Audit Logs**).
