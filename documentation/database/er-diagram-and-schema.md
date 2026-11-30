# TechCare 360 — Catalyst Data Store Schema & ER Diagram

**Document ID:** TC360-DB-001  
**Version:** 1.0  
**Date:** 2026-11-29  

---

## 1. Catalyst Data Store Design Principles

1. **System Columns:** Every Catalyst Data Store table automatically provides `ROWID` (unique `bigint` primary key), `CREATORID`, `CREATEDTIME`, and `MODIFIEDTIME`. Application-level `*_id` UUID/string codes (e.g., `ORG-001`, `INC-1004`) or `ROWID` references are maintained consistently.
2. **Authoritative External IDs:** Zoho Desk ticket IDs (`desk_ticket_id`) and Zoho CRM IDs (`crm_account_id`, `crm_contact_id`) are stored as indexed external keys—Catalyst never creates a competing independent ticket master.
3. **Tenant / Organization Isolation:** All customer-scoped tables carry `organization_id` (`foreign key` $\rightarrow$ `organizations.ROWID`) and are indexed for strict query filtering.
4. **Timestamps:** Stored in UTC (`datetime` / ISO-8601 UTC strings); formatted in the user/organization timezone at presentation.
5. **Security:** No plaintext passwords or OAuth client secrets are ever stored in Data Store tables.

---

## 2. Entity-Relationship Diagram

```mermaid
erDiagram
    organizations ||--o{ app_users : "employs / belongs to"
    organizations ||--o{ sla_policies : "has custom SLA"
    organizations ||--o{ asset_records : "owns"
    organizations ||--o{ customer_environments : "runs"
    organizations ||--o{ incidents : "affected by"

    departments ||--o{ app_users : "groups"
    departments ||--o{ technician_profiles : "assigns"

    app_users ||--o| technician_profiles : "has profile"
    technician_profiles ||--o{ technician_skills : "possesses"
    technician_profiles ||--o{ ticket_assignments : "assigned to"

    sla_policies ||--o{ sla_tracking : "governs"
    sla_tracking ||--o{ escalations : "triggers"
    sla_tracking ||--o{ ticket_assignments : "tracks"
    sla_tracking ||--o{ customer_feedback : "collects CSAT"

    incidents ||--o{ incident_ticket_links : "links"
    problems ||--o{ incidents : "root cause of"
    problems ||--o{ rca_records : "documented by"
    problems ||--o{ known_errors : "produces"
    problems ||--o{ defect_records : "tracks bug"

    app_users ||--o{ change_requests : "requests"
    change_requests ||--o{ approval_records : "reviewed by"
    app_users ||--o{ approval_records : "approves"

    app_users ||--o{ notification_logs : "receives"
    app_users ||--o{ audit_logs : "performs"
```

---

## 3. Catalyst Data Store Table Specifications

### 3.1 Identity, Organizations & Workforce

#### `organizations`
| Column | Catalyst Type | Constraints / Index | Description |
| :--- | :--- | :--- | :--- |
| `org_code` | `varchar(40)` | Unique, Indexed | Human-readable org code (e.g., `ORG-ACME`) |
| `name` | `varchar(150)` | Mandatory, Indexed | Organization display name |
| `domain` | `varchar(120)` | Indexed | Primary email/web domain |
| `tier` | `varchar(30)` | Mandatory | `Standard`, `VIP`, `Enterprise` |
| `status` | `varchar(30)` | Mandatory, Indexed | `Active`, `Onboarding`, `Suspended` |
| `timezone` | `varchar(60)` | Mandatory | IANA timezone (e.g., `Asia/Kolkata`) |
| `crm_account_id` | `varchar(64)` | Indexed | Authoritative Zoho CRM Account ID |
| `health_score` | `int` | Default `100` | Calculated customer health score (0–100) |

