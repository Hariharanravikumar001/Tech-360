export type RoleKey =
  | 'super_admin'
  | 'support_manager'
  | 'support_agent'
  | 'technical_engineer'
  | 'customer'
  | 'management';

export type NavSection =
  | 'dashboard'
  | 'tickets'
  | 'customers'
  | 'incidents'
  | 'problems'
  | 'sla'
  | 'escalations'
  | 'technicians'
  | 'knowledge'
  | 'remote-support'
  | 'assets'
  | 'changes'
  | 'reports'
  | 'integrations'
  | 'notifications'
  | 'audit-logs'
  | 'settings'
  | 'profile'
  | 'service-catalogue'
  | 'monitoring'
  | 'enterprise-ops';

export interface AuthUser {
  id: string;
  catalystZuid: string;
  fullName: string;
  email: string;
  roleKey: RoleKey;
  organizationId: string;
  departmentId: string | null;
  authProvider?: string;
  status: string;
  lastLoginAt?: string | null;
}

export interface AuthSessionPayload {
  user: AuthUser;
  organization: Organization | null;
  department: { id: string; code: string; name: string } | null;
  technicianProfile: TechnicianWorkload | null;
  permissions: string[];
}

export interface RegisterPrefill {
  email: string;
  fullName: string;
  authProvider?: 'local' | 'google';
  requestedRole?: RoleKey;
  notice?: string;
}

export interface Persona {
  id: string;
  fullName: string;
  email: string;
  roleKey: RoleKey;
  organizationId: string;
  organizationName: string;
}

export interface Organization {
  id: string;
  orgCode: string;
  name: string;
  domain: string;
  tier: 'Standard' | 'VIP' | 'Enterprise';
  status: string;
  timezone: string;
  crmAccountId: string;
  healthScore: number;
  totalTickets?: number;
  openTickets?: number;
}

export interface SlaStatus {
  percentConsumed: number;
  remainingMs: number;
  state: 'HEALTHY' | 'WARNING_70' | 'CRITICAL_85' | 'BREACHED' | 'MET';
  isPaused: boolean;
}

export interface TicketComment {
  id: string;
  authorUserId: string;
  authorName: string;
  authorRole: RoleKey;
  body: string;
  isInternal: boolean;
  createdAt: string;
}

export interface TicketTimelineItem {
  id: string;
  event: string;
  actor: string;
  timestamp: string;
}

export interface Ticket {
  id: string;
  deskTicketId: string;
  ticketNumber: string;
  organizationId: string;
  organizationName: string;
  organizationTier: string;
  requesterUserId: string;
  requesterName: string;
  assignedUserId: string | null;
  assignedUserName: string;
  subject: string;
  description: string;
  category: string;
  subcategory: string;
  priority: 'Critical' | 'High' | 'Medium' | 'Low';
  status: 'Open' | 'In Progress' | 'Waiting on Customer' | 'Escalated' | 'Resolved' | 'Closed';
  channel: string;
  createdAt: string;
  updatedAt: string;
  responseDueAt: string;
  resolutionDueAt: string;
  breached: boolean;
  breachReason: string | null;
  reopenCount: number;
  comments: TicketComment[];
  timeline: TicketTimelineItem[];
  slaStatus: SlaStatus;
}

export interface AdvisoryAiInsights {
  advisoryOnly: boolean;
  notice: string;
  recommendedPriority: string;
  sentiment: string;
  similarTickets: Array<{
    id: string;
    ticketNumber: string;
    subject: string;
    status: string;
    similarityPercent: number;
  }>;
  matchedKnownErrors: Array<{
    id: string;
    errorCode: string;
    title: string;
    workaround: string;
    status: string;
  }>;
  suggestedResponseDraft: string;
  summary: string;
}

export interface Incident {
  id: string;
  incidentCode: string;
  title: string;
  description: string;
  severity: 'SEV1' | 'SEV2' | 'SEV3' | 'SEV4';
  isMajor: boolean;
  status: 'Investigating' | 'Identified' | 'Monitoring' | 'Resolved';
  affectedService: string;
  linkedTicketIds: string[];
  warRoomUpdates: Array<{ id: string; author: string; message: string; timestamp: string }>;
  createdAt: string;
}

export interface ProblemRecord {
  id: string;
  problemCode: string;
  title: string;
  category: string;
  status: string;
  rootCause: string;
  workaround: string;
  permanentSolution: string;
  projectsTaskId: string | null;
  rca: {
    findings: string;
    fiveWhys: string[];
    correctiveAction: string;
    preventiveAction: string;
  } | null;
  createdAt: string;
}

export interface KnownError {
  id: string;
  errorCode: string;
  title: string;
  symptoms: string;
  workaround: string;
  permanentFix: string;
  status: string;
}

export interface TechnicianWorkload {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  departmentName: string;
  availability: 'Online' | 'Busy' | 'Offline' | 'On Leave';
  maxCapacity: number;
  activeTicketCount: number;
  utilizationPercent: number;
  completedCount: number;
  avgResolutionMins: number;
  avgFrtMins: number;
  fcrPercent: number;
  slaCompliancePercent: number;
  reopenPercent: number;
  avgCsat: number;
  skills: Array<{ name: string; proficiency: number }>;
}

export interface EscalationRecord {
  id: string;
  deskTicketId: string;
  ticketNumber: string;
  organizationId: string;
  level: number;
  triggerSource: string;
  reason: string;
  status: 'Pending' | 'Approved' | 'Rejected' | 'Resolved';
  createdAt: string;
}

export interface KnowledgeArticle {
  id: string;
  articleCode: string;
  title: string;
  category: string;
  tags: string;
  summary: string;
  contentMarkdown: string;
  visibility: 'Public' | 'Internal';
  approvalStatus: string;
  version: number;
  helpfulYes: number;
  helpfulNo: number;
  updatedAt: string;
}

export interface RemoteSession {
  id: string;
  assistSessionId: string;
  deskTicketId: string;
  ticketNumber: string;
  status: string;
  customerConsented: boolean;
  consentedAt: string | null;
  joinUrl: string;
  createdAt: string;
}

export interface IntegrationLog {
  id: string;
  serviceName: string;
  operation: string;
  correlationId: string;
  httpStatus: number;
  status: 'SUCCESS' | 'PENDING_RETRY' | 'FAILED' | 'RECOVERED';
  retryCount: number;
  errorMessage: string | null;
  createdAt: string;
}

export interface IntegrationServiceHealth {
  serviceName: string;
  mode: string;
  status: 'Healthy' | 'Retrying' | 'Degraded';
  pendingRetries: number;
  failedCount: number;
  lastCheckedAt: string;
}

export interface NotificationItem {
  id: string;
  eventType: string;
  title: string;
  message: string;
  referenceId: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface AuditLogItem {
  id: string;
  actorName: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  details: string;
  createdAt: string;
}

export interface AnalyticsPerformance {
  kpis: {
    totalTickets: number;
    openTickets: number;
    pendingTickets: number;
    resolvedTickets: number;
    escalatedTickets: number;
    criticalTickets: number;
    slaCompliancePercent: number;
    breachedTickets: number;
    avgFrtMins: number;
    avgMttrMins: number;
    fcrPercent: number;
    csatScore: number;
    reopenRatePercent: number;
    escalationRatePercent: number;
    activeIncidents: number;
  };
  byCategory: Record<string, number>;
  byPriority: Record<string, number>;
  feedback: Array<{
    id: string;
    ticketNumber: string;
    rating: number;
    comments: string;
    followupCreated: boolean;
    createdAt: string;
  }>;
}
