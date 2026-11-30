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
3. Create the following 7 core tables (or import the CSVs from `documentation/database/catalyst-datastore-import/` directly during table creation / bulk import):
   - `organizations` (`orgCode`, `name`, `domain`, `tier`, `status`, `timezone`, `crmAccountId`, `healthScore`)
   - `app_users` (`catalystZuid`, `email`, `fullName`, `roleKey`, `organizationId`, `departmentId`, `status`)
   - `sla_policies` (`policyName`, `organizationId`, `priority`, `firstResponseMins`, `resolutionMins`, `isActive`)
   - `sla_tracking` (`deskTicketId`, `ticketNumber`, `organizationId`, `subject`, `category`, `priority`, `status`, `responseDueAt`, `resolutionDueAt`, `breached`)
   - `incidents` (`incidentCode`, `title`, `severity`, `isMajor`, `status`, `affectedService`)
   - `problems` (`problemCode`, `title`, `category`, `status`, `rootCause`, `workaround`, `permanentSolution`, `projectsTaskId`)
   - `known_errors` (`errorCode`, `title`, `symptoms`, `workaround`, `permanentFix`, `status`)
4. Alternatively, once empty tables exist, bulk-load rows using the Catalyst CLI:
   ```powershell
   cd "d:\project\Tech 360\Techcare360"
   catalyst ds:import --table organizations documentation\database\catalyst-datastore-import\organizations.csv
   catalyst ds:import --table app_users documentation\database\catalyst-datastore-import\app_users.csv
   catalyst ds:import --table sla_policies documentation\database\catalyst-datastore-import\sla_policies.csv
   catalyst ds:import --table sla_tracking documentation\database\catalyst-datastore-import\sla_tracking.csv
   catalyst ds:import --table incidents documentation\database\catalyst-datastore-import\incidents.csv
   catalyst ds:import --table problems documentation\database\catalyst-datastore-import\problems.csv
   catalyst ds:import --table known_errors documentation\database\catalyst-datastore-import\known_errors.csv
   ```

---

## Step 2 — Enable Google Sign-In & Deploy with Catalyst

1. In Catalyst Console → **CloudScale → Authentication**, enable **Google** under Social Logins.
2. Enable **API Gateway** and deploy all resources:
   ```powershell
   cd "d:\project\Tech 360\Techcare360"
   catalyst apig:enable
   catalyst deploy
   ```
3. Once deployed or running via `catalyst serve`, `techcare_api` automatically discovers the provisioned Catalyst Data Store tables via `DatastoreAdmin.getAllTables()` and writes new registrations, profiles, organizations, tickets, and logs straight into Catalyst Data Store.