#### `departments`
| Column | Catalyst Type | Constraints / Index | Description |
| :--- | :--- | :--- | :--- |
| `department_code` | `varchar(40)` | Unique | Code (e.g., `NET`, `APP`, `CLOUD`) |
| `department_name` | `varchar(100)` | Mandatory, Indexed | Department display name |
| `desk_department_id` | `varchar(64)` | Indexed | Linked Zoho Desk Department ID |
| `lead_user_id` | `foreign key` | $\rightarrow$ `app_users.ROWID` | Department manager |
| `is_active` | `boolean` | Default `true` | Active flag |

#### `app_users`
| Column | Catalyst Type | Constraints / Index | Description |
| :--- | :--- | :--- | :--- |
| `catalyst_zuid` | `varchar(64)` | Unique, Indexed | Catalyst Auth User ID |
| `email` | `varchar(180)` | Unique, Indexed | Login email |
| `full_name` | `varchar(120)` | Mandatory | Display name |
| `role_key` | `varchar(30)` | Mandatory, Indexed | `super_admin`, `support_manager`, `support_agent`, `technical_engineer`, `customer`, `management` |
| `organization_id` | `foreign key` | $\rightarrow$ `organizations.ROWID`, Indexed | Required for `customer` isolation |
| `department_id` | `foreign key` | $\rightarrow$ `departments.ROWID`, Indexed | Staff department |
| `crm_contact_id` | `varchar(64)` | Indexed | Linked Zoho CRM Contact ID |
| `desk_contact_id` | `varchar(64)` | Indexed | Linked Zoho Desk Contact/Agent ID |
| `is_primary_contact` | `boolean` | Default `false` | Primary customer contact flag |
| `status` | `varchar(20)` | Mandatory | `Active`, `Invited`, `Disabled` |
| `last_login_at` | `datetime` | Nullable | Last authenticated login (UTC) |

#### `technician_profiles`
| Column | Catalyst Type | Constraints / Index | Description |
| :--- | :--- | :--- | :--- |
| `user_id` | `foreign key` | Unique $\rightarrow$ `app_users.ROWID` | Staff user reference |
| `department_id` | `foreign key` | $\rightarrow$ `departments.ROWID`, Indexed | Primary department |
| `availability` | `varchar(20)` | Mandatory, Indexed | `Online`, `Busy`, `Offline`, `On Leave` |
| `max_capacity` | `int` | Default `10` | Target concurrent active tickets |
| `active_ticket_count` | `int` | Default `0` | Live workload counter |
| `region` | `varchar(40)` | Nullable | Regional support coverage (e.g., `APAC`, `EMEA`, `US`) |
| `shift_start_utc` | `varchar(10)` | Nullable | Shift start (`HH:mm`) |
| `shift_end_utc` | `varchar(10)` | Nullable | Shift end (`HH:mm`) |
| `avg_csat` | `double` | Default `0` | Rolling technician CSAT |

#### `technician_skills`
| Column | Catalyst Type | Constraints / Index | Description |
| :--- | :--- | :--- | :--- |
| `technician_id` | `foreign key` | $\rightarrow$ `technician_profiles.ROWID`, Indexed | Technician reference |
| `skill_name` | `varchar(80)` | Mandatory, Indexed | Normalized skill tag (e.g., `Networking`, `OAuth`, `Database`) |
| `proficiency` | `int` | Default `3` | Skill level `1`–`5` |

---

### 3.2 Ticket Reference, SLA, Assignment & Escalation

> **Authoritative Ticket Rule:** Ticket subject, description, conversation threads, and official status live in **Zoho Desk** (or Sandbox Desk Adapter). Catalyst stores lightweight operational metadata (`ticket_index` / `sla_tracking`) keyed by `desk_ticket_id` so SLA timers, assignments, and incident links execute at local Data Store speed.

