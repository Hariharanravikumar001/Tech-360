import React, { useEffect, useState } from 'react';
import { BarChart3, Download, RefreshCw, Activity, Bell, ShieldCheck, Database, AlertCircle } from 'lucide-react';
import {
  AnalyticsPerformance, AuditLogItem, CustomerReportJob, IntegrationLog,
  IntegrationServiceHealth, NotificationItem, SyncCheckpoint, WorkflowExecutionLog
} from '../types/techcare';
import { apiRequest, getAuthToken } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import { KpiCard, LoadingSkeleton, StatusBadge } from '../components/common/Badges';
import { IntegrationStatusBadge } from '../components/common/MotionPrimitives';

interface CatalystDbStatus {
  projectId: string;
  projectName: string;
  dataCenter: string;
  localPersistPath: string;
  initialized: boolean;
  availableTables: string[];
  expectedTables?: string[];
  syncedRowCount: number;
  lastSyncAt: string | null;
  cacheStorage?: {
    active: boolean;
    segmentName: string | null;
    chunkCount: number;
    writeCount: number;
    lastCacheSyncAt: string | null;
    lastCacheHydratedAt: string | null;
    lastCacheError: string | null;
  };
  recordCounts: Record<string, number>;
}

export const GovernanceAnalyticsPage: React.FC<{ section: 'reports' | 'integrations' | 'notifications' | 'audit-logs' }> = ({
  section
}) => {
  const { currentUser } = useAuth();
  const [analytics, setAnalytics] = useState<AnalyticsPerformance | null>(null);
  const [services, setServices] = useState<IntegrationServiceHealth[]>([]);
  const [intLogs, setIntLogs] = useState<IntegrationLog[]>([]);
  const [checkpoints, setCheckpoints] = useState<SyncCheckpoint[]>([]);
  const [wfExecs, setWfExecs] = useState<WorkflowExecutionLog[]>([]);
  const [reportJobs, setReportJobs] = useState<CustomerReportJob[]>([]);
  const [catalystDb, setCatalystDb] = useState<CatalystDbStatus | null>(null);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [configTarget, setConfigTarget] = useState<IntegrationServiceHealth | null>(null);
  const [cfgDc, setCfgDc] = useState('in');
  const [cfgOrgId, setCfgOrgId] = useState('');
  const [cfgWorkspaceId, setCfgWorkspaceId] = useState('');
  const [cfgPortalId, setCfgPortalId] = useState('');
  const [cfgClientId, setCfgClientId] = useState('');
  const [cfgClientSecret, setCfgClientSecret] = useState('');
  const [cfgRefreshToken, setCfgRefreshToken] = useState('');
  const [cfgAccessToken, setCfgAccessToken] = useState('');
  const [cfgWebhookUrl, setCfgWebhookUrl] = useState('');
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSection = async () => {
    setLoading(true);
    setError(null);
    try {
      if (section === 'reports') {
        const [anRes, jobsRes] = await Promise.all([
          apiRequest<AnalyticsPerformance>('/analytics/performance'),
          apiRequest<CustomerReportJob[]>('/reports/jobs').catch(() => [])
        ]);
        setAnalytics(anRes);
        setReportJobs(jobsRes);
      } else if (section === 'integrations') {
        const [res, dbRes] = await Promise.all([
          apiRequest<{
            services: IntegrationServiceHealth[];
            logs: IntegrationLog[];
            syncCheckpoints?: SyncCheckpoint[];
            workflowExecutionLogs?: WorkflowExecutionLog[];
          }>('/integrations/health'),
          apiRequest<CatalystDbStatus>('/integrations/catalyst-db')
        ]);
        setServices(res.services);
        setIntLogs(res.logs);
        setCheckpoints(res.syncCheckpoints || []);
        setWfExecs(res.workflowExecutionLogs || []);
        setCatalystDb(dbRes);
      } else if (section === 'notifications') {
        setNotifications(await apiRequest<NotificationItem[]>('/notifications'));
      } else if (section === 'audit-logs') {
        setAuditLogs(await apiRequest<AuditLogItem[]>('/audit/logs'));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load governance & analytics data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSection();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [section, currentUser?.id]);

  const handleRetryLog = async (id: string) => {
    setError(null);
    try {
      await apiRequest(`/integrations/logs/${id}/retry`, { method: 'POST', body: JSON.stringify({}) });
      await loadSection();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to retry integration log.');
    }
  };

  const handleCatalystSync = async () => {
    setError(null);
    try {
      const res = await apiRequest<{ message: string }>('/integrations/catalyst-db/sync', {
        method: 'POST',
        body: JSON.stringify({})
      });
      setSyncMessage(res.message);
      await loadSection();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Catalyst DB sync failed.');
    }
  };

  const handleMarkRead = async (id: string) => {
    setError(null);
    try {
      await apiRequest(`/notifications/${id}/read`, { method: 'PATCH', body: JSON.stringify({}) });
      await loadSection();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to mark notification as read.');
    }
  };

  const handleMarkAllRead = async () => {
    setError(null);
    try {
      await apiRequest('/notifications/mark-all-read', { method: 'POST', body: JSON.stringify({}) });
      await loadSection();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to mark all notifications as read.');
    }
  };

  const handleDownloadCsv = async () => {
    setError(null);
    try {
      const base = window.location.hostname.includes('catalystserverless')
        ? '/server/techcare_api/api/v1'
        : '/api/v1';
      const token = getAuthToken();
      const res = await fetch(`${base}/analytics/export`, {
        headers: token ? { 'X-TechCare-Token': token } : {}
      });
      if (!res.ok) {
        throw new Error(`Export failed with HTTP ${res.status}`);
      }
      const csv = await res.text();
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'techcare360-tickets-report.csv';
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to export CSV report.');
    }
  };

  if (loading) return <LoadingSkeleton rows={5} />;

  const errorBanner = error ? (
    <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
      <AlertCircle className="w-4 h-4 shrink-0" /> {error}
    </div>
  ) : null;

  if (section === 'reports' && !analytics && errorBanner) {
    return <div className="space-y-4">{errorBanner}</div>;
  }

  if (section === 'reports' && analytics) {
    const { kpis, byCategory, byPriority } = analytics;
    return (
      <div className="space-y-6">
        {errorBanner}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-blue-600" /> Support KPIs &amp; Zoho Analytics Reporting
            </h1>
            <p className="text-xs text-slate-500">Executive metrics: FRT, MTTR, FCR, SLA compliance, CSAT &amp; reopen rate</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {['system_admin', 'support_team_lead', 'customer_success_exec', 'finance_exec'].includes(currentUser?.roleKey || '') && (
              <button
                onClick={async () => {
                  await apiRequest('/reports/jobs', {
                    method: 'POST',
                    body: JSON.stringify({ organizationId: 'org-2', reportType: 'Monthly SLA & Health', periodLabel: 'Dec 2026' })
                  });
                  await loadSection();
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700"
              >
                + Generate Customer Report
              </button>
            )}
            {['system_admin', 'support_team_lead', 'customer_success_exec', 'finance_exec', 'read_only_manager'].includes(currentUser?.roleKey || '') && (
              <button
                onClick={handleDownloadCsv}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white dark:bg-slate-800"
              >
                <Download className="w-4 h-4" /> Export CSV Report
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard label="SLA Compliance" value={`${kpis.slaCompliancePercent}%`} sublabel={`${kpis.breachedTickets} breached`} icon={<BarChart3 className="w-5 h-5" />} accent="emerald" />
          <KpiCard label="Mean Time to Resolve" value={`${kpis.avgMttrMins} mins`} sublabel={`Avg FRT ${kpis.avgFrtMins} mins`} icon={<Activity className="w-5 h-5" />} accent="blue" />
          <KpiCard label="First Contact Resolution" value={`${kpis.fcrPercent}%`} sublabel={`Reopen rate ${kpis.reopenRatePercent}%`} icon={<ShieldCheck className="w-5 h-5" />} accent="indigo" />
          <KpiCard label="Overall CSAT" value={`${kpis.csatScore} / 5.0`} sublabel={`Escalation rate ${kpis.escalationRatePercent}%`} icon={<BarChart3 className="w-5 h-5" />} accent="amber" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
            <h2 className="text-sm font-bold">Tickets by Category</h2>
            {Object.entries(byCategory).map(([cat, count]) => (
              <div key={cat} className="space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="font-medium">{cat}</span>
                  <span className="font-bold">{count}</span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-blue-600"
                    style={{ width: `${Math.min(100, Math.round((count / Math.max(1, kpis.totalTickets)) * 100))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
            <h2 className="text-sm font-bold">Tickets by Priority</h2>
            {Object.entries(byPriority).map(([prio, count]) => (
              <div key={prio} className="space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="font-medium">{prio}</span>
                  <span className="font-bold">{count}</span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-indigo-600"
                    style={{ width: `${Math.min(100, Math.round((count / Math.max(1, kpis.totalTickets)) * 100))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {reportJobs.length > 0 && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2.5 text-xs">
            <h2 className="text-sm font-bold">Generated Customer Service Report Jobs</h2>
            {reportJobs.map((rj) => (
              <div key={rj.id} className="flex flex-wrap items-center justify-between gap-2 py-1.5 border-b border-slate-100 dark:border-slate-800 last:border-0">
                <span><strong>{rj.organizationName}</strong> · {rj.reportType} ({rj.periodLabel})</span>
                <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-semibold">{rj.status}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (section === 'integrations') {
    return (
      <div className="space-y-6">
        {errorBanner}
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Activity className="w-5 h-5 text-blue-600" /> TechCare 360 Integrations &amp; Catalyst Cloud Storage
          </h1>
          <p className="text-xs text-slate-500">
            Configure external Zoho connectors server-side, run live OAuth API probes, and monitor Catalyst Data Store persistence
          </p>
        </div>

        {catalystDb && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Database className="w-5 h-5 text-blue-600" />
                <div>
                  <h2 className="text-sm font-bold">
                    Zoho Catalyst Cloud Storage ({catalystDb.projectName} · .{catalystDb.dataCenter})
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Project ID: {catalystDb.projectId} · Cloud Cache:{' '}
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                      {catalystDb.cacheStorage?.active
                        ? `Active (${catalystDb.cacheStorage.segmentName || 'Default'} · ${catalystDb.cacheStorage.writeCount} writes)`
                        : 'Local / Standby'}
                    </span>{' '}
                    · Data Store Tables: {catalystDb.availableTables.length}/
                    {catalystDb.expectedTables?.length || 29} · Synced Rows: {catalystDb.syncedRowCount}
                  </p>
                </div>
              </div>
              {currentUser?.roleKey === 'system_admin' && (
                <button
                  onClick={handleCatalystSync}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Persist &amp; Sync Catalyst DB
                </button>
              )}
            </div>
            {syncMessage && <p className="text-xs text-blue-600 dark:text-blue-400">{syncMessage}</p>}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 text-center text-xs">
              {Object.entries(catalystDb.recordCounts).map(([table, count]) => (
                <div key={table} className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/70">
                  <p className="text-[10px] text-slate-500 truncate">{table}</p>
                  <p className="font-bold text-sm">{count}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {services.map((svc) => (
            <div key={svc.serviceName} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-bold">{svc.productLabel || svc.serviceName}</p>
                  <p className="text-[11px] font-mono text-slate-400">{svc.serviceName}</p>
                </div>
                <IntegrationStatusBadge status={svc.connectionStatus} />
              </div>
              {svc.purpose && <p className="text-slate-600 leading-relaxed">{svc.purpose}</p>}
              {svc.configurationHint && svc.connectionStatus !== 'LIVE' && (
                <p className="text-[11px] text-amber-800 bg-amber-50 p-2 rounded-lg border border-amber-100">
                  {svc.configurationHint}
                </p>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <p className="text-[11px] text-slate-500">
                  Status: <strong>{svc.status}</strong> · {svc.pendingRetries} retries · {svc.failedCount} failed
                </p>
                {currentUser?.roleKey === 'system_admin' && svc.serviceName !== 'ZOHO_CATALYST' && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setConfigTarget(svc);
                        setCfgDc('in');
                        setCfgOrgId('');
                        setCfgWorkspaceId('');
                        setCfgPortalId('');
                        setCfgClientId('');
                        setCfgClientSecret('');
                        setCfgRefreshToken('');
                        setCfgAccessToken('');
                        setCfgWebhookUrl('');
                      }}
                      className="px-2 py-1 rounded border border-slate-300 text-[11px] font-semibold hover:bg-slate-100"
                    >
                      Configure
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        setSyncMessage(null);
                        setError(null);
                        try {
                          const res = await apiRequest<{ ok: boolean; httpStatus: number; message: string; mode: string }>(
                            `/integrations/${svc.serviceName}/test`,
                            { method: 'POST', body: JSON.stringify({}) }
                          );
                          setSyncMessage(`${svc.productLabel}: ${res.message} (Mode: ${res.mode})`);
                          await loadSection();
                        } catch (err) {
                          setError(err instanceof Error ? err.message : 'Live connection probe failed.');
                        }
                      }}
                      className="px-2 py-1 rounded bg-blue-600 text-white text-[11px] font-semibold hover:bg-blue-700"
                    >
                      Test Live
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {configTarget && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setError(null);
              try {
                await apiRequest(`/integrations/${configTarget.serviceName}/configure`, {
                  method: 'POST',
                  body: JSON.stringify({
                    dc: cfgDc,
                    orgId: cfgOrgId,
                    workspaceId: cfgWorkspaceId,
                    portalId: cfgPortalId,
                    clientId: cfgClientId,
                    clientSecret: cfgClientSecret,
                    refreshToken: cfgRefreshToken,
                    accessToken: cfgAccessToken,
                    webhookUrl: cfgWebhookUrl
                  })
                });
                setSyncMessage(`Saved server-side OAuth credentials for ${configTarget.productLabel}. Click "Test Live" to verify HTTP 2xx connection.`);
                setConfigTarget(null);
                await loadSection();
              } catch (err) {
                setError(err instanceof Error ? err.message : 'Failed to save connector credentials.');
              }
            }}
            className="bg-white border border-blue-200 rounded-xl p-5 space-y-3 text-xs shadow-sm"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">
                Configure {configTarget.productLabel} ({configTarget.serviceName})
              </h2>
              <button type="button" onClick={() => setConfigTarget(null)} className="text-slate-500 hover:text-slate-900 font-semibold">
                Cancel
              </button>
            </div>
            <p className="text-slate-500">
              Credentials are stored strictly server-side in Catalyst and never exposed back to client browsers.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <select value={cfgDc} onChange={(e) => setCfgDc(e.target.value)} className="px-3 py-2 rounded-lg border border-slate-300 bg-white">
                <option value="in">India (.in)</option>
                <option value="com">US (.com)</option>
                <option value="eu">Europe (.eu)</option>
                <option value="au">Australia (.com.au)</option>
              </select>
              <input value={cfgOrgId} onChange={(e) => setCfgOrgId(e.target.value)} placeholder="Zoho Org ID (Desk / Books / Billing)" className="px-3 py-2 rounded-lg border border-slate-300" />
              <input value={cfgWorkspaceId} onChange={(e) => setCfgWorkspaceId(e.target.value)} placeholder="Analytics Workspace ID (if applicable)" className="px-3 py-2 rounded-lg border border-slate-300" />
              <input value={cfgPortalId} onChange={(e) => setCfgPortalId(e.target.value)} placeholder="Projects Portal ID (if applicable)" className="px-3 py-2 rounded-lg border border-slate-300" />
              <input value={cfgClientId} onChange={(e) => setCfgClientId(e.target.value)} placeholder="Zoho OAuth Client ID" className="px-3 py-2 rounded-lg border border-slate-300" />
              <input type="password" value={cfgClientSecret} onChange={(e) => setCfgClientSecret(e.target.value)} placeholder="Zoho OAuth Client Secret" className="px-3 py-2 rounded-lg border border-slate-300" />
              <input type="password" value={cfgRefreshToken} onChange={(e) => setCfgRefreshToken(e.target.value)} placeholder="OAuth Refresh Token" className="px-3 py-2 rounded-lg border border-slate-300" />
              <input type="password" value={cfgAccessToken} onChange={(e) => setCfgAccessToken(e.target.value)} placeholder="Direct Access Token (optional)" className="px-3 py-2 rounded-lg border border-slate-300" />
              <input value={cfgWebhookUrl} onChange={(e) => setCfgWebhookUrl(e.target.value)} placeholder="Webhook URL (Cliq / Flow)" className="px-3 py-2 rounded-lg border border-slate-300" />
            </div>
            <button type="submit" className="px-4 py-2 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700">
              Save Credentials Server-Side
            </button>
          </form>
        )}

        {(checkpoints.length > 0 || wfExecs.length > 0) && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2">
              <h2 className="text-sm font-bold">Scheduled Sync Checkpoints</h2>
              {checkpoints.map((cp) => (
                <div key={cp.id} className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800 last:border-0">
                  <span><strong>{cp.serviceName}</strong> ({cp.entityType}) · {cp.recordsSynced} synced</span>
                  <StatusBadge status={cp.status === 'OK' ? 'Approved' : cp.status} />
                </div>
              ))}
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2">
              <h2 className="text-sm font-bold">Workflow Execution Logs</h2>
              {wfExecs.map((w) => (
                <div key={w.id} className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800 last:border-0">
                  <span><strong>{w.ruleName}</strong> · {w.entityRef}</span>
                  <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-semibold">{w.outcome}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-3 px-4">Service</th>
                <th className="py-3 px-4">Operation</th>
                <th className="py-3 px-4">Correlation ID</th>
                <th className="py-3 px-4">HTTP</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {intLogs.map((log) => (
                <tr key={log.id}>
                  <td className="py-2.5 px-4 font-semibold">{log.serviceName}</td>
                  <td className="py-2.5 px-4">{log.operation}</td>
                  <td className="py-2.5 px-4 font-mono">{log.correlationId}</td>
                  <td className="py-2.5 px-4">{log.httpStatus}</td>
                  <td className="py-2.5 px-4"><StatusBadge status={log.status} /></td>
                  <td className="py-2.5 px-4">
                    {(log.status === 'PENDING_RETRY' || log.status === 'FAILED') &&
                      currentUser?.roleKey === 'system_admin' && (
                        <button
                          onClick={() => handleRetryLog(log.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-blue-600 text-white font-semibold"
                        >
                          <RefreshCw className="w-3 h-3" /> Retry Now
                        </button>
                      )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (section === 'notifications') {
    const unreadCount = notifications.filter((n) => !n.isRead).length;
    return (
      <div className="space-y-4">
        {errorBanner}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Bell className="w-5 h-5 text-blue-600" /> Notification Center
          </h1>
          {unreadCount > 0 && (
            <button
              onClick={handleMarkAllRead}
              className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700"
            >
              Mark All Read ({unreadCount})
            </button>
          )}
        </div>
        {notifications.length === 0 ? (
          <p className="text-xs text-slate-500">All caught up! No notifications for this user.</p>
        ) : (
          <div className="space-y-2.5">
            {notifications.map((n) => (
              <div
                key={n.id}
                className={`p-4 rounded-xl border flex flex-wrap items-center justify-between gap-3 ${
                  n.isRead
                    ? 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 opacity-75'
                    : 'bg-blue-50/60 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800'
                }`}
              >
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">{n.title}</p>
                  <p className="text-xs text-slate-600 dark:text-slate-300">{n.message}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">{new Date(n.createdAt).toLocaleString()}</p>
                </div>
                {!n.isRead && (
                  <button
                    onClick={() => handleMarkRead(n.id)}
                    className="px-3 py-1 text-xs font-semibold rounded-lg bg-blue-600 text-white"
                  >
                    Mark Read
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {errorBanner}
      <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
        <ShieldCheck className="w-5 h-5 text-blue-600" /> Security &amp; Audit Logs
      </h1>
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800">
            <tr>
              <th className="py-3 px-4">Timestamp</th>
              <th className="py-3 px-4">Actor</th>
              <th className="py-3 px-4">Action</th>
              <th className="py-3 px-4">Entity</th>
              <th className="py-3 px-4">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {auditLogs.map((log) => (
              <tr key={log.id}>
                <td className="py-2.5 px-4 whitespace-nowrap text-slate-500">{new Date(log.createdAt).toLocaleString()}</td>
                <td className="py-2.5 px-4 font-semibold">{log.actorName} ({log.actorRole})</td>
                <td className="py-2.5 px-4 font-mono text-blue-600">{log.action}</td>
                <td className="py-2.5 px-4">{log.entityType} #{log.entityId}</td>
                <td className="py-2.5 px-4 text-slate-600 dark:text-slate-300">{log.details}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
