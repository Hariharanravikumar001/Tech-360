import React, { useEffect, useState } from 'react';
import {
  TerminalSquare, Receipt, HeartHandshake, MessageSquare, CheckCircle2, Send, RefreshCw, ShieldAlert
} from 'lucide-react';
import {
  ChannelEvent, DiagnosticRun, Organization, ServiceInvoice, SupportPlaybook
} from '../types/techcare';
import { apiRequest } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import { LoadingSkeleton, StatusBadge } from '../components/common/Badges';
import { AnimatedPage, ConfirmDialog, PaginationBar, useToast } from '../components/common/MotionPrimitives';
import { formatINRFromPaise, formatINRFromRupees } from '../utils/currency';

/* --- 1. Guided Technical Diagnostics Workbench (HTTP, DNS/VPN, Windows/AD, API, OAuth) --- */
export const DiagnosticsWorkbenchPage: React.FC = () => {
  const { pushToast } = useToast();
  const [playbooks, setPlaybooks] = useState<SupportPlaybook[]>([]);
  const [runs, setRuns] = useState<DiagnosticRun[]>([]);
  const [loading, setLoading] = useState(true);

  const [category, setCategory] = useState<DiagnosticRun['category']>('HTTP');
  const [title, setTitle] = useState('');
  const [targetHost, setTargetHost] = useState('api.techcare360.in');
  const [ticketRef, setTicketRef] = useState('');
  const [findings, setFindings] = useState('');
  const [statusCode, setStatusCode] = useState(502);
  const [oauthDc, setOauthDc] = useState('in');
  const [inspectorHints, setInspectorHints] = useState<string[]>([]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [pbs, rns] = await Promise.all([
        apiRequest<SupportPlaybook[]>('/diagnostics/playbooks').catch(() => []),
        apiRequest<DiagnosticRun[]>('/diagnostics/runs')
      ]);
      setPlaybooks(pbs);
      setRuns(rns);
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Unable to load diagnostic playbooks.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleInspect = async () => {
    try {
      const res = await apiRequest<{ recommendations: string[] }>('/diagnostics/inspect-endpoint', {
        method: 'POST',
        body: JSON.stringify({ diagnosticType: category, statusCode, target: targetHost, oauthDc })
      });
      setInspectorHints(res.recommendations);
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Endpoint inspection failed.', 'error');
    }
  };

  const handleLogRun = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/diagnostics/runs', {
        method: 'POST',
        body: JSON.stringify({
          category,
          title,
          targetEndpointOrHost: targetHost,
          ticketId: ticketRef || null,
          findingsSummary: findings,
          checklistSteps: (playbooks.find((p) => p.category === category)?.steps || []).map((s) => ({
            step: s,
            passed: true,
            observation: 'Verified during diagnostic run'
          }))
        })
      });
      setTitle('');
      setFindings('');
      pushToast('Diagnostic run saved to Catalyst record.', 'success');
      await loadData();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Failed to save diagnostic run.', 'error');
    }
  };

  if (loading) return <LoadingSkeleton rows={5} label="Loading diagnostic playbooks..." />;

  const activePlaybook = playbooks.find((p) => p.category === category);

  return (
    <AnimatedPage className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <TerminalSquare className="w-5 h-5 text-blue-600" /> Guided Technical Diagnostics Workbench
        </h1>
        <p className="text-xs text-slate-500">
          HTTP status triage, DNS/DHCP/TCP-IP/VPN checklists, Windows &amp; AD checks, API payloads, and OAuth DC/scope diagnostics
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4 text-xs">
          <h2 className="text-sm font-bold">Diagnostic Playbook &amp; Endpoint Analyzer</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as DiagnosticRun['category'])}
              className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-semibold"
            >
              <option value="HTTP">HTTP Error Triage</option>
              <option value="NETWORK_DNS_VPN">DNS / DHCP / TCP-IP / VPN</option>
              <option value="WINDOWS_AD">Windows &amp; Active Directory</option>
              <option value="API_REQUEST">API Request &amp; Response</option>
              <option value="OAUTH_PERMISSIONS">OAuth Expiry &amp; Permissions</option>
            </select>
            <input
              value={targetHost}
              onChange={(e) => setTargetHost(e.target.value)}
              placeholder="Endpoint URL or Hostname"
              className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
            />
          </div>

          {category === 'HTTP' && (
            <div className="flex items-center gap-2">
              <label className="font-semibold">Status Code:</label>
              <input
                type="number"
                value={statusCode}
                onChange={(e) => setStatusCode(Number(e.target.value))}
                className="w-24 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
              <button type="button" onClick={handleInspect} className="px-3 py-1.5 rounded-lg bg-slate-900 text-white font-semibold">
                Analyze Error
              </button>
            </div>
          )}

          {category === 'OAUTH_PERMISSIONS' && (
            <div className="flex items-center gap-2">
              <label className="font-semibold">Zoho DC:</label>
              <select value={oauthDc} onChange={(e) => setOauthDc(e.target.value)} className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
                <option value="in">.in</option>
                <option value="com">.com</option>
                <option value="eu">.eu</option>
                <option value="com.au">.com.au</option>
              </select>
              <button type="button" onClick={handleInspect} className="px-3 py-1.5 rounded-lg bg-slate-900 text-white font-semibold">
                Validate OAuth Rule
              </button>
            </div>
          )}

          {inspectorHints.length > 0 && (
            <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 space-y-1 text-blue-900 dark:text-blue-200">
              {inspectorHints.map((h) => <p key={h}>• {h}</p>)}
            </div>
          )}

          {activePlaybook && (
            <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <p className="font-bold text-slate-700 dark:text-slate-200">{activePlaybook.code}: {activePlaybook.title}</p>
              <ol className="list-decimal list-inside space-y-1 text-slate-600 dark:text-slate-300">
                {activePlaybook.steps.map((s) => <li key={s}>{s}</li>)}
              </ol>
              <p className="text-[11px] text-amber-700 dark:text-amber-300 font-semibold">
                Escalation Rule: {activePlaybook.escalationCriteria}
              </p>
            </div>
          )}
        </div>

        <form onSubmit={handleLogRun} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3 text-xs">
          <h2 className="text-sm font-bold">Record Diagnostic Run</h2>
          <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Run summary title *" className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          <input value={ticketRef} onChange={(e) => setTicketRef(e.target.value)} placeholder="Linked Ticket # (e.g. TC-1041)" className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          <textarea required rows={4} value={findings} onChange={(e) => setFindings(e.target.value)} placeholder="Verified diagnostic observations, response headers, DNS/AD logs *" className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          <button type="submit" className="px-4 py-2 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700">
            Save Diagnostic Record
          </button>
        </form>
      </div>

      <div className="space-y-3">
        <h2 className="text-sm font-bold">Recent Diagnostic Runs ({runs.length})</h2>
        {runs.map((r) => (
          <div key={r.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 text-xs space-y-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-slate-900 dark:text-white">{r.title}</span>
              <span className="px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 font-mono">{r.category}</span>
            </div>
            <p className="text-slate-600 dark:text-slate-300">{r.findingsSummary}</p>
            <p className="text-[11px] text-slate-400">
              Target: {r.targetEndpointOrHost} {r.ticketNumber ? `· Ticket ${r.ticketNumber}` : ''} · By {r.runByName}
            </p>
          </div>
        ))}
      </div>
    </AnimatedPage>
  );
};