#### `sla_policies`
| Column | Catalyst Type | Constraints / Index | Description |
| :--- | :--- | :--- | :--- |
| `policy_name` | `varchar(120)` | Mandatory | Policy title |
| `organization_id` | `foreign key` | Nullable $\rightarrow$ `organizations.ROWID` | Null = global default; set = customer-specific contract |
| `priority` | `varchar(20)` | Mandatory, Indexed | `Critical`, `High`, `Medium`, `Low` |
| `first_response_mins` | `int` | Mandatory | First response target in business minutes |
| `resolution_mins` | `int` | Mandatory | Resolution target in business minutes |
| `business_hours_json` | `text` | Mandatory | JSON weekday hours + timezone |
| `holiday_dates_json` | `text` | Nullable | JSON array of `YYYY-MM-DD` holidays |
| `is_active` | `boolean` | Default `true` | Active policy flag |

#### `sla_tracking`
| Column | Catalyst Type | Constraints / Index | Description |
| :--- | :--- | :--- | :--- |
| `desk_ticket_id` | `varchar(64)` | Unique, Indexed | Authoritative Zoho Desk Ticket ID |
| `ticket_number` | `varchar(30)` | Unique, Indexed | Human-friendly number (e.g., `TC-1042`) |
| `organization_id` | `foreign key` | $\rightarrow$ `organizations.ROWID`, Indexed | Tenant isolation |
| `requester_user_id` | `foreign key` | $\rightarrow$ `app_users.ROWID`, Indexed | Ticket submitter |
| `department_id` | `foreign key` | $\rightarrow$ `departments.ROWID`, Indexed | Routing department |
| `policy_id` | `foreign key` | $\rightarrow$ `sla_policies.ROWID` | Applied SLA policy |
| `subject` | `varchar(255)` | Mandatory | Cached summary for list/SLA views |
| `category` | `varchar(60)` | Indexed | Category |
| `subcategory` | `varchar(60)` | Nullable | Subcategory |
| `priority` | `varchar(20)` | Mandatory, Indexed | `Critical`, `High`, `Medium`, `Low` |
| `status` | `varchar(30)` | Mandatory, Indexed | `Open`, `In Progress`, `Waiting on Customer`, `Escalated`, `Resolved`, `Closed` |
| `assigned_user_id` | `foreign key` | Nullable $\rightarrow$ `app_users.ROWID`, Indexed | Assigned agent/engineer |
| `response_due_at` | `datetime` | Mandatory, Indexed | Computed UTC first response deadline |
| `resolution_due_at` | `datetime` | Mandatory, Indexed | Computed UTC resolution deadline |
| `first_responded_at` | `datetime` | Nullable | Timestamp of first public reply |
| `resolved_at` | `datetime` | Nullable | Timestamp of resolution |
| `paused_at` | `datetime` | Nullable | Pause start timestamp (`Waiting on Customer`) |
| `paused_total_mins` | `int` | Default `0` | Total accumulated pause minutes |
| `warning_70_sent` | `boolean` | Default `false` | 70% technician warning sent |
| `warning_85_sent` | `boolean` | Default `false` | 85% manager alert sent |
| `breached` | `boolean` | Default `false`, Indexed | 100% SLA breach flag |
| `breach_reason` | `text` | Nullable | Documented breach reason |
| `reopen_count` | `int` | Default `0` | Number of reopens (for FCR/reopen KPIs) |

#### `ticket_assignments`
| Column | Catalyst Type | Constraints / Index | Description |
| :--- | :--- | :--- | :--- |
| `desk_ticket_id` | `varchar(64)` | Mandatory, Indexed | Linked ticket |
| `technician_id` | `foreign key` | $\rightarrow$ `technician_profiles.ROWID`, Indexed | Assigned technician |
| `assigned_by_user_id` | `foreign key` | Nullable $\rightarrow$ `app_users.ROWID` | Null if auto-assigned |
| `assignment_mode` | `varchar(20)` | Mandatory | `AUTO`, `MANUAL`, `OVERRIDE`, `REASSIGN` |
| `score_snapshot_json` | `text` | Nullable | Skill/workload scoring breakdown |
| `override_reason` | `text` | Nullable | Required when overriding auto-assignment |

