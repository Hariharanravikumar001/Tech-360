import React, { useEffect, useState } from 'react';
import { CreditCard, CheckCircle2, AlertTriangle, ArrowUpRight, RefreshCw, XCircle } from 'lucide-react';
import { GstConfig, SubscriptionMapping, SubscriptionPlan } from '../types/techcare';
import { apiRequest } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import { LoadingSkeleton, StatusBadge } from '../components/common/Badges';
import { AnimatedPage, ConfirmDialog, useToast } from '../components/common/MotionPrimitives';
import { calculateGstFromPaise, formatINRFromPaise } from '../utils/currency';

interface PaymentHistoryItem {
  id: string;
  eventRef: string;
  sourceSystem: string;
  billingPeriod: string;
  subtotalPaise: number;
  taxPaise: number;
  totalPaise: number;
  currency: 'INR';
  paymentStatus: string;
  externalInvoiceId: string;
  createdAt: string;
}

interface SubscriptionOverviewPayload {
  subscription: SubscriptionMapping | null;
  entitlements: {
    planCode: string;
    userLimit: number;
    agentLimit: number;
    ticketQuotaMonthly: number;
    storageQuotaMb: number;
    apiQuotaDaily: number;
    includedFeatures: string[];
    effectiveStatus: string;
  } | null;
  usage: {
    ticketsCreated: number;
    activeUsers: number;
    activeAgents: number;
    storageUsedMb: number;
    apiCallsToday: number;
  } | null;
  plans: SubscriptionPlan[];
  gstConfig: GstConfig | null;
  payments: PaymentHistoryItem[];
}

