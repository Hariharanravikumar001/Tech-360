import React, { useEffect, useState } from 'react';
import { Settings, UserPlus, Building2, CheckCircle2, ShieldCheck, AlertCircle } from 'lucide-react';
import { Organization, RoleKey } from '../types/techcare';
import { apiRequest } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import { LoadingSkeleton, StatusBadge } from '../components/common/Badges';

interface AppUser {
  id: string;
  fullName: string;
  email: string;
  roleKey: RoleKey;
  organizationId: string;
  status: string;
}

const RBAC_MATRIX: Array<{ role: string; scope: string; capabilities: string }> = [
  { role: 'system_admin', scope: 'Platform-wide', capabilities: 'Full ITSM/ITOM, RBAC provisioning, Catalyst Data Store sync, Integrations & Security' },
  { role: 'support_team_lead', scope: 'All Orgs', capabilities: 'SLA sweeps, Escalation & CAB approvals, Workforce assignment, RCA & Playbooks' },
  { role: 'support_agent_l1', scope: 'L1 Queue', capabilities: 'Omnichannel SalesIQ/Mail triage, Ticket replies, KB authoring, L1 diagnostics' },
  { role: 'support_engineer_l2', scope: 'L2 Engineering', capabilities: 'Major Incident War Room, 5-Whys RCA, KEDB, Deep Diagnostics, Assist & CMDB' },
  { role: 'customer_success_exec', scope: 'Customer Accounts', capabilities: 'Customer 360, Explainable Health Scorecards, CSAT follow-ups & SLA Reports' },
  { role: 'finance_exec', scope: 'Billing & Books', capabilities: 'Draft service invoices, Finance approvals, Zoho Books sync & Payment statuses' },
  { role: 'customer', scope: 'Own Org Only', capabilities: 'Submit tickets, Live Chat, Service Catalogue, Assist consent & Approved Invoices' },
  { role: 'read_only_manager', scope: 'Executive Read-Only', capabilities: 'Executive KPIs, SLA/CSAT trends, Audit logs & Analytics CSV export (Read-Only)' }
];

