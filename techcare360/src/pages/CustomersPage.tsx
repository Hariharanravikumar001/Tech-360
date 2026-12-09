import React, { useEffect, useState } from 'react';
import { Building2, RefreshCw, Server, Star } from 'lucide-react';
import { Organization, Ticket } from '../types/techcare';
import { apiRequest } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import { LoadingSkeleton, PriorityPill, StatusBadge } from '../components/common/Badges';

interface Customer360Data {
  organization: Organization;
  contacts: Array<{ id: string; fullName: string; email: string; isPrimaryContact: boolean }>;
  ticketSummary: { total: number; unresolved: number; escalated: number; breached: number };
  recentTickets: Ticket[];
  avgCsat: number | null;
  environments: Array<{
    id: string;
    envName: string;
    osVersion: string;
    browserVersion: string;
    appVersion: string;
    networkDetails: string;
  }>;
  assets: Array<{ id: string; assetTag: string; deviceType: string; modelName: string; status: string }>;
}

export const CustomersPage: React.FC<{ onOpenTicket: (id: string) => void }> = ({ onOpenTicket }) => {
  const { currentUser } = useAuth();
  const [orgs, setOrgs] = useState<Organization[]>([]);
  const [selectedOrgId, setSelectedOrgId] = useState<string>('');
  const [profile, setProfile] = useState<Customer360Data | null>(null);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    setError(null);
    apiRequest<Organization[]>('/organizations')
      .then((list) => {
        setOrgs(list);
        const first = list.find((o) => o.id !== 'org-1') || list[0];
        if (first) setSelectedOrgId(first.id);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load organizations.'))
      .finally(() => setLoading(false));
  }, [currentUser?.id]);

  useEffect(() => {
    if (!selectedOrgId) return;
    setError(null);
    apiRequest<Customer360Data>(`/customers/${selectedOrgId}/360`)
      .then(setProfile)
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load Customer 360 profile.'));
  }, [selectedOrgId]);

  const handleSyncCrm = async () => {
    if (!selectedOrgId) return;
    try {
      const res = await apiRequest<{ synced: boolean; crmAccountId?: string }>(`/customers/${selectedOrgId}/sync-crm`, {
        method: 'POST',
        body: JSON.stringify({})
      });
      setSyncMessage(res.synced ? `Zoho CRM synchronized (${res.crmAccountId}).` : 'Sync queued for retry.');
    } catch (err) {
      setSyncMessage(err instanceof Error ? err.message : 'CRM sync failed.');
    }
  };

  if (loading) return <LoadingSkeleton rows={5} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Customers &amp; Organizations (Zoho CRM 360)</h1>
          <p className="text-xs text-slate-500">
            Unified view of organization contacts, unresolved tickets, environments, assets &amp; CSAT
          </p>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Organization List */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2">
          <h2 className="text-xs font-bold uppercase tracking-wide text-slate-500 px-2">Organizations</h2>
          {orgs.map((org) => (
            <button
              key={org.id}
              onClick={() => {
                setSyncMessage(null);
                setSelectedOrgId(org.id);
              }}
              className={`w-full text-left p-3 rounded-xl border transition ${
                selectedOrgId === org.id
                  ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40'
                  : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Building2 className="w-4 h-4 text-blue-600" /> {org.name}
                </span>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800">
                  {org.tier}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                CRM: {org.crmAccountId} · Health {org.healthScore}/100 · {org.openTickets ?? 0} open
              </p>
            </button>
          ))}
        </div>

        {/* Customer 360 Panel */}
        {profile && (
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">{profile.organization.name}</h2>
                  <p className="text-xs text-slate-500">
                    {profile.organization.orgCode} · Domain: {profile.organization.domain} · Zoho CRM ID:{' '}
                    <span className="font-mono">{profile.organization.crmAccountId}</span>
                  </p>
                </div>
                {['system_admin', 'support_team_lead', 'customer_success_exec'].includes(currentUser?.roleKey || '') && (
                  <button
                    onClick={handleSyncCrm}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Sync Zoho CRM
                  </button>
                )}
              </div>
              {syncMessage && <p className="mt-2 text-xs text-emerald-600 dark:text-emerald-400">{syncMessage}</p>}

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/70">
                  <p className="text-[11px] text-slate-500">Total Tickets</p>
                  <p className="text-lg font-bold">{profile.ticketSummary.total}</p>
                </div>
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/70">
                  <p className="text-[11px] text-slate-500">Unresolved</p>
                  <p className="text-lg font-bold text-amber-600">{profile.ticketSummary.unresolved}</p>
                </div>
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/70">
                  <p className="text-[11px] text-slate-500">Health Score</p>
                  <p className="text-lg font-bold text-emerald-600">{profile.organization.healthScore}/100</p>
                </div>
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/70">
                  <p className="text-[11px] text-slate-500">Rolling CSAT</p>
                  <p className="text-lg font-bold flex items-center gap-1">
                    <Star className="w-4 h-4 text-amber-500" /> {profile.avgCsat ?? 'N/A'}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
                <h3 className="text-sm font-bold mb-2">Customer Contacts</h3>
                <div className="space-y-2 text-xs">
                  {profile.contacts.map((c) => (
                    <div key={c.id} className="flex items-center justify-between">
                      <div>
                        <p className="font-semibold text-slate-800 dark:text-slate-200">{c.fullName}</p>
                        <p className="text-slate-500">{c.email}</p>
                      </div>
                      {c.isPrimaryContact && (
                        <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 font-semibold">
                          Primary
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
                <h3 className="text-sm font-bold mb-2 flex items-center gap-1.5">
                  <Server className="w-4 h-4 text-indigo-600" /> Environments &amp; CIs
                </h3>
                {profile.environments.map((env) => (
                  <div key={env.id} className="text-xs space-y-0.5 mb-2 pb-2 border-b border-slate-100 dark:border-slate-800 last:border-0">
                    <p className="font-semibold">{env.envName} ({env.appVersion})</p>
                    <p className="text-slate-500">OS: {env.osVersion} · {env.networkDetails}</p>
                  </div>
                ))}
                {profile.assets.map((ast) => (
                  <div key={ast.id} className="flex items-center justify-between text-xs py-1">
                    <span>{ast.assetTag} · {ast.modelName}</span>
                    <StatusBadge status={ast.status} />
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <h3 className="text-sm font-bold mb-2">Recent Organization Tickets</h3>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {profile.recentTickets.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => onOpenTicket(t.id)}
                    className="w-full text-left py-2 flex items-center justify-between gap-2 text-xs hover:bg-slate-50 dark:hover:bg-slate-800/40 px-2 rounded"
                  >
                    <div>
                      <span className="font-mono font-bold text-blue-600 mr-2">{t.ticketNumber}</span>
                      <span className="font-medium text-slate-800 dark:text-slate-200">{t.subject}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <PriorityPill priority={t.priority} />
                      <StatusBadge status={t.status} />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
