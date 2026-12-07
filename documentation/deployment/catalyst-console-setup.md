# Zoho Catalyst Console Setup Guide (`TECH360`)

**Project:** `TECH360` (`81697000000078012`) · **Data Center:** India (`.in`) · **Environment:** `Development`

---

## Why Tables Must Be Created in Catalyst Console First

Zoho Catalyst Data Store (`@zcatalyst/datastore` / `baas/v1`) allows **DML row operations** (insert, update, delete, ZCQL queries) via Node.js/CLI, while **table schemas and columns are provisioned inside Catalyst Console (`CloudScale > Data Store`)**.

Until tables are created in Catalyst Console, `catalyst ds:export --table organizations` returns `404 No such Table with the given name exists`, and `techcare_api` persists data safely in `functions/techcare_api/data/techcare360-db.json`.

---

## Step 1 — Create Data Store Tables & Import Initial Seed Data

1. Open [Zoho Catalyst Console (.in)](https://console.catalyst.zoho.in/) and select project **`TECH360`**.
2. Go to **CloudScale → Data Store**.
3. Create the **29** operational Data Store tables defined in `DATASTORE_SCHEMAS` (or import all 29 CSVs from `documentation/database/catalyst-datastore-import/`):
   - Core ITSM (7): `organizations`, `app_users`, `sla_policies`, `sla_tracking`, `incidents`, `problems`, `known_errors`
   - Extended ITSM/ITOM & Governance (12): `defects`, `escalations`, `service_requests`, `assets`, `customer_environments`, `change_requests`, `automation_rules`, `vendors`, `bcdr_plans`, `devops_releases`, `audit_logs`, `integration_logs`
   - Enterprise Diagnostics, Billing & Omnichannel (10): `diagnostic_runs`, `support_playbooks`, `service_invoices`, `support_channel_events`, `sync_checkpoints`, `workflow_execution_logs`, `customer_report_jobs`, `csat_submissions`, `notification_jobs`, `remote_session_metadata`
4. Alternatively, once empty tables exist, bulk-load rows using the Catalyst CLI (`catalyst ds:import --table <table> documentation\database\catalyst-datastore-import\<table>.csv`).

---

## Step 2 — Configure Environment Secrets, Zoho OAuth 2.0 & Deploy with Catalyst

1. In Catalyst Console → **CloudScale → Authentication**, enable **Google** under Social Logins (and set `GOOGLE_CLIENT_ID` if verifying Google GIS tokens directly).
2. Configure function environment variables in Catalyst Console (for `techcare_api`, `sla_monitor_cron`, and `sync_worker`):
   - **Security & Auth**: `TECHCARE_TOKEN_SECRET`, `TECHCARE_STAFF_INVITE_CODE`, `WEBHOOK_SHARED_SECRET`, `ALLOW_DEMO_AUTH=false` (in production)
   - **Zoho Data Center & OAuth Client**: `ZOHO_DC` (`in` / `com` / `eu` / `com.au`), `ZOHO_CLIENT_ID`, `ZOHO_CLIENT_SECRET`, `ZOHO_REFRESH_TOKEN`
   - **Zoho Product IDs**: `ZOHO_DESK_ORG_ID`, `ZOHO_BOOKS_ORG_ID`, `ZOHO_ANALYTICS_WORKSPACE_ID`, `ZOHO_MAIL_ACCOUNT_ID`, `ZOHO_PROJECTS_PORTAL_ID`, `ZOHO_SALESIQ_APP_ID`, `ZOHO_WORKDRIVE_FOLDER_ID`, `ZOHO_CLIQ_WEBHOOK_URL`, `ZOHO_FORMS_WEBHOOK_SECRET`, optional `ZOHO_FLOW_WEBHOOK_URL` & `ZOHO_SIGN_ACCESS_TOKEN`
3. Deploy all resources (noting `catalyst.json` keeps `apig.enabled: false` for direct `/server/techcare_api/api/v1` routing):
   ```powershell
   cd "d:\project\Tech 360\Techcare360"
   catalyst deploy --only "functions:techcare_api,functions:sla_monitor_cron,functions:sync_worker,client"
   ```
4. Once deployed or running via `catalyst serve`, `techcare_api`, `sla_monitor_cron`, and `sync_worker` hydrate from Catalyst Cache (`Default` segment) and automatically sync Data Store tables via `Datastore.getAllTables()` and ZCQL `ROWID` resolution.
