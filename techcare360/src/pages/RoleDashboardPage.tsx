import React, { useEffect, useState } from 'react';
import {
  Ticket as TicketIcon, ShieldAlert, CheckCircle2, Clock, Users, Activity,
  AlertTriangle, Sparkles, ArrowRight, Plus, RefreshCw, Star
} from 'lucide-react';
import {
  AnalyticsPerformance, EscalationRecord, Incident, IntegrationServiceHealth,
  NavSection, Organization, RemoteSession, ServiceInvoice, TechnicianWorkload, Ticket
} from '../types/techcare';
import { apiRequest, apiRequestWithMeta } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import { KpiCard, LoadingSkeleton, PriorityPill, SlaCountdownBadge, StatusBadge } from '../components/common/Badges';
import { AnimatedPage, IntegrationStatusBadge } from '../components/common/MotionPrimitives';
import { formatINRFromPaise, formatINRFromRupees } from '../utils/currency';

interface Props {
  onNavigate: (section: NavSection) => void;
  onOpenTicket: (ticketId: string) => void;
  onCreateTicket: () => void;
  refreshSignal: number;
}

export const RoleDashboardPage: React.FC<Props> = ({ onNavigate, onOpenTicket, onCreateTicket, refreshSignal }) => {
  const { currentUser } = useAuth();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsPerformance | null>(null);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [clusters, setClusters] = useState<Array<{ clusterKey: string; suggestion: string }>>([]);
  const [technicians, setTechnicians] = useState<TechnicianWorkload[]>([]);
  const [escalations, setEscalations] = useState<EscalationRecord[]>([]);
  const [integrations, setIntegrations] = useState<IntegrationServiceHealth[]>([]);
  const [orgs, setOrgs] = useState<Organization[]>([]);
  const [remoteSessions, setRemoteSessions] = useState<RemoteSession[]>([]);
  const [invoices, setInvoices] = useState<ServiceInvoice[]>([]);
  const [loading, setLoading] = useState(true);

  const loadDashboard = async () => {
    if (!currentUser) return;
    setLoading(true);
    try {
      const roleKey = currentUser.roleKey;
      const extra: Promise<unknown>[] = [
        apiRequest<Organization[]>('/organizations').then(setOrgs).catch(() => {})
      ];

      if (roleKey !== 'finance_exec') {
        extra.push(apiRequest<Ticket[]>('/tickets').then(setTickets).catch(() => {}));
        extra.push(apiRequest<EscalationRecord[]>('/escalations').then(setEscalations).catch(() => {}));
      }

      if (['customer', 'support_agent_l1', 'support_engineer_l2', 'support_team_lead', 'system_admin'].includes(roleKey)) {
        extra.push(apiRequest<RemoteSession[]>('/remote-support/sessions').then(setRemoteSessions).catch(() => {}));
      }

      if (['finance_exec', 'system_admin', 'customer_success_exec', 'read_only_manager', 'customer'].includes(roleKey)) {
        extra.push(apiRequest<ServiceInvoice[]>('/billing/invoices').then(setInvoices).catch(() => {}));
      }

      if (roleKey !== 'customer') {
        extra.push(apiRequest<AnalyticsPerformance>('/analytics/performance').then(setAnalytics).catch(() => {}));
      }

      if (['system_admin', 'support_team_lead', 'support_agent_l1', 'support_engineer_l2', 'read_only_manager'].includes(roleKey)) {
        extra.push(
          apiRequestWithMeta<Incident[], { recurringRecommendations?: Array<{ clusterKey: string; suggestion: string }> }>(
            '/incidents'
          )
            .then((res) => {
              setIncidents(res.data);
              setClusters(res.meta.recurringRecommendations || []);
            })
            .catch(() => {})
        );
        extra.push(apiRequest<TechnicianWorkload[]>('/technicians/workload').then(setTechnicians).catch(() => {}));
      }

      if (['system_admin', 'support_team_lead', 'support_engineer_l2', 'read_only_manager'].includes(roleKey)) {
        extra.push(
          apiRequest<{ services: IntegrationServiceHealth[] }>('/integrations/health')
            .then((res) => setIntegrations(res.services))
            .catch(() => {})
        );
      }

      await Promise.all(extra);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?.id, refreshSignal]);

  if (!currentUser || loading) {
    return <LoadingSkeleton rows={6} />;
  }

  const role = currentUser.roleKey;
  const kpis = analytics?.kpis;

  // --- Customer Portal Dashboard ---
  if (role === 'customer') {
    const openTickets = tickets.filter((t) => t.status !== 'Resolved' && t.status !== 'Closed');
    const awaitingReply = tickets.filter((t) => t.status === 'Waiting on Customer');
    const resolvedTickets = tickets.filter((t) => t.status === 'Resolved' || t.status === 'Closed');
    const pendingConsent = remoteSessions.filter((s) => !s.customerConsented);

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 bg-gradient-to-r from-blue-600 to-indigo-700 text-white rounded-2xl p-6 shadow-sm">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-100">
              Customer Self-Service Portal · {currentUser.organizationName}
            </p>
            <h1 className="mt-1 text-2xl font-bold">Welcome back, {currentUser.fullName.split(' ')[0]}</h1>
            <p className="mt-1 text-sm text-blue-100">
              Track your organization&apos;s support requests, confirm remote troubleshooting sessions, or search troubleshooting guides.
            </p>
          </div>
          <button
            onClick={onCreateTicket}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-blue-700 font-semibold text-sm hover:bg-blue-50 shadow"
          >
            <Plus className="w-4 h-4" /> Raise Support Ticket
          </button>
        </div>

        {pendingConsent.length > 0 && (
          <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-amber-900 dark:text-amber-200">
                Remote Support Consent Requested ({pendingConsent[0].ticketNumber})
              </p>
              <p className="text-xs text-amber-700 dark:text-amber-300">
                Zoho Assist session {pendingConsent[0].assistSessionId} requires your explicit consent before technician access begins.
              </p>
            </div>
            <button
              onClick={() => onNavigate('remote-support')}
              className="px-3.5 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700"
            >
              Review &amp; Consent →
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard label="My Org Open Tickets" value={openTickets.length} icon={<TicketIcon className="w-5 h-5" />} accent="blue" />
          <KpiCard label="Awaiting Your Reply" value={awaitingReply.length} icon={<Clock className="w-5 h-5" />} accent="amber" />
          <KpiCard label="Resolved Tickets" value={resolvedTickets.length} icon={<CheckCircle2 className="w-5 h-5" />} accent="emerald" />
          <KpiCard label="Active Escalations" value={escalations.length} icon={<AlertTriangle className="w-5 h-5" />} accent="rose" />
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Your Organization&apos;s Tickets</h2>
            <button onClick={() => onNavigate('knowledge')} className="text-xs font-semibold text-blue-600 hover:underline">
              Browse Knowledge Base →
            </button>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {tickets.map((t) => (
              <button
                key={t.id}
                onClick={() => onOpenTicket(t.id)}
                className="w-full text-left py-3 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 px-2 rounded-lg transition"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-semibold text-blue-600">{t.ticketNumber}</span>
                    <PriorityPill priority={t.priority} />
                    <StatusBadge status={t.status} />
                  </div>
                  <p className="mt-1 text-sm font-medium text-slate-900 dark:text-white">{t.subject}</p>
                </div>
                <SlaCountdownBadge sla={t.slaStatus} />
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // --- Finance Executive Dashboard ---
  if (role === 'finance_exec') {
    const draftInvoices = invoices.filter((i) => i.status === 'Draft');
    const approvedOrPaid = invoices.filter((i) => i.status !== 'Draft' && i.status !== 'Voided');
    const totalPaise = approvedOrPaid.reduce((sum, i) => sum + (i.totalPaise ?? Math.round(i.amount * 100)), 0);

    return (
      <AnimatedPage className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Finance &amp; Service Billing Console</h1>
            <p className="text-xs sm:text-sm text-slate-500">Draft Zoho Books invoices, Zoho Billing INR subscriptions, GST &amp; customer payment status</p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => onNavigate('subscription-admin')} className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold hover:bg-slate-100">
              Subscriptions &amp; GST
            </button>
            <button onClick={() => onNavigate('billing')} className="px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700">
              Open Service Invoices →
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <KpiCard label="Pending Drafts" value={draftInvoices.length} sublabel="Awaiting Finance Approval" icon={<Clock className="w-5 h-5" />} accent="amber" />
          <KpiCard label="Approved / Issued Invoices" value={approvedOrPaid.length} sublabel="Visible to Customers" icon={<CheckCircle2 className="w-5 h-5" />} accent="emerald" />
          <KpiCard label="Approved Service Value" value={formatINRFromPaise(totalPaise)} sublabel="INR (en-IN) · Zoho Books sync" icon={<Activity className="w-5 h-5" />} accent="blue" />
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h2 className="text-sm font-bold text-slate-900">Recent Service Invoices</h2>
          {invoices.map((inv) => (
            <div key={inv.id} className="flex flex-wrap items-center justify-between gap-3 py-2 border-b border-slate-100 last:border-0 text-xs">
              <div>
                <p className="font-mono font-bold text-blue-600">{inv.invoiceNumber}</p>
                <p className="font-semibold text-slate-800">{inv.organizationName} — {inv.description}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-bold tabular-nums">
                  {inv.totalPaise !== undefined ? formatINRFromPaise(inv.totalPaise) : formatINRFromRupees(inv.amount)} (INR)
                </span>
                <StatusBadge status={inv.status === 'Paid' || inv.status === 'Finance Approved' ? 'Approved' : inv.status} />
              </div>
            </div>
          ))}
        </div>
      </AnimatedPage>
    );
  }

  // --- Shared Staff / Admin / Lead / Engineer / CS / Read-Only Manager Header ---
  const roleTitles: Record<string, { title: string; subtitle: string }> = {
    system_admin: {
      title: 'System Administrator Control Center',
      subtitle: 'RBAC governance, Zoho OAuth ecosystem monitoring, Catalyst Data Store & security audit telemetry'
    },
    support_team_lead: {
      title: 'Support Team Lead Operations & SLA Command',
      subtitle: 'Team workload balancing, escalation approvals, SLA breach prevention & CSAT quality'
    },
    support_agent_l1: {
      title: 'Support Agent L1 Workspace',
      subtitle: 'Omnichannel customer communication, initial triage, KB deflection & guided diagnostics'
    },
    support_engineer_l2: {
      title: 'Support Engineer L2 & Incident Workbench',
      subtitle: 'Deep technical diagnostics, Major Incident War Room, 5-Whys RCA, KEDB & Zoho Assist'
    },
    customer_success_exec: {
      title: 'Customer Success Executive Portfolio',
      subtitle: 'Customer health rules, VIP SLA compliance, rolling CSAT & quarterly service reports'
    },
    read_only_manager: {
      title: 'Read-Only Manager Executive KPIs',
      subtitle: 'Real-time SLA compliance, MTTR, FRT, FCR, CSAT & governance telemetry (Read-Only)'
    }
  };

  const banner = roleTitles[role] || roleTitles.support_team_lead;
  const healthyCount = integrations.filter((i) => i.connectionStatus === 'LIVE' || i.connectionStatus === 'TESTED' || i.connectionStatus === 'CONFIGURED').length;

  return (
    <AnimatedPage className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">{banner.title}</h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">{banner.subtitle}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={loadDashboard}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
          {role !== 'read_only_manager' && role !== 'customer_success_exec' && (
            <button
              onClick={onCreateTicket}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700"
            >
              <Plus className="w-3.5 h-3.5" /> New Ticket
            </button>
          )}
        </div>
      </div>

      {/* Role-Specific Top KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          label="Active Tickets"
          value={(kpis?.openTickets || 0) + (kpis?.escalatedTickets || 0)}
          sublabel={`${kpis?.totalTickets || 0} total · ${kpis?.criticalTickets || 0} Critical`}
          icon={<TicketIcon className="w-5 h-5" />}
          accent="blue"
        />
        <KpiCard
          label="SLA Compliance"
          value={`${kpis?.slaCompliancePercent ?? 100}%`}
          sublabel={`${kpis?.breachedTickets || 0} breached · FRT ${kpis?.avgFrtMins || 0}m`}
          icon={<Clock className="w-5 h-5" />}
          accent={(kpis?.breachedTickets || 0) > 0 ? 'amber' : 'emerald'}
        />
        {role === 'system_admin' ? (
          <KpiCard
            label="Zoho Ecosystem Products"
            value={`${healthyCount}/${integrations.length}`}
            sublabel="Catalyst Runtime & 14 Zoho Adapters"
            icon={<Activity className="w-5 h-5" />}
            accent={healthyCount === integrations.length ? 'emerald' : 'amber'}
          />
        ) : role === 'support_engineer_l2' ? (
          <KpiCard
            label="Active Incidents"
            value={kpis?.activeIncidents || 0}
            sublabel={`${incidents.filter((i) => i.isMajor).length} Major Incident War Room`}
            icon={<ShieldAlert className="w-5 h-5" />}
            accent="rose"
          />
        ) : (
          <KpiCard
            label="First Contact Resolution"
            value={`${kpis?.fcrPercent || 0}%`}
            sublabel={`MTTR ${kpis?.avgMttrMins || 0} mins`}
            icon={<CheckCircle2 className="w-5 h-5" />}
            accent="emerald"
          />
        )}
        <KpiCard
          label="Customer Satisfaction"
          value={`${kpis?.csatScore ?? 4.7} / 5.0`}
          sublabel={`${escalations.filter((e) => e.status === 'Pending').length} pending escalations`}
          icon={<Star className="w-5 h-5" />}
          accent="indigo"
        />
      </div>

      {/* Recurring Problem Intelligence Banner (for Engineer L2, Team Lead, Admin) */}
      {clusters.length > 0 && (
        <div className="p-4 rounded-xl bg-indigo-50/80 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <Sparkles className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-indigo-800 dark:text-indigo-300">
                Recurring Symptom Cluster Detected
              </p>
              <p className="text-sm text-slate-800 dark:text-slate-200">{clusters[0].suggestion}</p>
            </div>
          </div>
          <button
            onClick={() => onNavigate('incidents')}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg bg-indigo-600 text-white hover:bg-indigo-700"
          >
            Open Incident War Room <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Two-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Priority Ticket Queue (2 cols) */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {role === 'support_agent_l1' ? 'Priority L1 Support Inbox' : 'Live SLA & Ticket Queue'}
            </h2>
            <button onClick={() => onNavigate('tickets')} className="text-xs font-semibold text-blue-600 hover:underline">
              View All ({tickets.length}) →
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <th className="py-2 pr-3">Ticket</th>
                  <th className="py-2 pr-3">Customer</th>
                  <th className="py-2 pr-3">Priority</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 pr-3">Assignee</th>
                  <th className="py-2">SLA Timer</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {tickets.slice(0, 6).map((t) => (
                  <tr
                    key={t.id}
                    onClick={() => onOpenTicket(t.id)}
                    className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 transition"
                  >
                    <td className="py-2.5 pr-3">
                      <span className="font-mono font-semibold text-blue-600 dark:text-blue-400">{t.ticketNumber}</span>
                      <p className="font-medium text-slate-800 dark:text-slate-200 line-clamp-1 max-w-[220px]">{t.subject}</p>
                    </td>
                    <td className="py-2.5 pr-3 text-slate-600 dark:text-slate-300">{t.organizationName}</td>
                    <td className="py-2.5 pr-3"><PriorityPill priority={t.priority} /></td>
                    <td className="py-2.5 pr-3"><StatusBadge status={t.status} /></td>
                    <td className="py-2.5 pr-3 text-slate-600 dark:text-slate-300">{t.assignedUserName.split(' (')[0]}</td>
                    <td className="py-2.5"><SlaCountdownBadge sla={t.slaStatus} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Column: Role-Tailored Panel */}
        <div className="space-y-6">
          {role === 'system_admin' && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">Zoho Integration Status</h2>
                <button onClick={() => onNavigate('integrations')} className="text-xs font-semibold text-blue-600 hover:underline">
                  Manage →
                </button>
              </div>
              <div className="space-y-2.5">
                {integrations.slice(0, 8).map((svc) => (
                  <div key={svc.serviceName} className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700 dark:text-slate-200">{svc.productLabel || svc.serviceName}</span>
                    <IntegrationStatusBadge status={svc.connectionStatus} />
                  </div>
                ))}
              </div>
            </div>
          )}

          {(role === 'support_team_lead' || role === 'read_only_manager' || role === 'support_agent_l1') && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-blue-600" /> Technician Workload
                </h2>
                <button onClick={() => onNavigate('technicians')} className="text-xs font-semibold text-blue-600 hover:underline">
                  Scorecard →
                </button>
              </div>
              <div className="space-y-3">
                {technicians.map((tech) => (
                  <div key={tech.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-800 dark:text-slate-200">{tech.fullName.split(' (')[0]}</span>
                      <span className="text-slate-500 tabular-nums">
                        {tech.activeTicketCount}/{tech.maxCapacity} ({tech.availability})
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          tech.utilizationPercent >= 80
                            ? 'bg-rose-500'
                            : tech.utilizationPercent >= 60
                            ? 'bg-amber-500'
                            : 'bg-emerald-500'
                        }`}
                        style={{ width: `${Math.min(100, tech.utilizationPercent)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {role === 'support_engineer_l2' && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">L2 Engineering Workbench</h2>
                <button onClick={() => onNavigate('diagnostics')} className="text-xs font-semibold text-blue-600 hover:underline">
                  Diagnostics →
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <button onClick={() => onNavigate('incidents')} className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 text-left hover:bg-slate-50 dark:hover:bg-slate-800">
                  <p className="font-bold text-rose-600">Major Incidents</p>
                  <p className="text-slate-500">{incidents.filter((i) => i.isMajor).length} active war rooms</p>
                </button>
                <button onClick={() => onNavigate('problems')} className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 text-left hover:bg-slate-50 dark:hover:bg-slate-800">
                  <p className="font-bold text-indigo-600">Problems &amp; RCA</p>
                  <p className="text-slate-500">5-Whys &amp; KEDB</p>
                </button>
                <button onClick={() => onNavigate('remote-support')} className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 text-left hover:bg-slate-50 dark:hover:bg-slate-800">
                  <p className="font-bold text-blue-600">Zoho Assist</p>
                  <p className="text-slate-500">{remoteSessions.length} sessions</p>
                </button>
                <button onClick={() => onNavigate('diagnostics')} className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 text-left hover:bg-slate-50 dark:hover:bg-slate-800">
                  <p className="font-bold text-emerald-600">Playbooks</p>
                  <p className="text-slate-500">HTTP / DNS / OAuth</p>
                </button>
              </div>
              <div className="space-y-2.5">
                {incidents.map((inc) => (
                  <div key={inc.id} className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono font-bold text-rose-600">{inc.incidentCode}</span>
                      <PriorityPill priority={inc.severity} />
                    </div>
                    <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">{inc.title}</p>
                    <p className="text-[11px] text-slate-500">{inc.linkedTicketIds.length} linked tickets · {inc.status}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Customer Health Watchlist */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">Customer Health Scores</h2>
              <button
                onClick={() => onNavigate(role === 'customer_success_exec' ? 'customer-success' : 'customers')}
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                {role === 'customer_success_exec' ? 'Health Rules →' : 'Customer 360 →'}
              </button>
            </div>
            <div className="space-y-2.5">
              {orgs
                .filter((o) => o.id !== 'org-1')
                .map((org) => (
                  <div key={org.id} className="flex items-center justify-between text-xs">
                    <div>
                      <p className="font-semibold text-slate-800 dark:text-slate-200">{org.name}</p>
                      <p className="text-[11px] text-slate-500">{org.tier} · {org.openTickets ?? 0} open tickets</p>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded font-bold tabular-nums ${
                        org.healthScore >= 90
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : org.healthScore >= 80
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                          : 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                      }`}
                    >
                      {org.healthScore}/100
                    </span>
                  </div>
                ))}
            </div>
          </div>
        </div>
      </div>
    </AnimatedPage>
  );
};