export const SettingsUsersPage: React.FC = () => {
  const { currentUser, refreshAuth } = useAuth();
  const [users, setUsers] = useState<AppUser[]>([]);
  const [orgs, setOrgs] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [userPassword, setUserPassword] = useState('');
  const [roleKey, setRoleKey] = useState<RoleKey>('support_engineer_l2');
  const [orgId, setOrgId] = useState('org-1');

  const [orgName, setOrgName] = useState('');
  const [orgDomain, setOrgDomain] = useState('');
  const [orgTier, setOrgTier] = useState<'Standard' | 'VIP' | 'Enterprise'>('Enterprise');

  const isAdmin = currentUser?.roleKey === 'system_admin';

  const loadData = async () => {
    setLoading(true);
    setErrMsg(null);
    try {
      const orgList = await apiRequest<Organization[]>('/organizations');
      setOrgs(orgList);
      if (['system_admin', 'support_team_lead'].includes(currentUser?.roleKey || '')) {
        setUsers(await apiRequest<AppUser[]>('/users'));
      }
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Failed to load user directory and organizations.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?.id]);

  const handleProvisionUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrMsg(null);
    setMsg(null);
    try {
      await apiRequest('/users', {
        method: 'POST',
        body: JSON.stringify({
          fullName,
          email,
          roleKey,
          organizationId: orgId,
          ...(userPassword.trim() ? { password: userPassword.trim() } : {})
        })
      });
      setFullName('');
      setEmail('');
      setUserPassword('');
      setMsg('User provisioned and synced to Zoho Catalyst.');
      await loadData();
      await refreshAuth();
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Failed to provision user.');
    }
  };

  const handleUpdateUser = async (userId: string, patch: { roleKey?: RoleKey; status?: string }) => {
    setErrMsg(null);
    setMsg(null);
    try {
      await apiRequest(`/users/${userId}`, {
        method: 'PATCH',
        body: JSON.stringify(patch)
      });
      setMsg('User permissions updated and persisted.');
      await loadData();
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Failed to update user.');
    }
  };

  const handleCreateOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrMsg(null);
    setMsg(null);
    try {
      await apiRequest('/organizations', {
        method: 'POST',
        body: JSON.stringify({ name: orgName, domain: orgDomain, tier: orgTier })
      });
      setOrgName('');
      setOrgDomain('');
      setMsg('Organization registered and persisted.');
      await loadData();
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Failed to register organization.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Settings className="w-5 h-5 text-blue-600" /> Administration, RBAC &amp; Account Settings
        </h1>
        <p className="text-xs text-slate-500">
          Manage users, 6-role permissions, multi-organization tenants, and Catalyst environment configuration
        </p>
      </div>

      {errMsg && (
        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" /> {errMsg}
        </div>
      )}

      {msg && (
        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {msg}
        </div>
      )}

      {loading ? (
        <LoadingSkeleton rows={4} label="Loading RBAC directory & organizations..." />
      ) : (
        <>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2 text-xs">
            <h2 className="text-sm font-bold">Active Session Profile</h2>
            <p><strong>Name:</strong> {currentUser?.fullName}</p>
            <p><strong>Email:</strong> {currentUser?.email}</p>
            <p><strong>Role:</strong> <span className="font-mono">{currentUser?.roleKey}</span> · <strong>Organization:</strong> {currentUser?.organizationName}</p>
          </div>

          {isAdmin && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <form onSubmit={handleProvisionUser} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3 text-xs">
                <h2 className="text-sm font-bold flex items-center gap-1.5">
                  <UserPlus className="w-4 h-4 text-blue-600" /> Provision User &amp; Role
                </h2>
                <input required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Full name *" className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
                <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email address *" className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
                <input type="password" value={userPassword} onChange={(e) => setUserPassword(e.target.value)} placeholder="Initial password (optional — random if omitted)" className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
                <div className="grid grid-cols-2 gap-2">
                  <select value={roleKey} onChange={(e) => setRoleKey(e.target.value as RoleKey)} className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
                    <option value="support_engineer_l2">Support Engineer L2</option>
                    <option value="support_agent_l1">Support Agent L1</option>
                    <option value="support_team_lead">Support Team Lead</option>
                    <option value="customer_success_exec">Customer Success Exec</option>
                    <option value="finance_exec">Finance Exec</option>
                    <option value="customer">Customer</option>
                    <option value="read_only_manager">Read-Only Manager</option>
                    <option value="system_admin">System Admin</option>
                  </select>
                  <select value={orgId} onChange={(e) => setOrgId(e.target.value)} className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
                    {orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                  </select>
                </div>
                <button type="submit" className="px-4 py-1.5 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700">
                  Provision User
                </button>
              </form>

              <form onSubmit={handleCreateOrg} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3 text-xs">
                <h2 className="text-sm font-bold flex items-center gap-1.5">
                  <Building2 className="w-4 h-4 text-indigo-600" /> Register Customer Organization
                </h2>
                <input required value={orgName} onChange={(e) => setOrgName(e.target.value)} placeholder="Organization name *" className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
                <div className="grid grid-cols-2 gap-2">
                  <input required value={orgDomain} onChange={(e) => setOrgDomain(e.target.value)} placeholder="Domain (e.g. acme.in) *" className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
                  <select value={orgTier} onChange={(e) => setOrgTier(e.target.value as 'Standard' | 'VIP' | 'Enterprise')} className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
                    <option value="Standard">Standard</option>
                    <option value="VIP">VIP</option>
                    <option value="Enterprise">Enterprise</option>
                  </select>
                </div>
                <button type="submit" className="px-4 py-1.5 rounded-lg bg-indigo-600 text-white font-semibold hover:bg-indigo-700">
                  Register Organization
                </button>
              </form>
            </div>
          )}

          {users.length > 0 && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-3 px-4">User</th>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4">Status</th>
                    {isAdmin && <th className="py-3 px-4">Access Control</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td className="py-2.5 px-4 font-semibold">{u.fullName}</td>
                      <td className="py-2.5 px-4 text-slate-500">{u.email}</td>
                      <td className="py-2.5 px-4">
                        {isAdmin && u.id !== currentUser?.id ? (
                          <select
                            aria-label={`Role for ${u.fullName}`}
                            value={u.roleKey}
                            onChange={(e) => handleUpdateUser(u.id, { roleKey: e.target.value as RoleKey })}
                            className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-blue-600"
                          >
                            <option value="system_admin">system_admin</option>
                            <option value="support_team_lead">support_team_lead</option>
                            <option value="support_agent_l1">support_agent_l1</option>
                            <option value="support_engineer_l2">support_engineer_l2</option>
                            <option value="customer_success_exec">customer_success_exec</option>
                            <option value="finance_exec">finance_exec</option>
                            <option value="customer">customer</option>
                            <option value="read_only_manager">read_only_manager</option>
                          </select>
                        ) : (
                          <span className="font-mono text-blue-600">{u.roleKey}</span>
                        )}
                      </td>
                      <td className="py-2.5 px-4"><StatusBadge status={u.status} /></td>
                      {isAdmin && (
                        <td className="py-2.5 px-4">
                          {u.id !== currentUser?.id && (
                            <button
                              onClick={() =>
                                handleUpdateUser(u.id, { status: u.status === 'Active' ? 'Suspended' : 'Active' })
                              }
                              className="px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
                            >
                              {u.status === 'Active' ? 'Suspend' : 'Activate'}
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* 6-Role RBAC Permissions Matrix */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3 text-xs">
            <h2 className="text-sm font-bold flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" /> Role-Based Access Control (RBAC) Matrix
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {RBAC_MATRIX.map((r) => (
                <div key={r.role} className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-blue-600">{r.role}</span>
                    <span className="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-[10px] font-semibold">{r.scope}</span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{r.capabilities}</p>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
