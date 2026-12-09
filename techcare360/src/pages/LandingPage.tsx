import React, { useState } from 'react';
import {
  ArrowRight, CheckCircle2, Ticket, Users, Clock, ShieldAlert, Wrench, Server,
  BookOpen, MonitorSmartphone, Workflow, Sparkles, BarChart3, ShieldCheck,
  ChevronDown, Search, Layers, Activity
} from 'lucide-react';
import { PublicLayout } from '../components/public/PublicLayout';

interface Props {
  currentPath: string;
  onNavigatePath: (path: string) => void;
}

const MODULE_TABS = [
  {
    id: 'Service Desk',
    title: 'Unified Service Desk & Ticketing',
    description: 'Centralize every customer and internal IT request with priority routing, SLA deadlines, and instant Knowledge Base deflection.',
    benefits: [
      'Structured ticket intake & full audit timeline',
      'Public customer replies separated from internal technician notes',
      'Automated duplicate & similar ticket matching',
      'Customer Self-Service Portal with CSAT tracking'
    ],
    workflow: 'Ticket Submitted → KB Deflection Check → Auto-Assigned → SLA Monitored → Resolved & Rated'
  },
  {
    id: 'Incident Management',
    title: 'Major Incident Command Center',
    description: 'Coordinate critical outages in a central war room, linking impacted customer tickets and communicating recovery status clearly.',
    benefits: [
      'Incident Commander & war-room ownership',
      'Group related customer tickets under one incident',
      'Live recovery milestones & timeline updates',
      'Service availability tracking'
    ],
    workflow: 'Correlated Alerts → Major Incident Declared → Tickets Linked → War Room Recovery → Verified Close'
  },
  {
    id: 'Problem Management',
    title: 'Problem, 5-Whys RCA & Known Errors',
    description: 'Isolate recurring root causes with structured Five-Whys Root Cause Analysis and publish reusable Known Error Database workarounds.',
    benefits: [
      'Structured 5-Whys Root Cause Analysis workflow',
      'Known Error Database (KEDB) symptom lookup',
      'Engineering defect linking & fix verification',
      'Recurring symptom cluster detection'
    ],
    workflow: 'Recurring Cluster → Problem Logged → 5-Whys RCA → KEDB Published → Permanent Fix Verified'
  },
  {
    id: 'Asset Management',
    title: 'IT Asset Management & CMDB',
    description: 'Maintain an accurate inventory of laptops, servers, software, and service dependencies across client environments.',
    benefits: [
      'Hardware, server, and software inventory',
      'Warranty & lifecycle stage tracking',
      'Service-to-infrastructure health visibility',
      'Maintenance and issue history'
    ],
    workflow: 'Asset Registered → Linked to Environment → Incident Impact Mapped → Maintenance Logged'
  },
  {
    id: 'Change Management',
    title: 'Change & Release Governance',
    description: 'Protect production stability with mandatory risk review, rollback plans, and Change Approval Board (CAB) sign-off.',
    benefits: [
      'Standard, Normal & Emergency change workflows',
      'Change Approval Board (CAB) review gates',
      'Scheduled maintenance windows',
      'Deployment & rollback audit trail'
    ],
    workflow: 'Change Created → Risk Assessment → CAB Approved → Window Executed → Verified'
  },
  {
    id: 'SLA Management',
    title: 'Business-Hours SLA & Escalations',
    description: 'Prevent missed commitments with configurable business calendars, waiting-status pauses, and automated escalation thresholds.',
    benefits: [
      'Organization & priority-specific SLA targets',
      'Pause rules when awaiting customer input',
      'Progressive escalation alerts at 70%, 85% & 100%',
      'Full escalation approval audit history'
    ],
    workflow: 'Policy Applied → Real-Time Countdown → Threshold Alert → Escalation Routed → Compliance Logged'
  },
  {
    id: 'Customer Success & Billing',
    title: 'Account Health & Service Billing',
    description: 'Monitor tenant account health with explainable rules and manage draft-to-approved customer service invoicing in Indian Rupees (₹).',
    benefits: [
      'Strict organization-level customer data isolation',
      'Automatic follow-up tasks on low CSAT scores',
      'Explainable customer health scorecards',
      'Finance-approved service billing (INR ₹)'
    ],
    workflow: 'Service Delivered → Invoice Drafted → Finance Approved → Visible in Customer Portal'
  },
  {
    id: 'Analytics',
    title: 'Executive Operations Analytics',
    description: 'Track First Response Time, Mean Time to Resolve, SLA compliance, and team workload utilization in real time.',
    benefits: [
      'Role-specific executive & team KPI views',
      'Technician capacity & skill routing visibility',
      'Department & priority distribution charts',
      'CSV executive report exports'
    ],
    workflow: 'Operational Events → Live Aggregation → Role Dashboards → Exportable CSV Reports'
  }
];

