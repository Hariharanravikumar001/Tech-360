export type RoleKey =
  | 'customer'
  | 'support_agent_l1'
  | 'support_engineer_l2'
  | 'support_team_lead'
  | 'customer_success_exec'
  | 'finance_exec'
  | 'system_admin'
  | 'read_only_manager';

export type NavSection =
  | 'dashboard'
  | 'tickets'
  | 'omnichannel'
  | 'customers'
  | 'customer-success'
  | 'incidents'
  | 'problems'
  | 'diagnostics'
  | 'sla'
  | 'escalations'
  | 'technicians'
  | 'knowledge'
  | 'remote-support'
  | 'subscriptions'
  | 'subscription-admin'
  | 'billing'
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

export type IntegrationConnectionStatus = 'LIVE' | 'CONFIGURED' | 'MOCKED' | 'TESTED' | 'UNSUPPORTED';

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
  selectedPlanCode?: string;
  billingCycle?: 'monthly' | 'annual';
}

export interface SubscriptionPlan {
  id: string;
  planCode: string;
  name: string;
  description: string;
  monthlyPricePaise: number;
  annualPricePaise: number;
  currency: 'INR';
  userLimit: number;
  agentLimit: number;
  ticketQuotaMonthly: number;
  storageQuotaMb: number;
  apiQuotaDaily: number;
  trialDays: number;
  includedFeatures: string[];
  isPopular?: boolean;
  isActive?: boolean;
  isVisible?: boolean;
  zohoBillingPlanCode?: string;
}

export interface SubscriptionMapping {
  id: string;
  organizationId: string;
  organizationName: string;
  planCode: string;
  planName: string;
  billingCycle: 'monthly' | 'annual';
  status: 'Trialing' | 'Active' | 'GracePeriod' | 'PastDue' | 'Suspended' | 'Cancelled';
  amountPaise: number;
  taxPaise: number;
  totalPaise: number;
  currency: 'INR';
  gstin?: string;
  billingState?: string;
  billingAddress?: string;
  zohoBillingSubscriptionId?: string | null;
  trialEndsAt?: string | null;
  currentPeriodStart?: string;
  currentPeriodEnd?: string;
  gracePeriodEndsAt?: string | null;
  autoRenew: boolean;
  lastPaymentStatus: string;
  updatedAt: string;
}

export interface GstConfig {
  id: string;
  taxCode: string;
  taxName: string;
  ratePercent: number;
  cgstPercent: number;
  sgstPercent: number;
  igstPercent: number;
  homeState: string;
  supplierGstin?: string;
  isActive: boolean;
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
  productLabel?: string;
  purpose?: string;
  connectionStatus: IntegrationConnectionStatus;
  configurationHint?: string;
  mode: string;
  status: 'Healthy' | 'Retrying' | 'Degraded' | 'Config Required' | 'Unsupported';
  pendingRetries: number;
  failedCount: number;
  lastCheckedAt: string;
}

export interface DiagnosticRun {
  id: string;
  ticketId: string | null;
  ticketNumber: string | null;
  category: 'HTTP' | 'NETWORK_DNS_VPN' | 'WINDOWS_AD' | 'API_REQUEST' | 'OAUTH_PERMISSIONS';
  title: string;
  targetEndpointOrHost: string;
  checklistSteps: Array<{ step: string; passed: boolean; observation: string }>;
  findingsSummary: string;
  recommendedAction: string;
  runByUserId: string;
  runByName: string;
  createdAt: string;
}

export interface SupportPlaybook {
  id: string;
  code: string;
  category: DiagnosticRun['category'];
  title: string;
  symptoms: string[];
  steps: string[];
  escalationCriteria: string;
}

export interface ServiceInvoice {
  id: string;
  invoiceNumber: string;
  booksInvoiceId: string | null;
  organizationId: string;
  organizationName: string;
  ticketId: string | null;
  description: string;
  lineItems: Array<{ name: string; qty: number; rate: number }>;
  currency: string;
  amount: number;
  subtotalPaise?: number;
  taxPaise?: number;
  totalPaise?: number;
  gstin?: string;
  billingState?: string;
  status: 'Draft' | 'Finance Approved' | 'Issued' | 'Paid' | 'Voided';
  isCustomerVisible: boolean;
  approvedByUserId: string | null;
  approvedByName: string | null;
  dueDate: string;
  createdAt: string;
}

export interface ChannelEvent {
  id: string;
  channel: 'ZOHO_SALESIQ' | 'ZOHO_MAIL' | 'ZOHO_FORMS' | 'ZOHO_DESK' | 'CUSTOMER_PORTAL';
  externalRef: string;
  organizationId: string;
  contactEmail: string;
  contactName: string;
  summary: string;
  status: 'Received' | 'Converted to Ticket' | 'Replied';
  linkedTicketId: string | null;
  linkedTicketNumber: string | null;
  createdAt: string;
}

export interface SyncCheckpoint {
  id: string;
  serviceName: string;
  entityType: string;
  lastSyncedAt: string;
  recordsSynced: number;
  cursor: string;
  status: 'OK' | 'PENDING' | 'FAILED';
}

export interface WorkflowExecutionLog {
  id: string;
  ruleId: string;
  ruleName: string;
  triggerEvent: string;
  entityRef: string;
  outcome: 'Executed' | 'Skipped' | 'Failed';
  executedAt: string;
}

export interface CustomerReportJob {
  id: string;
  organizationId: string;
  organizationName: string;
  reportType: 'Monthly SLA & Health' | 'Agent Scorecard' | 'Escalation Audit' | 'Billing Summary';
  periodLabel: string;
  status: 'Completed' | 'Queued';
  generatedBy: string;
  createdAt: string;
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
