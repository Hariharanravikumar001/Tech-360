'use strict';

/**
 * Eight canonical enterprise RBAC roles required by TechCare 360.
 * Legacy property aliases (`SUPER_ADMIN`, `SUPPORT_MANAGER`, `SUPPORT_AGENT`, `TECHNICAL_ENGINEER`, `MANAGEMENT`)
 * map cleanly onto the canonical roles for backwards-compatible internal references.
 */
const ROLES = {
  CUSTOMER: 'customer',
  SUPPORT_AGENT_L1: 'support_agent_l1',
  SUPPORT_ENGINEER_L2: 'support_engineer_l2',
  SUPPORT_TEAM_LEAD: 'support_team_lead',
  CUSTOMER_SUCCESS_EXEC: 'customer_success_exec',
  FINANCE_EXEC: 'finance_exec',
  SYSTEM_ADMIN: 'system_admin',
  READ_ONLY_MANAGER: 'read_only_manager',
  // Backwards-compatible semantic aliases
  SUPER_ADMIN: 'system_admin',
  SUPPORT_MANAGER: 'support_team_lead',
  SUPPORT_AGENT: 'support_agent_l1',
  TECHNICAL_ENGINEER: 'support_engineer_l2',
  MANAGEMENT: 'read_only_manager'
};

const CANONICAL_ROLES = [
  ROLES.CUSTOMER,
  ROLES.SUPPORT_AGENT_L1,
  ROLES.SUPPORT_ENGINEER_L2,
  ROLES.SUPPORT_TEAM_LEAD,
  ROLES.CUSTOMER_SUCCESS_EXEC,
  ROLES.FINANCE_EXEC,
  ROLES.SYSTEM_ADMIN,
  ROLES.READ_ONLY_MANAGER
];

const LEGACY_ROLE_ALIASES = {
  super_admin: ROLES.SYSTEM_ADMIN,
  support_manager: ROLES.SUPPORT_TEAM_LEAD,
  support_agent: ROLES.SUPPORT_AGENT_L1,
  technical_engineer: ROLES.SUPPORT_ENGINEER_L2,
  management: ROLES.READ_ONLY_MANAGER
};

function normalizeRoleKey(roleKey) {
  if (!roleKey) return null;
  const clean = String(roleKey).trim().toLowerCase();
  if (CANONICAL_ROLES.includes(clean)) return clean;
  return LEGACY_ROLE_ALIASES[clean] || null;
}

const ALL_ROLES = CANONICAL_ROLES;

const STAFF_ROLES = [
  ROLES.SYSTEM_ADMIN,
  ROLES.SUPPORT_TEAM_LEAD,
  ROLES.SUPPORT_AGENT_L1,
  ROLES.SUPPORT_ENGINEER_L2,
  ROLES.CUSTOMER_SUCCESS_EXEC,
  ROLES.FINANCE_EXEC
];

const SUPPORT_ROLES = [
  ROLES.SYSTEM_ADMIN,
  ROLES.SUPPORT_TEAM_LEAD,
  ROLES.SUPPORT_AGENT_L1,
  ROLES.SUPPORT_ENGINEER_L2
];

const INTERNAL_ROLES = [...STAFF_ROLES, ROLES.READ_ONLY_MANAGER];

function buildDcUrls(tld, apisTld = tld) {
  return {
    accounts: `https://accounts.zoho.${tld}`,
    desk: `https://desk.zoho.${tld}/api/v1`,
    crm: `https://www.zohoapis.${apisTld}/crm/v8`,
    billing: `https://www.zohoapis.${apisTld}/billing/v1`,
    books: `https://www.zohoapis.${apisTld}/books/v3`,
    analytics: `https://analyticsapi.zoho.${tld}/restapi/v2`,
    salesiq: `https://salesiq.zoho.${tld}/api/v2`,
    assist: `https://assist.zoho.${tld}/api/v2`,
    cliq: `https://cliq.zoho.${tld}/api/v2`,
    workdrive: `https://www.zohoapis.${apisTld}/workdrive/api/v1`,
    forms: `https://forms.zoho.${tld}/api/v1`,
    mail: `https://mail.zoho.${tld}/api`,
    flow: `https://flow.zoho.${tld}/api/v1`,
    projects: `https://projectsapi.zoho.${tld}/api/v3`,
    sign: `https://sign.zoho.${tld}/api/v1`
  };
}

