import React, { useEffect, useState } from 'react';
import { BookOpen, ThumbsUp, MonitorSmartphone, Server, GitPullRequest, CheckCircle2, Plus } from 'lucide-react';
import { KnowledgeArticle, Organization, RemoteSession } from '../types/techcare';
import { apiRequest } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import { LoadingSkeleton, StatusBadge } from '../components/common/Badges';
import { useToast } from '../components/common/MotionPrimitives';

interface AssetsPayload {
  assets: Array<{
    id: string;
    assetTag: string;
    deviceType: string;
    modelName: string;
    serialNumber: string;
    osVersion?: string;
    ownerName?: string;
    warrantyExpiry?: string;
    dependentServices?: string[];
    status: string;
  }>;
  environments: Array<{ id: string; envName: string; osVersion: string; browserVersion: string; appVersion: string; networkDetails: string }>;
}

interface ChangeItem {
  id: string;
  changeCode: string;
  title: string;
  changeType: string;
  approvalStatus: string;
  scheduledWindow: string;
  rollbackPlan: string;
}

interface ServiceHealthItem {
  id: string;
  serviceName: string;
  status: string;
  lastCheckedAt: string;
}

export const KnowledgeRemoteAssetsPage: React.FC<{ section: 'knowledge' | 'remote-support' | 'assets' | 'changes' }> = ({
  section
}) => {
  const { currentUser } = useAuth();
  const { pushToast } = useToast();
  const [articles, setArticles] = useState<KnowledgeArticle[]>([]);
  const [sessions, setSessions] = useState<RemoteSession[]>([]);
  const [assetsData, setAssetsData] = useState<AssetsPayload | null>(null);
  const [orgs, setOrgs] = useState<Organization[]>([]);
  const [changes, setChanges] = useState<ChangeItem[]>([]);
  const [serviceHealth, setServiceHealth] = useState<ServiceHealthItem[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);

  // KB creation
  const [kbTitle, setKbTitle] = useState('');
  const [kbCat, setKbCat] = useState('Networking');
  const [kbTags, setKbTags] = useState('');
  const [kbContent, setKbContent] = useState('');

  // Remote session resolution notes
  const [remNotes, setRemNotes] = useState<Record<string, string>>({});

  // Asset & Environment creation
  const [astTag, setAstTag] = useState('');
  const [astModel, setAstModel] = useState('');
  const [astType, setAstType] = useState('Server');
  const [astOrg, setAstOrg] = useState('org-2');
  const [envName, setEnvName] = useState('');
  const [envOs, setEnvOs] = useState('');
  const [envApp, setEnvApp] = useState('');

  // Change request creation
  const [chgTitle, setChgTitle] = useState('');
  const [chgType, setChgType] = useState('Normal');
  const [chgWindow, setChgWindow] = useState('Sunday 02:00 UTC');
  const [chgRollback, setChgRollback] = useState('');

  const isStaff = ['system_admin', 'support_team_lead', 'support_agent_l1', 'support_engineer_l2'].includes(currentUser?.roleKey || '');
  const canEngineer = ['system_admin', 'support_team_lead', 'support_engineer_l2'].includes(currentUser?.roleKey || '');

  const loadSection = async () => {
    setLoading(true);
    try {
      if (section === 'knowledge') {
        setArticles(await apiRequest<KnowledgeArticle[]>(`/knowledge/articles?q=${encodeURIComponent(query)}`));
      } else if (section === 'remote-support') {
        setSessions(await apiRequest<RemoteSession[]>('/remote-support/sessions'));
      } else if (section === 'assets') {
        const [ast, svc, orgList] = await Promise.all([
          apiRequest<AssetsPayload>('/assets'),
          apiRequest<ServiceHealthItem[]>('/service-health'),
          apiRequest<Organization[]>('/organizations')
        ]);
        setAssetsData(ast);
        setServiceHealth(svc);
        setOrgs(orgList);
      } else if (section === 'changes') {
        setChanges(await apiRequest<ChangeItem[]>('/changes'));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSection();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [section, currentUser?.id]);

  const safeRun = async (fn: () => Promise<void>) => {
    try {
      await fn();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Request failed.', 'error');
    }
  };

  const handleVote = (id: string, helpful: boolean) =>
    safeRun(async () => {
      await apiRequest(`/knowledge/articles/${id}/vote`, { method: 'POST', body: JSON.stringify({ helpful }) });
      await loadSection();
    });

  const handleCreateKb = (e: React.FormEvent) => {
    e.preventDefault();
    if (!kbTitle.trim() || !kbContent.trim()) return;
    return safeRun(async () => {
      await apiRequest('/knowledge/articles', {
        method: 'POST',
        body: JSON.stringify({ title: kbTitle, category: kbCat, tags: kbTags, contentMarkdown: kbContent })
      });
      setKbTitle('');
      setKbTags('');
      setKbContent('');
      pushToast('Knowledge article saved.', 'success');
      await loadSection();
    });
  };

  const handlePublishKb = (id: string) =>
    safeRun(async () => {
      await apiRequest(`/knowledge/articles/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ approvalStatus: 'Published' })
      });
      pushToast('Knowledge article published.', 'success');
      await loadSection();
    });

  const handleConsent = (id: string) =>
    safeRun(async () => {
      await apiRequest(`/remote-support/sessions/${id}/consent`, { method: 'POST', body: JSON.stringify({}) });
      pushToast('Remote support consent recorded.', 'success');
      await loadSection();
    });

  const handleCompleteRemote = (id: string) =>
    safeRun(async () => {
      await apiRequest(`/remote-support/sessions/${id}/complete`, {
        method: 'POST',
        body: JSON.stringify({ resolutionNotes: remNotes[id] || 'Completed remote troubleshooting session.' })
      });
      pushToast('Remote session closed.', 'success');
      await loadSection();
    });

  const handleServiceHealth = (serviceId: string, status: string) =>
    safeRun(async () => {
      await apiRequest(`/service-health/${serviceId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status })
      });
      await loadSection();
    });

  const handleCreateAsset = (e: React.FormEvent) => {
    e.preventDefault();
    if (!astTag.trim() || !astModel.trim()) return;
    return safeRun(async () => {
      await apiRequest('/assets', {
        method: 'POST',
        body: JSON.stringify({ assetTag: astTag, organizationId: astOrg, deviceType: astType, modelName: astModel })
      });
      setAstTag('');
      setAstModel('');
      pushToast('Asset registered in CMDB.', 'success');
      await loadSection();
    });
  };

  const handleCreateEnv = (e: React.FormEvent) => {
    e.preventDefault();
    if (!envName.trim()) return;
    return safeRun(async () => {
      await apiRequest('/environments', {
        method: 'POST',
        body: JSON.stringify({ organizationId: astOrg, envName, osVersion: envOs, appVersion: envApp })
      });
      setEnvName('');
      setEnvOs('');
      setEnvApp('');
      pushToast('Customer environment recorded.', 'success');
      await loadSection();
    });
  };

  const handleCreateChange = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chgTitle.trim() || !chgRollback.trim()) return;
    return safeRun(async () => {
      await apiRequest('/changes', {
        method: 'POST',
        body: JSON.stringify({ title: chgTitle, changeType: chgType, scheduledWindow: chgWindow, rollbackPlan: chgRollback })
      });
      setChgTitle('');
      setChgRollback('');
      pushToast('Change request submitted for CAB review.', 'success');
      await loadSection();
    });
  };

  const handleApproveChange = (id: string, decision: 'Approved' | 'Rejected') =>
    safeRun(async () => {
      await apiRequest(`/changes/${id}/approve`, { method: 'POST', body: JSON.stringify({ decision }) });
      pushToast(`Change request ${decision.toLowerCase()}.`, 'success');
      await loadSection();
    });

  if (loading) return <LoadingSkeleton rows={4} />;

  if (section === 'knowledge') {
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-blue-600" /> Knowledge Base &amp; Self-Service Portal
            </h1>
            <p className="text-xs text-slate-500">Step-by-step troubleshooting guides used for ticket deflection</p>
          </div>
          <div className="flex gap-2">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search articles..."
              className="px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
            />
            <button onClick={loadSection} className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 text-white">
              Search
            </button>
          </div>
        </div>

        {isStaff && (
          <form onSubmit={handleCreateKb} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2.5 text-xs">
            <p className="font-bold">Author Knowledge Article</p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              <input required value={kbTitle} onChange={(e) => setKbTitle(e.target.value)} placeholder="Article title *" className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
              <select value={kbCat} onChange={(e) => setKbCat(e.target.value)} className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
                <option value="Networking">Networking</option>
                <option value="Security">Security</option>
                <option value="Application">Application</option>
              </select>
              <input value={kbTags} onChange={(e) => setKbTags(e.target.value)} placeholder="Tags (comma separated)" className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <textarea required rows={2} value={kbContent} onChange={(e) => setKbContent(e.target.value)} placeholder="Step-by-step troubleshooting solution..." className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            <button type="submit" className="inline-flex items-center gap-1 px-4 py-1.5 rounded-lg bg-blue-600 text-white font-semibold">
              <Plus className="w-3.5 h-3.5" /> Submit Article
            </button>
          </form>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {articles.map((art) => (
            <div key={art.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono font-bold text-blue-600">{art.articleCode} · {art.category}</span>
                <span className="text-slate-500">v{art.version} · {art.approvalStatus}</span>
              </div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">{art.title}</h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 whitespace-pre-line">{art.contentMarkdown}</p>
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  {['system_admin', 'support_team_lead'].includes(currentUser?.roleKey || '') && art.approvalStatus !== 'Published' && (
                    <button onClick={() => handlePublishKb(art.id)} className="px-2.5 py-1 rounded bg-blue-600 text-white font-semibold">
                      Approve &amp; Publish
                    </button>
                  )}
                </div>
                <button
                  onClick={() => handleVote(art.id, true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-semibold"
                >
                  <ThumbsUp className="w-3.5 h-3.5" /> Helpful ({art.helpfulYes})
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (section === 'remote-support') {
    return (
      <div className="space-y-5">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <MonitorSmartphone className="w-5 h-5 text-indigo-600" /> Zoho Assist Remote Support Sessions
          </h1>
          <p className="text-xs text-slate-500">
            Authorized remote troubleshooting with mandatory customer consent verification before access
          </p>
        </div>
        <div className="space-y-3">
          {sessions.map((s) => (
            <div key={s.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-indigo-600">{s.assistSessionId}</span>
                    <span className="text-xs font-semibold">Ticket {s.ticketNumber}</span>
                    <StatusBadge status={s.customerConsented ? 'Approved' : 'Pending'} />
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    Status: {s.status} · Session URL: <span className="font-mono">{s.joinUrl}</span>
                  </p>
                </div>
                {!s.customerConsented ? (
                  <button
                    onClick={() => handleConsent(s.id)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
                  >
                    <CheckCircle2 className="w-4 h-4" /> Confirm Customer Consent
                  </button>
                ) : (
                  <span className="text-xs font-semibold text-emerald-600">
                    Consented {s.consentedAt ? `at ${new Date(s.consentedAt).toLocaleTimeString()}` : ''}
                  </span>
                )}
              </div>

              {s.customerConsented && s.status !== 'Completed' && isStaff && (
                <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <input
                    value={remNotes[s.id] || ''}
                    onChange={(e) => setRemNotes((prev) => ({ ...prev, [s.id]: e.target.value }))}
                    placeholder="Record technical resolution notes..."
                    className="flex-1 min-w-[200px] px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                  <button
                    onClick={() => handleCompleteRemote(s.id)}
                    className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-indigo-600 text-white"
                  >
                    Complete &amp; Log Notes
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (section === 'assets' && assetsData) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Server className="w-5 h-5 text-blue-600" /> Service Health, Customer Environments &amp; IT Assets (CIs)
          </h1>
          <p className="text-xs text-slate-500">Track supported infrastructure, configuration items, and live service status</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {serviceHealth.map((svc) => (
            <div key={svc.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2">
              <p className="text-xs font-bold text-slate-800 dark:text-slate-200">{svc.serviceName}</p>
              {canEngineer ? (
                <select
                  value={svc.status}
                  onChange={(e) => handleServiceHealth(svc.id, e.target.value)}
                  className="w-full px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                >
                  <option value="Operational">Operational</option>
                  <option value="Degraded">Degraded</option>
                  <option value="Partial Outage">Partial Outage</option>
                  <option value="Major Outage">Major Outage</option>
                  <option value="Maintenance">Maintenance</option>
                </select>
              ) : (
                <StatusBadge status={svc.status} />
              )}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
            <h2 className="text-sm font-bold">Configuration Items &amp; Assets</h2>
            {canEngineer && (
              <form onSubmit={handleCreateAsset} className="grid grid-cols-2 gap-2 text-xs pb-2 border-b border-slate-100 dark:border-slate-800">
                <input required value={astTag} onChange={(e) => setAstTag(e.target.value)} placeholder="Asset Tag (CI-...) *" className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
                <input required value={astModel} onChange={(e) => setAstModel(e.target.value)} placeholder="Model / App *" className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
                <select value={astOrg} onChange={(e) => setAstOrg(e.target.value)} className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
                  {orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                </select>
                <div className="flex gap-1">
                  <select value={astType} onChange={(e) => setAstType(e.target.value)} className="flex-1 px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
                    <option value="Server">Server</option>
                    <option value="Firewall">Firewall</option>
                    <option value="Router">Router</option>
                    <option value="SaaS App">SaaS App</option>
                  </select>
                  <button type="submit" className="px-3 py-1.5 rounded bg-blue-600 text-white font-semibold">Add</button>
                </div>
              </form>
            )}
            {assetsData.assets.map((a) => (
              <div key={a.id} className="text-xs border-b border-slate-100 dark:border-slate-800 pb-2.5 space-y-1">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold">{a.assetTag} · {a.modelName}</p>
                    <p className="text-slate-500">
                      {a.deviceType} · OS: {a.osVersion || 'N/A'} · Owner: {a.ownerName || 'IT Ops'} · Warranty: {a.warrantyExpiry || 'N/A'}
                    </p>
                  </div>
                  <StatusBadge status={a.status} />
                </div>
                {a.dependentServices && a.dependentServices.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    <span className="text-[10px] font-bold text-slate-400">Impacts:</span>
                    {a.dependentServices.map((svc) => (
                      <span key={svc} className="px-1.5 py-0.5 text-[10px] rounded bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-medium">
                        {svc}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
            <h2 className="text-sm font-bold">Customer Technical Environments</h2>
            {canEngineer && (
              <form onSubmit={handleCreateEnv} className="grid grid-cols-2 gap-2 text-xs pb-2 border-b border-slate-100 dark:border-slate-800">
                <input required value={envName} onChange={(e) => setEnvName(e.target.value)} placeholder="Environment name *" className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
                <input value={envApp} onChange={(e) => setEnvApp(e.target.value)} placeholder="App version" className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
                <input value={envOs} onChange={(e) => setEnvOs(e.target.value)} placeholder="OS / Runtime" className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
                <button type="submit" className="px-3 py-1.5 rounded bg-blue-600 text-white font-semibold">Save Env</button>
              </form>
            )}
            {assetsData.environments.map((e) => (
              <div key={e.id} className="text-xs border-b border-slate-100 dark:border-slate-800 pb-2 space-y-0.5">
                <p className="font-semibold">{e.envName} ({e.appVersion || 'v1'})</p>
                <p className="text-slate-500">OS: {e.osVersion || 'N/A'} · Browser: {e.browserVersion || 'N/A'}</p>
                <p className="text-slate-500">Network: {e.networkDetails || 'Standard'}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <GitPullRequest className="w-5 h-5 text-blue-600" /> Change &amp; Release Management
        </h1>
        <p className="text-xs text-slate-500">Approved maintenance windows, rollback plans &amp; CAB approvals</p>
      </div>

      {canEngineer && (
        <form onSubmit={handleCreateChange} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2.5 text-xs">
          <p className="font-bold">Submit Change Request</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            <input required value={chgTitle} onChange={(e) => setChgTitle(e.target.value)} placeholder="Change title *" className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            <select value={chgType} onChange={(e) => setChgType(e.target.value)} className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
              <option value="Standard">Standard</option>
              <option value="Normal">Normal</option>
              <option value="Emergency">Emergency</option>
            </select>
            <input value={chgWindow} onChange={(e) => setChgWindow(e.target.value)} placeholder="Maintenance window" className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          </div>
          <div className="flex flex-wrap gap-2">
            <input required value={chgRollback} onChange={(e) => setChgRollback(e.target.value)} placeholder="Rollback plan *" className="flex-1 min-w-[200px] px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            <button type="submit" className="px-4 py-1.5 rounded-lg bg-blue-600 text-white font-semibold">Submit Change</button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {changes.map((c) => (
          <div key={c.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-blue-600">{c.changeCode}</span>
                <span className="text-xs px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800">{c.changeType}</span>
                <StatusBadge status={c.approvalStatus} />
              </div>
              <p className="text-sm font-bold">{c.title}</p>
              <p className="text-xs text-slate-500">Window: {c.scheduledWindow} · Rollback: {c.rollbackPlan}</p>
            </div>
            {['system_admin', 'support_team_lead'].includes(currentUser?.roleKey || '') && c.approvalStatus === 'Pending' && (
              <div className="flex gap-2">
                <button onClick={() => handleApproveChange(c.id, 'Approved')} className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 text-white">
                  Approve Change
                </button>
                <button onClick={() => handleApproveChange(c.id, 'Rejected')} className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700">
                  Reject
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