#### `escalations`
| Column | Catalyst Type | Constraints / Index | Description |
| :--- | :--- | :--- | :--- |
| `desk_ticket_id` | `varchar(64)` | Mandatory, Indexed | Escalated ticket |
| `organization_id` | `foreign key` | $\rightarrow$ `organizations.ROWID`, Indexed | Tenant isolation |
| `escalation_level` | `int` | Mandatory | `1` (Team Lead), `2` (Support Manager), `3` (Executive) |
| `trigger_source` | `varchar(20)` | Mandatory | `SLA_BREACH`, `CUSTOMER_REQUEST`, `AGENT_REQUEST`, `VIP_RULE` |
| `reason` | `text` | Mandatory | Escalation justification |
| `status` | `varchar(20)` | Mandatory, Indexed | `Pending`, `Approved`, `In Review`, `Resolved`, `Rejected` |
| `requested_by_user_id` | `foreign key` | Nullable $\rightarrow$ `app_users.ROWID` | Requester (null if system) |
| `approved_by_user_id` | `foreign key` | Nullable $\rightarrow$ `app_users.ROWID` | Approving manager |

---

### 3.3 Incident, Problem, RCA, KEDB & Defects

#### `incidents`
| Column | Catalyst Type | Constraints / Index | Description |
| :--- | :--- | :--- | :--- |
| `incident_code` | `varchar(30)` | Unique, Indexed | e.g., `INC-2026-001` |
| `title` | `varchar(200)` | Mandatory | Incident title |
| `description` | `text` | Mandatory | Technical summary |
| `severity` | `varchar(10)` | Mandatory, Indexed | `SEV1`, `SEV2`, `SEV3`, `SEV4` |
| `is_major` | `boolean` | Default `false`, Indexed | Major Incident War Room flag |
| `status` | `varchar(30)` | Mandatory, Indexed | `Investigating`, `Identified`, `Monitoring`, `Resolved` |
| `affected_service` | `varchar(100)` | Indexed | Service/application impacted |
| `organization_id` | `foreign key` | Nullable $\rightarrow$ `organizations.ROWID` | Null if multi-tenant outage |
| `owner_user_id` | `foreign key` | $\rightarrow$ `app_users.ROWID`, Indexed | Incident commander/engineer |
| `problem_id` | `foreign key` | Nullable $\rightarrow$ `problems.ROWID`, Indexed | Linked underlying problem |

#### `incident_ticket_links`
| Column | Catalyst Type | Constraints / Index | Description |
| :--- | :--- | :--- | :--- |
| `incident_id` | `foreign key` | $\rightarrow$ `incidents.ROWID`, Indexed | Incident reference |
| `desk_ticket_id` | `varchar(64)` | Mandatory, Indexed | Linked Zoho Desk ticket |
| `linked_by_user_id` | `foreign key` | $\rightarrow$ `app_users.ROWID` | Actor |

#### `problems`
| Column | Catalyst Type | Constraints / Index | Description |
| :--- | :--- | :--- | :--- |
| `problem_code` | `varchar(30)` | Unique, Indexed | e.g., `PRB-2026-001` |
| `title` | `varchar(200)` | Mandatory | Problem statement |
| `category` | `varchar(60)` | Indexed | Technical domain |
| `status` | `varchar(30)` | Mandatory, Indexed | `Open`, `RCA In Progress`, `Known Error`, `Fix Deployed`, `Closed` |
| `root_cause` | `text` | Nullable | Confirmed root cause |
| `workaround` | `text` | Nullable | Verified temporary workaround |
| `permanent_solution` | `text` | Nullable | Permanent remediation |
| `owner_user_id` | `foreign key` | $\rightarrow$ `app_users.ROWID` | Problem owner |
| `projects_task_id` | `varchar(64)` | Nullable | Linked Zoho Projects task ID |

#### `rca_records`
| Column | Catalyst Type | Constraints / Index | Description |
| :--- | :--- | :--- | :--- |
| `problem_id` | `foreign key` | $\rightarrow$ `problems.ROWID`, Indexed | Parent problem |
| `findings` | `text` | Mandatory | Technical root cause findings |
| `five_whys_json` | `text` | Nullable | Structured 5-Whys steps |
| `corrective_action` | `text` | Mandatory | Immediate fix actions |
| `preventive_action` | `text` | Nullable | Long-term prevention steps |
| `reviewed_by_user_id` | `foreign key` | Nullable $\rightarrow$ `app_users.ROWID` | Manager reviewer |