/* --- 2. Zoho Books Service Billing & Customer My Invoices --- */
export const BillingFinancePage: React.FC = () => {
  const { currentUser } = useAuth();
  const { pushToast } = useToast();
  const [invoices, setInvoices] = useState<ServiceInvoice[]>([]);
  const [orgs, setOrgs] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(true);
  const [approveTarget, setApproveTarget] = useState<ServiceInvoice | null>(null);

  const [orgId, setOrgId] = useState('org-2');
  const [desc, setDesc] = useState('');
  const [amount, setAmount] = useState(12500);

  const canViewBilling = ['finance_exec', 'system_admin', 'customer_success_exec', 'read_only_manager', 'customer'].includes(currentUser?.roleKey || '');
  const canManage = ['finance_exec', 'system_admin'].includes(currentUser?.roleKey || '');

  const loadData = async () => {
    if (!canViewBilling) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const calls: Promise<unknown>[] = [apiRequest<ServiceInvoice[]>('/billing/invoices').then(setInvoices)];
      if (canManage) calls.push(apiRequest<Organization[]>('/organizations').then(setOrgs));
      await Promise.all(calls);
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Unable to load billing invoices.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?.id]);

  const handleCreateDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/billing/invoices', {
        method: 'POST',
        body: JSON.stringify({ organizationId: orgId, description: desc, amount })
      });
      setDesc('');
      pushToast('Draft service invoice created.', 'success');
      await loadData();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Failed to create draft invoice.', 'error');
    }
  };

  const handleConfirmApprove = async () => {
    if (!approveTarget) return;
    try {
      await apiRequest(`/billing/invoices/${approveTarget.id}/approve`, { method: 'POST', body: JSON.stringify({}) });
      pushToast(`Approved ${approveTarget.invoiceNumber} & dispatched Zoho Books sync.`, 'success');
      setApproveTarget(null);
      await loadData();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Failed to approve invoice.', 'error');
    }
  };

  const handleStatusChange = async (id: string, status: 'Issued' | 'Paid') => {
    try {
      await apiRequest(`/billing/invoices/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
      pushToast(`Invoice updated to ${status}.`, 'success');
      await loadData();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Failed to update invoice status.', 'error');
    }
  };

  if (loading) return <LoadingSkeleton rows={4} label="Loading service invoices..." />;

  return (
    <AnimatedPage className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Receipt className="w-5 h-5 text-blue-600" /> {currentUser?.roleKey === 'customer' ? 'My Approved Service Invoices' : 'Service Billing & Zoho Books Approvals'}
        </h1>
        <p className="text-xs text-slate-500">
          {currentUser?.roleKey === 'customer'
            ? 'Finance-approved billing statements isolated strictly to your organization.'
            : 'Authoritative Zoho Books billing integration, finance approval gate & payment tracking.'}
        </p>
      </div>

      {canManage && (
        <form onSubmit={handleCreateDraft} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-wrap gap-3 text-xs">
          <select value={orgId} onChange={(e) => setOrgId(e.target.value)} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
            {orgs.filter((o) => o.id !== 'org-1').map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
          <input required value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Billable service scope *" className="flex-1 min-w-[200px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          <input required type="number" min={100} value={amount} onChange={(e) => setAmount(Number(e.target.value))} className="w-32 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          <button type="submit" className="px-4 py-2 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700">
            Create Draft Invoice
          </button>
        </form>
      )}

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800">
            <tr>
              <th className="py-3 px-4">Invoice #</th>
              <th className="py-3 px-4">Customer</th>
              <th className="py-3 px-4">Description</th>
              <th className="py-3 px-4">Amount</th>
              <th className="py-3 px-4">Status</th>
              {canManage && <th className="py-3 px-4">Finance Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {invoices.map((inv) => (
              <tr key={inv.id}>
                <td className="py-2.5 px-4 font-mono font-bold text-blue-600">{inv.invoiceNumber}</td>
                <td className="py-2.5 px-4 font-semibold">{inv.organizationName}</td>
                <td className="py-2.5 px-4 text-slate-600 dark:text-slate-300">{inv.description}</td>
                <td className="py-2.5 px-4 font-bold tabular-nums">
                  {inv.totalPaise !== undefined ? formatINRFromPaise(inv.totalPaise) : formatINRFromRupees(inv.amount)} ({inv.currency || 'INR'})
                </td>
                <td className="py-2.5 px-4"><StatusBadge status={inv.status === 'Paid' || inv.status === 'Finance Approved' ? 'Approved' : inv.status} /></td>
                {canManage && (
                  <td className="py-2.5 px-4 flex flex-wrap gap-1.5">
                    {inv.status === 'Draft' && (
                      <button onClick={() => setApproveTarget(inv)} className="px-2.5 py-1 rounded bg-emerald-600 text-white font-semibold">
                        Approve &amp; Sync Books
                      </button>
                    )}
                    {inv.status === 'Finance Approved' && (
                      <button onClick={() => handleStatusChange(inv.id, 'Paid')} className="px-2.5 py-1 rounded bg-blue-600 text-white font-semibold">
                        Mark Paid
                      </button>
                    )}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ConfirmDialog
        open={Boolean(approveTarget)}
        title="Approve Service Invoice & Sync to Zoho Books?"
        description={`Approving ${approveTarget?.invoiceNumber} (₹${approveTarget?.amount?.toLocaleString('en-IN')} ${approveTarget?.currency || 'INR'}) makes the statement visible to ${approveTarget?.organizationName} and triggers Zoho Books invoice sync.`}
        confirmLabel="Approve & Sync"
        onConfirm={handleConfirmApprove}
        onCancel={() => setApproveTarget(null)}
      />
    </AnimatedPage>
  );
};

/* --- 3. Customer Success & Explainable Health Portfolio --- */
export const CustomerSuccessPage: React.FC = () => {
  const { currentUser } = useAuth();
  const { pushToast } = useToast();
  const [accounts, setAccounts] = useState<Array<Organization & {
    evaluation: { score: number; riskBand: string; openTickets: number; breachedTickets: number; avgCsat: number | null; factors: Array<{ rule: string; impact: number; detail: string }> };
  }>>([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      setAccounts(await apiRequest('/customer-success/accounts'));
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Unable to load customer success accounts.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const canRecalc = ['customer_success_exec', 'support_team_lead', 'system_admin'].includes(currentUser?.roleKey || '');

  const handleRecalc = async (orgId: string) => {
    try {
      await apiRequest(`/customer-success/accounts/${orgId}/recalculate`, { method: 'POST', body: JSON.stringify({}) });
      pushToast('Customer health score recalculated from live SLA & CSAT rules.', 'success');
      await loadData();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Failed to recalculate health score.', 'error');
    }
  };

  if (loading) return <LoadingSkeleton rows={4} label="Evaluating customer health metrics..." />;

  return (
    <AnimatedPage className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <HeartHandshake className="w-5 h-5 text-blue-600" /> Customer Success &amp; Explainable Account Health
        </h1>
        <p className="text-xs text-slate-500">
          Transparent rule-based health indicators derived from critical tickets, SLA breaches, escalations, and rolling CSAT
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {accounts.map((acc) => (
          <div key={acc.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3 text-xs">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold">{acc.name}</h2>
                <p className="text-slate-500">{acc.tier} · CRM {acc.crmAccountId}</p>
              </div>
              <span className={`px-2.5 py-1 rounded-lg font-bold ${acc.evaluation.riskBand === 'Healthy' ? 'bg-emerald-100 text-emerald-700' : acc.evaluation.riskBand === 'Watch' ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-700'}`}>
                {acc.evaluation.score}/100 · {acc.evaluation.riskBand}
              </span>
            </div>
            <div className="space-y-1 pt-2 border-t border-slate-100 dark:border-slate-800">
              <p className="font-semibold text-slate-500 uppercase text-[10px]">Explainable Rule Factors</p>
              {acc.evaluation.factors.length === 0 ? (
                <p className="text-emerald-600">No risk deductions detected.</p>
              ) : (
                acc.evaluation.factors.map((f) => (
                  <p key={f.rule} className="text-slate-600 dark:text-slate-300">
                    • <strong>{f.rule}</strong> ({f.impact}): {f.detail}
                  </p>
                ))
              )}
            </div>
            {canRecalc && (
              <button onClick={() => handleRecalc(acc.id)} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700">
                <RefreshCw className="w-3.5 h-3.5" /> Recalculate Score
              </button>
            )}
          </div>
        ))}
      </div>
    </AnimatedPage>
  );
};

