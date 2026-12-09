import React, { useEffect, useState } from 'react';
import {
  Sparkles, Workflow, ShieldCheck, HardDrive, Rocket, Handshake, Building2, AlertCircle
} from 'lucide-react';
import { apiRequest } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import { LoadingSkeleton, StatusBadge } from '../components/common/Badges';
import { formatINRFromPaise } from '../utils/currency';

interface CopilotResponse {
  advisoryDisclaimer: string;
  explanation: string;
  investigationChecklist: string[];
  recommendedKbArticles: Array<{ id: string; articleCode: string; title: string }>;
  matchedKnownErrors: Array<{ id: string; errorCode: string; title: string; workaround: string }>;
  similarTickets: Array<{ id: string; ticketNumber: string; subject: string; similarityPercent: number }>;
  draftSummary: string;
}

export const EnterpriseOpsPage: React.FC<{
  initialTab?: 'copilot' | 'workflows' | 'security-ops' | 'bcdr' | 'devops' | 'vendors' | 'tenants';
}> = ({ initialTab = 'copilot' }) => {
  const { currentUser } = useAuth();
  const [tab, setTab] = useState(initialTab);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Copilot
  const [aiQuery, setAiQuery] = useState('Customer receives HTTP 500 error when accessing invoice webhook');
  const [copilot, setCopilot] = useState<CopilotResponse | null>(null);

  // Enterprise datasets
  const [workflows, setWorkflows] = useState<Array<{ id: string; name: string; triggerEvent: string; conditionSummary: string; actionSummary: string; isActive: boolean; executionCount: number }>>([]);
  const [secEvents, setSecEvents] = useState<Array<{ id: string; eventType: string; actorEmail: string; detail: string; severity: string; status: string }>>([]);
  const [controls, setControls] = useState<Array<{ id: string; controlCode: string; title: string; category: string; status: string; evidenceRef: string }>>([]);
  const [drPlans, setDrPlans] = useState<Array<{ id: string; planCode: string; serviceName: string; rpoMins: number; rtoMins: number; lastBackupStatus: string; nextDrillDate: string; owner: string }>>([]);
  const [releases, setReleases] = useState<Array<{ id: string; version: string; service: string; status: string; linkedDefectCount: number; releaseNotes: string }>>([]);
  const [vendors, setVendors] = useState<Array<{ id: string; name: string; serviceProvided: string; slaTargetPercent: number; currentUptimePercent: number; contractExpiry: string; status: string }>>([]);
  const [tenants, setTenants] = useState<Array<{ organizationId: string; name: string; plan: string; billingCycle?: string; totalPaise?: number; seatsUsed: number; seatsLimit: number; monthlyUsagePercent: number; billingStatus: string }>>([]);

  // Workflow creator
  const [wfName, setWfName] = useState('');
  const [wfTrigger, setWfTrigger] = useState('TICKET_CREATED');
  const [wfAction, setWfAction] = useState('Notify Support Manager + Cliq Alert');

  // Vendor creator
  const [vndName, setVndName] = useState('');
  const [vndService, setVndService] = useState('');
  const [vndSla, setVndSla] = useState(99.9);
  const [vndExpiry, setVndExpiry] = useState('2027-12-31');

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const loadTab = async () => {
    setLoading(true);
    setError(null);
    try {
      if (tab === 'workflows') setWorkflows(await apiRequest('/workflows'));
      else if (tab === 'security-ops' && ['system_admin', 'support_team_lead', 'read_only_manager'].includes(currentUser?.roleKey || '')) {
        const res = await apiRequest<{ securityEvents: typeof secEvents; complianceControls: typeof controls }>('/security-ops/overview');
        setSecEvents(res.securityEvents);
        setControls(res.complianceControls);
      } else if (tab === 'bcdr') setDrPlans(await apiRequest('/bcdr/plans'));
      else if (tab === 'devops') setReleases(await apiRequest('/devops-releases'));
      else if (tab === 'vendors') setVendors(await apiRequest('/vendors'));
      else if (tab === 'tenants' && ['system_admin', 'read_only_manager', 'finance_exec'].includes(currentUser?.roleKey || '')) {
        setTenants(await apiRequest('/tenants/subscriptions'));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load enterprise module data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTab();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, currentUser?.id]);

  const handleRunCopilot = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      setCopilot(await apiRequest<CopilotResponse>('/ai/copilot', { method: 'POST', body: JSON.stringify({ query: aiQuery }) }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Symptom triage lookup failed.');
    }
  };

  const handleToggleWorkflow = async (id: string) => {
    setError(null);
    try {
      await apiRequest(`/workflows/${id}/toggle`, { method: 'PATCH', body: JSON.stringify({}) });
      await loadTab();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to toggle workflow.');
    }
  };

  const handleCreateWorkflow = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wfName.trim()) return;
    setError(null);
    try {
      await apiRequest('/workflows', {
        method: 'POST',
        body: JSON.stringify({ name: wfName, triggerEvent: wfTrigger, conditionSummary: 'Priority == Critical', actionSummary: wfAction })
      });
      setWfName('');
      await loadTab();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create workflow.');
    }
  };

  const handleVerifyDrill = async (id: string) => {
    setError(null);
    try {
      await apiRequest(`/bcdr/plans/${id}/drill`, { method: 'POST', body: JSON.stringify({}) });
      await loadTab();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to verify DR drill.');
    }
  };

  const handleRollback = async (id: string) => {
    setError(null);
    try {
      await apiRequest(`/devops-releases/${id}/rollback`, { method: 'POST', body: JSON.stringify({}) });
      await loadTab();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to trigger release rollback.');
    }
  };

  const handleCreateVendor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vndName.trim() || !vndService.trim()) return;
    setError(null);
    try {
      await apiRequest('/vendors', {
        method: 'POST',
        body: JSON.stringify({
          name: vndName.trim(),
          serviceProvided: vndService.trim(),
          slaTargetPercent: Number(vndSla),
          contractExpiry: vndExpiry
        })
      });
      setVndName('');
      setVndService('');
      await loadTab();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create vendor.');
    }
  };

  const tabs = [
    { id: 'copilot', label: 'Symptom & KEDB Matcher', icon: <Sparkles className="w-3.5 h-3.5" /> },
    { id: 'workflows', label: 'Automation', icon: <Workflow className="w-3.5 h-3.5" /> },
    { id: 'devops', label: 'DevOps Releases', icon: <Rocket className="w-3.5 h-3.5" /> },
    { id: 'bcdr', label: 'BCDR & DR', icon: <HardDrive className="w-3.5 h-3.5" /> },
    { id: 'vendors', label: 'Vendors', icon: <Handshake className="w-3.5 h-3.5" /> },
    ...(['system_admin', 'support_team_lead', 'read_only_manager'].includes(currentUser?.roleKey || '')
      ? [{ id: 'security-ops', label: 'Security & Compliance', icon: <ShieldCheck className="w-3.5 h-3.5" /> }]
      : []),
    ...(['system_admin', 'read_only_manager', 'finance_exec'].includes(currentUser?.roleKey || '')
      ? [{ id: 'tenants', label: 'Tenants & Billing', icon: <Building2 className="w-3.5 h-3.5" /> }]
      : [])
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Enterprise Governance, Automation &amp; Operations
          </h1>
          <p className="text-xs text-slate-500">
            Symptom-based triage assistance, workflow automation, release tracking, BCDR readiness, vendors, security &amp; multi-tenant billing
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as typeof tab)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg ${
                tab === t.id ? 'bg-white dark:bg-slate-900 text-blue-600 shadow-sm' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" /> {error}
        </div>
      )}

      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : (
        <>
          {tab === 'copilot' && (
            <div className="space-y-4">
              <form onSubmit={handleRunCopilot} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3 text-xs">
                <p className="font-bold text-sm flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-indigo-600" /> Rule-Based Triage &amp; Symptom Analyzer (Advisory)
                </p>
                <div className="flex flex-wrap gap-2">
                  <input
                    value={aiQuery}
                    onChange={(e) => setAiQuery(e.target.value)}
                    placeholder="Enter technical error message, log snippet, or ticket symptom..."
                    className="flex-1 min-w-[240px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                  <button type="submit" className="px-4 py-2 rounded-lg bg-indigo-600 text-white font-semibold hover:bg-indigo-700">
                    Generate Troubleshooting Plan
                  </button>
                </div>
              </form>

              {copilot && (
                <div className="bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-900 rounded-xl p-5 space-y-4 text-xs">
                  <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 font-semibold">
                    {copilot.advisoryDisclaimer}
                  </div>
                  <div>
                    <p className="font-bold text-slate-500 uppercase">Likely Error Meaning</p>
                    <p className="mt-1 text-sm text-slate-900 dark:text-white">{copilot.explanation}</p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="font-bold text-slate-500 uppercase mb-1">Recommended Investigation Checklist</p>
                      <ul className="list-disc list-inside space-y-1">
                        {copilot.investigationChecklist.map((s) => <li key={s}>{s}</li>)}
                      </ul>
                    </div>
                    <div>
                      <p className="font-bold text-slate-500 uppercase mb-1">Similar Tickets &amp; KEDB Matches</p>
                      {copilot.matchedKnownErrors.map((k) => (
                        <p key={k.id} className="text-indigo-600 font-semibold">• {k.errorCode}: {k.workaround}</p>
                      ))}
                      {copilot.similarTickets.map((t) => (
                        <p key={t.id}>• {t.ticketNumber} ({t.similarityPercent}% match): {t.subject}</p>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'workflows' && (
            <div className="space-y-4">
              {['system_admin', 'support_team_lead'].includes(currentUser?.roleKey || '') && (
                <form onSubmit={handleCreateWorkflow} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap gap-2 text-xs">
                  <input required value={wfName} onChange={(e) => setWfName(e.target.value)} placeholder="Workflow rule name *" className="flex-1 min-w-[180px] px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
                  <select value={wfTrigger} onChange={(e) => setWfTrigger(e.target.value)} className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
                    <option value="TICKET_CREATED">TICKET_CREATED</option>
                    <option value="SLA_THRESHOLD_85">SLA_THRESHOLD_85</option>
                    <option value="CSAT_SUBMITTED">CSAT_SUBMITTED</option>
                  </select>
                  <input value={wfAction} onChange={(e) => setWfAction(e.target.value)} className="flex-1 min-w-[180px] px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
                  <button type="submit" className="px-4 py-1.5 rounded-lg bg-blue-600 text-white font-semibold">Add Automation Rule</button>
                </form>
              )}
              <div className="space-y-2.5">
                {workflows.map((wf) => (
                  <div key={wf.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div>
                      <p className="text-sm font-bold">{wf.name}</p>
                      <p className="text-slate-500">Trigger: {wf.triggerEvent} · Condition: {wf.conditionSummary} → {wf.actionSummary}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-slate-400">{wf.executionCount} runs</span>
                      {['system_admin', 'support_team_lead'].includes(currentUser?.roleKey || '') ? (
                        <button
                          onClick={() => handleToggleWorkflow(wf.id)}
                          className={`px-3 py-1 rounded-lg font-semibold ${wf.isActive ? 'bg-emerald-600 text-white' : 'bg-slate-200 dark:bg-slate-800'}`}
                        >
                          {wf.isActive ? 'Active' : 'Paused'}
                        </button>
                      ) : (
                        <StatusBadge status={wf.isActive ? 'Active' : 'Paused'} />
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'devops' && (
            <div className="space-y-3">
              {releases.map((r) => (
                <div key={r.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4 text-xs">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-blue-600 text-sm">{r.version}</span>
                      <span className="font-semibold">{r.service}</span>
                      <StatusBadge status={r.status} />
                    </div>
                    <p className="mt-1 text-slate-600 dark:text-slate-300">{r.releaseNotes}</p>
                    <p className="text-slate-400 mt-0.5">Linked Defects: {r.linkedDefectCount}</p>
                  </div>
                  {r.status !== 'Rolled Back' && ['system_admin', 'support_team_lead', 'support_engineer_l2'].includes(currentUser?.roleKey || '') && (
                    <button onClick={() => handleRollback(r.id)} className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-semibold">
                      Trigger Rollback
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {tab === 'bcdr' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {drPlans.map((p) => (
                <div key={p.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2 text-xs">
                  <div className="flex justify-between items-center">
                    <span className="font-mono font-bold text-blue-600">{p.planCode}</span>
                    <StatusBadge status={p.lastBackupStatus === 'Healthy' || p.lastBackupStatus === 'Drill Verified' ? 'Approved' : 'Pending'} />
                  </div>
                  <h3 className="text-sm font-bold">{p.serviceName}</h3>
                  <p className="text-slate-500">RPO: {p.rpoMins}m · RTO: {p.rtoMins}m · Next Drill: {p.nextDrillDate} · Owner: {p.owner}</p>
                  {['system_admin', 'support_team_lead', 'support_engineer_l2'].includes(currentUser?.roleKey || '') && (
                    <button onClick={() => handleVerifyDrill(p.id)} className="px-3 py-1.5 rounded-lg bg-blue-600 text-white font-semibold">
                      Mark DR Drill Verified
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {tab === 'vendors' && (
            <div className="space-y-4">
              {['system_admin', 'support_team_lead'].includes(currentUser?.roleKey || '') && (
                <form onSubmit={handleCreateVendor} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap gap-2 text-xs">
                  <input required value={vndName} onChange={(e) => setVndName(e.target.value)} placeholder="Vendor name *" className="flex-1 min-w-[160px] px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
                  <input required value={vndService} onChange={(e) => setVndService(e.target.value)} placeholder="Service provided *" className="flex-1 min-w-[180px] px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
                  <input type="number" step="0.1" min="90" max="100" value={vndSla} onChange={(e) => setVndSla(Number(e.target.value))} placeholder="SLA %" className="w-24 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
                  <input type="date" value={vndExpiry} onChange={(e) => setVndExpiry(e.target.value)} className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
                  <button type="submit" className="px-4 py-1.5 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700">
                    Add Vendor
                  </button>
                </form>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {vendors.map((v) => (
                  <div key={v.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2 text-xs">
                    <div className="flex justify-between items-center">
                      <h3 className="text-sm font-bold">{v.name}</h3>
                      <StatusBadge status={v.status} />
                    </div>
                    <p className="text-slate-500">{v.serviceProvided}</p>
                    <p>SLA Target: <strong>{v.slaTargetPercent}%</strong> · Actual: <strong>{v.currentUptimePercent}%</strong> · Renewal: {v.contractExpiry}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'security-ops' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2.5">
                <h2 className="text-sm font-bold">Security Events &amp; Access Governance</h2>
                {secEvents.map((e) => (
                  <div key={e.id} className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                    <div className="flex justify-between font-bold"><span>{e.eventType}</span><span>{e.status}</span></div>
                    <p className="text-slate-500 mt-0.5">{e.actorEmail} — {e.detail}</p>
                  </div>
                ))}
              </div>
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2.5">
                <h2 className="text-sm font-bold">Compliance Evidence Controls</h2>
                {controls.map((c) => (
                  <div key={c.id} className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 flex justify-between items-center">
                    <div>
                      <p className="font-bold">{c.controlCode}: {c.title}</p>
                      <p className="text-slate-500">Evidence: {c.evidenceRef}</p>
                    </div>
                    <StatusBadge status={c.status === 'Verified' ? 'Approved' : 'Pending'} />
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'tenants' && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-3 px-4">Tenant Organization</th>
                    <th className="py-3 px-4">Subscription Plan</th>
                    <th className="py-3 px-4">Monthly/Cycle (INR)</th>
                    <th className="py-3 px-4">Seats Used</th>
                    <th className="py-3 px-4">Quota Usage</th>
                    <th className="py-3 px-4">Billing Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {tenants.map((t) => (
                    <tr key={t.organizationId}>
                      <td className="py-2.5 px-4 font-bold">{t.name}</td>
                      <td className="py-2.5 px-4">{t.plan} {t.billingCycle ? `(${t.billingCycle})` : ''}</td>
                      <td className="py-2.5 px-4 tabular-nums font-semibold">
                        {t.totalPaise !== undefined ? formatINRFromPaise(t.totalPaise) : '—'}
                      </td>
                      <td className="py-2.5 px-4">{t.seatsUsed} / {t.seatsLimit}</td>
                      <td className="py-2.5 px-4">{t.monthlyUsagePercent}%</td>
                      <td className="py-2.5 px-4"><StatusBadge status={t.billingStatus === 'Paid' || t.billingStatus === 'Active' || t.billingStatus === 'Trialing' ? 'Approved' : 'Pending'} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
};
