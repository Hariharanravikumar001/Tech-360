import React, { useEffect, useState } from 'react';
import { Clock, AlertTriangle, Users, Play, Sparkles, Plus } from 'lucide-react';
import { EscalationRecord, TechnicianWorkload } from '../types/techcare';
import { apiRequest } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import { LoadingSkeleton, PriorityPill, SlaCountdownBadge, StatusBadge } from '../components/common/Badges';
import { useToast } from '../components/common/MotionPrimitives';

interface SlaDashboardResponse {
  summary: { totalTracked: number; breachedCount: number; atRiskCount: number; complianceRate: number };
  items: Array<{
    id: string;
    ticketNumber: string;
    subject: string;
    priority: string;
    status: string;
    sla: { percentConsumed: number; remainingMs: number; state: 'HEALTHY' | 'WARNING_70' | 'CRITICAL_85' | 'BREACHED' | 'MET'; isPaused: boolean };
  }>;
}

interface SlaPolicy {
  id: string;
  policyName: string;
  priority: string;
  firstResponseMins: number;
  resolutionMins: number;
  isActive: boolean;
}

interface RankedCandidate {
  technicianId: string;
  name: string;
  score: number;
  reason: string;
}

export const SlaWorkforcePage: React.FC<{ initialTab?: 'sla' | 'escalations' | 'technicians' }> = ({
  initialTab = 'sla'
}) => {
  const { currentUser } = useAuth();
  const { pushToast } = useToast();
  const [tab, setTab] = useState<'sla' | 'escalations' | 'technicians'>(initialTab);
  const [slaData, setSlaData] = useState<SlaDashboardResponse | null>(null);
  const [policies, setPolicies] = useState<SlaPolicy[]>([]);
  const [escalations, setEscalations] = useState<EscalationRecord[]>([]);
  const [technicians, setTechnicians] = useState<TechnicianWorkload[]>([]);
  const [sweepMsg, setSweepMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Create SLA Policy form
  const [polName, setPolName] = useState('');
  const [polPrio, setPolPrio] = useState('High');
  const [polFrt, setPolFrt] = useState(30);
  const [polRes, setPolRes] = useState(480);

  // Auto-Assignment Dry-Run simulator
  const [simCategory, setSimCategory] = useState('Networking');
  const [simSubcat, setSimSubcat] = useState('VPN');
  const [simResults, setSimResults] = useState<RankedCandidate[]>([]);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const loadData = async () => {
    setLoading(true);
    try {
      const calls: Promise<unknown>[] = [apiRequest<EscalationRecord[]>('/escalations').then(setEscalations)];
      if (currentUser?.roleKey !== 'customer') {
        calls.push(apiRequest<SlaDashboardResponse>('/sla/dashboard').then(setSlaData));
        calls.push(apiRequest<SlaPolicy[]>('/sla/policies').then(setPolicies));
        calls.push(apiRequest<TechnicianWorkload[]>('/technicians/workload').then(setTechnicians));
      }
      await Promise.all(calls);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?.id]);

  const isManagerOrAdmin = ['system_admin', 'support_team_lead'].includes(currentUser?.roleKey || '');
  const isAdmin = currentUser?.roleKey === 'system_admin';

  const runSafe = async (fn: () => Promise<void>) => {
    try {
      await fn();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Action failed.', 'error');
    }
  };

  const handleRunSweep = () =>
    runSafe(async () => {
      const res = await apiRequest<{ triggeredEvents: Array<{ ticketNumber: string; threshold: number }> }>('/sla/sweep', {
        method: 'POST',
        body: JSON.stringify({})
      });
      setSweepMsg(`SLA sweep completed (${res.triggeredEvents.length} threshold events fired).`);
      await loadData();
    });

  const handleCreatePolicy = (e: React.FormEvent) => {
    e.preventDefault();
    if (!polName.trim()) return;
    return runSafe(async () => {
      await apiRequest('/sla/policies', {
        method: 'POST',
        body: JSON.stringify({
          policyName: polName,
          priority: polPrio,
          firstResponseMins: Number(polFrt),
          resolutionMins: Number(polRes)
        })
      });
      setPolName('');
      pushToast('SLA policy saved.', 'success');
      await loadData();
    });
  };

  const handleDecision = (id: string, decision: 'Approved' | 'Rejected') =>
    runSafe(async () => {
      await apiRequest(`/escalations/${id}/decision`, {
        method: 'PATCH',
        body: JSON.stringify({ decision })
      });
      pushToast(`Escalation ${decision.toLowerCase()}.`, 'success');
      await loadData();
    });

  const handleAvailability = (techId: string, availability: string) =>
    runSafe(async () => {
      await apiRequest(`/technicians/${techId}/availability`, {
        method: 'PATCH',
        body: JSON.stringify({ availability })
      });
      pushToast('Technician availability updated.', 'success');
      await loadData();
    });

  const handleSimulateRouting = () =>
    runSafe(async () => {
      const ranked = await apiRequest<RankedCandidate[]>('/technicians/recommend', {
        method: 'POST',
        body: JSON.stringify({ category: simCategory, subcategory: simSubcat, subject: `${simCategory} ${simSubcat}`, priority: 'High' })
      });
      setSimResults(ranked);
    });

  if (loading) return <LoadingSkeleton rows={5} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            SLA Engine, Escalations &amp; Workforce Scorecard
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            70% warning / 85% manager alert / 100% breach automation + weighted skill/workload routing
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
          {currentUser?.roleKey !== 'customer' && (
            <button
              onClick={() => setTab('sla')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg ${
                tab === 'sla' ? 'bg-white dark:bg-slate-900 text-blue-600 shadow-sm' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Clock className="w-3.5 h-3.5" /> SLA Monitor
            </button>
          )}
          <button
            onClick={() => setTab('escalations')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg ${
              tab === 'escalations' ? 'bg-white dark:bg-slate-900 text-blue-600 shadow-sm' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" /> Escalations ({escalations.length})
          </button>
          {currentUser?.roleKey !== 'customer' && (
            <button
              onClick={() => setTab('technicians')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg ${
                tab === 'technicians' ? 'bg-white dark:bg-slate-900 text-blue-600 shadow-sm' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Users className="w-3.5 h-3.5" /> Technician Scorecard
            </button>
          )}
        </div>
      </div>

      {tab === 'sla' && slaData && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
            <div className="flex flex-wrap gap-6 text-xs">
              <div>
                <p className="text-slate-500">Compliance Rate</p>
                <p className="text-xl font-bold text-emerald-600">{slaData.summary.complianceRate}%</p>
              </div>
              <div>
                <p className="text-slate-500">At Risk (70% / 85%)</p>
                <p className="text-xl font-bold text-amber-600">{slaData.summary.atRiskCount}</p>
              </div>
              <div>
                <p className="text-slate-500">Breached</p>
                <p className="text-xl font-bold text-rose-600">{slaData.summary.breachedCount}</p>
              </div>
            </div>
            {isManagerOrAdmin && (
              <button
                onClick={handleRunSweep}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700"
              >
                <Play className="w-3.5 h-3.5" /> Trigger SLA Monitor Sweep
              </button>
            )}
          </div>
          {sweepMsg && <p className="text-xs text-emerald-600 font-medium">{sweepMsg}</p>}

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4">Ticket</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">SLA Consumption</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {slaData.items.map((item) => (
                  <tr key={item.id}>
                    <td className="py-3 px-4">
                      <span className="font-mono font-bold text-blue-600 mr-2">{item.ticketNumber}</span>
                      <span className="font-medium">{item.subject}</span>
                    </td>
                    <td className="py-3 px-4"><PriorityPill priority={item.priority} /></td>
                    <td className="py-3 px-4"><StatusBadge status={item.status} /></td>
                    <td className="py-3 px-4"><SlaCountdownBadge sla={item.sla} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
            <h2 className="text-sm font-bold">Configured SLA Policies ({policies.length})</h2>
            {isAdmin && (
              <form onSubmit={handleCreatePolicy} className="flex flex-wrap gap-2 text-xs pb-2 border-b border-slate-100 dark:border-slate-800">
                <input required value={polName} onChange={(e) => setPolName(e.target.value)} placeholder="New SLA Policy Name *" className="flex-1 min-w-[180px] px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
                <select value={polPrio} onChange={(e) => setPolPrio(e.target.value)} className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
                  <option value="Critical">Critical</option>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
                <input type="number" value={polFrt} onChange={(e) => setPolFrt(Number(e.target.value))} className="w-24 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" title="First Response Mins" />
                <input type="number" value={polRes} onChange={(e) => setPolRes(Number(e.target.value))} className="w-24 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" title="Resolution Mins" />
                <button type="submit" className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-600 text-white font-semibold">
                  <Plus className="w-3.5 h-3.5" /> Add Policy
                </button>
              </form>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              {policies.map((p) => (
                <div key={p.id} className="p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                  <div className="flex justify-between items-center">
                    <span className="font-bold">{p.policyName}</span>
                    <PriorityPill priority={p.priority} />
                  </div>
                  <p className="mt-1 text-slate-500">FRT: {p.firstResponseMins}m · Resolution: {p.resolutionMins}m</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'escalations' && (
        <div className="space-y-3">
          {escalations.map((esc) => (
            <div key={esc.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-blue-600">{esc.ticketNumber}</span>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800">
                    Level {esc.level} · {esc.triggerSource}
                  </span>
                  <StatusBadge status={esc.status} />
                </div>
                <p className="mt-1 text-sm text-slate-800 dark:text-slate-200">{esc.reason}</p>
              </div>
              {isManagerOrAdmin && esc.status === 'Pending' && (
                <div className="flex items-center gap-2">
                  <button onClick={() => handleDecision(esc.id, 'Approved')} className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700">
                    Approve
                  </button>
                  <button onClick={() => handleDecision(esc.id, 'Rejected')} className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700">
                    Reject
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === 'technicians' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold flex items-center gap-1.5 text-blue-600">
                <Sparkles className="w-4 h-4" /> Auto-Assignment Routing Simulator
              </span>
              <div className="flex flex-wrap gap-2">
                <select value={simCategory} onChange={(e) => setSimCategory(e.target.value)} className="px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
                  <option value="Networking">Networking</option>
                  <option value="Application">Application</option>
                  <option value="Security">Security</option>
                </select>
                <input value={simSubcat} onChange={(e) => setSimSubcat(e.target.value)} placeholder="Subcategory / Skill" className="px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
                <button onClick={handleSimulateRouting} className="px-3 py-1 rounded bg-blue-600 text-white font-semibold">
                  Test Routing
                </button>
              </div>
            </div>
            {simResults.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-2">
                {simResults.map((cand, idx) => (
                  <div key={cand.technicianId} className={`p-2.5 rounded-lg border ${idx === 0 ? 'border-emerald-400 bg-emerald-50/50 dark:bg-emerald-950/20' : 'border-slate-200 dark:border-slate-800'}`}>
                    <div className="flex justify-between font-bold">
                      <span>#{idx + 1} {cand.name}</span>
                      <span className="text-blue-600">Score: {cand.score}</span>
                    </div>
                    <p className="text-slate-500 mt-0.5">{cand.reason}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {technicians.map((tech) => (
              <div key={tech.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">{tech.fullName}</h3>
                    <p className="text-xs text-slate-500">{tech.departmentName}</p>
                  </div>
                  {(isManagerOrAdmin || tech.userId === currentUser?.id) ? (
                    <select
                      value={tech.availability}
                      onChange={(e) => handleAvailability(tech.id, e.target.value)}
                      className="px-2 py-1 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                    >
                      <option value="Online">Online</option>
                      <option value="Busy">Busy</option>
                      <option value="Offline">Offline</option>
                      <option value="On Leave">On Leave</option>
                    </select>
                  ) : (
                    <StatusBadge status={tech.availability} />
                  )}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {tech.skills.map((s) => (
                    <span key={s.name} className="px-2 py-0.5 text-[11px] rounded bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-medium">
                      {s.name} ({s.proficiency}/5)
                    </span>
                  ))}
                </div>

                <div className="grid grid-cols-4 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-center text-xs">
                  <div><p className="text-slate-500">Active</p><p className="font-bold">{tech.activeTicketCount}/{tech.maxCapacity}</p></div>
                  <div><p className="text-slate-500">FCR</p><p className="font-bold text-emerald-600">{tech.fcrPercent}%</p></div>
                  <div><p className="text-slate-500">SLA %</p><p className="font-bold">{tech.slaCompliancePercent}%</p></div>
                  <div><p className="text-slate-500">CSAT</p><p className="font-bold text-amber-600">{tech.avgCsat}★</p></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
