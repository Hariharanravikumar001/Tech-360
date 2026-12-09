import React, { useState } from 'react';
import { UserCircle2, Save, CheckCircle2, Shield, KeyRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const ProfilePage: React.FC = () => {
  const { currentUser, organization, department, technicianProfile, updateProfile } = useAuth();
  const [fullName, setFullName] = useState(currentUser?.fullName || '');
  const [departmentId, setDepartmentId] = useState(currentUser?.departmentId || 'dept-1');
  const [availability, setAvailability] = useState<string>(technicianProfile?.availability || 'Online');
  const [skillsText, setSkillsText] = useState(
    (technicianProfile?.skills || []).map((s) => s.name).join(', ')
  );
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!currentUser) return null;

  const isEngineerOrAgent =
    currentUser.roleKey === 'support_engineer_l2' || currentUser.roleKey === 'support_agent_l1';

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    setError(null);
    try {
      await updateProfile({
        fullName,
        departmentId: currentUser.roleKey === 'customer' ? undefined : departmentId,
        availability: technicianProfile ? availability : undefined,
        skills: technicianProfile
          ? skillsText
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean)
          : undefined,
        ...(newPassword ? { currentPassword, newPassword } : {})
      });
      setCurrentPassword('');
      setNewPassword('');
      setMessage('Profile updated and saved to TechCare 360 database.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <UserCircle2 className="w-6 h-6 text-blue-600" /> My Profile &amp; Account Preferences
        </h1>
        <p className="text-xs text-slate-500">
          Manage your identity, availability, engineering skills, and security credentials
        </p>
      </div>

      {message && (
        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {message}
        </div>
      )}
      {error && (
        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}

      {/* Account Summary Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
        <div>
          <p className="text-slate-500">Assigned Role</p>
          <p className="mt-1 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 font-bold uppercase">
            <Shield className="w-3.5 h-3.5" /> {currentUser.roleKey.replace(/_/g, ' ')}
          </p>
        </div>
        <div>
          <p className="text-slate-500">Organization / Tenant</p>
          <p className="mt-1 font-bold text-slate-900 dark:text-white">{organization?.name || currentUser.organizationName}</p>
          <p className="text-[11px] text-slate-400">Tier: {organization?.tier || 'Internal'}</p>
        </div>
        <div>
          <p className="text-slate-500">Catalyst Identity</p>
          <p className="mt-1 font-mono font-bold text-slate-800 dark:text-slate-200">{currentUser.catalystZuid}</p>
          <p className="text-[11px] text-slate-400">
            Auth: {currentUser.authProvider === 'google' ? 'Google Sign-In' : 'Password'}
            {department ? ` · Dept: ${department.name}` : ''}
          </p>
        </div>
      </div>

      <form onSubmit={handleSaveProfile} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4 text-xs sm:text-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Full Name</label>
            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Email (Read-Only)</label>
            <input
              disabled
              value={currentUser.email}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800/60 text-slate-500"
            />
          </div>
        </div>

        {!['customer', 'read_only_manager', 'finance_exec'].includes(currentUser.roleKey) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Department</label>
              <select
                value={departmentId}
                onChange={(e) => setDepartmentId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              >
                <option value="dept-1">Network &amp; Infrastructure</option>
                <option value="dept-2">Application &amp; API Support</option>
                <option value="dept-3">Identity, Auth &amp; Security</option>
                <option value="dept-4">Cloud &amp; Database Ops</option>
              </select>
            </div>
            {isEngineerOrAgent && technicianProfile && (
              <div>
                <label className="block text-xs font-semibold mb-1">Shift Availability</label>
                <select
                  value={availability}
                  onChange={(e) => setAvailability(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                >
                  <option value="Online">Online</option>
                  <option value="Busy">Busy</option>
                  <option value="Offline">Offline</option>
                  <option value="On Leave">On Leave</option>
                </select>
              </div>
            )}
          </div>
        )}

        {isEngineerOrAgent && technicianProfile && (
          <div>
            <label className="block text-xs font-semibold mb-1">Technical Skills (used by Auto-Assignment Engine)</label>
            <input
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
            />
          </div>
        )}

        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <p className="text-xs font-bold flex items-center gap-1.5 text-slate-700 dark:text-slate-200">
            <KeyRound className="w-4 h-4 text-blue-600" /> Change Password (Optional)
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Current password"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
            />
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New password"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white font-semibold text-xs sm:text-sm hover:bg-blue-700 disabled:opacity-60"
        >
          <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Profile Changes'}
        </button>
      </form>
    </div>
  );
};