/* --- 4. SalesIQ Live Chat, Omnichannel Intake & Cliq Alert Console --- */
export const OmnichannelChatPage: React.FC<{ onTicketCreated?: () => void }> = ({ onTicketCreated }) => {
  const { currentUser } = useAuth();
  const { pushToast } = useToast();
  const [events, setEvents] = useState<ChannelEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  const [message, setMessage] = useState('');
  const [channel, setChannel] = useState<'ZOHO_SALESIQ' | 'ZOHO_MAIL' | 'ZOHO_FORMS'>('ZOHO_SALESIQ');
  const [convertToTicket, setConvertToTicket] = useState(true);
  const [cliqTitle, setCliqTitle] = useState('');
  const [cliqMsg, setCliqMsg] = useState('');

  const pageSize = 6;
  const isSupport = ['support_agent_l1', 'support_engineer_l2', 'support_team_lead', 'system_admin'].includes(currentUser?.roleKey || '');

  const loadData = async () => {
    setLoading(true);
    try {
      setEvents(await apiRequest('/omnichannel/events'));
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Unable to load omnichannel events.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?.id]);

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiRequest<ChannelEvent>('/omnichannel/chat', {
        method: 'POST',
        body: JSON.stringify({ summary: message, channel, convertToTicket })
      });
      setMessage('');
      pushToast(res.linkedTicketNumber ? `Logged & converted to ticket ${res.linkedTicketNumber}` : 'Channel event recorded.', 'success');
      if (onTicketCreated && res.linkedTicketNumber) onTicketCreated();
      await loadData();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Failed to send omnichannel message.', 'error');
    }
  };

  const handleSendCliq = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/collaboration/cliq-alert', {
        method: 'POST',
        body: JSON.stringify({ title: cliqTitle, message: cliqMsg })
      });
      setCliqTitle('');
      setCliqMsg('');
      pushToast('Zoho Cliq channel alert dispatched.', 'success');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Failed to dispatch Cliq alert.', 'error');
    }
  };

  if (loading) return <LoadingSkeleton rows={4} label="Loading omnichannel conversations..." />;

  const paged = events.slice((page - 1) * pageSize, page * pageSize);

  return (
    <AnimatedPage className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-blue-600" /> Live Chat &amp; Omnichannel Support (SalesIQ / Mail / Forms)
        </h1>
        <p className="text-xs text-slate-500">
          Capture website chats, inbound mail, and structured form submissions with 1-click ticket conversion
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <form onSubmit={handleSendChat} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3 text-xs">
          <h2 className="text-sm font-bold flex items-center gap-1.5">
            <Send className="w-4 h-4 text-blue-600" /> Start Live Support Chat / Intake
          </h2>
          <select value={channel} onChange={(e) => setChannel(e.target.value as typeof channel)} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
            <option value="ZOHO_SALESIQ">Zoho SalesIQ Live Chat</option>
            <option value="ZOHO_MAIL">Zoho Mail Support Message</option>
            <option value="ZOHO_FORMS">Zoho Forms Incident Intake</option>
          </select>
          <textarea required rows={3} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Describe your issue or customer inquiry..." className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          <label className="flex items-center gap-2 font-medium">
            <input type="checkbox" checked={convertToTicket} onChange={(e) => setConvertToTicket(e.target.checked)} />
            Auto-convert directly into Zoho Desk tracked ticket
          </label>
          <button type="submit" className="px-4 py-2 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700">
            Send Omnichannel Event
          </button>
        </form>

        {isSupport && (
          <form onSubmit={handleSendCliq} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3 text-xs">
            <h2 className="text-sm font-bold flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-amber-600" /> Dispatch Zoho Cliq Incident Notification
            </h2>
            <input required value={cliqTitle} onChange={(e) => setCliqTitle(e.target.value)} placeholder="Alert headline *" className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            <textarea required rows={3} value={cliqMsg} onChange={(e) => setCliqMsg(e.target.value)} placeholder="Incident war room summary & action owner..." className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            <button type="submit" className="px-4 py-2 rounded-lg bg-slate-900 text-white font-semibold hover:bg-slate-800">
              Send Cliq Channel Alert
            </button>
          </form>
        )}
      </div>

      <div className="space-y-2.5">
        {paged.map((ev) => (
          <div key={ev.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-blue-600">{ev.channel}</span>
                <span className="text-slate-400">{ev.externalRef}</span>
                {ev.linkedTicketNumber && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold">
                    <CheckCircle2 className="w-3 h-3" /> {ev.linkedTicketNumber}
                  </span>
                )}
              </div>
              <p className="mt-1 font-medium text-slate-900 dark:text-white">{ev.summary}</p>
              <p className="text-[11px] text-slate-500">{ev.contactName} ({ev.contactEmail})</p>
            </div>
            <StatusBadge status={ev.status === 'Converted to Ticket' ? 'Approved' : 'Pending'} />
          </div>
        ))}
        <PaginationBar page={page} totalPages={Math.ceil(events.length / pageSize)} totalItems={events.length} onPageChange={setPage} />
      </div>
    </AnimatedPage>
  );
};