const FAQS = [
  ['What is TechCare 360?', 'TechCare 360 is a unified Enterprise IT Service Management, Technical Support Operations, SLA Governance, and Customer Billing platform.'],
  ['How does ticket management and routing work?', 'Requests submitted through the Customer Portal or live chat receive SLA targets automatically and are routed to available technicians by skill and workload capacity.'],
  ['Does TechCare 360 enforce SLA tracking and escalations?', 'Yes. Configurable SLA policies respect business hours, support Waiting-on-Customer pauses, and trigger automated 70%, 85%, and 100% escalation alerts.'],
  ['How does multi-tenant customer isolation work?', 'Each customer organization is strictly isolated at the API and database query level. Customers only see their own tickets, public replies, remote consent prompts, and Finance-approved invoices.'],
  ['How are invoices and pricing billed?', 'All plans and service invoices support Indian Rupees (₹ / INR). Finance teams draft service invoices internally and publish them to customers only after formal Finance approval.'],
  ['Can TechCare 360 handle remote troubleshooting safely?', 'Yes. Engineers initiate consent-gated remote support sessions from tickets, and access begins only after explicit customer confirmation.'],
  ['How does TechCare 360 protect sensitive data?', 'Through salted scrypt password hashing, signed session tokens, 8-role RBAC enforcement, internal-note stripping, and immutable security audit logs.'],
  ['Can our teams work cleanly across desktop and mobile?', 'Yes. TechCare 360 is engineered with a responsive layout across desktop, laptop, tablet, and mobile viewports.']
];

