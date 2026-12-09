import React, { useEffect, useState } from 'react';
import {
  ArrowRight, CheckCircle2, Ticket, Users, Clock, ShieldAlert, Wrench,
  TerminalSquare, BarChart3, ChevronDown, Search, Lock, CreditCard, Building2, Check
} from 'lucide-react';
import { PublicLayout } from '../components/public/PublicLayout';
import { apiRequest } from '../services/apiClient';
import { SubscriptionPlan } from '../types/techcare';
import { formatINRFromPaise } from '../utils/currency';

interface Props {
  currentPath: string;
  onNavigatePath: (path: string) => void;
  onSelectPlanForRegister?: (planCode: string, billingCycle: 'monthly' | 'annual') => void;
}

const ROLE_BLUEPRINTS = [
  {
    id: 'customer',
    label: 'Customer',
    boundary: 'Scoped strictly to own organization',
    features: [
      'Raise tickets with real-time Knowledge Base deflection',
      'Manage INR subscription plan, billing state & approved invoices',
      'Grant explicit consent before Zoho Assist remote sessions',
      'Track SLA progress and submit resolved ticket CSAT feedback'
    ]
  },
  {
    id: 'support_agent_l1',
    label: 'Agent L1',
    boundary: 'Tier-1 intake & omnichannel queue',
    features: [
      'Convert Live Chat, Email & Forms intake into Zoho Desk tickets',
      'Write public replies vs. customer-hidden internal engineering notes',
      'Run HTTP 401/403/500 & OAuth scope diagnostics checklists',
      'Escalate verified technical issues to Tier-2 Engineers'
    ]
  },
  {
    id: 'support_engineer_l2',
    label: 'Engineer L2',
    boundary: 'Diagnostics, War Room & RCA',
    features: [
      'Coordinate Major Incident War Rooms across linked customer tickets',
      'Document 5-Whys Root Cause Analysis & Known Error workarounds',
      'Inspect DNS/VPN, API request & Windows/AD troubleshooting logs',
      'Manage CMDB assets, correlated alerts & CAB change requests'
    ]
  },
  {
    id: 'support_team_lead',
    label: 'Team Lead',
    boundary: 'SLA governance & routing',
    features: [
      'Configure business-hours SLA policies, holidays & pause rules',
      'Balance engineer queues with skill & workload capacity scoring',
      'Review escalations, Change Approval Board items & KB approvals',
      'Monitor SLA breach sweeps across 70% / 85% / 100% thresholds'
    ]
  },
  {
    id: 'customer_success_exec',
    label: 'Customer Success',
    boundary: 'Account health & renewals',
    features: [
      'Review Customer 360 history combining tickets, CSAT & assets',
      'Calculate explainable health risk scores (Healthy / Watch / At Risk)',
      'Respond immediately to <= 2-star CSAT retention follow-up alerts',
      'Monitor subscription tier, trial expiry & customer reports'
    ]
  },
  {
    id: 'finance_exec',
    label: 'Finance Exec',
    boundary: 'INR billing, GST & Zoho Books',
    features: [
      'Create & approve customer service invoices in INR (integer paise)',
      'Track GSTIN, place-of-supply CGST/SGST vs. IGST breakdowns',
      'Monitor Zoho Billing subscription renewals & failed payments',
      'Maintain strict separation from billing vs. technical diagnostic logs'
    ]
  },
  {
    id: 'system_admin',
    label: 'System Admin',
    boundary: 'Plans, RBAC & Zoho health',
    features: [
      'Configure subscription plans (INR), quotas, trials, coupons & GST slabs',
      'Enforce backend entitlements, grace periods & user RBAC roles',
      'Inspect live Zoho adapter statuses, webhooks & dead-letter retries',
      'Review immutable security and billing audit trails'
    ]
  },
  {
    id: 'read_only_manager',
    label: 'Read-Only Manager',
    boundary: 'Executive KPIs (GET-only)',
    features: [
      'Track FRT, MTTR, FCR, SLA compliance, MRR/ARR & CSAT KPIs',
      'Export CSV operational performance & revenue reports',
      'Inspect team capacity and recurring problem trends safely',
      'Blocked on all mutating API endpoints with HTTP 403'
    ]
  }
];

