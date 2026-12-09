# TechCare 360 — Academic Review & Technical Interview Guide

**Live Deployment:** https://tech360-60091650180.development.catalystserverless.in/app/index.html  
**API Endpoint Base:** `https://tech360-60091650180.development.catalystserverless.in/server/techcare_api/api/v1`  
**GitHub Repository:** https://github.com/Hariharanravikumar001/Tech-360.git

---

## 1. Elevator Pitch for Reviewers & Interviewers

> **"TechCare 360 is a full-stack, multi-tenant IT Service Management (ITSM) and Technical Support Engineering platform built with React + TypeScript + Tailwind CSS on Zoho Catalyst Serverless Node.js Functions. Instead of building a simple single-user CRUD ticket table, I implemented a 8-role RBAC permission boundary, a deterministic business-hours SLA engine with escalation sweeps, a weighted skill-and-capacity ticket auto-assignment algorithm, a Five-Whys Root Cause Analysis & KEDB workflow, technical HTTP/OAuth endpoint diagnostics, and an audit-logged INR (₹) billing approval gate."**

---

## 2. Core Engineering Concepts & Algorithms Implemented

| Module / Engine | Exact Implementation File | What Evaluators Look For (How It Works) |
| :--- | :--- | :--- |
| **Business-Hours SLA Engine** | `functions/techcare_api/src/services/slaEngine.js` | Calculates response/resolution due timestamps across Mon–Fri working hours (skipping nights & weekends), adds pause offsets when a ticket is `Waiting on Customer`, and evaluates `70%` (Technician Warning), `85%` (Manager Alert), and `100%` (Breach Escalation). |
| **Weighted Technician Assignment** | `functions/techcare_api/src/services/assignmentEngine.js` | Computes a deterministic score per engineer combining skill tag overlap (`skillMatch`), department match, availability (`Online`/`Busy`/`Offline`), and current queue depth penalty so load is evenly distributed. |
| **Cluster & KEDB Deflection** | `functions/techcare_api/src/services/intelligenceService.js` | Matches symptoms against Knowledge Base & Known Error Database (KEDB) while typing tickets, and groups repeated cross-org tickets to suggest Major Incident escalation. |
| **Cryptographic Auth & Session Tokens** | `functions/techcare_api/src/utils/cryptoAuth.js` | Uses salted `crypto.scryptSync` password hashing (`timingSafeEqual`) + HMAC-SHA256 signed session tokens sent via `X-TechCare-Token` (avoiding Zoho Catalyst gateway `Authorization: Bearer` interception). |
| **RBAC & Multi-Tenant Isolation** | `functions/techcare_api/src/middleware/auth.js` | `requireRoles(...)` + `assertOrgAccess(...)` + role sanitization (`sanitizeTicketForRole`) enforce strict boundaries: Customer A cannot read Customer B records, internal notes are stripped from customers, and Read-Only Managers get HTTP `403` on writes. |
| **Finance Draft-to-Approval Billing (INR)** | `functions/techcare_api/src/routes/operationsSuite.js` | Service invoices created in `₹` (`INR`) remain hidden as `Draft` from customer accounts until explicitly approved by Finance (`isCustomerVisible = true`), preventing premature customer exposure. |
| **Resilient Catalyst Persistence** | `functions/techcare_api/src/store/catalystBridge.js` | Persists compressed chunked application state into Zoho Catalyst Cloud Cache (`Default` segment) and maps across 29 normalized Catalyst Data Store table schemas. |

---

## 3. Live 5-Minute Review & Interview Demonstration Flow

Use password **`TechCare@2026`** across seeded role accounts to prove real security & end-to-end workflows live:

1. **Public Architecture Overview (`/`):**
   - Show the **Interactive 8-Role RBAC Blueprint** and **Core Engineering Engines** (SLA formula & Assignment scoring) directly on the landing page.
2. **Customer Tenant Isolation (`arjun.patel@acmefinserve.com` — Acme FinServe):**
   - Point out that Customer sees ONLY Acme's tickets and `Approved` invoices (`₹30,000`), while NovaMed/Kinetic tickets, `Draft` invoices, and internal engineer notes are strictly hidden.
   - Open `Tickets` -> submit a new ticket showing real-time **KB Deflection** + automatic SLA timer & engineer assignment.
3. **L1 & L2 Engineering Workbench (`karthik.agent@techcare360.in` & `ananya.eng@techcare360.in`):**
   - Log an **Internal Engineering Note** (hidden from Acme's customer portal) and escalate or link to an Incident.
   - Open **Diagnostics Workbench** -> run HTTP `401` or OAuth DC/scope inspection to demonstrate practical Zoho Product Support troubleshooting.
   - Open **Problems, RCA & KEDB** -> show structured Five-Whys RCA and Known Error workaround tracking.
4. **Team Lead Governance (`meera.manager@techcare360.in`):**
   - Open **SLA Management** -> click **Run SLA Breach Sweep** to demonstrate real threshold computation across active tickets.
   - Open **Technicians** -> test the **Skill + Workload Routing Simulator**.
5. **Finance Approval Gate (`rohit.finance@techcare360.in`):**
   - Open **Invoices & Billing** -> show `INV-TC-2026-0102` (`₹10,000 Draft`), click **Approve & Sync**, and verify it becomes visible to the customer organization.
6. **System Admin & Audit Trail (`hari.admin@techcare360.in`):**
   - Open **Integrations & Health** to show live **Catalyst Cache writes** + **29-table Data Store schema counts**, then open **Audit Logs** to prove every action is recorded with actor, entity, and timestamp.

---

## 4. Expected Interview Questions & Concise Technical Answers

1. **Q: Why did you pass the session token in `X-TechCare-Token` instead of `Authorization: Bearer`?**
   - **A:** Zoho Catalyst Serverless gateway validates Catalyst OAuth tokens whenever an `Authorization: Bearer` header is attached, returning `INVALID_TOKEN` for app-issued JWT/HMAC tokens. Using `X-TechCare-Token` cleanly isolates application session auth from platform gateway auth while keeping HMAC verification strict server-side.
2. **Q: Why did you implement deterministic rule-based engines instead of calling an external AI API?**
   - **A:** SLA deadlines, technician capacity scoring, escalation thresholds, and billing state transitions must be 100% deterministic, auditable, and explainable in enterprise ITSM without hallucinated priorities or external token leakage.
3. **Q: How do you prevent a Customer from seeing another organization's ticket or a Draft invoice via Postman/cURL?**
   - **A:** Security is enforced on the backend routes (`middleware/auth.js`, `routes/tickets.js`, `routes/operationsSuite.js`), not just hidden in React. Every query scopes records to `req.authUser.organizationId`, strips `isInternal` comments, and filters out `isCustomerVisible === false` Draft invoices for `customer` roles.
4. **Q: What happens if a webhook or CRM sync fails?**
   - **A:** Writes remain resilient—ticket creation uses `Idempotency-Key` deduplication and logs failures to `integrationLogs` with `PENDING_RETRY`, which can be retried via `POST /integrations/logs/:logId/retry` or `sync_worker`.
5. **Q: How is the project tested?**
   - **A:** `functions/techcare_api` includes 14 automated Node unit & API integration tests covering RBAC, tenant isolation, SLA business-hours math, auto-routing, and CSAT alerts; `techcare360` includes TypeScript strict checking (`tsc --noEmit`), React Testing Library security tests (`App.test.tsx`), and full production bundle validation.