#### `known_errors`
| Column | Catalyst Type | Constraints / Index | Description |
| :--- | :--- | :--- | :--- |
| `error_code` | `varchar(30)` | Unique, Indexed | e.g., `KEDB-001` |
| `problem_id` | `foreign key` | Nullable $\rightarrow$ `problems.ROWID` | Source problem |
| `title` | `varchar(200)` | Mandatory | Known error title |
| `symptoms` | `text` | Mandatory | Matching keywords/symptoms |
| `workaround` | `text` | Mandatory | Verified workaround |
| `permanent_fix` | `text` | Nullable | Permanent resolution details |
| `kb_article_id` | `foreign key` | Nullable $\rightarrow$ `kb_metadata.ROWID` | Linked public/internal KB article |
| `status` | `varchar(20)` | Mandatory | `Active`, `Resolved` |

#### `defect_records`
| Column | Catalyst Type | Constraints / Index | Description |
| :--- | :--- | :--- | :--- |
| `problem_id` | `foreign key` | Nullable $\rightarrow$ `problems.ROWID` | Linked problem |
| `desk_ticket_id` | `varchar(64)` | Mandatory, Indexed | Originating ticket |
| `repro_steps` | `text` | Mandatory | Standardized reproduction template |
| `environment_snapshot` | `text` | Nullable | Captured OS/browser/app version |
| `projects_task_id` | `varchar(64)` | Nullable | Zoho Projects engineering task ID |
| `verification_status` | `varchar(30)` | Mandatory | `Reported`, `In Dev`, `Ready for QA`, `Verified`, `Rejected` |

---

### 3.4 Knowledge, Quality, Assets, Environments & Changes

#### `customer_feedback`
| Column | Catalyst Type | Constraints / Index | Description |
| :--- | :--- | :--- | :--- |
| `desk_ticket_id` | `varchar(64)` | Unique, Indexed | Rated ticket |
| `organization_id` | `foreign key` | $\rightarrow$ `organizations.ROWID`, Indexed | Tenant |
| `technician_user_id` | `foreign key` | Nullable $\rightarrow$ `app_users.ROWID`, Indexed | Evaluated technician |
| `rating` | `int` | Mandatory | `1` to `5` stars |
| `comments` | `text` | Nullable | Customer feedback text |
| `followup_created` | `boolean` | Default `false` | True when rating $\le 2$ triggered follow-up |

#### `kb_metadata`
| Column | Catalyst Type | Constraints / Index | Description |
| :--- | :--- | :--- | :--- |
| `article_code` | `varchar(30)` | Unique, Indexed | e.g., `KB-101` |
| `title` | `varchar(200)` | Mandatory, Indexed | Article title |
| `category` | `varchar(60)` | Mandatory, Indexed | Topic category |
| `content_markdown` | `text` | Mandatory | Article body |
| `tags` | `varchar(255)` | Nullable | Comma-separated keywords for deflection |
| `visibility` | `varchar(20)` | Mandatory | `Public`, `Internal` |
| `approval_status` | `varchar(20)` | Mandatory, Indexed | `Draft`, `Pending Approval`, `Published`, `Archived` |
| `version` | `int` | Default `1` | Revision counter |
| `helpful_yes` | `int` | Default `0` | Upvotes |
| `helpful_no` | `int` | Default `0` | Downvotes |
| `author_user_id` | `foreign key` | $\rightarrow$ `app_users.ROWID` | Author |

