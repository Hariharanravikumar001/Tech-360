import React, { useEffect, useState } from 'react';
import {
  CheckCircle2, ShieldCheck, Server, Code2, CreditCard,
  Send, Check, AlertCircle, Lock, Clock, Users, Wrench
} from 'lucide-react';
import { PublicLayout } from '../../components/public/PublicLayout';
import { apiRequest } from '../../services/apiClient';
import { SubscriptionPlan } from '../../types/techcare';
import { formatINRFromPaise } from '../../utils/currency';

interface Props {
  currentPath: string;
  onNavigatePath: (path: string) => void;
  onSelectPlanForRegister?: (planCode: string, billingCycle: 'monthly' | 'annual') => void;
}

interface PublicPlansPayload {
  currency: 'INR';
  plans: SubscriptionPlan[];
  gstConfig: { taxName: string; ratePercent: number; homeState: string } | null;
}

const ZOHO_ECOSYSTEM_MATRIX = [
  { product: 'Zoho Catalyst', tier: 'Core', sourceOfTruth: 'Serverless APIs, Data Store metadata, Auth, Cron, Retries & Cache', scope: 'Native SDK' },
  { product: 'Zoho Desk', tier: 'Core', sourceOfTruth: 'Authoritative Ticket Master, Conversations & Escalations', scope: 'Desk.tickets.*' },
  { product: 'Zoho CRM', tier: 'Core', sourceOfTruth: 'Customer Accounts, Contacts, Segmentation & Follow-up Tasks', scope: 'ZohoCRM.modules.*' },
  { product: 'Zoho Billing', tier: 'Core', sourceOfTruth: 'Subscription Plans (INR), Recurring Cycles, Trials & Upgrades', scope: 'ZohoSubscriptions.*' },
  { product: 'Zoho Books', tier: 'Core', sourceOfTruth: 'Service Accounting Invoices, Approvals, Payment Status & GST', scope: 'ZohoBooks.invoices.*' },
  { product: 'Zoho Analytics', tier: 'Core', sourceOfTruth: 'SLA, MRR/ARR, CSAT & Agent Performance Dashboards', scope: 'Analytics REST v2' },
  { product: 'Zoho SalesIQ', tier: 'Channel', sourceOfTruth: 'Live Visitor Chat & Chat-to-Ticket Intake', scope: 'Webhooks / v2' },
  { product: 'Zoho Assist', tier: 'Support', sourceOfTruth: 'Customer-Consented Remote Troubleshooting Sessions', scope: 'Assist v2' },
  { product: 'Zoho Cliq', tier: 'Collab', sourceOfTruth: 'Major Incident & SLA Breach Channel Alerts', scope: 'Cliq Webhooks' },
  { product: 'Zoho WorkDrive', tier: 'Storage', sourceOfTruth: 'Diagnostic Evidence & RCA Attachments', scope: 'WorkDrive v1' },
  { product: 'Zoho Mail', tier: 'Notify', sourceOfTruth: 'Verification Emails, Password Recovery & Updates', scope: 'Mail API' },
  { product: 'Zoho Forms', tier: 'Intake', sourceOfTruth: 'Structured Incident & Service Request Submissions', scope: 'Forms Webhook' },
  { product: 'Zoho Projects', tier: 'Eng', sourceOfTruth: 'Problem Investigation & Engineering Defect Tasks', scope: 'Projects v3' },
  { product: 'Zoho Flow & Sign', tier: 'Optional', sourceOfTruth: 'Cross-app Workflow Triggers & Optional SLA Sign-off', scope: 'Webhook / Sign v1' }
];