const ZOHO_DC_DOMAINS = {
  in: buildDcUrls('in'),
  com: buildDcUrls('com'),
  eu: buildDcUrls('eu'),
  au: buildDcUrls('com.au')
};

const DEFAULT_SLA_TARGETS = {
  Critical: { firstResponseMins: 15, resolutionMins: 240 },
  High: { firstResponseMins: 30, resolutionMins: 480 },
  Medium: { firstResponseMins: 240, resolutionMins: 1440 },
  Low: { firstResponseMins: 480, resolutionMins: 2880 }
};

const ROLE_PERMISSIONS = {
  [ROLES.SYSTEM_ADMIN]: ['*'],
  [ROLES.SUPPORT_TEAM_LEAD]: [
    'organizations:read', 'organizations:write', 'users:read',
    'tickets:read', 'tickets:write', 'tickets:assign', 'tickets:escalate',
    'incidents:read', 'incidents:write', 'problems:read', 'problems:write',
    'diagnostics:read', 'diagnostics:run', 'sla:read', 'sla:sweep',
    'escalations:read', 'escalations:approve', 'technicians:read', 'technicians:write',
    'knowledge:read', 'knowledge:write', 'remote_support:read', 'remote_support:approve',
    'analytics:read', 'analytics:export', 'integrations:read', 'audit:read',
    'assets:read', 'changes:read', 'changes:approve', 'omnichannel:read', 'omnichannel:write'
  ],
  [ROLES.SUPPORT_AGENT_L1]: [
    'organizations:read', 'tickets:read', 'tickets:write',
    'incidents:read', 'problems:read', 'diagnostics:read', 'diagnostics:run',
    'sla:read', 'escalations:read', 'escalations:create',
    'technicians:read_self', 'knowledge:read', 'knowledge:write',
    'remote_support:request', 'analytics:read_self', 'assets:read',
    'omnichannel:read', 'omnichannel:write'
  ],
  [ROLES.SUPPORT_ENGINEER_L2]: [
    'organizations:read', 'tickets:read', 'tickets:write_tech',
    'incidents:read', 'incidents:write', 'problems:read', 'problems:write',
    'diagnostics:read', 'diagnostics:run', 'sla:read', 'escalations:read',
    'technicians:read_self', 'knowledge:read', 'knowledge:write',
    'remote_support:read', 'remote_support:write', 'integrations:read',
    'assets:read', 'assets:write', 'changes:read', 'changes:create',
    'omnichannel:read'
  ],
  [ROLES.CUSTOMER_SUCCESS_EXEC]: [
    'organizations:read', 'organizations:write', 'customers:360',
    'customer_success:read', 'customer_success:write', 'tickets:read',
    'sla:read', 'escalations:read', 'escalations:create', 'csat:read',
    'knowledge:read', 'analytics:read', 'analytics:export', 'billing:read_summary'
  ],
  [ROLES.FINANCE_EXEC]: [
    'organizations:read', 'billing:read', 'billing:write', 'billing:approve',
    'billing:sync_books', 'analytics:read', 'analytics:export', 'tickets:read_billing_ref'
  ],
  [ROLES.CUSTOMER]: [
    'organizations:read_own', 'tickets:read_own', 'tickets:create_own',
    'tickets:comment_own', 'tickets:reopen_own', 'tickets:csat_own',
    'escalations:read_own', 'escalations:create_own', 'knowledge:read_public',
    'remote_support:consent_own', 'assets:read_own', 'billing:read_own_approved',
    'omnichannel:chat_own'
  ],
  [ROLES.READ_ONLY_MANAGER]: [
    'organizations:read', 'tickets:read', 'incidents:read', 'problems:read',
    'sla:read', 'escalations:read', 'technicians:read', 'knowledge:read',
    'customer_success:read', 'billing:read_summary', 'analytics:read',
    'analytics:export', 'integrations:read', 'audit:read_summary',
    'assets:read', 'changes:read'
  ]
};

module.exports = {
  ROLES,
  CANONICAL_ROLES,
  LEGACY_ROLE_ALIASES,
  normalizeRoleKey,
  ALL_ROLES,
  STAFF_ROLES,
  SUPPORT_ROLES,
  INTERNAL_ROLES,
  ZOHO_DC_DOMAINS,
  DEFAULT_SLA_TARGETS,
  ROLE_PERMISSIONS
};