#### `customer_environments`
| Column | Catalyst Type | Constraints / Index | Description |
| :--- | :--- | :--- | :--- |
| `organization_id` | `foreign key` | $\rightarrow$ `organizations.ROWID`, Indexed | Tenant |
| `env_name` | `varchar(80)` | Mandatory | e.g., `Production`, `Staging` |
| `os_version` | `varchar(80)` | Nullable | Operating system |
| `browser_version` | `varchar(80)` | Nullable | Browser & version |
| `app_version` | `varchar(40)` | Nullable | TechCare/product version |
| `network_details` | `text` | Nullable | VPN/firewall/proxy notes |
| `server_config` | `text` | Nullable | Runtime/server configuration |
| `last_maintenance_at` | `datetime` | Nullable | Last maintenance timestamp |

#### `asset_records`
| Column | Catalyst Type | Constraints / Index | Description |
| :--- | :--- | :--- | :--- |
| `asset_tag` | `varchar(40)` | Unique, Indexed | Asset/CI identifier |
| `organization_id` | `foreign key` | $\rightarrow$ `organizations.ROWID`, Indexed | Owner org |
| `device_type` | `varchar(60)` | Mandatory | `Server`, `Workstation`, `Router`, `SaaS App`, `License` |
| `model_name` | `varchar(120)` | Nullable | Hardware/software model |
| `serial_number` | `varchar(100)` | Nullable | Serial / license key ref |
| `status` | `varchar(30)` | Mandatory | `Active`, `Degraded`, `Maintenance`, `Retired` |

#### `change_requests`
| Column | Catalyst Type | Constraints / Index | Description |
| :--- | :--- | :--- | :--- |
| `change_code` | `varchar(30)` | Unique, Indexed | e.g., `CHG-2026-001` |
| `title` | `varchar(200)` | Mandatory | Change title |
| `change_type` | `varchar(20)` | Mandatory | `Standard`, `Normal`, `Emergency` |
| `requester_id` | `foreign key` | $\rightarrow$ `app_users.ROWID` | Submitter |
| `approval_status` | `varchar(20)` | Mandatory, Indexed | `Pending`, `Approved`, `Rejected`, `Implemented` |
| `scheduled_window` | `varchar(100)` | Nullable | Maintenance window |
| `rollback_plan` | `text` | Mandatory | Backout procedure |

#### `approval_records`
| Column | Catalyst Type | Constraints / Index | Description |
| :--- | :--- | :--- | :--- |
| `entity_type` | `varchar(30)` | Mandatory, Indexed | `CHANGE_REQUEST`, `ESCALATION`, `SERVICE_REQUEST` |
| `request_id` | `varchar(64)` | Mandatory, Indexed | Target record ID |
| `approver_id` | `foreign key` | $\rightarrow$ `app_users.ROWID` | Approver |
| `decision` | `varchar(20)` | Mandatory | `Approved`, `Rejected` |
| `remarks` | `text` | Nullable | Decision notes |

---

### 3.5 Automation, Integrations, Notifications & Audit

#### `integration_logs`
| Column | Catalyst Type | Constraints / Index | Description |
| :--- | :--- | :--- | :--- |
| `service_name` | `varchar(40)` | Mandatory, Indexed | `ZOHO_DESK`, `ZOHO_CRM`, `ZOHO_ASSIST`, `ZOHO_ANALYTICS`, etc. |
| `operation` | `varchar(80)` | Mandatory | Action name (e.g., `CREATE_TICKET`, `SYNC_CONTACT`) |
| `correlation_id` | `varchar(64)` | Indexed | Request trace ID / `desk_ticket_id` |
| `http_status` | `int` | Nullable | HTTP status code |
| `status` | `varchar(20)` | Mandatory, Indexed | `SUCCESS`, `PENDING_RETRY`, `FAILED`, `RECOVERED` |
| `retry_count` | `int` | Default `0` | Current retry attempt |
| `next_retry_at` | `datetime` | Nullable, Indexed | Scheduled next backoff run |
| `payload_json` | `text` | Nullable | Sanitized request payload (no secrets) |
| `error_message` | `text` | Nullable | Failure detail |