const API_GROUPS = [
  { group: 'Authentication & Security', items: ['POST /api/v1/auth/login', 'POST /api/v1/auth/register', 'POST /api/v1/auth/logout (token revocation)', 'POST /api/v1/auth/forgot-password', 'GET /api/v1/audit/logs'] },
  { group: 'Ticketing, SLA & Diagnostics', items: ['GET/POST /api/v1/tickets (entitlement-guarded)', 'POST /api/v1/tickets/:id/escalate', 'POST /api/v1/sla/sweep', 'POST /api/v1/diagnostics/inspect-endpoint', 'POST /api/v1/problems/:id/rca'] },
  { group: 'Subscriptions (INR), Billing & Admin', items: ['GET /api/v1/public/plans', 'GET/POST /api/v1/subscriptions/*', 'GET/POST /api/v1/billing/invoices', 'POST /api/v1/webhooks/zoho-billing', 'GET /api/v1/integrations/catalyst-db'] }
];

const DEMO_STEPS = [
  {
    step: '1. Subscribe in INR & Provision Entitlements',
    detail: 'Customer compares Starter, Professional, Business, or Enterprise plans in ₹ (INR), enters GSTIN/state, and receives tenant entitlements synced with Zoho Billing.',
    badge: 'Zoho Billing · INR Paise'
  },
  {
    step: '2. Submit Incident Ticket with Entitlement Check',
    detail: 'Backend validates active subscription quota, creates a Zoho Desk ticket, links CRM account 360 context, calculates business-hours SLA deadlines, and scores engineers.',
    badge: 'Zoho Desk + CRM + SLA'
  },
  {
    step: '3. Guided L1/L2 Diagnostics & 5-Whys RCA',
    detail: 'Agents inspect HTTP 401/403/500/502 codes, OAuth DC scopes, and DNS/AD checklists, escalate to L2 War Rooms if needed, and log verified 5-Whys RCA + KEDB workarounds.',
    badge: 'Diagnostics + KEDB'
  },
  {
    step: '4. Finance Approval, Analytics & Audit Trail',
    detail: 'Approved custom service fees sync cleanly to Zoho Books without duplicating Billing cycles, CSAT triggers follow-up if <=2 stars, and Analytics exports KPIs.',
    badge: 'Zoho Books + Analytics'
  }
];

