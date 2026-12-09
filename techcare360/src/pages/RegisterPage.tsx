import React, { useEffect, useState } from 'react';
import { ArrowLeft, AlertCircle, Info } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/apiClient';
import { RegisterPrefill, RoleKey } from '../types/techcare';
import { BrandLogo } from '../components/common/BrandLogo';

interface Props {
  prefill?: RegisterPrefill | null;
  onBackLanding: () => void;
  onGoLogin: (registeredEmail?: string, banner?: string) => void;
}

export const RegisterPage: React.FC<Props> = ({ prefill, onBackLanding, onGoLogin }) => {
  const { register } = useAuth();
  const [fullName, setFullName] = useState(prefill?.fullName || '');
  const [email, setEmail] = useState(prefill?.email || '');
  const [password, setPassword] = useState('');
  const [roleKey, setRoleKey] = useState<RoleKey>(prefill?.requestedRole || 'customer');
  const [organizationName, setOrganizationName] = useState('');
  const [domain, setDomain] = useState('');
  const [departmentId, setDepartmentId] = useState('dept-1');
  const [skillsText, setSkillsText] = useState('Networking, VPN, Cloud');
  const [staffInviteCode, setStaffInviteCode] = useState('');
  const [staffInviteRequired, setStaffInviteRequired] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<{ staffInviteRequired?: boolean }>('/auth/meta')
      .then((meta) => {
        if (typeof meta.staffInviteRequired === 'boolean') {
          setStaffInviteRequired(meta.staffInviteRequired);
        }
      })
      .catch(() => {});
  }, []);

  const authProvider = prefill?.authProvider || 'local';
  const isStaff = roleKey !== 'customer' && roleKey !== 'read_only_manager';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const skills = skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await register({
        fullName,
        email,
        password: password || `GoogleUser@${Date.now()}`,
        roleKey,
        organizationName,
        domain,
        departmentId,
        skills,
        authProvider,
        staffInviteCode: roleKey !== 'customer' ? staffInviteCode.trim() : undefined,
        selectedPlanCode: roleKey === 'customer' ? prefill?.selectedPlanCode : undefined,
        billingCycle: roleKey === 'customer' ? prefill?.billingCycle : undefined
      });
      // Automatically move to Login page after registration completes
      onGoLogin(
        res.email,
        `Account registered for ${res.email} (${roleKey}) and saved to database. Please sign in.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-lg space-y-4">
        <button
          onClick={onBackLanding}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-blue-600"
        >
          <ArrowLeft className="w-4 h-4" /> Back to TechCare 360 Home
        </button>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xl space-y-5">
          <div className="flex items-center gap-3">
            <BrandLogo size="lg" showText={false} />
            <div>
              <h1 className="text-xl font-bold text-slate-900 dark:text-white">Create TechCare 360 Account</h1>
              <p className="text-xs text-slate-500">
                Register your role &amp; profile — redirects automatically to Sign In after saving
              </p>
            </div>
          </div>

          {prefill?.notice && (
            <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-800 flex items-center gap-2">
              <Info className="w-4 h-4 shrink-0" /> {prefill.notice}
            </div>
          )}

          {prefill?.selectedPlanCode && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center justify-between gap-2">
              <span>
                Selected Plan: <strong>{prefill.selectedPlanCode}</strong> ({prefill.billingCycle || 'monthly'} cycle · INR ₹)
              </span>
              <span className="font-mono text-[11px]">Ready for Zoho Billing provisioning</span>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" /> {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5 text-xs sm:text-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Full Name *</label>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Alex Mercer"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Email Address *</label>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="alex@company.com"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Account Role *</label>
                <select
                  value={roleKey}
                  onChange={(e) => setRoleKey(e.target.value as RoleKey)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                >
                  <option value="customer">Customer (Self-Service Portal)</option>
                  <option value="support_agent_l1">Support Agent L1</option>
                  <option value="support_engineer_l2">Support Engineer L2</option>
                  <option value="support_team_lead">Support Team Lead</option>
                  <option value="customer_success_exec">Customer Success Executive</option>
                  <option value="finance_exec">Finance Executive</option>
                  <option value="system_admin">System Administrator</option>
                  <option value="read_only_manager">Read-Only Manager</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Password {authProvider === 'google' ? '(Optional for Google)' : '*'}
                </label>
                <input
                  required={authProvider !== 'google'}
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 8 characters"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
            </div>

            {roleKey === 'customer' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <div>
                  <label className="block text-xs font-semibold mb-1">Organization Name *</label>
                  <input
                    required
                    value={organizationName}
                    onChange={(e) => setOrganizationName(e.target.value)}
                    placeholder="Vertex Cloud Corp"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Company Domain</label>
                  <input
                    value={domain}
                    onChange={(e) => setDomain(e.target.value)}
                    placeholder="vertexcloud.io"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>
              </div>
            )}

            {roleKey !== 'customer' && staffInviteRequired && (
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 space-y-1.5">
                <label className="block text-xs font-semibold text-amber-900 dark:text-amber-200">
                  Staff Invite Code * (Required for internal/admin roles)
                </label>
                <input
                  required
                  value={staffInviteCode}
                  onChange={(e) => setStaffInviteCode(e.target.value)}
                  placeholder="Enter invite code issued by Super Admin"
                  className="w-full px-3 py-2 rounded-lg border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900"
                />
              </div>
            )}

            {isStaff && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <div>
                  <label className="block text-xs font-semibold mb-1">Department</label>
                  <select
                    value={departmentId}
                    onChange={(e) => setDepartmentId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  >
                    <option value="dept-1">Network &amp; Infrastructure (NET)</option>
                    <option value="dept-2">Application &amp; API Support (APP)</option>
                    <option value="dept-3">Identity, Auth &amp; Security (SEC)</option>
                    <option value="dept-4">Cloud &amp; Database Ops (CLD)</option>
                  </select>
                </div>
                {(roleKey === 'support_engineer_l2' || roleKey === 'support_agent_l1') && (
                  <div>
                    <label className="block text-xs font-semibold mb-1">Technical Skills (comma separated)</label>
                    <input
                      value={skillsText}
                      onChange={(e) => setSkillsText(e.target.value)}
                      placeholder="Networking, VPN, REST API"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                  </div>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-700 disabled:opacity-60"
            >
              {submitting ? 'Saving to Database...' : 'Complete Registration'}
            </button>
          </form>

          <div className="text-center text-xs text-slate-500">
            Already have an account?{' '}
            <button type="button" onClick={() => onGoLogin()} className="font-semibold text-blue-600 hover:underline">
              Sign In →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