#### `webhook_events`
| Column | Catalyst Type | Constraints / Index | Description |
| :--- | :--- | :--- | :--- |
| `external_event_id` | `varchar(100)` | Unique, Indexed | Deduplication key |
| `source_service` | `varchar(40)` | Mandatory, Indexed | `ZOHO_DESK`, `SALESIQ`, `ZOHO_FORMS`, `ZOHO_FLOW` |
| `event_type` | `varchar(80)` | Mandatory | Event type |
| `processing_status` | `varchar(20)` | Mandatory, Indexed | `RECEIVED`, `PROCESSED`, `FAILED`, `IGNORED_DUPLICATE` |
| `payload_json` | `text` | Mandatory | Raw verified webhook payload |

#### `notification_logs`
| Column | Catalyst Type | Constraints / Index | Description |
| :--- | :--- | :--- | :--- |
| `user_id` | `foreign key` | $\rightarrow$ `app_users.ROWID`, Indexed | Recipient |
| `channel` | `varchar(20)` | Mandatory | `IN_APP`, `EMAIL`, `CLIQ` |
| `event_type` | `varchar(50)` | Mandatory | e.g., `SLA_WARNING_70`, `TICKET_ASSIGNED` |
| `title` | `varchar(180)` | Mandatory | Short title |
| `message` | `text` | Mandatory | Notification body |
| `reference_id` | `varchar(64)` | Nullable | Related ticket/incident ID |
| `is_read` | `boolean` | Default `false`, Indexed | In-app read state |
| `delivery_status` | `varchar(20)` | Mandatory | `SENT`, `FAILED`, `QUEUED` |

#### `audit_logs`
| Column | Catalyst Type | Constraints / Index | Description |
| :--- | :--- | :--- | :--- |
| `actor_id` | `foreign key` | Nullable $\rightarrow$ `app_users.ROWID`, Indexed | User performing action (null = system) |
| `actor_role` | `varchar(30)` | Mandatory | Role snapshot |
| `action` | `varchar(80)` | Mandatory, Indexed | e.g., `TICKET_CREATED`, `SLA_POLICY_UPDATED`, `ROLE_CHANGED` |
| `entity_type` | `varchar(40)` | Mandatory, Indexed | Affected entity |
| `entity_id` | `varchar(64)` | Mandatory, Indexed | Affected ID |
| `changes_json` | `text` | Nullable | Diff `{ before, after }` |
| `ip_address` | `varchar(45)` | Nullable | Client IP |

#### `automation_rules`
| Column | Catalyst Type | Constraints / Index | Description |
| :--- | :--- | :--- | :--- |
| `rule_name` | `varchar(120)` | Mandatory | Rule title |
| `trigger_event` | `varchar(60)` | Mandatory, Indexed | e.g., `TICKET_CREATED`, `CSAT_LOW` |
| `conditions_json` | `text` | Mandatory | JSON rule predicate |
| `actions_json` | `text` | Mandatory | JSON actions |
| `is_active` | `boolean` | Default `true` | Enabled flag |
| `execution_order` | `int` | Default `100` | Evaluation priority |

#### `service_health_status` *(Release 2/3)*
| Column | Catalyst Type | Constraints / Index | Description |
| :--- | :--- | :--- | :--- |
| `service_name` | `varchar(100)` | Unique, Indexed | Monitored service/app |
| `status` | `varchar(30)` | Mandatory | `Operational`, `Degraded`, `Partial Outage`, `Major Outage`, `Maintenance` |
| `active_incident_id` | `foreign key` | Nullable $\rightarrow$ `incidents.ROWID` | Active incident reference |
| `last_checked_at` | `datetime` | Mandatory | Latest health update |

---

## 4. Retention & Indexing Strategy
- **Retention:** `integration_logs` and `webhook_events` older than 90 days are archived/purged via scheduled maintenance; `audit_logs` are retained for 365+ days.
- **Hot Query Indexes:** `sla_tracking(organization_id, status, resolution_due_at)`, `app_users(email, role_key)`, `integration_logs(status, next_retry_at)`, `notification_logs(user_id, is_read)`.
