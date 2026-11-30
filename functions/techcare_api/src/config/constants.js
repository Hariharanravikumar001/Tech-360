'use strict';

const ROLES = {
  SUPER_ADMIN: 'super_admin',
  SUPPORT_MANAGER: 'support_manager',
  SUPPORT_AGENT: 'support_agent',
  TECHNICAL_ENGINEER: 'technical_engineer',
  CUSTOMER: 'customer',
  MANAGEMENT: 'management'
};

const ALL_ROLES = Object.values(ROLES);
const STAFF_ROLES = [
  ROLES.SUPER_ADMIN,
  ROLES.SUPPORT_MANAGER,
  ROLES.SUPPORT_AGENT,
  ROLES.TECHNICAL_ENGINEER
];
const INTERNAL_ROLES = [...STAFF_ROLES, ROLES.MANAGEMENT];

const ZOHO_DC_DOMAINS = {
  in: {
    accounts: 'https://accounts.zoho.in',
    desk: 'https://desk.zoho.in/api/v1',
    crm: 'https://www.zohoapis.in/crm/v8',
    projects: 'https://projectsapi.zoho.in/api/v3',
    assist: 'https://assist.zoho.in/api/v2',
    analytics: 'https://analyticsapi.zoho.in/restapi/v2'
  },
  com: {
    accounts: 'https://accounts.zoho.com',
    desk: 'https://desk.zoho.com/api/v1',
    crm: 'https://www.zohoapis.com/crm/v8',
    projects: 'https://projectsapi.zoho.com/api/v3',
    assist: 'https://assist.zoho.com/api/v2',
    analytics: 'https://analyticsapi.zoho.com/restapi/v2'
  },
  eu: {
    accounts: 'https://accounts.zoho.eu',
    desk: 'https://desk.zoho.eu/api/v1',
    crm: 'https://www.zohoapis.eu/crm/v8',
    projects: 'https://projectsapi.zoho.eu/api/v3',
    assist: 'https://assist.zoho.eu/api/v2',
    analytics: 'https://analyticsapi.zoho.eu/restapi/v2'
  },
  au: {
    accounts: 'https://accounts.zoho.com.au',
    desk: 'https://desk.zoho.com.au/api/v1',
    crm: 'https://www.zohoapis.com.au/crm/v8',
    projects: 'https://projectsapi.zoho.com.au/api/v3',
    assist: 'https://assist.zoho.com.au/api/v2',
    analytics: 'https://analyticsapi.zoho.com.au/restapi/v2'
  }
};

const DEFAULT_SLA_TARGETS = {
  Critical: { firstResponseMins: 15, resolutionMins: 240 },
  High: { firstResponseMins: 30, resolutionMins: 480 },
  Medium: { firstResponseMins: 240, resolutionMins: 1440 },
  Low: { firstResponseMins: 480, resolutionMins: 2880 }
};

const ROLE_PERMISSIONS = {
  [ROLES.SUPER_ADMIN]: ['*'],
  [ROLES.SUPPORT_MANAGER]: [
    'organizations:read', 'organizations:write', 'users:read',
    'tickets:read', 'tickets:write', 'tickets:assign', 'tickets:escalate',
    'incidents:read', 'incidents:write', 'problems:read', 'problems:write',
    'sla:read', 'escalations:read', 'escalations:approve',
    'technicians:read', 'technicians:write', 'knowledge:read', 'knowledge:write',
    'remote_support:read', 'remote_support:approve', 'analytics:read', 'analytics:export',
    'integrations:read', 'audit:read', 'assets:read', 'changes:read', 'changes:approve'
  ],
  [ROLES.SUPPORT_AGENT]: [
    'organizations:read', 'tickets:read', 'tickets:write',
    'incidents:read', 'problems:read', 'sla:read', 'escalations:read', 'escalations:create',
    'technicians:read_self', 'knowledge:read', 'knowledge:write',
    'remote_support:request', 'analytics:read_self', 'assets:read'
  ],
  [ROLES.TECHNICAL_ENGINEER]: [
    'organizations:read', 'tickets:read', 'tickets:write_tech',
    'incidents:read', 'incidents:write', 'problems:read', 'problems:write',
    'sla:read', 'escalations:read', 'technicians:read_self',
    'knowledge:read', 'knowledge:write', 'remote_support:read', 'remote_support:write',
    'integrations:read', 'assets:read', 'assets:write', 'changes:read', 'changes:create'
  ],
  [ROLES.CUSTOMER]: [
    'organizations:read_own', 'tickets:read_own', 'tickets:create_own',
    'tickets:comment_own', 'tickets:reopen_own', 'tickets:csat_own',
    'escalations:read_own', 'escalations:create_own', 'knowledge:read_public',
    'remote_support:consent_own', 'assets:read_own'
  ],
  [ROLES.MANAGEMENT]: [
    'organizations:read', 'tickets:read', 'incidents:read', 'problems:read',
    'sla:read', 'escalations:read', 'technicians:read', 'knowledge:read',
    'analytics:read', 'analytics:export', 'integrations:read', 'audit:read_summary',
    'assets:read', 'changes:read'
  ]
};

module.exports = {
  ROLES,
  ALL_ROLES,
  STAFF_ROLES,
  INTERNAL_ROLES,
  ZOHO_DC_DOMAINS,
  DEFAULT_SLA_TARGETS,
  ROLE_PERMISSIONS
};
