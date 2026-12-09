'use strict';

const { ROLES } = require('../config/constants');
const { hashPassword } = require('../utils/cryptoAuth');

const DEFAULT_SEED_PASSWORD_HASH = hashPassword('TechCare@2026');

function minutesAgo(mins) {
  return new Date(Date.now() - mins * 60 * 1000).toISOString();
}

function minutesFromNow(mins) {
  return new Date(Date.now() + mins * 60 * 1000).toISOString();
}

function hoursAgo(hrs) {
  return minutesAgo(hrs * 60);
}

function createInitialSeed() {
  return {
    counters: {
      ticketNum: 1050,
      incidentNum: 12,
      problemNum: 5,
      kedbNum: 4,
      changeNum: 4
    },
    organizations: [
      {
        id: 'org-1',
        orgCode: 'ORG-TECHCARE',
        name: 'TechCare Internal Operations',
        domain: 'techcare360.in',
        tier: 'Enterprise',
        status: 'Active',
        timezone: 'Asia/Kolkata',
        crmAccountId: 'CRM-ACC-0001',
        healthScore: 98,
        createdAt: hoursAgo(720)
      },
      {
        id: 'org-2',
        orgCode: 'ORG-ACME',
        name: 'Acme FinServe Pvt Ltd',
        domain: 'acmefinserve.com',
        tier: 'Enterprise',
        status: 'Active',
        timezone: 'Asia/Kolkata',
        crmAccountId: 'CRM-ACC-4821',
        healthScore: 76,
        createdAt: hoursAgo(600)
      },
      {
        id: 'org-3',
        orgCode: 'ORG-NOVA',
        name: 'NovaMed Health Systems',
        domain: 'novamed.io',
        tier: 'VIP',
        status: 'Active',
        timezone: 'Asia/Kolkata',
        crmAccountId: 'CRM-ACC-5190',
        healthScore: 84,
        createdAt: hoursAgo(480)
      },
      {
        id: 'org-4',
        orgCode: 'ORG-KINETIC',
        name: 'Kinetic Retail Logistics',
        domain: 'kineticretail.in',
        tier: 'Standard',
        status: 'Active',
        timezone: 'Asia/Kolkata',
        crmAccountId: 'CRM-ACC-6012',
        healthScore: 91,
        createdAt: hoursAgo(360)
      }
    ],
    departments: [
      { id: 'dept-1', code: 'NET', name: 'Network & Infrastructure', deskDepartmentId: 'DSK-DEPT-101', leadUserId: 'usr-mgr-1', isActive: true },
      { id: 'dept-2', code: 'APP', name: 'Application & API Support', deskDepartmentId: 'DSK-DEPT-102', leadUserId: 'usr-mgr-1', isActive: true },
      { id: 'dept-3', code: 'SEC', name: 'Identity, Auth & Security', deskDepartmentId: 'DSK-DEPT-103', leadUserId: 'usr-mgr-1', isActive: true },
      { id: 'dept-4', code: 'CLD', name: 'Cloud & Database Ops', deskDepartmentId: 'DSK-DEPT-104', leadUserId: 'usr-mgr-1', isActive: true }
    ],
    users: [
      {
        id: 'usr-admin-1',
        catalystZuid: 'ZUID-10001',
        email: 'hari.admin@techcare360.in',
        passwordHash: DEFAULT_SEED_PASSWORD_HASH,
        authProvider: 'local',
        fullName: 'Hariharan R (Super Admin)',
        roleKey: ROLES.SUPER_ADMIN,
        organizationId: 'org-1',
        departmentId: 'dept-2',
        crmContactId: null,
        deskContactId: 'DSK-AG-01',
        isPrimaryContact: false,
        status: 'Active',
        lastLoginAt: minutesAgo(12)
      },
      {
        id: 'usr-mgr-1',
        catalystZuid: 'ZUID-10002',
        email: 'meera.manager@techcare360.in',
        passwordHash: DEFAULT_SEED_PASSWORD_HASH,
        authProvider: 'local',
        fullName: 'Meera Nair (Support Manager)',
        roleKey: ROLES.SUPPORT_MANAGER,
        organizationId: 'org-1',
        departmentId: 'dept-1',
        crmContactId: null,
        deskContactId: 'DSK-AG-02',
        isPrimaryContact: false,
        status: 'Active',
        lastLoginAt: minutesAgo(25)
      },
      {
        id: 'usr-agent-1',
        catalystZuid: 'ZUID-10003',
        email: 'karthik.agent@techcare360.in',
        passwordHash: DEFAULT_SEED_PASSWORD_HASH,
        authProvider: 'local',
        fullName: 'Karthik Verma (Support Agent)',
        roleKey: ROLES.SUPPORT_AGENT,
        organizationId: 'org-1',
        departmentId: 'dept-2',
        crmContactId: null,
        deskContactId: 'DSK-AG-03',
        isPrimaryContact: false,
        status: 'Active',
        lastLoginAt: minutesAgo(8)
      },
      {
        id: 'usr-tech-1',
        catalystZuid: 'ZUID-10004',
        email: 'ananya.eng@techcare360.in',
        passwordHash: DEFAULT_SEED_PASSWORD_HASH,
        authProvider: 'google',
        fullName: 'Ananya Rao (Network Engineer)',
        roleKey: ROLES.TECHNICAL_ENGINEER,
        organizationId: 'org-1',
        departmentId: 'dept-1',
        crmContactId: null,
        deskContactId: 'DSK-AG-04',
        isPrimaryContact: false,
        status: 'Active',
        lastLoginAt: minutesAgo(5)
      },
      {
        id: 'usr-tech-2',
        catalystZuid: 'ZUID-10005',
        email: 'rohan.eng@techcare360.in',
        passwordHash: DEFAULT_SEED_PASSWORD_HASH,
        authProvider: 'local',
        fullName: 'Rohan Kulkarni (App/API Engineer)',
        roleKey: ROLES.TECHNICAL_ENGINEER,
        organizationId: 'org-1',
        departmentId: 'dept-2',
        crmContactId: null,
        deskContactId: 'DSK-AG-05',
        isPrimaryContact: false,
        status: 'Active',
        lastLoginAt: minutesAgo(19)
      },
      {
        id: 'usr-tech-3',
        catalystZuid: 'ZUID-10006',
        email: 'divya.sec@techcare360.in',
        passwordHash: DEFAULT_SEED_PASSWORD_HASH,
        authProvider: 'local',
        fullName: 'Divya Menon (Security & Auth Engineer)',
        roleKey: ROLES.TECHNICAL_ENGINEER,
        organizationId: 'org-1',
        departmentId: 'dept-3',
        crmContactId: null,
        deskContactId: 'DSK-AG-06',
        isPrimaryContact: false,
        status: 'Active',
        lastLoginAt: minutesAgo(41)
      },
      {
        id: 'usr-cust-1',
        catalystZuid: 'ZUID-20001',
        email: 'arjun.patel@acmefinserve.com',
        passwordHash: DEFAULT_SEED_PASSWORD_HASH,
        authProvider: 'google',
        fullName: 'Arjun Patel (Acme FinServe)',
        roleKey: ROLES.CUSTOMER,
        organizationId: 'org-2',
        departmentId: null,
        crmContactId: 'CRM-CON-8801',
        deskContactId: 'DSK-CON-8801',
        isPrimaryContact: true,
        status: 'Active',
        lastLoginAt: minutesAgo(34)
      },
      {
        id: 'usr-cust-2',
        catalystZuid: 'ZUID-20002',
        email: 'priya.sharma@novamed.io',
        passwordHash: DEFAULT_SEED_PASSWORD_HASH,
        authProvider: 'local',
        fullName: 'Priya Sharma (NovaMed Health)',
        roleKey: ROLES.CUSTOMER,
        organizationId: 'org-3',
        departmentId: null,
        crmContactId: 'CRM-CON-8802',
        deskContactId: 'DSK-CON-8802',
        isPrimaryContact: true,
        status: 'Active',
        lastLoginAt: hoursAgo(2)
      },
      {
        id: 'usr-cust-3',
        catalystZuid: 'ZUID-20003',
        email: 'vikram.das@kineticretail.in',
        passwordHash: DEFAULT_SEED_PASSWORD_HASH,
        authProvider: 'local',
        fullName: 'Vikram Das (Kinetic Retail)',
        roleKey: ROLES.CUSTOMER,
        organizationId: 'org-4',
        departmentId: null,
        crmContactId: 'CRM-CON-8803',
        deskContactId: 'DSK-CON-8803',
        isPrimaryContact: true,
        status: 'Active',
        lastLoginAt: hoursAgo(5)
      },
      {
        id: 'usr-mgmt-1',
        catalystZuid: 'ZUID-30001',
        email: 'sanjay.vp@techcare360.in',
        passwordHash: DEFAULT_SEED_PASSWORD_HASH,
        authProvider: 'local',
        fullName: 'Sanjay Kapoor (Read-Only Manager)',
        roleKey: ROLES.READ_ONLY_MANAGER,
        organizationId: 'org-1',
        departmentId: null,
        crmContactId: null,
        deskContactId: null,
        isPrimaryContact: false,
        emailVerified: true,
        status: 'Active',
        lastLoginAt: hoursAgo(1)
      },
      {
        id: 'usr-cs-1',
        catalystZuid: 'ZUID-30002',
        email: 'kavya.cs@techcare360.in',
        passwordHash: DEFAULT_SEED_PASSWORD_HASH,
        authProvider: 'local',
        fullName: 'Kavya Menon (Customer Success Exec)',
        roleKey: ROLES.CUSTOMER_SUCCESS_EXEC,
        organizationId: 'org-1',
        departmentId: null,
        crmContactId: null,
        deskContactId: 'DSK-AG-07',
        isPrimaryContact: false,
        emailVerified: true,
        status: 'Active',
        lastLoginAt: minutesAgo(22)
      },
      {
        id: 'usr-fin-1',
        catalystZuid: 'ZUID-30003',
        email: 'rohit.finance@techcare360.in',
        passwordHash: DEFAULT_SEED_PASSWORD_HASH,
        authProvider: 'local',
        fullName: 'Rohit Bhatia (Finance Executive)',
        roleKey: ROLES.FINANCE_EXEC,
        organizationId: 'org-1',
        departmentId: null,
        crmContactId: null,
        deskContactId: null,
        isPrimaryContact: false,
        emailVerified: true,
        status: 'Active',
        lastLoginAt: minutesAgo(45)
      }
    ],
    technicians: [
      {
        id: 'tech-1',
        userId: 'usr-tech-1',
        departmentId: 'dept-1',
        availability: 'Online',
        maxCapacity: 12,
        activeTicketCount: 5,
        completedCount: 48,
        avgResolutionMins: 165,
        avgFrtMins: 14,
        fcrPercent: 82,
        slaCompliancePercent: 95,
        reopenPercent: 4,
        avgCsat: 4.8,
        region: 'APAC',
        shiftStartUtc: '03:30',
        shiftEndUtc: '12:30',
        skills: [
          { name: 'Networking', proficiency: 5 },
          { name: 'VPN', proficiency: 5 },
          { name: 'Firewall', proficiency: 4 },
          { name: 'Cloud', proficiency: 3 }
        ]
      },
      {
        id: 'tech-2',
        userId: 'usr-tech-2',
        departmentId: 'dept-2',
        availability: 'Online',
        maxCapacity: 12,
        activeTicketCount: 8,
        completedCount: 62,
        avgResolutionMins: 210,
        avgFrtMins: 19,
        fcrPercent: 76,
        slaCompliancePercent: 91,
        reopenPercent: 7,
        avgCsat: 4.6,
        region: 'APAC',
        shiftStartUtc: '04:00',
        shiftEndUtc: '13:00',
        skills: [
          { name: 'Application', proficiency: 5 },
          { name: 'REST API', proficiency: 5 },
          { name: 'Database', proficiency: 4 },
          { name: 'Webhooks', proficiency: 4 }
        ]
      },
      {
        id: 'tech-3',
        userId: 'usr-tech-3',
        departmentId: 'dept-3',
        availability: 'Busy',
        maxCapacity: 10,
        activeTicketCount: 9,
        completedCount: 39,
        avgResolutionMins: 195,
        avgFrtMins: 12,
        fcrPercent: 85,
        slaCompliancePercent: 93,
        reopenPercent: 3,
        avgCsat: 4.9,
        region: 'APAC',
        shiftStartUtc: '05:00',
        shiftEndUtc: '14:00',
        skills: [
          { name: 'Security', proficiency: 5 },
          { name: 'OAuth 2.0', proficiency: 5 },
          { name: 'SSO', proficiency: 5 },
          { name: 'Networking', proficiency: 3 }
        ]
      },
      {
        id: 'tech-4',
        userId: 'usr-agent-1',
        departmentId: 'dept-2',
        availability: 'Online',
        maxCapacity: 14,
        activeTicketCount: 4,
        completedCount: 91,
        avgResolutionMins: 130,
        avgFrtMins: 9,
        fcrPercent: 88,
        slaCompliancePercent: 97,
        reopenPercent: 2,
        avgCsat: 4.7,
        region: 'APAC',
        shiftStartUtc: '03:30',
        shiftEndUtc: '12:30',
        skills: [
          { name: 'Customer Onboarding', proficiency: 5 },
          { name: 'Application', proficiency: 4 },
          { name: 'Email', proficiency: 5 },
          { name: 'Billing', proficiency: 4 }
        ]
      }
    ],
    slaPolicies: [
      {
        id: 'sla-pol-crit',
        policyName: 'Global Critical SLA',
        organizationId: null,
        priority: 'Critical',
        firstResponseMins: 15,
        resolutionMins: 240,
        businessHours: { timezone: 'Asia/Kolkata', startHour: 9, endHour: 18, workDays: [1, 2, 3, 4, 5], is24x7: true },
        holidays: ['2026-01-26', '2026-08-15', '2026-10-02'],
        isActive: true
      },
      {
        id: 'sla-pol-high',
        policyName: 'Global High SLA',
        organizationId: null,
        priority: 'High',
        firstResponseMins: 30,
        resolutionMins: 480,
        businessHours: { timezone: 'Asia/Kolkata', startHour: 9, endHour: 18, workDays: [1, 2, 3, 4, 5], is24x7: false },
        holidays: ['2026-01-26', '2026-08-15', '2026-10-02'],
        isActive: true
      },
      {
        id: 'sla-pol-med',
        policyName: 'Global Medium SLA',
        organizationId: null,
        priority: 'Medium',
        firstResponseMins: 240,
        resolutionMins: 1440,
        businessHours: { timezone: 'Asia/Kolkata', startHour: 9, endHour: 18, workDays: [1, 2, 3, 4, 5], is24x7: false },
        holidays: ['2026-01-26', '2026-08-15', '2026-10-02'],
        isActive: true
      },
      {
        id: 'sla-pol-low',
        policyName: 'Global Low SLA',
        organizationId: null,
        priority: 'Low',
        firstResponseMins: 480,
        resolutionMins: 2880,
        businessHours: { timezone: 'Asia/Kolkata', startHour: 9, endHour: 18, workDays: [1, 2, 3, 4, 5], is24x7: false },
        holidays: ['2026-01-26', '2026-08-15', '2026-10-02'],
        isActive: true
      },
      {
        id: 'sla-pol-acme-crit',
        policyName: 'Acme Enterprise Priority Critical',
        organizationId: 'org-2',
        priority: 'Critical',
        firstResponseMins: 10,
        resolutionMins: 180,
        businessHours: { timezone: 'Asia/Kolkata', startHour: 0, endHour: 24, workDays: [0, 1, 2, 3, 4, 5, 6], is24x7: true },
        holidays: [],
        isActive: true
      }
    ],
    tickets: [
      {
        id: 'tkt-1041',
        deskTicketId: 'DSK-904810',
        ticketNumber: 'TC-1041',
        organizationId: 'org-2',
        requesterUserId: 'usr-cust-1',
        departmentId: 'dept-3',
        policyId: 'sla-pol-acme-crit',
        subject: 'SSO SAML login loop blocking Acme FinServe branch portal',
        description: 'Branch tellers are redirected back to login after IdP assertion succeeds with 401 token mismatch.',
        category: 'Security',
        subcategory: 'SSO',
        priority: 'Critical',
        status: 'Escalated',
        channel: 'Web Portal',
        assignedUserId: 'usr-tech-3',
        createdAt: minutesAgo(162),
        updatedAt: minutesAgo(14),
        responseDueAt: minutesAgo(152),
        resolutionDueAt: minutesFromNow(18),
        firstRespondedAt: minutesAgo(154),
        resolvedAt: null,
        pausedAt: null,
        pausedTotalMins: 0,
        warning70Sent: true,
        warning85Sent: true,
        breached: false,
        breachReason: null,
        reopenCount: 0,
        comments: [
          {
            id: 'cmt-1',
            authorUserId: 'usr-cust-1',
            authorName: 'Arjun Patel',
            authorRole: ROLES.CUSTOMER,
            body: 'Happening across 40+ tellers in Mumbai since 09:45 IST.',
            isInternal: false,
            createdAt: minutesAgo(158)
          },
          {
            id: 'cmt-2',
            authorUserId: 'usr-tech-3',
            authorName: 'Divya Menon',
            authorRole: ROLES.TECHNICAL_ENGINEER,
            body: 'We are inspecting the IdP clock skew and SAML signature certificate rotation.',
            isInternal: false,
            createdAt: minutesAgo(154)
          },
          {
            id: 'cmt-3',
            authorUserId: 'usr-tech-3',
            authorName: 'Divya Menon',
            authorRole: ROLES.TECHNICAL_ENGINEER,
            body: 'INTERNAL NOTE: Clock drift of +320s observed on gateway node ap-south-1b. Linking to INC-2026-009.',
            isInternal: true,
            createdAt: minutesAgo(42)
          }
        ],
        timeline: [
          { id: 'tl-1', event: 'Ticket created via Web Portal (Synced to Zoho Desk DSK-904810)', actor: 'Arjun Patel', timestamp: minutesAgo(162) },
          { id: 'tl-2', event: 'Auto-assigned to Divya Menon (Security / SSO match 5/5)', actor: 'Assignment Engine', timestamp: minutesAgo(162) },
          { id: 'tl-3', event: 'SLA 70% warning sent to technician', actor: 'SLA Monitor', timestamp: minutesAgo(36) },
          { id: 'tl-4', event: 'SLA 85% alert sent to Support Manager & escalated to Level 2', actor: 'SLA Monitor', timestamp: minutesAgo(14) }
        ]
      },
      {
        id: 'tkt-1042',
        deskTicketId: 'DSK-904811',
        ticketNumber: 'TC-1042',
        organizationId: 'org-3',
        requesterUserId: 'usr-cust-2',
        departmentId: 'dept-1',
        policyId: 'sla-pol-high',
        subject: 'IKEv2 VPN tunnel drops every 15 minutes at NovaMed Diagnostics',
        description: 'Remote radiology workstations lose VPN session intermittently during large DICOM transfers.',
        category: 'Networking',
        subcategory: 'VPN',
        priority: 'High',
        status: 'In Progress',
        channel: 'SalesIQ Chat',
        assignedUserId: 'usr-tech-1',
        createdAt: minutesAgo(95),
        updatedAt: minutesAgo(20),
        responseDueAt: minutesAgo(65),
        resolutionDueAt: minutesFromNow(385),
        firstRespondedAt: minutesAgo(82),
        resolvedAt: null,
        pausedAt: null,
        pausedTotalMins: 0,
        warning70Sent: false,
        warning85Sent: false,
        breached: false,
        breachReason: null,
        reopenCount: 0,
        comments: [
          {
            id: 'cmt-4',
            authorUserId: 'usr-tech-1',
            authorName: 'Ananya Rao',
            authorRole: ROLES.TECHNICAL_ENGINEER,
            body: 'Checking DPD keepalive interval and MTU fragmentation on the branch firewall.',
            isInternal: false,
            createdAt: minutesAgo(82)
          }
        ],
        timeline: [
          { id: 'tl-5', event: 'Converted from SalesIQ chat session #SIQ-7712', actor: 'Karthik Verma', timestamp: minutesAgo(95) },
          { id: 'tl-6', event: 'Auto-assigned to Ananya Rao (Networking 5/5, lowest active load: 5)', actor: 'Assignment Engine', timestamp: minutesAgo(95) }
        ]
      },
      {
        id: 'tkt-1043',
        deskTicketId: 'DSK-904812',
        ticketNumber: 'TC-1043',
        organizationId: 'org-2',
        requesterUserId: 'usr-cust-1',
        departmentId: 'dept-2',
        policyId: 'sla-pol-high',
        subject: 'Webhook delivery timeout on invoice settlement callback API',
        description: 'Callbacks from Zoho Books / billing webhook return 504 after 10 seconds during batch settlement.',
        category: 'Application',
        subcategory: 'REST API',
        priority: 'High',
        status: 'Open',
        channel: 'Email',
        assignedUserId: 'usr-tech-2',
        createdAt: minutesAgo(420),
        updatedAt: minutesAgo(10),
        responseDueAt: minutesAgo(390),
        resolutionDueAt: minutesAgo(15),
        firstRespondedAt: minutesAgo(400),
        resolvedAt: null,
        pausedAt: null,
        pausedTotalMins: 0,
        warning70Sent: true,
        warning85Sent: true,
        breached: true,
        breachReason: 'Upstream gateway timeout required database query plan capture from customer DBA.',
        reopenCount: 0,
        comments: [],
        timeline: [
          { id: 'tl-7', event: 'Created via support@techcare360.in (Zoho Mail)', actor: 'Arjun Patel', timestamp: minutesAgo(420) },
          { id: 'tl-8', event: 'SLA breached — Resolution deadline passed', actor: 'SLA Monitor', timestamp: minutesAgo(15) }
        ]
      },
      {
        id: 'tkt-1044',
        deskTicketId: 'DSK-904813',
        ticketNumber: 'TC-1044',
        organizationId: 'org-4',
        requesterUserId: 'usr-cust-3',
        departmentId: 'dept-2',
        policyId: 'sla-pol-med',
        subject: 'Unable to export monthly warehouse SLA summary CSV',
        description: 'Export button spins when date range exceeds 30 days on Kinetic Retail dashboard.',
        category: 'Application',
        subcategory: 'Reports',
        priority: 'Medium',
        status: 'Waiting on Customer',
        channel: 'Web Portal',
        assignedUserId: 'usr-agent-1',
        createdAt: hoursAgo(12),
        updatedAt: hoursAgo(2),
        responseDueAt: hoursAgo(8),
        resolutionDueAt: minutesFromNow(840),
        firstRespondedAt: hoursAgo(11),
        resolvedAt: null,
        pausedAt: hoursAgo(2),
        pausedTotalMins: 120,
        warning70Sent: false,
        warning85Sent: false,
        breached: false,
        breachReason: null,
        reopenCount: 0,
        comments: [
          {
            id: 'cmt-5',
            authorUserId: 'usr-agent-1',
            authorName: 'Karthik Verma',
            authorRole: ROLES.SUPPORT_AGENT,
            body: 'Could you share the exact date filter range and browser console HAR if possible?',
            isInternal: false,
            createdAt: hoursAgo(2)
          }
        ],
        timeline: [
          { id: 'tl-9', event: 'SLA timer paused while status is Waiting on Customer', actor: 'Karthik Verma', timestamp: hoursAgo(2) }
        ]
      },
      {
        id: 'tkt-1045',
        deskTicketId: 'DSK-904814',
        ticketNumber: 'TC-1045',
        organizationId: 'org-3',
        requesterUserId: 'usr-cust-2',
        departmentId: 'dept-3',
        policyId: 'sla-pol-crit',
        subject: 'SSO SAML login loop on NovaMed clinician web app',
        description: 'Clinicians see invalid_assertion after SAML redirect since morning deployment.',
        category: 'Security',
        subcategory: 'SSO',
        priority: 'Critical',
        status: 'In Progress',
        channel: 'Zoho Forms',
        assignedUserId: 'usr-tech-3',
        createdAt: minutesAgo(55),
        updatedAt: minutesAgo(12),
        responseDueAt: minutesAgo(40),
        resolutionDueAt: minutesFromNow(185),
        firstRespondedAt: minutesAgo(48),
        resolvedAt: null,
        pausedAt: null,
        pausedTotalMins: 0,
        warning70Sent: false,
        warning85Sent: false,
        breached: false,
        breachReason: null,
        reopenCount: 0,
        comments: [],
        timeline: [
          { id: 'tl-10', event: 'Submitted via Zoho Forms Emergency Intake', actor: 'Priya Sharma', timestamp: minutesAgo(55) }
        ]
      },
      {
        id: 'tkt-1046',
        deskTicketId: 'DSK-904815',
        ticketNumber: 'TC-1046',
        organizationId: 'org-4',
        requesterUserId: 'usr-cust-3',
        departmentId: 'dept-1',
        policyId: 'sla-pol-low',
        subject: 'Add secondary IP allowlist for Kinetic warehouse scanner',
        description: 'Please whitelist 103.21.44.18/32 for our Pune fulfillment center.',
        category: 'Networking',
        subcategory: 'Firewall',
        priority: 'Low',
        status: 'Resolved',
        channel: 'Web Portal',
        assignedUserId: 'usr-tech-1',
        createdAt: hoursAgo(26),
        updatedAt: hoursAgo(4),
        responseDueAt: hoursAgo(18),
        resolutionDueAt: minutesFromNow(1200),
        firstRespondedAt: hoursAgo(25),
        resolvedAt: hoursAgo(4),
        pausedAt: null,
        pausedTotalMins: 0,
        warning70Sent: false,
        warning85Sent: false,
        breached: false,
        breachReason: null,
        reopenCount: 0,
        comments: [
          {
            id: 'cmt-6',
            authorUserId: 'usr-tech-1',
            authorName: 'Ananya Rao',
            authorRole: ROLES.TECHNICAL_ENGINEER,
            body: 'IP 103.21.44.18/32 added to Pune edge ACL and verified connectivity.',
            isInternal: false,
            createdAt: hoursAgo(4)
          }
        ],
        timeline: [
          { id: 'tl-11', event: 'Ticket resolved in first technical interaction (FCR)', actor: 'Ananya Rao', timestamp: hoursAgo(4) }
        ]
      }
    ],
    assignments: [
      {
        id: 'asgn-1',
        deskTicketId: 'DSK-904810',
        ticketNumber: 'TC-1041',
        technicianId: 'tech-3',
        technicianName: 'Divya Menon',
        assignedByUserId: null,
        mode: 'AUTO',
        score: 94,
        overrideReason: null,
        createdAt: minutesAgo(162)
      },
      {
        id: 'asgn-2',
        deskTicketId: 'DSK-904811',
        ticketNumber: 'TC-1042',
        technicianId: 'tech-1',
        technicianName: 'Ananya Rao',
        assignedByUserId: null,
        mode: 'AUTO',
        score: 97,
        overrideReason: null,
        createdAt: minutesAgo(95)
      }
    ],
    escalations: [
      {
        id: 'esc-1',
        deskTicketId: 'DSK-904810',
        ticketNumber: 'TC-1041',
        organizationId: 'org-2',
        level: 2,
        triggerSource: 'SLA_WARNING_85',
        reason: 'Critical enterprise SSO outage affecting 40+ Acme tellers reached 85% SLA threshold.',
        status: 'Approved',
        requestedByUserId: null,
        approvedByUserId: 'usr-mgr-1',
        createdAt: minutesAgo(14)
      },
      {
        id: 'esc-2',
        deskTicketId: 'DSK-904812',
        ticketNumber: 'TC-1043',
        organizationId: 'org-2',
        level: 2,
        triggerSource: 'CUSTOMER_REQUEST',
        reason: 'Acme FinServe finance team requests urgent bridge call for settlement webhook latency.',
        status: 'Pending',
        requestedByUserId: 'usr-cust-1',
        approvedByUserId: null,
        createdAt: minutesAgo(28)
      }
    ],
    incidents: [
      {
        id: 'inc-1',
        incidentCode: 'INC-2026-009',
        title: 'Multi-tenant SAML SSO Token Clock Drift on ap-south-1b',
        description: 'Multiple enterprise customers experiencing intermittent SAML login loops due to NTP sync drift on auth edge node.',
        severity: 'SEV1',
        isMajor: true,
        status: 'Investigating',
        affectedService: 'Identity & SSO Gateway',
        organizationId: null,
        ownerUserId: 'usr-tech-3',
        problemId: 'prb-1',
        linkedTicketIds: ['DSK-904810', 'DSK-904815'],
        warRoomUpdates: [
          { id: 'wr-1', author: 'Divya Menon', message: 'Isolated drift to ap-south-1b; draining traffic to ap-south-1a.', timestamp: minutesAgo(22) },
          { id: 'wr-2', author: 'Meera Nair', message: 'Customer announcement banner posted for Acme & NovaMed.', timestamp: minutesAgo(15) }
        ],
        createdAt: minutesAgo(50)
      },
      {
        id: 'inc-2',
        incidentCode: 'INC-2026-010',
        title: 'Webhook Worker Timeout Under Batch Settlement Load',
        description: 'Database lock contention during 10k-row invoice settlement batches causes 504 gateway timeouts.',
        severity: 'SEV2',
        isMajor: false,
        status: 'Identified',
        affectedService: 'Billing Webhook Dispatcher',
        organizationId: 'org-2',
        ownerUserId: 'usr-tech-2',
        problemId: 'prb-2',
        linkedTicketIds: ['DSK-904812'],
        warRoomUpdates: [],
        createdAt: hoursAgo(5)
      }
    ],
    problems: [
      {
        id: 'prb-1',
        problemCode: 'PRB-2026-003',
        title: 'NTP Daemon Drift on Auth Edge Nodes Post-Kernel Patch',
        category: 'Security',
        status: 'RCA In Progress',
        rootCause: 'Chrony service failed to restart automatically after unattended security kernel update.',
        workaround: 'Drain affected edge node and increase SAML clock skew tolerance temporarily to 120s.',
        permanentSolution: 'Add systemd post-patch chrony verification hook and Prometheus drift alert > 5s.',
        ownerUserId: 'usr-tech-3',
        projectsTaskId: 'ZPROJ-TSK-412',
        rca: {
          findings: 'Edge node ap-south-1b drifted +320s after kernel reboot without chrony auto-start.',
          fiveWhys: [
            'SAML assertions rejected as expired/future-dated.',
            'Auth gateway clock was +320s ahead of IdP.',
            'Chrony NTP daemon was inactive post-reboot.',
            'Unattended upgrade script lacked systemd enable check.',
            'Missing post-boot time-sync health gate in load balancer.'
          ],
          correctiveAction: 'Restarted chronyd across all auth nodes and verified < 50ms skew.',
          preventiveAction: 'Automated Ansible/health-check gate before node joins LB pool.'
        },
        createdAt: minutesAgo(45)
      },
      {
        id: 'prb-2',
        problemCode: 'PRB-2026-004',
        title: 'Unindexed Batch Webhook Query Contention',
        category: 'Application',
        status: 'Known Error',
        rootCause: 'Missing composite index on settlement_batch(organization_id, status) during webhook fanout.',
        workaround: 'Limit batch webhook chunk size to 250 records per dispatch cycle.',
        permanentSolution: 'Deploy composite index and async queue partitioning via Zoho Projects task ZPROJ-TSK-419.',
        ownerUserId: 'usr-tech-2',
        projectsTaskId: 'ZPROJ-TSK-419',
        rca: null,
        createdAt: hoursAgo(4)
      }
    ],
    knownErrors: [
      {
        id: 'kedb-1',
        errorCode: 'KEDB-001',
        problemId: 'prb-1',
        title: 'SAML Login Loop Due to Auth Node Clock Skew',
        symptoms: '401 invalid_assertion, SAML login loop, redirect back to IdP',
        workaround: 'Drain affected gateway node or set temporary SAML skew tolerance to 120s while syncing NTP.',
        permanentFix: 'Enable chrony post-boot health check in LB target group.',
        status: 'Active'
      },
      {
        id: 'kedb-2',
        errorCode: 'KEDB-002',
        problemId: 'prb-2',
        title: '504 Gateway Timeout on Large Settlement Webhook Batches',
        symptoms: '504 timeout, invoice webhook callback, batch settlement > 500 items',
        workaround: 'Throttle batch export size to 250 records per webhook trigger.',
        permanentFix: 'Scheduled composite index migration in Release 2.4.',
        status: 'Active'
      },
      {
        id: 'kedb-3',
        errorCode: 'KEDB-003',
        problemId: null,
        title: 'IKEv2 VPN 15-Minute Idle Disconnect',
        symptoms: 'VPN disconnects every 15 minutes, IKEv2 tunnel drop, DPD timeout',
        workaround: 'Set Dead Peer Detection (DPD) keepalive to 30s and clamp TCP MSS to 1360.',
        permanentFix: 'Apply gateway firmware profile v4.2.8.',
        status: 'Resolved'
      }
    ],
    defects: [
      {
        id: 'def-1',
        problemId: 'prb-2',
        deskTicketId: 'DSK-904812',
        title: 'CSV / Webhook worker times out above 30-day / 500-row batch',
        reproSteps: '1. Trigger settlement batch > 500 rows.\n2. Observe API worker CPU spike.\n3. Gateway returns 504 at 10s.',
        environmentSnapshot: 'Node 18 / Catalyst ap-south / PostgreSQL-compatible store',
        projectsTaskId: 'ZPROJ-TSK-419',
        verificationStatus: 'In Dev',
        createdAt: hoursAgo(3)
      }
    ],
    knowledgeArticles: [
      {
        id: 'kb-1',
        articleCode: 'KB-101',
        title: 'Resolving IKEv2 VPN 15-Minute Tunnel Drops & MTU Issues',
        category: 'Networking',
        tags: 'vpn,ikev2,disconnect,15 minutes,mtu,dpd',
        summary: 'Step-by-step DPD keepalive and MSS clamping checklist for remote branch firewalls.',
        contentMarkdown: '### Symptoms\nVPN tunnel drops every 15 minutes during idle or large file transfer.\n\n### Resolution Steps\n1. Enable DPD keepalive every 30 seconds.\n2. Set WAN interface TCP MSS clamping to 1360 bytes.\n3. Verify UDP 500 and 4500 are exempt from SIP ALG.',
        visibility: 'Public',
        approvalStatus: 'Published',
        version: 3,
        helpfulYes: 42,
        helpfulNo: 2,
        authorUserId: 'usr-tech-1',
        updatedAt: hoursAgo(48)
      },
      {
        id: 'kb-2',
        articleCode: 'KB-104',
        title: 'Troubleshooting SSO SAML Redirect Loops & Clock Skew Errors',
        category: 'Security',
        tags: 'sso,saml,login loop,401,assertion,idp',
        summary: 'Verify IdP certificate expiry, ACS URL match, and NTP clock synchronization.',
        contentMarkdown: '### Quick Checks\n1. Compare IdP assertion `NotBefore` / `NotOnOrAfter` UTC timestamps.\n2. Confirm ACS URL matches `https://tech360.../sso/acs`.\n3. Clear stale browser session cookies and retry.',
        visibility: 'Public',
        approvalStatus: 'Published',
        version: 2,
        helpfulYes: 31,
        helpfulNo: 1,
        authorUserId: 'usr-tech-3',
        updatedAt: hoursAgo(12)
      },
      {
        id: 'kb-3',
        articleCode: 'KB-109',
        title: 'Preventing Webhook 504 Timeouts During Batch Invoice Sync',
        category: 'Application',
        tags: 'webhook,timeout,504,api,invoice,batch,csv,export',
        summary: 'Recommended pagination, chunking, and async acknowledgement patterns.',
        contentMarkdown: '### Best Practice\nAcknowledge incoming webhooks with HTTP 202 within 2 seconds and process batches <= 250 items asynchronously.',
        visibility: 'Public',
        approvalStatus: 'Published',
        version: 1,
        helpfulYes: 19,
        helpfulNo: 0,
        authorUserId: 'usr-tech-2',
        updatedAt: hoursAgo(72)
      }
    ],
    remoteSessions: [
      {
        id: 'rem-1',
        assistSessionId: 'AST-55190',
        deskTicketId: 'DSK-904811',
        ticketNumber: 'TC-1042',
        organizationId: 'org-3',
        technicianUserId: 'usr-tech-1',
        customerUserId: 'usr-cust-2',
        status: 'Awaiting Consent',
        customerConsented: false,
        consentedAt: null,
        joinUrl: 'https://assist.zoho.in/join/AST-55190',
        resolutionNotes: '',
        createdAt: minutesAgo(18)
      }
    ],
    feedback: [
      {
        id: 'fb-1',
        deskTicketId: 'DSK-904815-prev',
        ticketNumber: 'TC-1039',
        organizationId: 'org-2',
        technicianUserId: 'usr-tech-2',
        rating: 2,
        comments: 'Issue was eventually fixed, but initial webhook troubleshooting took two handoffs.',
        followupCreated: true,
        createdAt: hoursAgo(18)
      },
      {
        id: 'fb-2',
        deskTicketId: 'DSK-904808',
        ticketNumber: 'TC-1038',
        organizationId: 'org-4',
        technicianUserId: 'usr-tech-1',
        rating: 5,
        comments: 'Super quick firewall allowlist update on the first call!',
        followupCreated: false,
        createdAt: hoursAgo(22)
      }
    ],
    customerEnvironments: [
      {
        id: 'env-1',
        organizationId: 'org-2',
        envName: 'Acme Production Core',
        osVersion: 'RHEL 9.3 / Windows 11 Enterprise',
        browserVersion: 'Chrome 131 / Edge 131',
        appVersion: 'FinServe v6.4.2',
        networkDetails: 'Dual MPLS + IPsec VPN to ap-south-1',
        serverConfig: '8 vCPU / 32 GB RAM / HAProxy 2.8',
        lastMaintenanceAt: hoursAgo(96)
      },
      {
        id: 'env-2',
        organizationId: 'org-3',
        envName: 'NovaMed Radiology Cloud',
        osVersion: 'Ubuntu 22.04 LTS / macOS 15',
        browserVersion: 'Chrome 131',
        appVersion: 'NovaPACS v3.9.0',
        networkDetails: 'IKEv2 Branch VPN, MTU 1420',
        serverConfig: '16 vCPU / 64 GB RAM',
        lastMaintenanceAt: hoursAgo(140)
      }
    ],
    assets: [
      {
        id: 'ast-1',
        assetTag: 'CI-ACME-FW01',
        organizationId: 'org-2',
        deviceType: 'Firewall',
        modelName: 'FortiGate 200F Cluster',
        serialNumber: 'FG200FTK2400192',
        osVersion: 'FortiOS 7.4',
        ownerName: 'Arjun Patel',
        warrantyExpiry: '2028-03-15',
        lifecycleStage: 'In Production',
        dependentServices: ['Identity & SSO Gateway', 'Acme Branch Portal'],
        status: 'Operational'
      },
      {
        id: 'ast-2',
        assetTag: 'CI-NOVA-VPN01',
        organizationId: 'org-3',
        deviceType: 'Router',
        modelName: 'Cisco Meraki MX85',
        serialNumber: 'Q2QN-8821-LM90',
        osVersion: 'MX 18.2',
        ownerName: 'Priya Sharma',
        warrantyExpiry: '2027-09-30',
        lifecycleStage: 'In Production',
        dependentServices: ['NovaMed Radiology Cloud'],
        status: 'Degraded'
      },
      {
        id: 'ast-3',
        assetTag: 'CI-AUTH-SRV02',
        organizationId: 'org-1',
        deviceType: 'Server',
        modelName: 'AWS ap-south-1b Auth Edge Node',
        serialNumber: 'EC2-I-0928174A',
        osVersion: 'RHEL 9.3',
        ownerName: 'Divya Menon',
        warrantyExpiry: '2029-01-01',
        lifecycleStage: 'In Production',
        dependentServices: ['Identity & SSO Gateway', 'Customer Portal & API Gateway', 'Acme Branch Portal'],
        status: 'Degraded'
      },
      {
        id: 'ast-4',
        assetTag: 'CI-KIN-WMS01',
        organizationId: 'org-4',
        deviceType: 'SaaS App',
        modelName: 'Kinetic WMS Connector',
        serialNumber: 'LIC-KIN-2026-881',
        osVersion: 'SaaS v4.1',
        ownerName: 'Vikram Das',
        warrantyExpiry: '2027-06-30',
        lifecycleStage: 'In Production',
        dependentServices: ['Warehouse Fulfillment Sync'],
        status: 'Operational'
      }
    ],
    serviceCatalogItems: [
      { id: 'cat-1', service: 'Account Management', title: 'Create Employee Account', slaHours: 8, approvalRequired: true, category: 'Identity' },
      { id: 'cat-2', service: 'Access Management', title: 'Request Application Access', slaHours: 4, approvalRequired: true, category: 'Security' },
      { id: 'cat-3', service: 'Hardware', title: 'Request New Laptop / Workstation', slaHours: 48, approvalRequired: true, category: 'Hardware' },
      { id: 'cat-4', service: 'Software', title: 'Request Software License / Install', slaHours: 12, approvalRequired: true, category: 'Software' },
      { id: 'cat-5', service: 'Networking', title: 'Request VPN Access', slaHours: 4, approvalRequired: true, category: 'Networking' },
      { id: 'cat-6', service: 'Email', title: 'Request Zoho Mail Mailbox Setup', slaHours: 6, approvalRequired: false, category: 'Email' },
      { id: 'cat-7', service: 'Security', title: 'Request MFA Reset', slaHours: 1, approvalRequired: true, category: 'Security' },
      { id: 'cat-8', service: 'Server', title: 'Request Production Server Access', slaHours: 8, approvalRequired: true, category: 'Infrastructure' }
    ],
    serviceRequests: [
      {
        id: 'sr-1',
        requestNumber: 'SR-2026-014',
        catalogItemId: 'cat-5',
        title: 'Request VPN Access for Pune Branch Auditor',
        service: 'Networking',
        requesterUserId: 'usr-cust-1',
        organizationId: 'org-2',
        justification: 'Quarterly statutory audit requires read-only VPN access for 14 days.',
        status: 'Approved',
        approvedBy: 'Meera Nair',
        createdAt: hoursAgo(6)
      },
      {
        id: 'sr-2',
        requestNumber: 'SR-2026-015',
        catalogItemId: 'cat-7',
        title: 'Request MFA Reset after device replacement',
        service: 'Security',
        requesterUserId: 'usr-cust-2',
        organizationId: 'org-3',
        justification: 'Replaced corporate mobile phone; need MFA TOTP re-enrollment.',
        status: 'Pending Approval',
        approvedBy: null,
        createdAt: minutesAgo(35)
      }
    ],
    infraMetrics: [
      { id: 'mon-1', host: 'auth-edge-ap-south-1b', service: 'Identity & SSO Gateway', cpuPercent: 78, ramPercent: 84, diskPercent: 61, latencyMs: 142, packetLossPercent: 1.4, sslDaysRemaining: 48, maintenanceMode: false, status: 'Degraded' },
      { id: 'mon-2', host: 'billing-worker-01', service: 'Billing Webhook Dispatcher', cpuPercent: 92, ramPercent: 88, diskPercent: 72, latencyMs: 680, packetLossPercent: 0.2, sslDaysRemaining: 112, maintenanceMode: false, status: 'Critical' },
      { id: 'mon-3', host: 'portal-api-gw-01', service: 'Customer Portal & API Gateway', cpuPercent: 34, ramPercent: 52, diskPercent: 45, latencyMs: 28, packetLossPercent: 0.0, sslDaysRemaining: 195, maintenanceMode: false, status: 'Healthy' },
      { id: 'mon-4', host: 'catalyst-sync-bridge', service: 'Zoho Desk & CRM Sync Bridge', cpuPercent: 22, ramPercent: 41, diskPercent: 38, latencyMs: 44, packetLossPercent: 0.0, sslDaysRemaining: 164, maintenanceMode: false, status: 'Healthy' }
    ],
    correlatedAlerts: [
      {
        id: 'alt-1',
        groupCode: 'CORR-901',
        host: 'auth-edge-ap-south-1b',
        title: 'NTP Drift + SAML 401 Burst (14 raw alerts suppressed into 1 group)',
        suppressedCount: 14,
        severity: 'Critical',
        status: 'Acknowledged',
        rootCauseCandidate: 'chronyd inactive after kernel update on ap-south-1b',
        linkedIncidentId: 'inc-1',
        createdAt: minutesAgo(48)
      },
      {
        id: 'alt-2',
        groupCode: 'CORR-902',
        host: 'billing-worker-01',
        title: 'High CPU (92%) + Webhook 504 Timeout Spike (9 raw alerts grouped)',
        suppressedCount: 9,
        severity: 'High',
        status: 'Open',
        rootCauseCandidate: 'Unindexed settlement_batch query lock contention',
        linkedIncidentId: null,
        createdAt: minutesAgo(22)
      }
    ],
    securityEvents: [
      { id: 'sec-1', eventType: 'FAILED_LOGIN_BURST', actorEmail: 'unknown@203.0.113.45', detail: '6 failed login attempts blocked by lockout policy', severity: 'Medium', status: 'Mitigated', createdAt: hoursAgo(3) },
      { id: 'sec-2', eventType: 'MFA_POLICY_CHECK', actorEmail: 'hari.admin@techcare360.in', detail: 'Privileged admin MFA verification enforced', severity: 'Info', status: 'Compliant', createdAt: hoursAgo(1) }
    ],
    complianceControls: [
      { id: 'cmp-1', controlCode: 'ACCESS-01', title: 'Strict Multi-Tenant Organization Isolation', category: 'Access Governance', status: 'Verified', evidenceRef: 'middleware/auth.js assertOrgAccess' },
      { id: 'cmp-2', controlCode: 'CHANGE-02', title: 'CAB Approval & Rollback Plan Before Production Change', category: 'Change Management', status: 'Verified', evidenceRef: 'CHG-2026-004' },
      { id: 'cmp-3', controlCode: 'BACKUP-03', title: 'RPO 15m / RTO 60m DR Drill Schedule', category: 'Business Continuity', status: 'Scheduled', evidenceRef: 'DRP-2026-Q4' }
    ],
    bcdrPlans: [
      { id: 'dr-1', planCode: 'DRP-CORE-01', serviceName: 'Identity & Customer Portal', rpoMins: 15, rtoMins: 60, lastBackupStatus: 'Healthy', nextDrillDate: '2026-12-15', owner: 'Divya Menon' },
      { id: 'dr-2', planCode: 'DRP-DATA-02', serviceName: 'Catalyst Data Store & Audit Archive', rpoMins: 5, rtoMins: 30, lastBackupStatus: 'Healthy', nextDrillDate: '2026-12-20', owner: 'Rohan Kulkarni' }
    ],
    devopsReleases: [
      { id: 'rel-1', version: 'v2.5.0', service: 'Identity & SSO Gateway', deployedAt: hoursAgo(8), status: 'Degraded', linkedDefectCount: 2, releaseNotes: 'Added regional SAML assertion caching; chrony check gap identified.', rollbackAvailable: true },
      { id: 'rel-2', version: 'v2.4.8', service: 'Customer Portal & API', deployedAt: hoursAgo(72), status: 'Stable', linkedDefectCount: 0, releaseNotes: 'Improved KB deflection and mobile ticket drawer responsiveness.', rollbackAvailable: true }
    ],
    vendors: [
      { id: 'vnd-1', name: 'Zoho Cloud & Desk Infrastructure', serviceProvided: 'Ticketing, CRM, Catalyst & Remote Assist', slaTargetPercent: 99.9, currentUptimePercent: 99.96, contractExpiry: '2027-12-31', status: 'Healthy' },
      { id: 'vnd-2', name: 'Apex Fiber ISP (Mumbai PoP)', serviceProvided: 'Enterprise MPLS & VPN Peering', slaTargetPercent: 99.5, currentUptimePercent: 99.2, contractExpiry: '2027-04-30', status: 'Under Review' }
    ],
    automationRules: [
      { id: 'wf-1', name: 'Auto-Escalate Critical SLA at 85%', triggerEvent: 'SLA_THRESHOLD_85', conditionSummary: 'Priority == Critical OR Org.Tier == Enterprise', actionSummary: 'Alert Manager + Cliq War Room + Escalate Level 2', isActive: true, executionCount: 14 },
      { id: 'wf-2', name: 'Low CSAT (<= 2 Stars) Manager Follow-Up', triggerEvent: 'CSAT_SUBMITTED', conditionSummary: 'Rating <= 2', actionSummary: 'Create Manager Follow-Up Task + Send Email Alert', isActive: true, executionCount: 3 },
      { id: 'wf-3', name: 'Cluster Detection -> Major Incident Suggestion', triggerEvent: 'RECURRING_TICKET_CLUSTER', conditionSummary: 'Same Category/Subcategory across >= 2 Orgs', actionSummary: 'Flag Engineering Workbench Recommendation', isActive: true, executionCount: 5 }
    ],
    demoRequests: [],
    tenantSettings: {
      'org-2': { plan: 'Enterprise', seatsUsed: 42, seatsLimit: 100, monthlyUsagePercent: 64, billingStatus: 'Paid', customCategories: ['Networking', 'Security', 'Settlement API'] },
      'org-3': { plan: 'Professional', seatsUsed: 19, seatsLimit: 50, monthlyUsagePercent: 48, billingStatus: 'Paid', customCategories: ['Networking', 'Radiology Cloud', 'Security'] },
      'org-4': { plan: 'Starter', seatsUsed: 8, seatsLimit: 15, monthlyUsagePercent: 32, billingStatus: 'Active', customCategories: ['Application', 'Networking'] }
    },
    changeRequests: [
      {
        id: 'chg-1',
        changeCode: 'CHG-2026-004',
        title: 'Deploy Chrony NTP Post-Boot Health Gate across Auth Edge Pool',
        changeType: 'Emergency',
        requesterId: 'usr-tech-3',
        approvalStatus: 'Pending',
        scheduledWindow: '2026-11-29 18:00 UTC',
        rollbackPlan: 'Revert LB health check target to /healthz-basic within 60 seconds.',
        createdAt: minutesAgo(20)
      }
    ],
    serviceHealth: [
      { id: 'svc-1', serviceName: 'Customer Portal & API Gateway', status: 'Operational', activeIncidentId: null, lastCheckedAt: minutesAgo(2) },
      { id: 'svc-2', serviceName: 'Identity & SSO Gateway', status: 'Degraded', activeIncidentId: 'inc-1', lastCheckedAt: minutesAgo(2) },
      { id: 'svc-3', serviceName: 'Billing Webhook Dispatcher', status: 'Partial Outage', activeIncidentId: 'inc-2', lastCheckedAt: minutesAgo(4) },
      { id: 'svc-4', serviceName: 'Zoho Desk & CRM Sync Bridge', status: 'Operational', activeIncidentId: null, lastCheckedAt: minutesAgo(1) }
    ],
    integrationLogs: [
      {
        id: 'int-1',
        serviceName: 'ZOHO_DESK',
        operation: 'CREATE_TICKET',
        correlationId: 'DSK-904810',
        httpStatus: 200,
        status: 'SUCCESS',
        retryCount: 0,
        nextRetryAt: null,
        errorMessage: null,
        createdAt: minutesAgo(162)
      },
      {
        id: 'int-2',
        serviceName: 'ZOHO_CRM',
        operation: 'SYNC_CONTACT_ACTIVITY',
        correlationId: 'DSK-904811',
        httpStatus: 503,
        status: 'PENDING_RETRY',
        retryCount: 1,
        nextRetryAt: minutesFromNow(4),
        errorMessage: 'Transient 503 Service Unavailable from zohoapis.in CRM endpoint',
        createdAt: minutesAgo(15)
      },
      {
        id: 'int-3',
        serviceName: 'ZOHO_ANALYTICS',
        operation: 'PUSH_SLA_SNAPSHOT',
        correlationId: 'JOB-ANALYTICS-09',
        httpStatus: 200,
        status: 'SUCCESS',
        retryCount: 0,
        nextRetryAt: null,
        errorMessage: null,
        createdAt: minutesAgo(30)
      }
    ],
    notifications: [
      {
        id: 'ntf-1',
        userId: 'usr-mgr-1',
        channel: 'IN_APP',
        eventType: 'SLA_WARNING_85',
        title: 'SLA 85% Alert: TC-1041',
        message: 'Critical ticket TC-1041 (Acme FinServe) has consumed 85% of resolution SLA.',
        referenceId: 'tkt-1041',
        isRead: false,
        createdAt: minutesAgo(14)
      },
      {
        id: 'ntf-2',
        userId: 'usr-mgr-1',
        channel: 'IN_APP',
        eventType: 'ESCALATION_REQUESTED',
        title: 'Customer Escalation Pending: TC-1043',
        message: 'Arjun Patel requested Level 2 escalation on TC-1043.',
        referenceId: 'esc-2',
        isRead: false,
        createdAt: minutesAgo(28)
      },
      {
        id: 'ntf-3',
        userId: 'usr-admin-1',
        channel: 'IN_APP',
        eventType: 'INTEGRATION_RETRY_QUEUED',
        title: 'Zoho CRM Sync Queued for Retry',
        message: 'SYNC_CONTACT_ACTIVITY for DSK-904811 returned 503 and is queued for automatic retry.',
        referenceId: 'int-2',
        isRead: false,
        createdAt: minutesAgo(15)
      }
    ],
    auditLogs: [
      {
        id: 'aud-1',
        actorId: 'usr-mgr-1',
        actorName: 'Meera Nair',
        actorRole: ROLES.SUPPORT_MANAGER,
        action: 'ESCALATION_APPROVED',
        entityType: 'ESCALATION',
        entityId: 'esc-1',
        details: 'Approved Level 2 escalation for TC-1041 during SAML outage.',
        createdAt: minutesAgo(13)
      },
      {
        id: 'aud-2',
        actorId: 'usr-tech-3',
        actorName: 'Divya Menon',
        actorRole: ROLES.SUPPORT_ENGINEER_L2,
        action: 'MAJOR_INCIDENT_DECLARED',
        entityType: 'INCIDENT',
        entityId: 'INC-2026-009',
        details: 'Declared SEV1 Major Incident linking TC-1041 and TC-1045.',
        createdAt: minutesAgo(48)
      }
    ],
    supportPlaybooks: [
      {
        id: 'pb-http',
        code: 'PB-HTTP-5XX',
        category: 'HTTP',
        title: 'HTTP 401 / 403 / 502 / 503 Gateway Triage',
        symptoms: ['502 Bad Gateway', '503 Service Unavailable', '401 INVALID_TOKEN', 'Webhook timeout'],
        steps: [
          'Capture full request/response headers, status code, and X-Correlation-Id.',
          'Check upstream health endpoint and TLS certificate chain expiration.',
          'Verify proxy header forwarding (avoid Authorization Bearer proxy collision if using custom session token).',
          'Confirm upstream worker pool saturation and retry queue backlog.'
        ],
        escalationCriteria: 'Escalate to L2 + declare Incident if >= 2 organizations hit 5xx within 15 minutes.'
      },
      {
        id: 'pb-net',
        code: 'PB-NET-DNS-VPN',
        category: 'NETWORK_DNS_VPN',
        title: 'DNS, DHCP, TCP/IP & IKEv2 VPN Diagnostics',
        symptoms: ['DNS resolution failure', 'DHCP lease exhaustion', 'VPN Phase 2 SA drop', 'Packet loss'],
        steps: [
          'Run nslookup/dig against corporate internal resolver vs public DNS.',
          'Verify DHCP scope utilization and lease duration on edge subnet.',
          'Check MTU clamping (1380-1400 bytes) and TCP handshake RTT across IPSec tunnel.',
          'Verify UDP 500/4500 NAT-T firewall rules and gateway firmware logs.'
        ],
        escalationCriteria: 'Escalate to Network L2 Engineer if tunnel rekey drops every <= 15 minutes.'
      },
      {
        id: 'pb-ad',
        code: 'PB-WIN-AD',
        category: 'WINDOWS_AD',
        title: 'Windows & Active Directory Authentication Triage',
        symptoms: ['Account lockout loop', 'Kerberos clock skew', 'GPO not applying', 'LDAP bind failure'],
        steps: [
          'Check NTP/w32tm drift (< 5 minutes required for Kerberos TGT/SAML assertions).',
          'Inspect Security Event IDs 4625, 4740, and 4771 on Domain Controllers.',
          'Run gpresult /r and test LDAPS port 636 certificate chain validity.',
          'Identify stale cached service credentials or scheduled tasks triggering lockouts.'
        ],
        escalationCriteria: 'Escalate to Identity L2 Engineer for DC replication or SAML IdP drift.'
      },
      {
        id: 'pb-api',
        code: 'PB-API-REST',
        category: 'API_REQUEST',
        title: 'REST API Payload, Schema & Rate-Limit Diagnostics',
        symptoms: ['400 INVALID_PARAMETER_VALUE', '429 Rate Limit Exceeded', 'JSON parse mismatch', 'Idempotency conflict'],
        steps: [
          'Validate required headers (Content-Type, orgId / X-Correlation-Id, Idempotency-Key).',
          'Compare payload field API names and enum values against Zoho module schema.',
          'Check X-RateLimit-Remaining / Retry-After headers and bounded exponential backoff.',
          'Verify data center domain match (.in vs .com vs .eu vs .com.au).'
        ],
        escalationCriteria: 'Escalate to App/API L2 Engineer if deterministic 422/500 persists after payload fix.'
      },
      {
        id: 'pb-oauth',
        code: 'PB-OAUTH-SCOPES',
        category: 'OAUTH_PERMISSIONS',
        title: 'OAuth 2.0 Token Expiry, Refresh & Scope Verification',
        symptoms: ['INVALID_OAUTHTOKEN', 'INVALID_SCOPE', 'Refresh token revoked', 'Cross-DC token mismatch'],
        steps: [
          'Verify OAuth accounts domain matches target Zoho organization DC (e.g. accounts.zoho.in).',
          'Confirm minimum required scopes (e.g. Desk.tickets.ALL, ZohoCRM.modules.READ, ZohoBooks.invoices.CREATE).',
          'Test refresh_token exchange cleanly on server-side only without exposing secrets.',
          'Check user role/profile permissions inside the target Zoho organization.'
        ],
        escalationCriteria: 'Escalate to System Administrator to re-authorize OAuth grant or adjust scopes.'
      }
    ],
    diagnosticRuns: [
      {
        id: 'diag-1',
        ticketId: 'tkt-1041',
        ticketNumber: 'TC-1041',
        category: 'OAUTH_PERMISSIONS',
        title: 'SAML Assertion Clock Skew & OAuth Scope Check',
        targetEndpointOrHost: 'sso-edge-01.techcare360.in',
        checklistSteps: [
          { step: 'Verify NTP clock drift < 300s', passed: false, observation: 'Detected +342s drift on sso-edge-02' },
          { step: 'Validate Zoho DC accounts endpoint', passed: true, observation: 'accounts.zoho.in reachable (42ms)' },
          { step: 'Verify IdP X.509 certificate validity', passed: true, observation: 'Expires in 214 days' }
        ],
        findingsSummary: 'Clock skew (+342s) exceeded 300s SAML NotBefore assertion window.',
        recommendedAction: 'Restart chronyd on sso-edge-02 and link ticket to INC-2026-009.',
        runByUserId: 'usr-tech-3',
        runByName: 'Divya Menon (Security & Auth Engineer)',
        createdAt: minutesAgo(35)
      }
    ],
    serviceInvoices: [
      {
        id: 'inv-1',
        invoiceNumber: 'INV-TC-2026-0101',
        booksInvoiceId: null,
        organizationId: 'org-2',
        organizationName: 'Acme FinServe Pvt Ltd',
        ticketId: 'tkt-1041',
        description: 'Emergency After-Hours SAML War Room & SLA Remediation Retainer',
        lineItems: [
          { name: 'Critical Incident War Room Engineering (4 hrs)', qty: 4, rate: 4500 },
          { name: 'Custom Auth Edge Audit & Remediation', qty: 1, rate: 12000 }
        ],
        currency: 'INR',
        amount: 30000,
        status: 'Finance Approved',
        isCustomerVisible: true,
        approvedByUserId: 'usr-fin-1',
        approvedByName: 'Rohit Bhatia (Finance Executive)',
        dueDate: '2026-12-20',
        createdAt: hoursAgo(6)
      },
      {
        id: 'inv-2',
        invoiceNumber: 'INV-TC-2026-0102',
        booksInvoiceId: null,
        organizationId: 'org-3',
        organizationName: 'NovaMed Health Systems',
        ticketId: 'tkt-1042',
        description: 'IKEv2 VPN Gateway Reconfiguration & Load Failover Validation (Draft)',
        lineItems: [{ name: 'Network L2 Diagnostics & MTU Optimization', qty: 2, rate: 5000 }],
        currency: 'INR',
        amount: 10000,
        status: 'Draft',
        isCustomerVisible: false,
        approvedByUserId: null,
        approvedByName: null,
        dueDate: '2026-12-28',
        createdAt: hoursAgo(2)
      }
    ],
    channelEvents: [
      {
        id: 'chn-1',
        channel: 'ZOHO_SALESIQ',
        externalRef: 'SIQ-CHAT-9012',
        organizationId: 'org-2',
        contactEmail: 'arjun.patel@acmefinserve.com',
        contactName: 'Arjun Patel',
        summary: 'Visitor reported recurring 401 SAML callback failures in live chat.',
        status: 'Converted to Ticket',
        linkedTicketId: 'tkt-1041',
        linkedTicketNumber: 'TC-1041',
        createdAt: minutesAgo(95)
      },
      {
        id: 'chn-2',
        channel: 'ZOHO_FORMS',
        externalRef: 'FRM-REQ-4421',
        organizationId: 'org-4',
        contactEmail: 'vikram.das@kineticretail.in',
        contactName: 'Vikram Das',
        summary: 'Requesting monthly SLA performance compliance report PDF for retail stores.',
        status: 'Received',
        linkedTicketId: null,
        linkedTicketNumber: null,
        createdAt: minutesAgo(18)
      }
    ],
    syncCheckpoints: [
      { id: 'chk-desk', serviceName: 'ZOHO_DESK', entityType: 'tickets', lastSyncedAt: minutesAgo(5), recordsSynced: 6, cursor: 'page-1', status: 'OK' },
      { id: 'chk-crm', serviceName: 'ZOHO_CRM', entityType: 'accounts', lastSyncedAt: minutesAgo(15), recordsSynced: 4, cursor: 'page-1', status: 'PENDING' },
      { id: 'chk-books', serviceName: 'ZOHO_BOOKS', entityType: 'invoices', lastSyncedAt: minutesAgo(30), recordsSynced: 2, cursor: 'page-1', status: 'OK' }
    ],
    workflowExecutionLogs: [
      {
        id: 'wfx-1',
        ruleId: 'wf-1',
        ruleName: 'Auto-Escalate Critical SLA at 85%',
        triggerEvent: 'SLA_THRESHOLD_85',
        entityRef: 'TC-1041',
        outcome: 'Executed',
        executedAt: minutesAgo(14)
      }
    ],
    customerReportJobs: [
      {
        id: 'rep-1',
        organizationId: 'org-2',
        organizationName: 'Acme FinServe Pvt Ltd',
        reportType: 'Monthly SLA & Health',
        periodLabel: 'Nov 2026',
        status: 'Completed',
        generatedBy: 'Kavya Menon',
        createdAt: hoursAgo(12)
      }
    ],
    subscriptionPlans: [
      {
        id: 'plan-starter',
        planCode: 'STARTER_FREE',
        name: 'Starter',
        description: 'For startups & early IT teams validating multi-tenant ticketing and self-service deflection.',
        monthlyPricePaise: 0,
        annualPricePaise: 0,
        currency: 'INR',
        userLimit: 5,
        agentLimit: 2,
        ticketQuotaMonthly: 100,
        storageQuotaMb: 512,
        apiQuotaDaily: 1000,
        trialDays: 0,
        includedFeatures: ['Customer Portal Ticketing', 'Public Knowledge Base', 'Standard SLA Deadlines', 'Email Intake'],
        isPopular: false,
        isActive: true,
        isVisible: true,
        zohoBillingPlanCode: 'TC360-STARTER-INR',
        updatedAt: hoursAgo(48)
      },
      {
        id: 'plan-professional',
        planCode: 'PROFESSIONAL',
        name: 'Professional',
        description: 'For growing help desks needing business-hours SLAs, skill-based routing & technical diagnostics.',
        monthlyPricePaise: 499900,
        annualPricePaise: 4999000,
        currency: 'INR',
        userLimit: 25,
        agentLimit: 10,
        ticketQuotaMonthly: 1500,
        storageQuotaMb: 5120,
        apiQuotaDaily: 10000,
        trialDays: 14,
        includedFeatures: ['Business-Hours SLA Engine', 'Weighted Skill Routing', 'HTTP & OAuth Diagnostics', 'Consented Remote Assist'],
        isPopular: false,
        isActive: true,
        isVisible: true,
        zohoBillingPlanCode: 'TC360-PRO-INR',
        updatedAt: hoursAgo(48)
      },
      {
        id: 'plan-business',
        planCode: 'BUSINESS',
        name: 'Business',
        description: 'For scaling SaaS support teams requiring incident war rooms, 5-Whys RCA, KEDB & Zoho Desk/CRM sync.',
        monthlyPricePaise: 1299900,
        annualPricePaise: 12999000,
        currency: 'INR',
        userLimit: 100,
        agentLimit: 35,
        ticketQuotaMonthly: 10000,
        storageQuotaMb: 25600,
        apiQuotaDaily: 50000,
        trialDays: 14,
        includedFeatures: ['Major Incident War Room', '5-Whys RCA & KEDB', 'Customer Health & CS Tasks', 'Zoho Desk, CRM & Books Sync'],
        isPopular: true,
        isActive: true,
        isVisible: true,
        zohoBillingPlanCode: 'TC360-BIZ-INR',
        updatedAt: hoursAgo(48)
      },
      {
        id: 'plan-enterprise',
        planCode: 'ENTERPRISE',
        name: 'Enterprise',
        description: 'Full ITSM & infrastructure suite with custom SLA contracts, CMDB, CAB approvals & dedicated governance.',
        monthlyPricePaise: 2999900,
        annualPricePaise: 29999000,
        currency: 'INR',
        userLimit: 500,
        agentLimit: 150,
        ticketQuotaMonthly: 100000,
        storageQuotaMb: 102400,
        apiQuotaDaily: 250000,
        trialDays: 30,
        includedFeatures: ['Unlimited Custom SLA Policies', 'CMDB & Alert Correlation', 'CAB Change Windows & Audit Export', 'Priority Zoho Analytics & SSO'],
        isPopular: false,
        isActive: true,
        isVisible: true,
        zohoBillingPlanCode: 'TC360-ENT-INR',
        updatedAt: hoursAgo(48)
      }
    ],
    subscriptionAddonsCoupons: [
      {
        id: 'cpn-launch20',
        code: 'INDIA20',
        kind: 'COUPON',
        title: 'Launch Partner 20% Off',
        discountPercent: 20,
        flatAmountPaise: 0,
        pricePaise: 0,
        isActive: true,
        zohoBillingCode: 'INDIA20'
      },
      {
        id: 'adn-assist5',
        code: 'ADDON_ASSIST_PACK',
        kind: 'ADDON',
        title: 'Additional Remote Assist Seats (+5 Technicians)',
        discountPercent: 0,
        flatAmountPaise: 0,
        pricePaise: 150000,
        isActive: true,
        zohoBillingCode: 'ADDON-ASSIST-5'
      }
    ],
    gstConfigs: [
      {
        id: 'gst-default',
        taxCode: 'GST_18_SERVICES',
        taxName: 'SAC 998313 — IT Support & SaaS Subscription (18%)',
        ratePercent: 18,
        cgstPercent: 9,
        sgstPercent: 9,
        igstPercent: 18,
        homeState: 'Tamil Nadu',
        supplierGstin: '33AAACT2727Q1ZW',
        isActive: true,
        updatedAt: hoursAgo(72)
      }
    ],
    subscriptionMappings: [
      {
        id: 'sub-org-2',
        organizationId: 'org-2',
        organizationName: 'Acme FinServe Pvt Ltd',
        planCode: 'ENTERPRISE',
        planName: 'Enterprise',
        billingCycle: 'monthly',
        status: 'Active',
        amountPaise: 2999900,
        taxPaise: 539982,
        totalPaise: 3539882,
        currency: 'INR',
        gstin: '27AABCA9021C1Z5',
        billingState: 'Maharashtra',
        billingAddress: 'Bandra Kurla Complex, Mumbai, Maharashtra 400051',
        zohoBillingSubscriptionId: 'ZB-SUB-9021',
        zohoBillingCustomerId: 'ZB-CUST-4821',
        trialEndsAt: null,
        currentPeriodStart: hoursAgo(240),
        currentPeriodEnd: minutesFromNow(60 * 24 * 20),
        gracePeriodEndsAt: null,
        autoRenew: true,
        lastPaymentStatus: 'Paid',
        updatedAt: hoursAgo(24)
      },
      {
        id: 'sub-org-3',
        organizationId: 'org-3',
        organizationName: 'NovaMed Health Systems',
        planCode: 'BUSINESS',
        planName: 'Business',
        billingCycle: 'monthly',
        status: 'Active',
        amountPaise: 1299900,
        taxPaise: 233982,
        totalPaise: 1533882,
        currency: 'INR',
        gstin: '33AABCN4412D1Z2',
        billingState: 'Tamil Nadu',
        billingAddress: 'Tidel Park, Taramani, Chennai, Tamil Nadu 600113',
        zohoBillingSubscriptionId: 'ZB-SUB-9045',
        zohoBillingCustomerId: 'ZB-CUST-5190',
        trialEndsAt: null,
        currentPeriodStart: hoursAgo(180),
        currentPeriodEnd: minutesFromNow(60 * 24 * 22),
        gracePeriodEndsAt: null,
        autoRenew: true,
        lastPaymentStatus: 'Paid',
        updatedAt: hoursAgo(24)
      },
      {
        id: 'sub-org-4',
        organizationId: 'org-4',
        organizationName: 'Kinetic Retail Logistics',
        planCode: 'PROFESSIONAL',
        planName: 'Professional',
        billingCycle: 'monthly',
        status: 'Trialing',
        amountPaise: 499900,
        taxPaise: 89982,
        totalPaise: 589882,
        currency: 'INR',
        gstin: '',
        billingState: 'Karnataka',
        billingAddress: 'Indiranagar 100 Feet Rd, Bengaluru, Karnataka 560038',
        zohoBillingSubscriptionId: 'ZB-SUB-9088',
        zohoBillingCustomerId: 'ZB-CUST-6012',
        trialEndsAt: minutesFromNow(60 * 24 * 10),
        currentPeriodStart: hoursAgo(96),
        currentPeriodEnd: minutesFromNow(60 * 24 * 10),
        gracePeriodEndsAt: null,
        autoRenew: false,
        lastPaymentStatus: 'Trial',
        updatedAt: hoursAgo(24)
      }
    ],
    usageCounters: [
      { id: 'usg-org-2', organizationId: 'org-2', periodKey: '2026-12', ticketsCreated: 3, activeUsers: 12, activeAgents: 4, storageUsedMb: 1240, apiCallsToday: 185 },
      { id: 'usg-org-3', organizationId: 'org-3', periodKey: '2026-12', ticketsCreated: 2, activeUsers: 8, activeAgents: 2, storageUsedMb: 420, apiCallsToday: 64 },
      { id: 'usg-org-4', organizationId: 'org-4', periodKey: '2026-12', ticketsCreated: 1, activeUsers: 3, activeAgents: 1, storageUsedMb: 95, apiCallsToday: 22 }
    ],
    paymentEvents: [
      {
        id: 'pay-1',
        eventRef: 'PAY-ZB-2026-9021',
        organizationId: 'org-2',
        organizationName: 'Acme FinServe Pvt Ltd',
        subscriptionId: 'sub-org-2',
        sourceSystem: 'ZOHO_BILLING',
        billingPeriod: '2026-12',
        subtotalPaise: 2999900,
        taxPaise: 539982,
        totalPaise: 3539882,
        currency: 'INR',
        paymentStatus: 'Paid',
        externalInvoiceId: 'ZB-INV-2026-9021',
        createdAt: hoursAgo(240)
      },
      {
        id: 'pay-2',
        eventRef: 'PAY-ZB-2026-9045',
        organizationId: 'org-3',
        organizationName: 'NovaMed Health Systems',
        subscriptionId: 'sub-org-3',
        sourceSystem: 'ZOHO_BILLING',
        billingPeriod: '2026-12',
        subtotalPaise: 1299900,
        taxPaise: 233982,
        totalPaise: 1533882,
        currency: 'INR',
        paymentStatus: 'Paid',
        externalInvoiceId: 'ZB-INV-2026-9045',
        createdAt: hoursAgo(180)
      }
    ],
    webhookEvents: [],
    revokedTokens: {},
    verificationTokens: {},
    passwordResetTokens: {},
    idempotencyKeys: {}
  };
}

module.exports = {
  createInitialSeed
};
