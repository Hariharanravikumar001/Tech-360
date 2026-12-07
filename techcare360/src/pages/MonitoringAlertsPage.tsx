import React, { useEffect, useState } from 'react';
import { Activity, BellRing, Cpu, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import { KpiCard, LoadingSkeleton, PriorityPill, StatusBadge } from '../components/common/Badges';

interface InfraHost {
  id: string;
  host: string;
  service: string;
  cpuPercent: number;
  ramPercent: number;
  diskPercent: number;
  latencyMs: number;
  packetLossPercent: number;
  sslDaysRemaining: number;
  maintenanceMode: boolean;
  status: string;
}

interface CorrelatedAlert {
  id: string;
  groupCode: string;
  host: string;
  title: string;
  suppressedCount: number;
  severity: string;
  status: string;
  rootCauseCandidate: string;
  linkedIncidentId: string | null;
}

export const MonitoringAlertsPage: React.FC = () => {
  const { currentUser } = useAuth();
  const [hosts, setHosts] = useState<InfraHost[]>([]);
  const [alerts, setAlerts] = useState<CorrelatedAlert[]>([]);
  const [suppressedTotal, setSuppressedTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ hosts: InfraHost[]; alerts: CorrelatedAlert[]; suppressedTotal: number }>('/monitoring/overview');
      setHosts(res.hosts);
      setAlerts(res.alerts);
      setSuppressedTotal(res.suppressedTotal);
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Failed to load infrastructure telemetry.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [currentUser?.id]);

  const canAct = ['system_admin', 'support_team_lead', 'support_engineer_l2'].includes(currentUser?.roleKey || '');

  const handleToggleMaintenance = async (id: string) => {
    setErrMsg(null);
    try {
      await apiRequest(`/monitoring/hosts/${id}/maintenance`, { method: 'PATCH', body: JSON.stringify({}) });
      await loadData();
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Failed to toggle maintenance mode.');
    }
  };

  const handleAcknowledge = async (id: string) => {
    setErrMsg(null);
    try {
      await apiRequest(`/monitoring/alerts/${id}/acknowledge`, { method: 'POST', body: JSON.stringify({}) });
      await loadData();
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Failed to acknowledge alert.');
    }
  };

  const handleConvertIncident = async (id: string) => {
    setErrMsg(null);
    try {
      const res = await apiRequest<{ incident: { incidentCode: string } }>(`/monitoring/alerts/${id}/convert-incident`, {
        method: 'POST',
        body: JSON.stringify({})
      });
      setMsg(`Converted correlated alert group into Major Incident ${res.incident.incidentCode}.`);
      await loadData();
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Failed to convert alert to incident.');
    }
  };

  if (loading) return <LoadingSkeleton rows={5} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Activity className="w-5 h-5 text-blue-600" /> Infrastructure Telemetry &amp; Alert Correlation
        </h1>
        <p className="text-xs text-slate-500">
          Ingested server/network/SSL telemetry + intelligent alert noise suppression and incident conversion
        </p>
      </div>

      {errMsg && (
        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 text-xs">
          {errMsg}
        </div>
      )}
      {msg && (
        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {msg}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard label="Monitored Hosts" value={hosts.length} sublabel="CPU, RAM, Disk, Latency, SSL" icon={<Cpu className="w-5 h-5" />} accent="blue" />
        <KpiCard label="Correlated Alert Groups" value={alerts.length} sublabel={`${suppressedTotal} noisy alerts grouped`} icon={<BellRing className="w-5 h-5" />} accent="amber" />
        <KpiCard label="Degraded / Critical Hosts" value={hosts.filter((h) => h.status !== 'Healthy').length} icon={<ShieldAlert className="w-5 h-5" />} accent="rose" />
      </div>

      {/* Host Telemetry Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {hosts.map((h) => (
          <div key={h.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-mono font-bold text-sm text-slate-900 dark:text-white">{h.host}</p>
                <p className="text-slate-500">{h.service}</p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={h.status === 'Critical' ? 'FAILED' : h.status} />
                {canAct && (
                  <button
                    onClick={() => handleToggleMaintenance(h.id)}
                    className={`px-2 py-1 rounded border font-semibold ${
                      h.maintenanceMode ? 'bg-amber-100 border-amber-300 text-amber-800' : 'border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    {h.maintenanceMode ? 'In Maintenance' : 'Maint. Mode'}
                  </button>
                )}
              </div>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center pt-2 border-t border-slate-100 dark:border-slate-800">
              <div><p className="text-slate-400">CPU</p><p className="font-bold">{h.cpuPercent}%</p></div>
              <div><p className="text-slate-400">RAM</p><p className="font-bold">{h.ramPercent}%</p></div>
              <div><p className="text-slate-400">Disk</p><p className="font-bold">{h.diskPercent}%</p></div>
              <div><p className="text-slate-400">Latency</p><p className="font-bold">{h.latencyMs}ms</p></div>
              <div><p className="text-slate-400">Loss</p><p className="font-bold">{h.packetLossPercent}%</p></div>
              <div><p className="text-slate-400">SSL</p><p className="font-bold">{h.sslDaysRemaining}d</p></div>
            </div>
          </div>
        ))}
      </div>

      {/* Correlated Alerts */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white">Correlated Infrastructure Alerts</h2>
        {alerts.map((a) => (
          <div key={a.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4 text-xs">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono font-bold text-blue-600">{a.groupCode}</span>
                <PriorityPill priority={a.severity} />
                <StatusBadge status={a.status} />
                <span className="px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-semibold">
                  {a.suppressedCount} raw alerts suppressed
                </span>
              </div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">{a.title}</p>
              <p className="text-slate-500">Root Cause Candidate: {a.rootCauseCandidate}</p>
            </div>
            {canAct && (
              <div className="flex flex-wrap gap-2">
                {a.status === 'Open' && (
                  <button onClick={() => handleAcknowledge(a.id)} className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 font-semibold">
                    Acknowledge
                  </button>
                )}
                {!a.linkedIncidentId && (
                  <button onClick={() => handleConvertIncident(a.id)} className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-semibold hover:bg-rose-700">
                    Convert to Incident
                  </button>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