export const LandingPage: React.FC<Props> = ({ currentPath, onNavigatePath }) => {
  const [activeModuleTab, setActiveModuleTab] = useState(MODULE_TABS[0].id);
  const [faqQuery, setFaqQuery] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [seatEstimate, setSeatEstimate] = useState(25);

  const selectedModule = MODULE_TABS.find((t) => t.id === activeModuleTab) || MODULE_TABS[0];
  const filteredFaqs = FAQS.filter(
    ([q, a]) => q.toLowerCase().includes(faqQuery.toLowerCase()) || a.toLowerCase().includes(faqQuery.toLowerCase())
  );

  const proMonthlyTotal = seatEstimate * 1999;

  return (
    <PublicLayout currentPath={currentPath} onNavigatePath={onNavigatePath}>
      {/* Hero Section — Strictly Focused on Single Flagship Product: TechCare 360 */}
      <section className="relative overflow-hidden bg-gradient-to-b from-slate-950 via-slate-900 to-blue-950 text-white py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-6">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/15 border border-cyan-400/30 text-cyan-300 text-xs font-semibold">
              <Layers className="w-3.5 h-3.5" /> TechCare 360 — Enterprise ITSM &amp; Support Operations
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              Transform IT Support Into{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-400">
                Intelligent Service Operations.
              </span>
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
              Manage tickets, business-hours SLAs, major incidents, diagnostics, IT assets, change approvals, and
              customer billing from one unified enterprise platform.
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => onNavigatePath('/register')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm shadow-lg"
              >
                Get Started <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => onNavigatePath('/request-demo')}
                className="px-6 py-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 font-semibold text-sm"
              >
                Book Consultation
              </button>
              <button
                onClick={() => onNavigatePath('/login')}
                className="px-5 py-3 rounded-xl text-cyan-300 hover:text-white font-semibold text-sm"
              >
                Sign In →
              </button>
            </div>
          </div>

          {/* Clean TechCare 360 Architecture & Lifecycle Visual (No Fake Counters / Demo Labels) */}
          <div className="lg:col-span-6">
            <div className="bg-slate-900/90 border border-slate-700/80 rounded-2xl p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" />
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
                    TechCare 360 Service Lifecycle
                  </span>
                </div>
                <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-blue-500/20 text-cyan-300 font-semibold">
                  8 Role Workspaces
                </span>
              </div>

              <div className="space-y-3 text-xs">
                {[
                  {
                    step: '01 · Intake & Deflection',
                    detail: 'Isolated Customer Self-Service Portal, Service Catalogue, and Knowledge Base lookup.'
                  },
                  {
                    step: '02 · Automated Routing & SLA',
                    detail: 'Skill-and-capacity technician assignment with business-hours SLA countdowns and breach alerts.'
                  },
                  {
                    step: '03 · Diagnostics, War Room & RCA',
                    detail: 'HTTP/OAuth/DNS endpoint playbooks, 5-Whys Root Cause Analysis, KEDB, and CMDB mapping.'
                  },
                  {
                    step: '04 · Verification, Billing & Audit',
                    detail: 'Customer CSAT feedback, Finance-approved invoicing in ₹ (INR), and immutable audit trail.'
                  }
                ].map((stage) => (
                  <div key={stage.step} className="p-3.5 rounded-xl bg-slate-800/75 border border-slate-700/80">
                    <p className="font-bold text-cyan-300">{stage.step}</p>
                    <p className="text-slate-300 mt-1">{stage.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Problem & Solution Comparison */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 space-y-8">
        <div className="text-center max-w-2xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Your IT support shouldn&apos;t slow your business down.
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            Replace fragmented spreadsheets and manual escalations with one unified operations platform.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          {[
            ['Unorganized support requests', 'Centralized ticket management'],
            ['Delayed ticket assignments', 'Skill & workload auto-routing'],
            ['Missed SLA deadlines', 'Business-hours SLA monitoring'],
            ['Repeated technical issues', 'Problem & 5-Whys RCA reuse'],
            ['Scattered customer context', 'Multi-tenant Customer 360'],
            ['Lack of executive visibility', 'Role-scoped KPI dashboards'],
            ['Unapproved production changes', 'CAB change approval workflow'],
            ['Disconnected service billing', 'Finance-gated INR invoicing']
          ].map(([prob, sol]) => (
            <div key={prob} className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
              <p className="text-rose-600 font-semibold line-through decoration-rose-400/60">{prob}</p>
              <p className="font-bold text-slate-900 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" /> {sol}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Core Capabilities Inside TechCare 360 */}
      <section className="bg-white border-y border-slate-200 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              Powerful capabilities. Seamless service management.
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Everything your IT, Support Engineering, Customer Success, and Finance teams need inside TechCare 360.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              [<Ticket className="w-5 h-5 text-blue-600" />, 'Smart Ticketing', 'Manage support requests end-to-end from one workspace'],
              [<Users className="w-5 h-5 text-indigo-600" />, 'Intelligent Assignment', 'Route tickets automatically by engineer skills and workload'],
              [<Clock className="w-5 h-5 text-amber-600" />, 'SLA Governance', 'Business-hours calendars with progressive breach alerts'],
              [<ShieldAlert className="w-5 h-5 text-rose-600" />, 'Major Incident War Room', 'Coordinate service disruptions and group impacted tickets'],
              [<Wrench className="w-5 h-5 text-purple-600" />, 'Problem & KEDB', 'Document 5-Whys RCA and publish Known Error workarounds'],
              [<Server className="w-5 h-5 text-cyan-600" />, 'Assets & CMDB', 'Track hardware inventory, environments & service health'],
              [<BookOpen className="w-5 h-5 text-emerald-600" />, 'Knowledge Base', 'Deflect repeat questions with verified self-service articles'],
              [<MonitorSmartphone className="w-5 h-5 text-blue-600" />, 'Remote Assistance', 'Consent-gated remote troubleshooting sessions'],
              [<Workflow className="w-5 h-5 text-indigo-600" />, 'Workflow Automation', 'Automate escalations, approvals, and operational alerts'],
              [<Sparkles className="w-5 h-5 text-amber-500" />, 'Diagnostic Playbooks', 'Structured HTTP, OAuth, DNS/VPN & AD investigation guides'],
              [<BarChart3 className="w-5 h-5 text-emerald-600" />, 'Operations Analytics', 'Measure FRT, MTTR, FCR, CSAT & export management CSVs'],
              [<ShieldCheck className="w-5 h-5 text-slate-700" />, 'Security & Audit', '8-role RBAC, tenant isolation & immutable audit trail']
            ].map(([icon, name, desc]) => (
              <div key={String(name)} className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2">
                <div>{icon}</div>
                <h3 className="text-sm font-bold text-slate-900">{name}</h3>
                <p className="text-xs text-slate-500">{desc}</p>
                <button onClick={() => onNavigatePath('/solutions')} className="text-[11px] font-semibold text-blue-600 hover:underline">
                  View Solution →
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive Module Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 space-y-8">
        <div className="text-center max-w-2xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            One cohesive platform for modern IT operations.
          </h2>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          {MODULE_TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveModuleTab(t.id)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-xl border transition ${
                activeModuleTab === t.id
                  ? 'bg-blue-600 text-white border-blue-600 shadow'
                  : 'bg-white border-slate-200 hover:bg-slate-100 text-slate-700'
              }`}
            >
              {t.id}
            </button>
          ))}
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-2 gap-6 items-center shadow-sm">
          <div className="space-y-4">
            <h3 className="text-xl font-bold text-slate-900">{selectedModule.title}</h3>
            <p className="text-sm text-slate-600">{selectedModule.description}</p>
            <ul className="space-y-2 text-xs text-slate-700">
              {selectedModule.benefits.map((b) => (
                <li key={b} className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" /> {b}
                </li>
              ))}
            </ul>
            <button
              onClick={() => onNavigatePath('/solutions/itsm')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
            >
              Explore Capabilities <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="p-5 rounded-xl bg-slate-950 text-slate-100 space-y-3 text-xs">
            <p className="text-cyan-400 font-bold uppercase tracking-wider text-[11px]">Automated Business Workflow</p>
            <p className="font-mono text-sm leading-relaxed">{selectedModule.workflow}</p>
          </div>
        </div>
      </section>

      {/* Security & Operational Outcomes */}
      <section className="bg-white border-y border-slate-200 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
          <div className="space-y-3">
            <h2 className="text-2xl font-extrabold text-slate-900">Security and control built into every workflow.</h2>
            <p className="text-xs text-slate-500">
              Strict role-based access control across 8 user roles, organization-level tenant isolation, audit logging,
              and configurable governance controls.
            </p>
            <div className="grid grid-cols-2 gap-2 text-xs pt-2 text-slate-700">
              {[
                '8-Role Access Control', 'Organization Data Isolation', 'Signed Session Auth',
                'Email & Recovery Flows', 'Immutable Audit Logs', 'Approval Gate Enforcement'
              ].map((sec) => (
                <div key={sec} className="flex items-center gap-1.5 font-medium">
                  <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" /> {sec}
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="text-2xl font-extrabold text-slate-900">Measurable operational progress.</h2>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {[
                ['Manual assignment', 'Rule-based skill routing'],
                ['Scattered issue history', 'Centralized Customer 360'],
                ['Manual SLA checking', 'Automated deadline alerts'],
                ['Repeated investigations', 'Knowledge & RCA reuse']
              ].map(([before, after]) => (
                <div key={before} className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <p className="text-slate-400 line-through">{before}</p>
                  <p className="font-bold text-emerald-600">{after}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Indian Rupee (₹) Pricing & Searchable FAQs */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 space-y-14">
        <div className="space-y-6">
          <div className="text-center space-y-3">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              Simple, transparent pricing in Indian Rupees (₹).
            </h2>
            <div className="inline-flex flex-wrap items-center justify-center gap-3 text-xs bg-white border border-slate-200 px-4 py-2 rounded-xl">
              <span>Agent Seat Estimator: <strong>{seatEstimate} agents</strong></span>
              <input
                type="range"
                min={5}
                max={200}
                step={5}
                value={seatEstimate}
                onChange={(e) => setSeatEstimate(Number(e.target.value))}
              />
              <span className="text-blue-600 font-bold">
                Est. Professional: ₹{proMonthlyTotal.toLocaleString('en-IN')}/mo
              </span>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs">
            {[
              {
                name: 'Starter',
                price: '₹0 (Free)',
                desc: 'Up to 5 agents · Small support teams',
                items: ['Core ticket management', 'Isolated Customer Portal', 'Basic SLA tracking', 'Knowledge Base self-service']
              },
              {
                name: 'Professional',
                price: `₹1,999 / agent / mo (₹${proMonthlyTotal.toLocaleString('en-IN')}/mo est.)`,
                popular: true,
                desc: `Priced for ${seatEstimate} agents · Growing IT teams`,
                items: ['Business-hours SLA & escalations', 'Incident, Problem, 5-Whys RCA & KEDB', 'CMDB & IT Service Catalogue', 'Executive SLA & CSAT Analytics']
              },
              {
                name: 'Enterprise',
                price: 'Custom Quote',
                desc: 'Large multi-tenant & governed enterprises',
                items: ['8-role RBAC & strict tenant isolation', 'Security Ops, BCDR Drills & Audit Export', 'Change Approval Board (CAB) & ₹ Billing', 'Dedicated architecture onboarding']
              }
            ].map((plan) => (
              <div
                key={plan.name}
                className={`p-6 rounded-2xl border flex flex-col justify-between space-y-4 bg-white ${
                  plan.popular ? 'border-blue-600 shadow-lg' : 'border-slate-200'
                }`}
              >
                <div className="space-y-2">
                  {plan.popular && (
                    <span className="px-2 py-0.5 rounded bg-blue-600 text-white font-bold text-[10px] uppercase">
                      Popular
                    </span>
                  )}
                  <h3 className="text-lg font-bold text-slate-900">{plan.name}</h3>
                  <p className="text-xl font-extrabold text-blue-600">{plan.price}</p>
                  <p className="text-slate-500">{plan.desc}</p>
                  <ul className="space-y-1.5 pt-2 text-slate-700">
                    {plan.items.map((it) => (
                      <li key={it} className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" /> {it}
                      </li>
                    ))}
                  </ul>
                </div>
                <button
                  onClick={() => onNavigatePath(plan.name === 'Starter' ? '/register' : '/request-demo')}
                  className="w-full py-2.5 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700"
                >
                  {plan.name === 'Starter' ? 'Get Started Free' : 'Request Quote'}
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Searchable FAQs */}
        <div className="max-w-3xl mx-auto space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-2xl font-extrabold text-slate-900">Frequently asked questions.</h2>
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
                {openFaq === idx && <p className="px-4 pb-3 text-xs text-slate-600">{a}</p>}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="bg-gradient-to-r from-blue-700 to-indigo-800 text-white py-14 px-4 text-center">
        <div className="max-w-3xl mx-auto space-y-4">
          <Activity className="w-8 h-8 mx-auto text-cyan-300" />
          <h2 className="text-2xl sm:text-3xl font-extrabold">
            Ready to modernize your organization&apos;s IT support operations?
          </h2>
          <p className="text-sm text-blue-100">
            Unify tickets, SLAs, engineering diagnostics, assets, and customer billing with TechCare 360.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button onClick={() => onNavigatePath('/register')} className="px-6 py-3 rounded-xl bg-white text-blue-700 font-bold text-sm">
              Get Started
            </button>
            <button onClick={() => onNavigatePath('/request-demo')} className="px-6 py-3 rounded-xl border border-white/40 font-bold text-sm">
              Book Consultation
            </button>
            <button onClick={() => onNavigatePath('/contact')} className="px-6 py-3 rounded-xl border border-white/40 font-bold text-sm">
              Contact Sales
            </button>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};