const FAQS = [
  ['How do Zoho Billing and Zoho Books work together in TechCare 360?', 'Zoho Billing is the authoritative system for recurring subscription plans, trials, upgrades, downgrades, cancellations, and renewals in INR. Zoho Books handles accounting and Finance-approved custom service invoices. Duplicate invoice checks prevent overlapping billing for the same cycle.'],
  ['How are Indian Rupee (₹) and GST amounts calculated?', 'All monetary values are stored and calculated in whole integer paise on backend and frontend utilities to prevent floating-point drift, formatted in en-IN with two decimal places (e.g. ₹1,25,000.00), and split into CGST+SGST or IGST using administrator-configured GST rules.'],
  ['How does subscription entitlement enforcement work?', 'Catalyst backend middleware verifies the organization subscription status and monthly ticket quota before permitting ticket creation or paid operations. Suspended or expired trial accounts enter read-only mode so users can inspect existing records or renew safely.'],
  ['How are customer records and internal technician notes isolated?', 'Every customer session is restricted server-side to its organizationId via assertOrgAccess. Internal notes, diagnostic logs, and Finance Draft invoices are stripped before responses leave the API.']
];

export const LandingPage: React.FC<Props> = ({ currentPath, onNavigatePath, onSelectPlanForRegister }) => {
  const [selectedRoleId, setSelectedRoleId] = useState(ROLE_BLUEPRINTS[0].id);
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly');
  const [faqQuery, setFaqQuery] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    apiRequest<{ plans: SubscriptionPlan[] }>('/public/plans')
      .then((res) => setPlans(res.plans || []))
      .catch(() => {});
  }, []);

  const selectedRole = ROLE_BLUEPRINTS.find((r) => r.id === selectedRoleId) || ROLE_BLUEPRINTS[0];
  const filteredFaqs = FAQS.filter(
    ([q, a]) => q.toLowerCase().includes(faqQuery.toLowerCase()) || a.toLowerCase().includes(faqQuery.toLowerCase())
  );

  return (
    <PublicLayout currentPath={currentPath} onNavigatePath={onNavigatePath}>
      {/* 1. Hero & Value Proposition */}
      <section className="relative overflow-hidden bg-gradient-to-b from-slate-950 via-slate-900 to-blue-950 text-white py-14 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-6 space-y-6 pt-2">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 border border-blue-400/30 text-cyan-300 text-xs font-semibold">
              TechCare 360 Enterprise · Unified Support, ITSM &amp; INR Billing
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              Unified Customer Support,{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-300">
                IT Service &amp; Subscription Ops.
              </span>
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
              TechCare 360 is an independent enterprise SaaS platform for customer support tickets, business-hours SLAs, L1/L2 technical troubleshooting, 5-Whys Root Cause Analysis, INR subscription billing, and finance approvals — running on Catalyst cloud functions with optional Zoho product connectors.
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => onNavigatePath('/register')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm shadow-lg"
              >
                Start Free Workspace <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => onNavigatePath('/platform')}
                className="px-6 py-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 font-semibold text-sm"
              >
                Explore Platform Tour
              </button>
              <button
                onClick={() => onNavigatePath('/pricing')}
                className="px-4 py-3 rounded-xl text-cyan-300 hover:text-white font-semibold text-sm"
              >
                View INR Plans →
              </button>
            </div>
          </div>

          {/* Interactive 8-Role Workspace Matrix */}
          <div className="lg:col-span-6">
            <div className="bg-slate-900/95 border border-slate-700/80 rounded-2xl p-5 sm:p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <Lock className="w-4 h-4 text-cyan-400" />
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
                    Role-Isolated Workspace Preview
                  </span>
                </div>
                <span className="text-[11px] font-mono text-cyan-300">{selectedRole.id}</span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {ROLE_BLUEPRINTS.map((role) => (
                  <button
                    key={role.id}
                    onClick={() => setSelectedRoleId(role.id)}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition ${
                      selectedRoleId === role.id
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {role.label}
                  </button>
                ))}
              </div>

              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-sm text-white">{selectedRole.label} Dashboard</span>
                  <span className="px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 font-medium text-[11px]">
                    {selectedRole.boundary}
                  </span>
                </div>
                <ul className="space-y-2 text-slate-300">
                  {selectedRole.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Core Platform Capabilities */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 space-y-8">
        <div className="text-center max-w-2xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Core Platform Capabilities
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Built to resolve delayed ticket resolution, silent SLA breaches, fragmented troubleshooting, and disconnected INR subscription tracking.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            [<Ticket className="w-5 h-5 text-blue-600" />, 'Omnichannel Ticketing', 'Portal, live chat & email intake mapped to Zoho Desk IDs with KB deflection.'],
            [<Clock className="w-5 h-5 text-amber-600" />, 'Business-Hours SLA', 'Working-day timers, customer-pause offsets & automated escalation alerts.'],
            [<Users className="w-5 h-5 text-indigo-600" />, 'Skill & Load Routing', 'Ranks L1/L2 engineers by skill overlap, department match & active load.'],
            [<TerminalSquare className="w-5 h-5 text-cyan-700" />, 'Guided Troubleshooting', 'HTTP status codes, OAuth scopes, DNS/VPN & Windows AD diagnostic playbooks.'],
            [<ShieldAlert className="w-5 h-5 text-rose-600" />, 'Incidents & War Rooms', 'Correlate outage tickets under one major incident with live timelines.'],
            [<Wrench className="w-5 h-5 text-purple-600" />, '5-Whys RCA & KEDB', 'Capture root cause analysis and publish verified workarounds for reuse.'],
            [<CreditCard className="w-5 h-5 text-emerald-600" />, 'INR Billing & GST', 'Zoho Billing subscriptions in integer paise (₹) + Zoho Books service invoices.'],
            [<BarChart3 className="w-5 h-5 text-slate-700" />, 'Analytics & Audit', 'SLA, MTTR, FRT, CSAT & MRR KPIs with CSV export and full audit logs.']
          ].map(([icon, name, desc]) => (
            <div key={String(name)} className="p-5 rounded-2xl border border-slate-200 bg-white space-y-2.5">
              <div>{icon}</div>
              <h3 className="text-sm font-bold text-slate-900">{name}</h3>
              <p className="text-xs text-slate-600 leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Support & Subscription Lifecycle + Integrations Link */}
      <section className="bg-white border-y border-slate-200 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                How TechCare 360 Support &amp; Billing Operates
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                TechCare 360 coordinates RBAC, SLAs, entitlements, and retries natively while connecting cleanly to external Zoho products configured by your administrator.
              </p>
            </div>
            <button
              onClick={() => onNavigatePath('/integrations')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline"
            >
              View Supported Integrations (15) <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
            {[
              ['01 · Subscribe & Isolate', 'Organization chooses an INR plan via Zoho Billing with GST details and receives backend feature entitlements.'],
              ['02 · Intake & Route', 'Ticket opens in Zoho Desk, enriches with Zoho CRM account context, starts SLA timer & scores available engineers.'],
              ['03 · Diagnose & Resolve', 'Agents follow HTTP/OAuth/DNS checklists, escalate to L2 RCA if systemic, and record customer consent for Zoho Assist.'],
              ['04 · Invoice & Analyze', 'Approved service charges sync cleanly to Zoho Books while Zoho Analytics tracks SLA, CSAT, and INR MRR.']
            ].map(([title, body]) => (
              <div key={title} className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <p className="font-bold text-sm text-blue-700">{title}</p>
                <p className="text-slate-600 leading-relaxed">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Industry Use Cases */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 space-y-6">
        <div className="max-w-2xl">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Built for Growing Support Organizations</h2>
          <p className="mt-2 text-sm text-slate-600">Proposed deployment scenarios supported by multi-tenant isolation and configurable quotas.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          {[
            ['B2B SaaS Companies', 'Track customer health, API error diagnostics, recurring bug RCA, and tiered INR subscriptions.'],
            ['IT Service Providers', 'Manage distinct client SLA contracts, isolated portals, CMDB infrastructure, and monthly retainers.'],
            ['Technology Startups', 'Launch structured customer support, self-service KB deflection, and GST-compliant billing quickly.'],
            ['Internal IT Help Desks', 'Handle employee VPN, MFA, laptop provisioning, and CAB change windows from a single service catalogue.']
          ].map(([title, desc]) => (
            <div key={title} className="p-5 rounded-2xl bg-white border border-slate-200 space-y-2">
              <Building2 className="w-5 h-5 text-blue-600" />
              <h3 className="font-bold text-sm text-slate-900">{title}</h3>
              <p className="text-slate-600 leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 5. Dynamic Admin-Configured INR Pricing Plans */}
      <section className="bg-white border-y border-slate-200 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                Transparent Subscription Plans in INR (₹)
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Live plans loaded from administrator configuration. GST (CGST/SGST or IGST) applied per billing state at checkout.
              </p>
            </div>
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 text-xs font-semibold">
              <button
                onClick={() => setBillingCycle('monthly')}
                className={`px-3 py-1.5 rounded-lg transition ${billingCycle === 'monthly' ? 'bg-blue-600 text-white' : 'text-slate-600'}`}
              >
                Monthly
              </button>
              <button
                onClick={() => setBillingCycle('annual')}
                className={`px-3 py-1.5 rounded-lg transition ${billingCycle === 'annual' ? 'bg-blue-600 text-white' : 'text-slate-600'}`}
              >
                Annual
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {plans.map((plan) => {
              const pricePaise = billingCycle === 'annual' ? plan.annualPricePaise : plan.monthlyPricePaise;
              return (
                <div
                  key={plan.id}
                  className={`rounded-2xl bg-slate-50 p-5 flex flex-col justify-between border ${
                    plan.isPopular ? 'border-blue-600 bg-white shadow-md' : 'border-slate-200'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="font-bold text-base text-slate-900">{plan.name}</h3>
                      {plan.isPopular && (
                        <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-blue-600 text-white">Popular</span>
                      )}
                    </div>
                    <p className="text-2xl font-extrabold text-slate-900 tabular-nums">
                      {formatINRFromPaise(pricePaise)}
                      <span className="text-xs font-medium text-slate-500"> /{billingCycle === 'annual' ? 'yr' : 'mo'}</span>
                    </p>
                    <p className="text-xs text-slate-600">{plan.description}</p>
                    <ul className="space-y-1.5 text-xs text-slate-700 pt-1">
                      {plan.includedFeatures.slice(0, 3).map((f) => (
                        <li key={f} className="flex items-start gap-1.5">
                          <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{f}</span>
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
                    className={`mt-5 w-full py-2 rounded-xl text-xs font-semibold ${
                      plan.isPopular
                        ? 'bg-blue-600 text-white hover:bg-blue-700'
                        : 'bg-white border border-slate-300 text-slate-800 hover:bg-slate-100'
                    }`}
                  >
                    {pricePaise === 0 ? 'Start Free' : `Choose ${plan.name}`}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. Searchable Technical & Billing FAQs */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-14 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900">Frequently Asked Questions</h2>
            <p className="text-xs text-slate-500">Subscription lifecycle, INR/GST rules, security isolation, and Zoho ownership.</p>
          </div>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
            <input
              value={faqQuery}
              onChange={(e) => setFaqQuery(e.target.value)}
              placeholder="Search FAQs..."
              className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
            />
          </div>
        </div>
        <div className="space-y-2">
          {filteredFaqs.map(([q, a], idx) => (
            <div key={q} className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <button
                onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                className="w-full px-4 py-3 text-left flex items-center justify-between text-xs sm:text-sm font-semibold text-slate-900"
              >
                <span>{q}</span>
                <ChevronDown className={`w-4 h-4 transition ${openFaq === idx ? 'rotate-180' : ''}`} />
              </button>
              {openFaq === idx && <p className="px-4 pb-3 text-xs text-slate-600 leading-relaxed">{a}</p>}
            </div>
          ))}
        </div>

        {/* Final Contact & Sign Up Strip */}
        <div className="p-6 sm:p-8 rounded-2xl bg-slate-900 text-white flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-lg font-bold">Ready to evaluate TechCare 360 Enterprise?</h3>
            <p className="text-xs text-slate-300">Create a customer workspace or contact us for a structured technical walkthrough.</p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              onClick={() => onNavigatePath('/contact')}
              className="px-4 py-2.5 rounded-xl border border-slate-600 text-xs font-semibold hover:bg-slate-800"
            >
              Contact Team
            </button>
            <button
              onClick={() => onNavigatePath('/register')}
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-semibold"
            >
              Get Started Free
            </button>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};
