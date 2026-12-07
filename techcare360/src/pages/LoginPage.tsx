import React, { useEffect, useState } from 'react';
import { ArrowLeft, Mail, Lock, AlertCircle, CheckCircle2, X, ChevronRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest, ApiClientError } from '../services/apiClient';
import { RegisterPrefill, RoleKey } from '../types/techcare';
import { BrandLogo } from '../components/common/BrandLogo';

interface Props {
  initialEmail?: string;
  successBanner?: string | null;
  onBackLanding: () => void;
  onGoRegister: (prefill?: RegisterPrefill) => void;
}

export const LoginPage: React.FC<Props> = ({
  initialEmail = '',
  successBanner = null,
  onBackLanding,
  onGoRegister
}) => {
  const { login, googleSignIn } = useAuth();
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Google Sign-In Account Picker Modal
  const [googleOpen, setGoogleOpen] = useState(false);
  const [googleEmail, setGoogleEmail] = useState('');
  const [googleName, setGoogleName] = useState('');
  const [googleRoleHint, setGoogleRoleHint] = useState<string>('');
  const [demoAuthEnabled, setDemoAuthEnabled] = useState(false);
  const [googleConfigured, setGoogleConfigured] = useState(false);

  // Recovery & Email Verification Panels
  const [recoveryMode, setRecoveryMode] = useState<'none' | 'forgot' | 'verify'>('none');
  const [recEmail, setRecEmail] = useState(initialEmail);
  const [recToken, setRecToken] = useState('');
  const [recPassword, setRecPassword] = useState('');
  const [recNotice, setRecNotice] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<{ demoAuthEnabled?: boolean; googleConfigured?: boolean }>('/auth/meta')
      .then((meta) => {
        setDemoAuthEnabled(Boolean(meta.demoAuthEnabled));
        setGoogleConfigured(Boolean(meta.googleConfigured));
      })
      .catch(() => {
        setDemoAuthEnabled(false);
      });
  }, []);

  const handleRequestRecovery = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setRecNotice(null);
    try {
      const res = await apiRequest<{ message: string; sandboxRecoveryToken?: string }>('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email: recEmail })
      });
      if (res.sandboxRecoveryToken) setRecToken(res.sandboxRecoveryToken);
      setRecNotice(res.sandboxRecoveryToken ? `${res.message} Sandbox token prefilled below.` : res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to request password reset.');
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiRequest('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token: recToken, newPassword: recPassword })
      });
      setRecoveryMode('none');
      setRecNotice('Password updated cleanly! You can now sign in with your new password.');
      setEmail(recEmail);
      setPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reset password.');
    }
  };

  const handleRequestVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setRecNotice(null);
    try {
      const res = await apiRequest<{ message: string; sandboxVerificationToken?: string }>('/auth/send-verification', {
        method: 'POST',
        body: JSON.stringify({ email: recEmail })
      });
      if (res.sandboxVerificationToken) setRecToken(res.sandboxVerificationToken);
      setRecNotice(res.sandboxVerificationToken ? `${res.message} Token prefilled below.` : res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send verification token.');
    }
  };

  const handleVerifyEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiRequest('/auth/verify-email', {
        method: 'POST',
        body: JSON.stringify({ token: recToken })
      });
      setRecoveryMode('none');
      setRecNotice('Email verified successfully. Please sign in.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Email verification failed.');
    }
  };

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email.trim(), password);
    } catch (err) {
      if (err instanceof ApiClientError && err.code === 'USER_NOT_FOUND') {
        onGoRegister({
          email: email.trim(),
          fullName: email.split('@')[0],
          authProvider: 'local',
          notice: 'No existing account found for this email. Complete registration below.'
        });
        return;
      }
      setError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSubmit = async (targetEmail: string, targetName: string, requestedRole?: RoleKey) => {
    setError(null);
    setSubmitting(true);
    try {
      const res = await googleSignIn({
        email: targetEmail.trim(),
        fullName: targetName.trim(),
        requestedRole
      });
      if (res.status === 'REGISTRATION_REQUIRED' && res.prefill) {
        setGoogleOpen(false);
        onGoRegister({
          email: res.prefill.email,
          fullName: res.prefill.fullName,
          authProvider: 'google',
          requestedRole: res.prefill.requestedRole,
          notice: res.reason || 'New user or new role detected. Please complete registration.'
        });
        return;
      }
      setGoogleOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google Sign-In failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const seededAccounts = [
    { label: 'System Admin', email: 'hari.admin@techcare360.in' },
    { label: 'Support Team Lead', email: 'meera.manager@techcare360.in' },
    { label: 'Support Agent L1', email: 'karthik.agent@techcare360.in' },
    { label: 'Support Engineer L2', email: 'ananya.eng@techcare360.in' },
    { label: 'Customer Success Exec', email: 'kavya.cs@techcare360.in' },
    { label: 'Finance Exec', email: 'rohit.finance@techcare360.in' },
    { label: 'Customer (Acme)', email: 'arjun.patel@acmefinserve.com' },
    { label: 'Read-Only Manager', email: 'sanjay.vp@techcare360.in' }
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-md space-y-5">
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
              <h1 className="text-xl font-bold text-slate-900 dark:text-white">Sign In to TechCare 360</h1>
              <p className="text-xs text-slate-500">Access your assigned role workspace</p>
            </div>
          </div>

          {(successBanner || (recoveryMode === 'none' && recNotice)) && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" /> {recNotice || successBanner}
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" /> {error}
            </div>
          )}

          {/* Google Sign-In Button */}
          {(demoAuthEnabled || googleConfigured) && (
            <>
              <button
                type="button"
                onClick={() => {
                  if (!demoAuthEnabled && !googleConfigured) {
                    setError('Google OAuth is not configured on this environment.');
                    return;
                  }
                  setGoogleOpen(true);
                }}
                className="w-full flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-sm font-semibold text-slate-800 dark:text-slate-100 transition"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#EA4335" d="M12 10.2v3.9h5.4c-.2 1.2-1.4 3.6-5.4 3.6-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.1 14.5 2.2 12 2.2 6.6 2.2 2.2 6.6 2.2 12s4.4 9.8 9.8 9.8c5.7 0 9.4-4 9.4-9.6 0-.6-.1-1.1-.2-1.6H12z" />
                </svg>
                Sign in with Google
              </button>

              <div className="relative flex py-1 items-center">
                <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
                <span className="flex-shrink mx-3 text-[11px] uppercase tracking-wider text-slate-400">or email</span>
                <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
              </div>
            </>
          )}

          <form onSubmit={handlePasswordLogin} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  required
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-xl bg-blue-600 text-white font-semibold text-sm hover:bg-blue-700 disabled:opacity-60"
            >
              {submitting ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="flex items-center justify-between text-xs text-slate-500">
            <button
              type="button"
              onClick={() => {
                setRecEmail(email);
                setRecNotice(null);
                setRecoveryMode(recoveryMode === 'forgot' ? 'none' : 'forgot');
              }}
              className="text-blue-600 hover:underline font-medium"
            >
              Forgot password?
            </button>
            <button
              type="button"
              onClick={() => {
                setRecEmail(email);
                setRecNotice(null);
                setRecoveryMode(recoveryMode === 'verify' ? 'none' : 'verify');
              }}
              className="text-blue-600 hover:underline font-medium"
            >
              Verify email
            </button>
          </div>

          {recoveryMode === 'forgot' && (
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2.5 text-xs">
              <p className="font-bold text-slate-800 dark:text-white">Account Recovery &amp; Password Reset</p>
              {recNotice && <p className="text-emerald-700 dark:text-emerald-300">{recNotice}</p>}
              <form onSubmit={handleRequestRecovery} className="flex gap-2">
                <input
                  required
                  type="email"
                  value={recEmail}
                  onChange={(e) => setRecEmail(e.target.value)}
                  placeholder="Registered email"
                  className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
                <button type="submit" className="px-3 py-1.5 rounded-lg bg-slate-800 text-white font-semibold">Send</button>
              </form>
              <form onSubmit={handleResetPassword} className="space-y-2">
                <input
                  required
                  value={recToken}
                  onChange={(e) => setRecToken(e.target.value)}
                  placeholder="Recovery token"
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
                <input
                  required
                  type="password"
                  value={recPassword}
                  onChange={(e) => setRecPassword(e.target.value)}
                  placeholder="New password (min 8 chars)"
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
                <button type="submit" className="w-full py-1.5 rounded-lg bg-blue-600 text-white font-semibold">Reset Password</button>
              </form>
            </div>
          )}

          {recoveryMode === 'verify' && (
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2.5 text-xs">
              <p className="font-bold text-slate-800 dark:text-white">Email Verification</p>
              {recNotice && <p className="text-emerald-700 dark:text-emerald-300">{recNotice}</p>}
              <form onSubmit={handleRequestVerify} className="flex gap-2">
                <input
                  required
                  type="email"
                  value={recEmail}
                  onChange={(e) => setRecEmail(e.target.value)}
                  placeholder="Account email"
                  className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
                <button type="submit" className="px-3 py-1.5 rounded-lg bg-slate-800 text-white font-semibold">Request Token</button>
              </form>
              <form onSubmit={handleVerifyEmail} className="flex gap-2">
                <input
                  required
                  value={recToken}
                  onChange={(e) => setRecToken(e.target.value)}
                  placeholder="Verification token"
                  className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
                <button type="submit" className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold">Confirm</button>
              </form>
            </div>
          )}

          <div className="text-center text-xs text-slate-500 pt-1">
            New user or registering a new role?{' '}
            <button
              type="button"
              onClick={() => onGoRegister()}
              className="font-semibold text-blue-600 hover:underline"
            >
              Create Account →
            </button>
          </div>

          {/* Seeded Test Credentials Reference (Sandbox/Demo mode only) */}
          {demoAuthEnabled && (
            <details className="pt-2 border-t border-slate-200 dark:border-slate-800 text-xs">
              <summary className="cursor-pointer font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200">
                Test Role Accounts (Sandbox Only)
              </summary>
              <div className="mt-2 grid grid-cols-1 gap-1.5">
                {seededAccounts.map((acc) => (
                  <button
                    key={acc.email}
                    type="button"
                    onClick={() => {
                      setEmail(acc.email);
                      setPassword('TechCare@2026');
                    }}
                    className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-950/40 text-left"
                  >
                    <span className="font-semibold text-slate-700 dark:text-slate-200">{acc.label}</span>
                    <span className="font-mono text-[11px] text-slate-500">{acc.email}</span>
                  </button>
                ))}
              </div>
            </details>
          )}
        </div>
      </div>

      {/* Google Account Chooser Modal */}
      {googleOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">Sign in with Google</h2>
                <p className="text-xs text-slate-500">
                  Existing users enter their dashboard directly. New users or new roles automatically move to registration.
                </p>
              </div>
              <button onClick={() => setGoogleOpen(false)} className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              <p className="text-[11px] font-bold uppercase text-slate-400">Existing Google-Linked Users</p>
              <button
                type="button"
                onClick={() => handleGoogleSubmit('ananya.eng@techcare360.in', 'Ananya Rao')}
                className="w-full flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-left text-xs"
              >
                <div>
                  <p className="font-bold">Ananya Rao (Technical Engineer)</p>
                  <p className="text-slate-500">ananya.eng@techcare360.in</p>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </button>
              <button
                type="button"
                onClick={() => handleGoogleSubmit('arjun.patel@acmefinserve.com', 'Arjun Patel')}
                className="w-full flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-left text-xs"
              >
                <div>
                  <p className="font-bold">Arjun Patel (Customer — Acme FinServe)</p>
                  <p className="text-slate-500">arjun.patel@acmefinserve.com</p>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </button>
            </div>

            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5 text-xs">
              <p className="font-bold text-slate-700 dark:text-slate-200">Use Another Google Account (or New Role)</p>
              <input
                type="email"
                value={googleEmail}
                onChange={(e) => setGoogleEmail(e.target.value)}
                placeholder="Enter Google email (e.g. new.engineer@gmail.com)"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={googleName}
                  onChange={(e) => setGoogleName(e.target.value)}
                  placeholder="Full Name"
                  className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
                <select
                  value={googleRoleHint}
                  onChange={(e) => setGoogleRoleHint(e.target.value)}
                  className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                >
                  <option value="">Auto-detect Role</option>
                  <option value="customer">Customer</option>
                  <option value="support_agent_l1">Support Agent L1</option>
                  <option value="support_engineer_l2">Support Engineer L2</option>
                  <option value="support_team_lead">Support Team Lead</option>
                  <option value="customer_success_exec">Customer Success Exec</option>
                  <option value="finance_exec">Finance Exec</option>
                  <option value="system_admin">System Admin</option>
                  <option value="read_only_manager">Read-Only Manager</option>
                </select>
              </div>
              <button
                type="button"
                disabled={!googleEmail.trim() || submitting}
                onClick={() =>
                  handleGoogleSubmit(
                    googleEmail,
                    googleName || googleEmail.split('@')[0],
                    (googleRoleHint || undefined) as RoleKey | undefined
                  )
                }
                className="w-full py-2 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700 disabled:opacity-50"
              >
                Continue with Google
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