export const SubscriptionPortalPage: React.FC = () => {
  const { currentUser } = useAuth();
  const { pushToast } = useToast();
  const [data, setData] = useState<SubscriptionOverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Billing info / checkout form
  const [selectedPlanCode, setSelectedPlanCode] = useState('PROFESSIONAL');
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly');
  const [gstin, setGstin] = useState('');
  const [billingState, setBillingState] = useState('Tamil Nadu');
  const [billingAddress, setBillingAddress] = useState('');
  const [couponCode, setCouponCode] = useState('');
  const [confirmCancel, setConfirmCancel] = useState(false);

  const isCustomer = currentUser?.roleKey === 'customer';

  const loadOverview = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<SubscriptionOverviewPayload>('/subscriptions/me');
      setData(res);
      if (res.subscription) {
        setSelectedPlanCode(res.subscription.planCode);
        setBillingCycle(res.subscription.billingCycle);
        setGstin(res.subscription.gstin || '');
        setBillingState(res.subscription.billingState || 'Tamil Nadu');
        setBillingAddress(res.subscription.billingAddress || '');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load subscription telemetry.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?.id]);

  const handleCheckoutOrChangePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/subscriptions/change-plan', {
        method: 'POST',
        body: JSON.stringify({
          planCode: selectedPlanCode,
          billingCycle,
          gstin: gstin.trim(),
          billingState: billingState.trim(),
          billingAddress: billingAddress.trim(),
          couponCode: couponCode.trim()
        })
      });
      pushToast('Subscription plan & GST details updated cleanly via Zoho Billing.', 'success');
      await loadOverview();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Plan change failed.', 'error');
    }
  };

  const handleCancelSubscription = async () => {
    try {
      await apiRequest('/subscriptions/cancel', { method: 'POST', body: JSON.stringify({}) });
      setConfirmCancel(false);
      pushToast('Subscription marked Cancelled (read-only portal rules active after cycle).', 'info');
      await loadOverview();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Cancellation failed.', 'error');
    }
  };

  const handleReactivate = async () => {
    try {
      await apiRequest('/subscriptions/reactivate', { method: 'POST', body: JSON.stringify({}) });
      pushToast('Subscription reactivated cleanly.', 'success');
      await loadOverview();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Reactivation failed.', 'error');
    }
  };

  if (loading) return <LoadingSkeleton rows={5} label="Loading Zoho Billing INR subscription..." />;

  const sub = data?.subscription;
  const ent = data?.entitlements;
  const usg = data?.usage;
  const activePlan = (data?.plans || []).find((p) => p.planCode === selectedPlanCode) || data?.plans?.[0];
  const basePaise = activePlan
    ? billingCycle === 'annual'
      ? activePlan.annualPricePaise
      : activePlan.monthlyPricePaise
    : 0;
  const gstPreview = calculateGstFromPaise({
    subtotalPaise: basePaise,
    taxRatePercent: data?.gstConfig?.ratePercent ?? 18,
    billingState,
    supplierState: data?.gstConfig?.homeState || 'Tamil Nadu'
  });

  return (
    <AnimatedPage className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-blue-600" /> Subscription, Usage &amp; INR Billing
          </h1>
          <p className="text-xs text-slate-500">
            Zoho Billing subscription lifecycle, quota entitlements, Indian GST breakdown, and payment history.
          </p>
        </div>
        <button onClick={loadOverview} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold hover:bg-slate-100">
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">{error}</div>
      )}

      {sub && (sub.status === 'PastDue' || sub.status === 'Suspended' || sub.status === 'Cancelled') && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-start gap-2.5 text-amber-900">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
            <div>
              <p className="font-bold">Subscription Status: {sub.status}</p>
              <p>
                {sub.status === 'Suspended' || sub.status === 'Cancelled'
                  ? 'Paid actions (creating new tickets/assist requests) are restricted to read-only until reactivated.'
                  : 'Payment overdue — resolve via Zoho Billing checkout before grace period expires.'}
              </p>
            </div>
          </div>
          {isCustomer && (
            <button onClick={handleReactivate} className="px-3.5 py-2 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700">
              Reactivate Subscription
            </button>
          )}
        </div>
      )}

      {/* Current Subscription Card */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Current Organization Plan</p>
              <h2 className="text-lg font-extrabold text-slate-900">
                {sub?.planName || 'Starter'} ({sub?.billingCycle || 'monthly'})
              </h2>
              <p className="text-xs text-slate-500">
                Zoho Billing ID: <span className="font-mono">{sub?.zohoBillingSubscriptionId || 'Pending Sync'}</span>
              </p>
            </div>
            <div className="text-right space-y-1">
              <StatusBadge status={sub?.status === 'Active' || sub?.status === 'Trialing' ? 'Approved' : 'Pending'} />
              <p className="text-base font-extrabold text-slate-900 tabular-nums">
                {formatINRFromPaise(sub?.totalPaise ?? 0)} <span className="text-[11px] font-normal text-slate-500">incl. GST</span>
              </p>
            </div>
          </div>

          {ent && usg && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-100 text-xs">
              <div className="p-3 rounded-lg bg-slate-50">
                <p className="text-slate-500">Monthly Tickets</p>
                <p className="font-bold text-slate-900">{usg.ticketsCreated} / {ent.ticketQuotaMonthly.toLocaleString('en-IN')}</p>
              </div>
              <div className="p-3 rounded-lg bg-slate-50">
                <p className="text-slate-500">Users</p>
                <p className="font-bold text-slate-900">{usg.activeUsers} / {ent.userLimit}</p>
              </div>
              <div className="p-3 rounded-lg bg-slate-50">
                <p className="text-slate-500">Support Agents</p>
                <p className="font-bold text-slate-900">{usg.activeAgents} / {ent.agentLimit}</p>
              </div>
              <div className="p-3 rounded-lg bg-slate-50">
                <p className="text-slate-500">Next Renewal</p>
                <p className="font-bold text-slate-900">{sub?.currentPeriodEnd ? sub.currentPeriodEnd.slice(0, 10) : 'Free Tier'}</p>
              </div>
            </div>
          )}

          {isCustomer && sub && sub.status !== 'Cancelled' && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
              <span className="text-slate-500">
                Hosted card/UPI payment methods are managed strictly inside Zoho Billing (zero card/CVV storage here).
              </span>
              <button
                type="button"
                onClick={() => setConfirmCancel(true)}
                className="inline-flex items-center gap-1 text-rose-600 hover:underline font-semibold"
              >
                <XCircle className="w-3.5 h-3.5" /> Cancel Subscription
              </button>
            </div>
          )}
        </div>

        {/* GST Preview & Upgrade/Downgrade Form */}
        {isCustomer && (
          <form onSubmit={handleCheckoutOrChangePlan} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 text-xs">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <ArrowUpRight className="w-4 h-4 text-blue-600" /> Upgrade / Change INR Plan
            </h2>
            <div className="grid grid-cols-2 gap-2">
              <select value={selectedPlanCode} onChange={(e) => setSelectedPlanCode(e.target.value)} className="px-2.5 py-2 rounded-lg border border-slate-300 bg-white">
                {(data?.plans || []).map((p) => (
                  <option key={p.id} value={p.planCode}>{p.name}</option>
                ))}
              </select>
              <select value={billingCycle} onChange={(e) => setBillingCycle(e.target.value as 'monthly' | 'annual')} className="px-2.5 py-2 rounded-lg border border-slate-300 bg-white">
                <option value="monthly">Monthly</option>
                <option value="annual">Annual</option>
              </select>
            </div>
            <input value={billingState} onChange={(e) => setBillingState(e.target.value)} placeholder="Billing State (e.g. Tamil Nadu)" required className="w-full px-3 py-2 rounded-lg border border-slate-300" />
            <input value={gstin} onChange={(e) => setGstin(e.target.value)} placeholder="Customer GSTIN (Optional)" className="w-full px-3 py-2 rounded-lg border border-slate-300" />
            <input value={billingAddress} onChange={(e) => setBillingAddress(e.target.value)} placeholder="Registered Billing Address" className="w-full px-3 py-2 rounded-lg border border-slate-300" />
            <input value={couponCode} onChange={(e) => setCouponCode(e.target.value)} placeholder="Coupon Code (e.g. INDIA20)" className="w-full px-3 py-2 rounded-lg border border-slate-300" />

            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
              <div className="flex justify-between"><span>Base Price</span><span className="tabular-nums font-medium">{formatINRFromPaise(gstPreview.subtotalPaise)}</span></div>
              {gstPreview.supplyType === 'INTRA_STATE' ? (
                <>
                  <div className="flex justify-between text-slate-600"><span>CGST ({(gstPreview.taxRatePercent / 2).toFixed(1)}%)</span><span className="tabular-nums">{formatINRFromPaise(gstPreview.cgstPaise)}</span></div>
                  <div className="flex justify-between text-slate-600"><span>SGST ({(gstPreview.taxRatePercent / 2).toFixed(1)}%)</span><span className="tabular-nums">{formatINRFromPaise(gstPreview.sgstPaise)}</span></div>
                </>
              ) : (
                <div className="flex justify-between text-slate-600"><span>IGST ({gstPreview.taxRatePercent}%)</span><span className="tabular-nums">{formatINRFromPaise(gstPreview.igstPaise)}</span></div>
              )}
              <div className="flex justify-between font-bold text-slate-900 pt-1 border-t border-slate-200">
                <span>Total (INR)</span><span className="tabular-nums">{formatINRFromPaise(gstPreview.totalPaise)}</span>
              </div>
            </div>

            <button type="submit" className="w-full py-2 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700">
              Confirm Plan &amp; Sync Zoho Billing
            </button>
          </form>
        )}
      </div>

      {/* Zoho Billing Payment & Renewal History */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
        <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Subscription Payment History (Zoho Billing)
          </h2>
          <span className="text-[11px] text-slate-500">All amounts in INR (₹) · Non-duplicated with Zoho Books</span>
        </div>
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
            <tr>
              <th className="py-2.5 px-4">Reference</th>
              <th className="py-2.5 px-4">Billing Period</th>
              <th className="py-2.5 px-4">External Invoice ID</th>
              <th className="py-2.5 px-4">Subtotal</th>
              <th className="py-2.5 px-4">GST</th>
              <th className="py-2.5 px-4">Total (INR)</th>
              <th className="py-2.5 px-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {(data?.payments || []).map((p) => (
              <tr key={p.id}>
                <td className="py-2.5 px-4 font-mono font-bold text-blue-600">{p.eventRef}</td>
                <td className="py-2.5 px-4">{p.billingPeriod}</td>
                <td className="py-2.5 px-4 font-mono">{p.externalInvoiceId}</td>
                <td className="py-2.5 px-4 tabular-nums">{formatINRFromPaise(p.subtotalPaise)}</td>
                <td className="py-2.5 px-4 tabular-nums">{formatINRFromPaise(p.taxPaise)}</td>
                <td className="py-2.5 px-4 font-bold tabular-nums">{formatINRFromPaise(p.totalPaise)}</td>
                <td className="py-2.5 px-4"><StatusBadge status={p.paymentStatus === 'Paid' ? 'Approved' : 'Pending'} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ConfirmDialog
        open={confirmCancel}
        title="Cancel Organization Subscription?"
        description="Cancelling moves the organization out of active recurring billing and switches gated write operations to read-only access."
        confirmLabel="Cancel Subscription"
        danger
        onConfirm={handleCancelSubscription}
        onCancel={() => setConfirmCancel(false)}
      />
    </AnimatedPage>
  );
};
