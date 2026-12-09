import React, { useEffect, useState } from 'react';
import { Settings, Plus, RefreshCw, CreditCard, ShieldAlert } from 'lucide-react';
import { GstConfig, SubscriptionMapping, SubscriptionPlan } from '../types/techcare';
import { apiRequest } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import { KpiCard, LoadingSkeleton, StatusBadge } from '../components/common/Badges';
import { AnimatedPage, useToast } from '../components/common/MotionPrimitives';
import { formatINRFromPaise, rupeesToPaise } from '../utils/currency';

interface AdminBillingOverview {
  metrics: {
    totalSubscribers: number;
    activeSubscriptions: number;
    trialUsers: number;
    cancelledOrSuspended: number;
    mrrPaise: number;
    arrPaise: number;
  };
  plans: SubscriptionPlan[];
  subscriptions: SubscriptionMapping[];
  gstConfigs: GstConfig[];
}

export const AdminSubscriptionPlansPage: React.FC = () => {
  const { currentUser } = useAuth();
  const { pushToast } = useToast();
  const [overview, setOverview] = useState<AdminBillingOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Create / Edit plan state (entered in INR Rupees, saved in Paise)
  const [planCode, setPlanCode] = useState('');
  const [planName, setPlanName] = useState('');
  const [monthlyRupees, setMonthlyRupees] = useState(7999);
  const [annualRupees, setAnnualRupees] = useState(79990);
  const [userLimit, setUserLimit] = useState(50);
  const [agentLimit, setAgentLimit] = useState(15);
  const [ticketQuota, setTicketQuota] = useState(5000);
  const [trialDays, setTrialDays] = useState(14);

  // GST Config edit state
  const [gstRate, setGstRate] = useState(18);
  const [homeState, setHomeState] = useState('Tamil Nadu');
  const [supplierGstin, setSupplierGstin] = useState('33AAACT2727Q1ZW');

  const isAdmin = currentUser?.roleKey === 'system_admin';

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<AdminBillingOverview>('/subscriptions/admin/overview');
      setOverview(res);
      const activeGst = res.gstConfigs.find((g) => g.isActive);
      if (activeGst) {
        setGstRate(activeGst.ratePercent);
        setHomeState(activeGst.homeState);
        setSupplierGstin(activeGst.supplierGstin || '');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin subscription overview.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?.id]);

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/subscriptions/admin/plans', {
        method: 'POST',
        body: JSON.stringify({
          planCode: planCode.trim().toUpperCase(),
          name: planName.trim(),
          monthlyPricePaise: rupeesToPaise(monthlyRupees),
          annualPricePaise: rupeesToPaise(annualRupees),
          userLimit,
          agentLimit,
          ticketQuotaMonthly: ticketQuota,
          trialDays
        })
      });
      setPlanCode('');
      setPlanName('');
      pushToast('Subscription plan saved & synchronized.', 'success');
      await loadData();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Failed to save plan.', 'error');
    }
  };

  const handleTogglePlan = async (id: string) => {
    try {
      await apiRequest(`/subscriptions/admin/plans/${id}/toggle`, { method: 'PATCH', body: JSON.stringify({}) });
      pushToast('Plan visibility/activation toggled.', 'success');
      await loadData();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Failed to toggle plan.', 'error');
    }
  };

  const handleUpdateSubscriptionStatus = async (subId: string, status: string) => {
    try {
      await apiRequest(`/subscriptions/admin/accounts/${subId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status })
      });
      pushToast(`Tenant subscription set to ${status}.`, 'success');
      await loadData();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Failed to update subscription status.', 'error');
    }
  };

  const handleSaveGst = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/subscriptions/admin/gst', {
        method: 'PATCH',
        body: JSON.stringify({ ratePercent: gstRate, homeState, supplierGstin })
      });
      pushToast('GST tax configuration updated cleanly.', 'success');
      await loadData();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Failed to update GST configuration.', 'error');
    }
  };

  if (loading) return <LoadingSkeleton rows={5} label="Loading subscription governance..." />;

  const m = overview?.metrics;

  return (
    <AnimatedPage className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Settings className="w-5 h-5 text-blue-600" /> Admin Subscription Plans, Subscribers &amp; GST (INR)
          </h1>
          <p className="text-xs text-slate-500">
            Configure INR pricing, quotas, trials, tenant entitlement overrides, and Indian GST rules.
          </p>
        </div>
        <button onClick={loadData} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold hover:bg-slate-100">
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">{error}</div>
      )}

      {m && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard label="Total Subscribers" value={m.totalSubscribers} sublabel={`${m.activeSubscriptions} Active · ${m.trialUsers} Trialing`} icon={<CreditCard className="w-5 h-5" />} accent="blue" />
          <KpiCard label="Monthly Recurring (MRR)" value={formatINRFromPaise(m.mrrPaise)} sublabel="INR (en-IN) excl. GST" icon={<CreditCard className="w-5 h-5" />} accent="emerald" />
          <KpiCard label="Annual Run Rate (ARR)" value={formatINRFromPaise(m.arrPaise)} sublabel="Normalized annual INR" icon={<CreditCard className="w-5 h-5" />} accent="indigo" />
          <KpiCard label="Suspended / Cancelled" value={m.cancelledOrSuspended} sublabel="Restricted to Read-Only" icon={<ShieldAlert className="w-5 h-5" />} accent="amber" />
        </div>
      )}

      {/* Configurable Plans + GST */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-bold text-slate-900">Configured INR Subscription Plans</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="py-2 px-3">Plan</th>
                  <th className="py-2 px-3">Monthly (INR)</th>
                  <th className="py-2 px-3">Annual (INR)</th>
                  <th className="py-2 px-3">Quotas</th>
                  <th className="py-2 px-3">Status</th>
                  {isAdmin && <th className="py-2 px-3">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(overview?.plans || []).map((p) => (
                  <tr key={p.id}>
                    <td className="py-2 px-3">
                      <p className="font-bold text-slate-900">{p.name}</p>
                      <p className="font-mono text-[11px] text-slate-500">{p.planCode}</p>
                    </td>
                    <td className="py-2 px-3 tabular-nums font-semibold">{formatINRFromPaise(p.monthlyPricePaise)}</td>
                    <td className="py-2 px-3 tabular-nums font-semibold">{formatINRFromPaise(p.annualPricePaise)}</td>
                    <td className="py-2 px-3 text-[11px] text-slate-600">
                      {p.userLimit} users · {p.agentLimit} agents · {p.ticketQuotaMonthly} tkts/mo
                    </td>
                    <td className="py-2 px-3">
                      <StatusBadge status={p.isActive ? 'Approved' : 'Pending'} />
                    </td>
                    {isAdmin && (
                      <td className="py-2 px-3">
                        <button onClick={() => handleTogglePlan(p.id)} className="px-2.5 py-1 rounded border border-slate-300 text-[11px] font-semibold hover:bg-slate-100">
                          {p.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {isAdmin && (
            <form onSubmit={handleSavePlan} className="pt-3 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
              <input required value={planCode} onChange={(e) => setPlanCode(e.target.value)} placeholder="Code (e.g. GROWTH)" className="px-3 py-2 rounded-lg border border-slate-300" />
              <input required value={planName} onChange={(e) => setPlanName(e.target.value)} placeholder="Plan Name *" className="px-3 py-2 rounded-lg border border-slate-300" />
              <input required type="number" min={0} value={monthlyRupees} onChange={(e) => setMonthlyRupees(Number(e.target.value))} placeholder="Monthly ₹" className="px-3 py-2 rounded-lg border border-slate-300" />
              <input required type="number" min={0} value={annualRupees} onChange={(e) => setAnnualRupees(Number(e.target.value))} placeholder="Annual ₹" className="px-3 py-2 rounded-lg border border-slate-300" />
              <input required type="number" min={1} value={userLimit} onChange={(e) => setUserLimit(Number(e.target.value))} placeholder="User limit" className="px-3 py-2 rounded-lg border border-slate-300" />
              <input required type="number" min={1} value={agentLimit} onChange={(e) => setAgentLimit(Number(e.target.value))} placeholder="Agent limit" className="px-3 py-2 rounded-lg border border-slate-300" />
              <input required type="number" min={10} value={ticketQuota} onChange={(e) => setTicketQuota(Number(e.target.value))} placeholder="Tickets/mo" className="px-3 py-2 rounded-lg border border-slate-300" />
              <input required type="number" min={0} value={trialDays} onChange={(e) => setTrialDays(Number(e.target.value))} placeholder="Trial days" className="px-3 py-2 rounded-lg border border-slate-300" />
              <button type="submit" className="inline-flex items-center justify-center gap-1 px-4 py-2 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700">
                <Plus className="w-3.5 h-3.5" /> Add / Update Plan
              </button>
            </form>
          )}
        </div>

        {/* GST Settings */}
        <form onSubmit={handleSaveGst} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 text-xs h-fit">
          <h2 className="text-sm font-bold text-slate-900">Indian GST Configuration</h2>
          <p className="text-slate-500">Tax rate &amp; supplier place-of-supply drive automatic CGST/SGST vs. IGST invoicing.</p>
          <div>
            <label className="block font-semibold mb-1">GST Rate (%)</label>
            <input type="number" min={0} max={28} step="0.5" value={gstRate} onChange={(e) => setGstRate(Number(e.target.value))} disabled={!isAdmin} className="w-full px-3 py-2 rounded-lg border border-slate-300" />
          </div>
          <div>
            <label className="block font-semibold mb-1">Supplier Home State</label>
            <input value={homeState} onChange={(e) => setHomeState(e.target.value)} disabled={!isAdmin} className="w-full px-3 py-2 rounded-lg border border-slate-300" />
          </div>
          <div>
            <label className="block font-semibold mb-1">Supplier GSTIN</label>
            <input value={supplierGstin} onChange={(e) => setSupplierGstin(e.target.value)} disabled={!isAdmin} className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono" />
          </div>
          {isAdmin && (
            <button type="submit" className="w-full py-2 rounded-lg bg-slate-900 text-white font-semibold hover:bg-slate-800">
              Save GST Rules
            </button>
          )}
        </form>
      </div>

      {/* Subscriber Tenants Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
        <div className="px-5 py-3 border-b border-slate-200">
          <h2 className="text-sm font-bold text-slate-900">Tenant Subscriptions &amp; Entitlement Controls</h2>
        </div>
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
            <tr>
              <th className="py-2.5 px-4">Organization</th>
              <th className="py-2.5 px-4">Plan &amp; Cycle</th>
              <th className="py-2.5 px-4">GST State</th>
              <th className="py-2.5 px-4">Total (INR)</th>
              <th className="py-2.5 px-4">Status</th>
              {isAdmin && <th className="py-2.5 px-4">Override Status</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {(overview?.subscriptions || []).map((s) => (
              <tr key={s.id}>
                <td className="py-2.5 px-4 font-bold text-slate-900">{s.organizationName}</td>
                <td className="py-2.5 px-4">{s.planName} ({s.billingCycle})</td>
                <td className="py-2.5 px-4">{s.billingState || '—'}</td>
                <td className="py-2.5 px-4 tabular-nums font-semibold">{formatINRFromPaise(s.totalPaise)}</td>
                <td className="py-2.5 px-4"><StatusBadge status={s.status === 'Active' || s.status === 'Trialing' ? 'Approved' : 'Pending'} /></td>
                {isAdmin && (
                  <td className="py-2.5 px-4">
                    <select
                      value={s.status}
                      onChange={(e) => handleUpdateSubscriptionStatus(s.id, e.target.value)}
                      className="px-2 py-1 rounded border border-slate-300 bg-white text-[11px]"
                    >
                      <option value="Active">Active</option>
                      <option value="Trialing">Trialing</option>
                      <option value="GracePeriod">GracePeriod</option>
                      <option value="PastDue">PastDue</option>
                      <option value="Suspended">Suspended (Read-Only)</option>
                      <option value="Cancelled">Cancelled</option>
                    </select>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AnimatedPage>
  );
};
