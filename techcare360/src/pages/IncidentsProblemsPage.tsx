import React, { useEffect, useState } from 'react';
import { ShieldAlert, Wrench, BookMarked, Bug, Sparkles, Plus, Link2, CheckCircle2 } from 'lucide-react';
import { Incident, KnownError, ProblemRecord } from '../types/techcare';
import { apiRequest, apiRequestWithMeta } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import { LoadingSkeleton, PriorityPill, StatusBadge } from '../components/common/Badges';
import { useToast } from '../components/common/MotionPrimitives';

interface DefectRecord {
  id: string;
  title: string;
  deskTicketId: string;
  reproSteps: string;
  environmentSnapshot?: string;
  projectsTaskId: string;
  verificationStatus: string;
}

export const IncidentsProblemsPage: React.FC<{ initialTab?: 'incidents' | 'problems' }> = ({ initialTab = 'incidents' }) => {
  const { currentUser } = useAuth();
  const { pushToast } = useToast();
  const [tab, setTab] = useState<'incidents' | 'problems' | 'kedb' | 'defects'>(initialTab);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [clusters, setClusters] = useState<Array<{ clusterKey: string; ticketNumbers: string[]; suggestion: string }>>([]);
  const [problems, setProblems] = useState<ProblemRecord[]>([]);
  const [knownErrors, setKnownErrors] = useState<KnownError[]>([]);
  const [defects, setDefects] = useState<DefectRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  // Incident form & war room inputs
  const [warRoomNotes, setWarRoomNotes] = useState<Record<string, string>>({});
  const [linkTicketInputs, setLinkTicketInputs] = useState<Record<string, string>>({});
  const [newIncTitle, setNewIncTitle] = useState('');
  const [newIncDesc, setNewIncDesc] = useState('');
  const [newIncSeverity, setNewIncSeverity] = useState<'SEV1' | 'SEV2' | 'SEV3'>('SEV2');

  // Problem & 5-Whys RCA form state
  const [newPrbTitle, setNewPrbTitle] = useState('');
  const [newPrbCategory, setNewPrbCategory] = useState('Networking');
  const [createProjTask, setCreateProjTask] = useState(true);
  const [rcaProblemId, setRcaProblemId] = useState<string | null>(null);
  const [rcaFindings, setRcaFindings] = useState('');
  const [rcaWhy1, setRcaWhy1] = useState('');
  const [rcaWhy2, setRcaWhy2] = useState('');
  const [rcaWhy3, setRcaWhy3] = useState('');
  const [rcaCorrective, setRcaCorrective] = useState('');
  const [rcaPreventive, setRcaPreventive] = useState('');

  // KEDB form state
  const [kedbQuery, setKedbQuery] = useState('');
  const [newKedbTitle, setNewKedbTitle] = useState('');
  const [newKedbSymptoms, setNewKedbSymptoms] = useState('');
  const [newKedbWorkaround, setNewKedbWorkaround] = useState('');
  const [newKedbFix, setNewKedbFix] = useState('');

  // Defect form state
  const [newDefTitle, setNewDefTitle] = useState('');
  const [newDefTicket, setNewDefTicket] = useState('DSK-904811');
  const [newDefRepro, setNewDefRepro] = useState('');
  const [newDefEnv, setNewDefEnv] = useState('Node 18 / Chrome 131 / Production');

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [incRes, prbRes, kedbRes, defRes] = await Promise.all([
        apiRequestWithMeta<
          Incident[],
          { recurringRecommendations?: Array<{ clusterKey: string; ticketNumbers: string[]; suggestion: string }> }
        >('/incidents'),
        apiRequest<ProblemRecord[]>('/problems'),
        apiRequest<KnownError[]>(`/known-errors?q=${encodeURIComponent(kedbQuery)}`),
        apiRequest<DefectRecord[]>('/defects')
      ]);
      setIncidents(incRes.data);
      setClusters(incRes.meta.recurringRecommendations || []);
      setProblems(prbRes);
      setKnownErrors(kedbRes);
      setDefects(defRes);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?.id]);

  const canEdit = ['system_admin', 'support_team_lead', 'support_engineer_l2'].includes(currentUser?.roleKey || '');

  const safeExec = async (fn: () => Promise<void>) => {
    try {
      await fn();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Operation failed.', 'error');
    }
  };

  const handleCreateIncident = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newIncTitle.trim()) return;
    return safeExec(async () => {
      await apiRequest('/incidents', {
        method: 'POST',
        body: JSON.stringify({
          title: newIncTitle,
          description: newIncDesc || 'Investigating multi-customer incident.',
          severity: newIncSeverity,
          isMajor: true
        })
      });
      setNewIncTitle('');
      setNewIncDesc('');
      setStatusBanner('Major Incident War Room opened.');
      await loadAll();
    });
  };

  const handlePromoteCluster = (cluster: { clusterKey: string; ticketNumbers: string[]; suggestion: string }) =>
    safeExec(async () => {
      await apiRequest('/incidents', {
        method: 'POST',
        body: JSON.stringify({
          title: `Recurring Cluster: ${cluster.clusterKey}`,
          description: cluster.suggestion,
          severity: 'SEV2',
          isMajor: true,
          affectedService: cluster.clusterKey,
          linkedTicketIds: cluster.ticketNumbers
        })
      });
      setStatusBanner(`Promoted ${cluster.clusterKey} cluster into Major Incident War Room.`);
      await loadAll();
    });

  const handleIncidentStatus = (incidentId: string, status: string) =>
    safeExec(async () => {
      await apiRequest(`/incidents/${incidentId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status })
      });
      await loadAll();
    });

  const handlePostWarRoom = (incidentId: string) => {
    const note = warRoomNotes[incidentId] || '';
    if (!note.trim()) return;
    return safeExec(async () => {
      await apiRequest(`/incidents/${incidentId}`, {
        method: 'PATCH',
        body: JSON.stringify({ warRoomNote: note })
      });
      setWarRoomNotes((prev) => ({ ...prev, [incidentId]: '' }));
      await loadAll();
    });
  };

  const handleLinkTicket = (incidentId: string) => {
    const val = (linkTicketInputs[incidentId] || '').trim();
    if (!val) return;
    return safeExec(async () => {
      await apiRequest(`/incidents/${incidentId}/link-tickets`, {
        method: 'POST',
        body: JSON.stringify({ deskTicketIds: [val] })
      });
      setLinkTicketInputs((prev) => ({ ...prev, [incidentId]: '' }));
      await loadAll();
    });
  };

  const handleCreateProblem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPrbTitle.trim()) return;
    return safeExec(async () => {
      await apiRequest('/problems', {
        method: 'POST',
        body: JSON.stringify({
          title: newPrbTitle,
          category: newPrbCategory,
          createProjectsTask: createProjTask
        })
      });
      setNewPrbTitle('');
      setStatusBanner('Problem record created.');
      await loadAll();
    });
  };

  const handleSubmitRca = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rcaProblemId || !rcaFindings.trim() || !rcaCorrective.trim()) return;
    return safeExec(async () => {
      await apiRequest('/rca', {
        method: 'POST',
        body: JSON.stringify({
          problemId: rcaProblemId,
          findings: rcaFindings,
          fiveWhys: [rcaWhy1, rcaWhy2, rcaWhy3].filter((w) => w.trim().length > 0),
          correctiveAction: rcaCorrective,
          preventiveAction: rcaPreventive
        })
      });
      setRcaProblemId(null);
      setRcaFindings('');
      setRcaWhy1('');
      setRcaWhy2('');
      setRcaWhy3('');
      setRcaCorrective('');
      setRcaPreventive('');
      setStatusBanner('5-Whys Root Cause Analysis saved.');
      await loadAll();
    });
  };

  const handleCreateKedb = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKedbTitle.trim() || !newKedbSymptoms.trim() || !newKedbWorkaround.trim()) return;
    return safeExec(async () => {
      await apiRequest('/known-errors', {
        method: 'POST',
        body: JSON.stringify({
          title: newKedbTitle,
          symptoms: newKedbSymptoms,
          workaround: newKedbWorkaround,
          permanentFix: newKedbFix
        })
      });
      setNewKedbTitle('');
      setNewKedbSymptoms('');
      setNewKedbWorkaround('');
      setNewKedbFix('');
      setStatusBanner('Published new Known Error (KEDB) entry.');
      await loadAll();
    });
  };

  const handleCreateDefect = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDefTitle.trim() || !newDefRepro.trim()) return;
    return safeExec(async () => {
      await apiRequest('/defects', {
        method: 'POST',
        body: JSON.stringify({
          title: newDefTitle,
          deskTicketId: newDefTicket,
          reproSteps: newDefRepro,
          environmentSnapshot: newDefEnv
        })
      });
      setNewDefTitle('');
      setNewDefRepro('');
      setStatusBanner('Product defect logged and linked to Zoho Projects.');
      await loadAll();
    });
  };

  const handleAdvanceDefect = (defectId: string, verificationStatus: string) =>
    safeExec(async () => {
      await apiRequest(`/defects/${defectId}`, {
        method: 'PATCH',
        body: JSON.stringify({ verificationStatus })
      });
      await loadAll();
    });

  if (loading) return <LoadingSkeleton rows={5} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Engineering Workbench: War Room, RCA, KEDB &amp; Defects
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            End-to-end engineering lifecycle from recurring customer symptoms to verified product fixes
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
          {[
            { id: 'incidents', label: `Incidents (${incidents.length})`, icon: <ShieldAlert className="w-3.5 h-3.5" /> },
            { id: 'problems', label: `Problems & RCA (${problems.length})`, icon: <Wrench className="w-3.5 h-3.5" /> },
            { id: 'kedb', label: `KEDB (${knownErrors.length})`, icon: <BookMarked className="w-3.5 h-3.5" /> },
            { id: 'defects', label: `Defects (${defects.length})`, icon: <Bug className="w-3.5 h-3.5" /> }
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id as typeof tab)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
                tab === item.id
                  ? 'bg-white dark:bg-slate-900 text-blue-600 shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
              }`}
            >
              {item.icon} {item.label}
            </button>
          ))}
        </div>
      </div>

      {statusBanner && (
        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" /> {statusBanner}
        </div>
      )}

      {clusters.length > 0 && (
        <div className="p-4 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-indigo-800 dark:text-indigo-300">
            <Sparkles className="w-4 h-4" /> Recurring Issue Intelligence
          </div>
          {clusters.map((c) => (
            <div key={c.clusterKey} className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700 dark:text-slate-200">
              <span>• {c.suggestion}</span>
              {canEdit && (
                <button
                  onClick={() => handlePromoteCluster(c)}
                  className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white font-semibold hover:bg-indigo-700"
                >
                  Promote to Incident →
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === 'incidents' && (
        <div className="space-y-4">
          {canEdit && (
            <form
              onSubmit={handleCreateIncident}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap gap-3 items-center"
            >
              <select
                value={newIncSeverity}
                onChange={(e) => setNewIncSeverity(e.target.value as 'SEV1' | 'SEV2' | 'SEV3')}
                className="px-2.5 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              >
                <option value="SEV1">SEV1 (Major)</option>
                <option value="SEV2">SEV2 (High)</option>
                <option value="SEV3">SEV3 (Moderate)</option>
              </select>
              <input
                value={newIncTitle}
                onChange={(e) => setNewIncTitle(e.target.value)}
                placeholder="Declare new Major Incident title..."
                className="flex-1 min-w-[200px] px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
              <input
                value={newIncDesc}
                onChange={(e) => setNewIncDesc(e.target.value)}
                placeholder="Affected service & impact..."
                className="flex-1 min-w-[200px] px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-4 py-2 text-xs font-semibold rounded-lg bg-rose-600 text-white hover:bg-rose-700"
              >
                <Plus className="w-3.5 h-3.5" /> Open War Room
              </button>
            </form>
          )}

          {incidents.map((inc) => (
            <div key={inc.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-rose-600">{inc.incidentCode}</span>
                  <PriorityPill priority={inc.severity} />
                  <StatusBadge status={inc.status} />
                  {inc.isMajor && (
                    <span className="px-2 py-0.5 text-[11px] font-bold rounded bg-rose-600 text-white">MAJOR INCIDENT</span>
                  )}
                </div>
                {canEdit && (
                  <div className="flex flex-wrap gap-1">
                    {['Investigating', 'Identified', 'Monitoring', 'Resolved'].map((st) => (
                      <button
                        key={st}
                        onClick={() => handleIncidentStatus(inc.id, st)}
                        className={`px-2 py-0.5 text-[11px] rounded border ${
                          inc.status === st
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'border-slate-300 dark:border-slate-700'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">{inc.title}</h2>
              <p className="text-xs text-slate-600 dark:text-slate-300">{inc.description}</p>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-semibold text-slate-500">Linked Desk Tickets:</span>
                {inc.linkedTicketIds.map((tid) => (
                  <span key={tid} className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono">
                    {tid}
                  </span>
                ))}
                {canEdit && (
                  <div className="inline-flex items-center gap-1 ml-auto">
                    <input
                      value={linkTicketInputs[inc.id] || ''}
                      onChange={(e) => setLinkTicketInputs((prev) => ({ ...prev, [inc.id]: e.target.value }))}
                      placeholder="Link Desk ID (e.g. DSK-904814)"
                      className="px-2.5 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                    />
                    <button
                      type="button"
                      onClick={() => handleLinkTicket(inc.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded bg-slate-800 text-white dark:bg-slate-700"
                    >
                      <Link2 className="w-3 h-3" /> Link
                    </button>
                  </div>
                )}
              </div>

              {inc.warRoomUpdates.length > 0 && (
                <div className="bg-slate-50 dark:bg-slate-800/60 rounded-lg p-3 space-y-1.5">
                  <p className="text-[11px] font-bold uppercase text-slate-500">War Room Log</p>
                  {inc.warRoomUpdates.map((u) => (
                    <p key={u.id} className="text-xs">
                      <span className="font-semibold">{u.author}:</span> {u.message}
                    </p>
                  ))}
                </div>
              )}

              {canEdit && (
                <div className="flex gap-2">
                  <input
                    value={warRoomNotes[inc.id] || ''}
                    onChange={(e) => setWarRoomNotes((prev) => ({ ...prev, [inc.id]: e.target.value }))}
                    placeholder="Post war room recovery update..."
                    className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                  <button
                    onClick={() => handlePostWarRoom(inc.id)}
                    className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-900 text-white dark:bg-blue-600"
                  >
                    Post Update
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === 'problems' && (
        <div className="space-y-4">
          {canEdit && (
            <form
              onSubmit={handleCreateProblem}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap gap-3 items-center"
            >
              <input
                value={newPrbTitle}
                onChange={(e) => setNewPrbTitle(e.target.value)}
                placeholder="New Problem statement..."
                className="flex-1 min-w-[220px] px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
              <select
                value={newPrbCategory}
                onChange={(e) => setNewPrbCategory(e.target.value)}
                className="px-2.5 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              >
                <option value="Networking">Networking</option>
                <option value="Application">Application</option>
                <option value="Security">Security</option>
              </select>
              <label className="inline-flex items-center gap-1.5 text-xs">
                <input type="checkbox" checked={createProjTask} onChange={(e) => setCreateProjTask(e.target.checked)} />
                Create Zoho Projects Task
              </label>
              <button type="submit" className="px-4 py-2 text-xs font-semibold rounded-lg bg-indigo-600 text-white hover:bg-indigo-700">
                Create Problem
              </button>
            </form>
          )}

          {problems.map((prb) => (
            <div key={prb.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-indigo-600">{prb.problemCode}</span>
                  <StatusBadge status={prb.status} />
                  <span className="text-xs text-slate-500">{prb.category}</span>
                </div>
                <div className="flex items-center gap-2">
                  {prb.projectsTaskId && (
                    <span className="text-xs font-mono px-2.5 py-0.5 rounded bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300">
                      Zoho Projects: {prb.projectsTaskId}
                    </span>
                  )}
                  {canEdit && (
                    <button
                      onClick={() => setRcaProblemId(rcaProblemId === prb.id ? null : prb.id)}
                      className="px-2.5 py-1 text-xs font-semibold rounded-lg border border-indigo-300 dark:border-indigo-700 text-indigo-700 dark:text-indigo-300"
                    >
                      {prb.rca ? 'Edit 5-Whys RCA' : 'Document 5-Whys RCA'}
                    </button>
                  )}
                </div>
              </div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">{prb.title}</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/70">
                  <p className="font-bold text-slate-500 mb-1">Root Cause</p>
                  <p>{prb.rootCause || 'Pending RCA'}</p>
                </div>
                <div className="p-3 rounded-lg bg-amber-50/70 dark:bg-amber-950/30">
                  <p className="font-bold text-amber-700 dark:text-amber-300 mb-1">Workaround</p>
                  <p>{prb.workaround || 'None documented'}</p>
                </div>
                <div className="p-3 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/30">
                  <p className="font-bold text-emerald-700 dark:text-emerald-300 mb-1">Permanent Solution</p>
                  <p>{prb.permanentSolution || 'In progress'}</p>
                </div>
              </div>

              {rcaProblemId === prb.id && (
                <form onSubmit={handleSubmitRca} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 space-y-2.5 text-xs border border-indigo-200 dark:border-indigo-800">
                  <p className="font-bold text-indigo-700 dark:text-indigo-300">5-Whys Root Cause Analysis Editor</p>
                  <input
                    required
                    value={rcaFindings}
                    onChange={(e) => setRcaFindings(e.target.value)}
                    placeholder="Root Cause Findings *"
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input value={rcaWhy1} onChange={(e) => setRcaWhy1(e.target.value)} placeholder="Why #1" className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900" />
                    <input value={rcaWhy2} onChange={(e) => setRcaWhy2(e.target.value)} placeholder="Why #2" className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900" />
                    <input value={rcaWhy3} onChange={(e) => setRcaWhy3(e.target.value)} placeholder="Why #3" className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900" />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input required value={rcaCorrective} onChange={(e) => setRcaCorrective(e.target.value)} placeholder="Corrective Action *" className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900" />
                    <input value={rcaPreventive} onChange={(e) => setRcaPreventive(e.target.value)} placeholder="Preventive Action" className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900" />
                  </div>
                  <button type="submit" className="px-3.5 py-1.5 rounded-lg bg-indigo-600 text-white font-semibold">
                    Save RCA Record
                  </button>
                </form>
              )}

              {prb.rca && (
                <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 text-xs space-y-1">
                  <p className="font-bold">5-Whys Root Cause Analysis</p>
                  <ol className="list-decimal list-inside space-y-0.5 text-slate-600 dark:text-slate-300">
                    {prb.rca.fiveWhys.map((w, idx) => (
                      <li key={idx}>{w}</li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === 'kedb' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <input
              value={kedbQuery}
              onChange={(e) => setKedbQuery(e.target.value)}
              placeholder="Search symptoms or workarounds..."
              className="flex-1 min-w-[200px] px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
            />
            <button onClick={loadAll} className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 text-white">
              Search KEDB
            </button>
          </div>

          {canEdit && (
            <form onSubmit={handleCreateKedb} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2.5 text-xs">
              <p className="font-bold">Publish Known Error (KEDB)</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                <input required value={newKedbTitle} onChange={(e) => setNewKedbTitle(e.target.value)} placeholder="Known Error title *" className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
                <input required value={newKedbSymptoms} onChange={(e) => setNewKedbSymptoms(e.target.value)} placeholder="Matching symptoms / keywords *" className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
                <input required value={newKedbWorkaround} onChange={(e) => setNewKedbWorkaround(e.target.value)} placeholder="Verified temporary workaround *" className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
                <input value={newKedbFix} onChange={(e) => setNewKedbFix(e.target.value)} placeholder="Permanent fix reference" className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
              </div>
              <button type="submit" className="px-4 py-1.5 rounded-lg bg-blue-600 text-white font-semibold">Publish KEDB Entry</button>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {knownErrors.map((k) => (
              <div key={k.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-blue-600">{k.errorCode}</span>
                  <StatusBadge status={k.status} />
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">{k.title}</h3>
                <p className="text-xs text-slate-500"><strong>Symptoms:</strong> {k.symptoms}</p>
                <p className="text-xs text-amber-700 dark:text-amber-300"><strong>Workaround:</strong> {k.workaround}</p>
                <p className="text-xs text-emerald-700 dark:text-emerald-300"><strong>Permanent Fix:</strong> {k.permanentFix}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'defects' && (
        <div className="space-y-4">
          {canEdit && (
            <form onSubmit={handleCreateDefect} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2.5 text-xs">
              <p className="font-bold">Log Product Defect (Standardized Reproduction Template)</p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                <input required value={newDefTitle} onChange={(e) => setNewDefTitle(e.target.value)} placeholder="Defect title *" className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
                <input required value={newDefTicket} onChange={(e) => setNewDefTicket(e.target.value)} placeholder="Originating Desk Ticket ID *" className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
                <input value={newDefEnv} onChange={(e) => setNewDefEnv(e.target.value)} placeholder="Environment snapshot" className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
              </div>
              <textarea required rows={2} value={newDefRepro} onChange={(e) => setNewDefRepro(e.target.value)} placeholder="1. Step one... 2. Expected vs actual..." className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
              <button type="submit" className="px-4 py-1.5 rounded-lg bg-blue-600 text-white font-semibold">Log Defect &amp; Link Zoho Projects</button>
            </form>
          )}

          {defects.map((d) => (
            <div key={d.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">{d.title}</h3>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-mono px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300">
                    Zoho Projects: {d.projectsTaskId}
                  </span>
                  <StatusBadge status={d.verificationStatus} />
                </div>
              </div>
              <p className="text-xs text-slate-500">Ticket: {d.deskTicketId} · Env: {d.environmentSnapshot || 'N/A'}</p>
              <p className="text-xs text-slate-600 dark:text-slate-300 whitespace-pre-line">{d.reproSteps}</p>
              {canEdit && (
                <div className="flex flex-wrap gap-1.5 pt-2">
                  {['Reported', 'In Dev', 'Ready for QA', 'Verified'].map((stage) => (
                    <button
                      key={stage}
                      onClick={() => handleAdvanceDefect(d.id, stage)}
                      className={`px-2.5 py-1 text-[11px] font-semibold rounded border ${
                        d.verificationStatus === stage
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      {stage}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
