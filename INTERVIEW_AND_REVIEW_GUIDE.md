# TechCare 360 Enterprise (v2.0) — Recruiter Demo & Technical Interview Guide

**Live Deployment:** https://tech360-60091650180.development.catalystserverless.in/app/index.html  
**API Endpoint Base:** `https://tech360-60091650180.development.catalystserverless.in/server/techcare_api/api/v1`  
**GitHub Repository:** https://github.com/Hariharanravikumar001/Tech-360.git

---

## 1. Elevator Pitch for Evaluators & Recruiters

> **"TechCare 360 Enterprise is a full-stack, multi-tenant Customer Support, IT Service Management (ITSM), and INR Subscription Operations platform built on React + TypeScript + Tailwind CSS and Zoho Catalyst Serverless Node.js Functions + Data Store. It integrates 15 Zoho ecosystem adapters—including Zoho Billing for recurring INR subscriptions with GST place-of-supply calculations, Zoho Books for Finance-approved service invoices without duplication, Zoho Desk/CRM for isolated ticketing and 360 context, deterministic business-hours SLA and weighted routing engines, Five-Whys Root Cause Analysis, and backend RBAC/entitlement enforcement."**

---

## 2. Core Engineering Concepts & Algorithms Implemented

| Module / Engine | Exact Implementation File | Technical Explanation |
| :--- | :--- | :--- |
| **Integer-Paise INR & GST Engine** | `functions/techcare_api/src/utils/currency.js` & `techcare360/src/utils/currency.ts` | Eliminates IEEE-754 floating-point errors using integer paise (`₹1,25,000.00` formatted via `Intl.NumberFormat('en-IN')`), and splits GST into **CGST + SGST** (intra-state) or **IGST** (inter-state) from admin config. |
| **Subscription Entitlement Guard** | `functions/techcare_api/src/middleware/entitlements.js` | Verifies active/trialing/grace-period status & monthly ticket quotas server-side on `POST /tickets`, forcing cancelled/suspended tenants into read-only mode (`403 SUBSCRIPTION_INACTIVE`). |
| **Zoho Billing vs. Books Separation** | `adapters/zohoBillingAdapter.js`, `routes/subscriptions.js`, `routes/operationsSuite.js` | Zoho Billing owns recurring plan cycles, upgrades, downgrades, cancellations, and coupons; Zoho Books handles manual/service invoices behind Finance Draft approval + duplicate checks (`409 DUPLICATE_INVOICE`). |
| **Business-Hours SLA Engine** | `functions/techcare_api/src/services/slaEngine.js` | Steps business minutes across configured workdays/holidays, adds pause offsets when `Waiting on Customer`, and triggers `70%`, `85%`, and `100%` alerts via API and `sla_monitor_cron`. |
| **Weighted Technician Assignment** | `functions/techcare_api/src/services/assignmentEngine.js` | Scores eligible agents deterministically on skill match, department alignment, live availability, and active workload utilization. |
| **Auth, Session Revocation & RBAC** | `utils/cryptoAuth.js`, `middleware/auth.js`, `routes/auth.js` | Salted `crypto.scryptSync` passwords, `jti` HMAC-SHA256 tokens passed in `X-TechCare-Token`, explicit logout revocation (`revokedTokens`), `requireRoles`, `assertOrgAccess`, and internal note / draft invoice sanitization. |
| **Webhook Deduplication & Real Replay** | `routes/governance.js`, `adapters/zohoAdapters.js`, `sync_worker/index.js` | Deduplicates replayed webhooks via `webhook_events` (`dedupKey`) and dispatches real Zoho endpoint replay / `DEAD_LETTER` tracking on retry failures. |

---

## 3. Five-to-Seven-Minute Live Recruiter Demonstration Script

Use password **`TechCare@2026`** across seeded accounts to walk through the complete SaaS + Technical Support scenario:

1. **Public Pricing & Plan Selection (`/pricing` & `/`):**
   - Show the single Light-theme SaaS website, switch between **Monthly / Annual** INR plans loaded live from `/api/v1/public/plans` (`₹4,999.00`, `₹12,999.00`, `₹29,999.00`), and show how selecting a plan flows directly into `/register`.
2. **Customer Subscription & Technical Ticket Intake (`arjun.patel@acmefinserve.com` — Acme FinServe):**
   - Open **My Subscription (INR)**: demonstrate GST state & GSTIN calculation (`IGST` vs `CGST/SGST`), coupon (`INDIA20`), upgrade, and how cancelling immediately triggers `403 SUBSCRIPTION_INACTIVE` if creating a ticket — then reactivate.
   - Open **Tickets** -> raise an **HTTP 401 SAML / OAuth Login Issue** ticket showing live **KB deflection**, automatic Zoho Desk/CRM sync, SLA due timer, and weighted engineer assignment.
3. **L1 -> L2 Troubleshooting, Diagnostics & 5-Whys RCA (`karthik.agent@techcare360.in` -> `ananya.eng@techcare360.in`):**
   - Log an **Internal Technician Note** (hidden from customer portal), inspect `HTTP 401` and OAuth DC `.in` scopes inside **Diagnostics Workbench**, request **Zoho Assist** consent, escalate, and document **5-Whys RCA + KEDB**.
4. **Team Lead SLA & Finance Approval (`meera.manager@techcare360.in` & `rohit.finance@techcare360.in`):**
   - Run **SLA Breach Sweep**, review **Service Invoices (Books)** Draft -> Finance Approved workflow (`₹10,000.00` + GST), verify duplicate invoice rejection, and view MRR/ARR KPIs.
5. **Customer CSAT, Analytics & Admin Integration Governance (`hari.admin@techcare360.in`):**
   - Submit Customer CSAT (show `<= 2★` follow-up alert trigger), open **Plans, Billing & GST** + **Integrations & Health** (15 Zoho adapters with honest `LIVE`/`CONFIGURED`/`MOCKED` statuses + live `TECH360` Catalyst Data Store table sync), and inspect **Audit Logs**.

---

## 4. Technical Interview Q&A Quick Reference

- **Why `X-TechCare-Token` instead of `Authorization: Bearer`?** Zoho Catalyst's edge gateway intercepts `Authorization: Bearer` as a Catalyst OAuth token and rejects app-issued tokens with `INVALID_TOKEN`. `X-TechCare-Token` avoids edge collision while retaining server-side HMAC verification and logout `jti` revocation.
- **How is floating-point corruption prevented in INR billing?** All backend (`utils/currency.js`) and frontend (`utils/currency.ts`) calculations execute strictly in whole integer **paise** (`100 paise = ₹1`) before formatting with `Intl.NumberFormat('en-IN', { minimumFractionDigits: 2 })`.
- **How are HTTP 401 / 403 / 429 / 500 Zoho API errors handled?** `zohoOAuthManager.js` performs OAuth refresh on token expiry (`401`), enforces scope/RBAC boundaries (`403`), honors `Retry-After` headers with bounded backoff (`429`), queues `5xx` errors into `integrationLogs` (`PENDING_RETRY` -> `DEAD_LETTER`) for `sync_worker`, and redacts secrets (`redactSecrets`).