export const PublicSubPages: React.FC<Props> = ({ currentPath, onNavigatePath, onSelectPlanForRegister }) => {
  const [plansData, setPlansData] = useState<PublicPlansPayload | null>(null);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly');
  const [services, setServices] = useState<Array<{ id: string; serviceName: string; status: string }>>([]);
  const [activeTourIdx, setActiveTourIdx] = useState(0);

  // Contact form state
  const [cName, setCName] = useState('');
  const [cEmail, setCEmail] = useState('');
  const [cCompany, setCCompany] = useState('');
  const [cPhone, setCPhone] = useState('');
  const [cTopic, setCTopic] = useState('Enterprise Demo & Evaluation');
  const [cMsg, setCMsg] = useState('');
  const [cSubmitting, setCSubmitting] = useState(false);
  const [cReceipt, setCReceipt] = useState<string | null>(null);
  const [cError, setCError] = useState<string | null>(null);

  useEffect(() => {
    if (currentPath === '/pricing') {
      apiRequest<PublicPlansPayload>('/public/plans').then(setPlansData).catch(() => {});
    }
    if (currentPath === '/docs') {
      apiRequest<{ services: Array<{ id: string; serviceName: string; status: string }> }>('/public/status')
        .then((res) => setServices(res.services))
        .catch(() => {});
    }
  }, [currentPath]);

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCSubmitting(true);
    setCError(null);
    setCReceipt(null);
    try {
      const res = await apiRequest<{ referenceId: string }>('/public/contact', {
        method: 'POST',
        body: JSON.stringify({
          fullName: cName,
          email: cEmail,
          company: cCompany,
          phone: cPhone,
          topic: cTopic,
          message: cMsg
        })
      });
      setCReceipt(res.referenceId);
      setCName('');
      setCEmail('');
      setCCompany('');
      setCPhone('');
      setCMsg('');
    } catch (err) {
      setCError(err instanceof Error ? err.message : 'Unable to submit enquiry right now.');
    } finally {
      setCSubmitting(false);
    }
  };

  return (
    <PublicLayout currentPath={currentPath} onNavigatePath={onNavigatePath}>
      {/* /platform — Platform Overview & Interactive Walkthrough */}
      {currentPath === '/platform' && (
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14 space-y-10">
          <div className="space-y-3 max-w-3xl">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600">Platform Architecture</span>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900">
              End-to-End Support, Diagnostics &amp; Subscription Lifecycle
            </h1>
            <p className="text-base text-slate-600">
              TechCare 360 separates customer portals, Tier-1/Tier-2 operations, customer success health, finance approvals, and executive governance behind strict backend RBAC.
            </p>
          </div>

          {/* Interactive Walkthrough */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap gap-2">
              {DEMO_STEPS.map((item, idx) => (
                <button
                  key={item.step}
                  onClick={() => setActiveTourIdx(idx)}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-xl border transition ${
                    activeTourIdx === idx
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  Step {idx + 1}
                </button>
              ))}
            </div>
            <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <span className="inline-block px-2.5 py-0.5 text-[11px] font-bold rounded bg-blue-100 text-blue-800">
                {DEMO_STEPS[activeTourIdx].badge}
              </span>
              <h2 className="text-lg font-bold text-slate-900">{DEMO_STEPS[activeTourIdx].step}</h2>
              <p className="text-sm text-slate-600">{DEMO_STEPS[activeTourIdx].detail}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            {[
              [<Clock className="w-5 h-5 text-blue-600" />, 'Business-Hours SLA', 'Configurable workdays/holidays, Waiting-on-Customer pauses, and 70/85/100% breach alerts.'],
              [<Users className="w-5 h-5 text-indigo-600" />, 'Skill & Load Routing', 'Scores technicians on skill overlap, department match, online availability, and queue capacity.'],
              [<Wrench className="w-5 h-5 text-emerald-600" />, '5-Whys RCA & KEDB', 'Links repeat incidents into formal root-cause records and surfaces workarounds at intake.'],
              [<Lock className="w-5 h-5 text-slate-700" />, 'Tenant Isolation', 'Enforces organizationId filtering, strips internal notes & draft invoices from customer responses.']
            ].map(([icon, title, desc]) => (
              <div key={String(title)} className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
                <div>{icon}</div>
                <h3 className="font-bold text-sm text-slate-900">{title}</h3>
                <p className="text-slate-600 leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* /integrations — Zoho Ecosystem Source-of-Truth Matrix */}
      {currentPath === '/integrations' && (
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14 space-y-8">
          <div className="space-y-3 max-w-3xl">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600">Zoho Ecosystem</span>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900">
              System-of-Truth Responsibilities Across Zoho Products
            </h1>
            <p className="text-base text-slate-600">
              All external API calls execute server-side inside Catalyst Node.js functions using OAuth 2.0, DC routing (.in default), bounded retries, and idempotency keys. Live connection statuses appear strictly inside the authenticated Admin Integration Console.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-700">
                  <tr>
                    <th className="py-3 px-4">Zoho Product</th>
                    <th className="py-3 px-4">Layer</th>
                    <th className="py-3 px-4">Authoritative Responsibility</th>
                    <th className="py-3 px-4">Adapter Scope</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {ZOHO_ECOSYSTEM_MATRIX.map((row) => (
                    <tr key={row.product}>
                      <td className="py-3 px-4 font-bold text-slate-900 whitespace-nowrap">{row.product}</td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-semibold">{row.tier}</span>
                      </td>
                      <td className="py-3 px-4 text-slate-700">{row.sourceOfTruth}</td>
                      <td className="py-3 px-4 font-mono text-slate-500">{row.scope}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* /pricing — Admin-Configured INR Plans & GST Details */}
      {currentPath === '/pricing' && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 space-y-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-600">Indian Rupee (INR) Plans</span>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900">
                Configurable Subscription Plans in INR (₹)
              </h1>
              <p className="text-sm text-slate-600">
                Plans, quotas, trial windows, and GST rules are managed dynamically by System Administrators and synchronized with Zoho Billing.
              </p>
            </div>
            <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 text-xs font-semibold">
              <button
                onClick={() => setBillingCycle('monthly')}
                className={`px-3.5 py-1.5 rounded-lg transition ${billingCycle === 'monthly' ? 'bg-blue-600 text-white' : 'text-slate-600'}`}
              >
                Monthly
              </button>
              <button
                onClick={() => setBillingCycle('annual')}
                className={`px-3.5 py-1.5 rounded-lg transition ${billingCycle === 'annual' ? 'bg-blue-600 text-white' : 'text-slate-600'}`}
              >
                Annual Billing
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {(plansData?.plans || []).map((plan) => {
              const pricePaise = billingCycle === 'annual' ? plan.annualPricePaise : plan.monthlyPricePaise;
              return (
                <div
                  key={plan.id}
                  className={`rounded-2xl bg-white p-6 flex flex-col justify-between border ${
                    plan.isPopular ? 'border-blue-600 ring-2 ring-blue-100 shadow-lg' : 'border-slate-200'
                  }`}
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-lg font-bold text-slate-900">{plan.name}</h2>
                      {plan.isPopular && (
                        <span className="px-2 py-0.5 text-[10px] font-bold uppercase rounded-full bg-blue-600 text-white">
                          Popular
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 min-h-[40px]">{plan.description}</p>
                    <div>
                      <p className="text-2xl font-extrabold text-slate-900 tabular-nums">
                        {formatINRFromPaise(pricePaise)}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        per {billingCycle === 'annual' ? 'year' : 'month'} · excl. GST
                        {plan.trialDays > 0 ? ` · ${plan.trialDays}-day trial` : ''}
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-[11px] space-y-1 text-slate-700">
                      <p><strong>Users:</strong> up to {plan.userLimit}</p>
                      <p><strong>Support Agents:</strong> up to {plan.agentLimit}</p>
                      <p><strong>Tickets / Month:</strong> {plan.ticketQuotaMonthly.toLocaleString('en-IN')}</p>
                      <p><strong>Storage:</strong> {plan.storageQuotaMb} MB</p>
                    </div>
                    <ul className="space-y-2 text-xs text-slate-700">
                      {plan.includedFeatures.map((feat) => (
                        <li key={feat} className="flex items-start gap-2">
                          <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <button
                    onClick={() =>
                      onSelectPlanForRegister
                        ? onSelectPlanForRegister(plan.planCode, billingCycle)
                        : onNavigatePath('/register')
                    }
                    className={`mt-6 w-full py-2.5 rounded-xl text-xs font-semibold transition ${
                      plan.isPopular
                        ? 'bg-blue-600 text-white hover:bg-blue-700'
                        : 'border border-slate-300 text-slate-800 hover:bg-slate-50'
                    }`}
                  >
                    {pricePaise === 0 ? 'Start Free Plan' : `Select ${plan.name}`}
                  </button>
                </div>
              );
            })}
          </div>

          {plansData?.gstConfig && (
            <div className="p-4 rounded-xl bg-white border border-slate-200 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-3">
              <span className="flex items-center gap-2 font-medium text-slate-800">
                <CreditCard className="w-4 h-4 text-blue-600" />
                Indian GST Tax Rule: {plansData.gstConfig.taxName} (Home State: {plansData.gstConfig.homeState} — CGST/SGST intra-state or IGST inter-state calculated at checkout)
              </span>
              <span className="font-mono text-[11px] text-slate-500">All amounts stored in integer paise (en-IN)</span>
            </div>
          )}
        </section>
      )}

      {/* /security — Security & Governance Controls */}
      {currentPath === '/security' && (
        <section className="max-w-5xl mx-auto px-4 sm:px-6 py-14 space-y-8">
          <div className="space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600">Security &amp; Compliance Readiness</span>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900">
              Backend Enforcement, Tenant Isolation &amp; Payment Safety
            </h1>
            <p className="text-base text-slate-600">
              Security rules are enforced server-side in Zoho Catalyst middleware — never trusted solely to frontend UI hiding.
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3 text-sm text-slate-800">
            {[
              'Salted Node crypto.scryptSync password hashing with timing-safe verification and explicit session revocation on logout.',
              '8-role RBAC permission matrix enforced on every API route; Read-Only Managers receive HTTP 403 on all mutations.',
              'Strict customer organizationId isolation; internal technician notes and Finance Draft invoices are stripped before response.',
              'Backend subscription entitlement checks gate protected ticket/diagnostic actions for expired or suspended accounts.',
              'Zero storage of credit card numbers or CVVs; Zoho Billing handles hosted payment collection with verified webhooks.',
              'Idempotency-Key deduplication, webhook replay protection, secret redaction in error logs, and full audit trail recording.'
            ].map((item) => (
              <div key={item} className="flex items-start gap-2.5">
                <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* /docs — API Reference, Schema & Live Platform Status */}
      {currentPath === '/docs' && (
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14 space-y-10">
          <div className="space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600">Documentation &amp; Status</span>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900">
              Technical Reference, API Endpoints &amp; Platform Health
            </h1>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {API_GROUPS.map((grp) => (
              <div key={grp.group} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
                <h2 className="text-sm font-bold flex items-center gap-2 text-slate-900">
                  <Code2 className="w-4 h-4 text-blue-600" /> {grp.group}
                </h2>
                <div className="space-y-1.5">
                  {grp.items.map((item) => (
                    <p key={item} className="px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-100 text-xs font-mono text-slate-700">
                      {item}
                    </p>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-3">
            <h2 className="text-lg font-bold text-slate-900">Core Service Availability (`/api/v1/public/status`)</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {services.map((s) => (
                <div key={s.id} className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between">
                  <span className="font-semibold text-xs flex items-center gap-2 text-slate-900">
                    <Server className="w-4 h-4 text-blue-600" /> {s.serviceName}
                  </span>
                  <span className="px-2 py-0.5 text-[11px] font-semibold rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                    {s.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* /contact — Working Contact & Enquiry Submission */}
      {currentPath === '/contact' && (
        <section className="max-w-3xl mx-auto px-4 sm:px-6 py-14 space-y-6">
          <div className="space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600">Contact Us</span>
            <h1 className="text-3xl font-extrabold text-slate-900">Request an Architecture Walkthrough or Plan Consultation</h1>
            <p className="text-sm text-slate-600">
              Submit your business or evaluation details below. Enquiries persist directly to Zoho Catalyst storage.
            </p>
          </div>

          {cReceipt && (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              Enquiry recorded cleanly. Reference ID: <span className="font-mono font-bold">{cReceipt}</span>
            </div>
          )}
          {cError && (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" /> {cError}
            </div>
          )}

          <form onSubmit={handleContactSubmit} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 text-xs sm:text-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
                <input required value={cName} onChange={(e) => setCName(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Work Email *</label>
                <input required type="email" value={cEmail} onChange={(e) => setCEmail(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300" />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Company / Organization</label>
                <input value={cCompany} onChange={(e) => setCCompany(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Enquiry Topic</label>
                <select value={cTopic} onChange={(e) => setCTopic(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white">
                  <option value="Enterprise Demo & Evaluation">Enterprise Demo &amp; Evaluation</option>
                  <option value="INR Subscription & GST Pricing">INR Subscription &amp; GST Pricing</option>
                  <option value="Zoho Ecosystem Integration">Zoho Ecosystem Integration</option>
                  <option value="Academic / Technical Review">Academic / Technical Review</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Phone (Optional)</label>
              <input value={cPhone} onChange={(e) => setCPhone(e.target.value)} placeholder="+91 98XXXXXXXX" className="w-full px-3 py-2 rounded-xl border border-slate-300" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Message / Requirements *</label>
              <textarea required rows={4} value={cMsg} onChange={(e) => setCMsg(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300" />
            </div>
            <button
              type="submit"
              disabled={cSubmitting}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700 disabled:opacity-60"
            >
              <Send className="w-4 h-4" /> {cSubmitting ? 'Submitting...' : 'Send Enquiry'}
            </button>
          </form>
        </section>
      )}
    </PublicLayout>
  );
};
