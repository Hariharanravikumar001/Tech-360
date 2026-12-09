import React, { useState } from 'react';
import {
  ArrowRight, CheckCircle2, Ticket, Users, Clock, ShieldAlert, Wrench, Server,
  BookOpen, MonitorSmartphone, Workflow, TerminalSquare, BarChart3,
  ChevronDown, Search, Layers, Database, Lock, GitBranch
} from 'lucide-react';
import { PublicLayout } from '../components/public/PublicLayout';

interface Props {
  currentPath: string;
  onNavigatePath: (path: string) => void;
}

const ROLE_BLUEPRINTS = [
  {
    id: 'customer',
    label: 'Customer',
    boundary: 'Strictly scoped to own organizationId',
    features: [
      'Raise tickets with automatic Knowledge Base deflection hints',
      'Public replies & CSAT survey submission on resolved tickets',
      'Explicit consent gate required before remote assistance sessions',
      'View Finance-approved service invoices (INR ₹) — Drafts hidden'
    ]
  },
  {
    id: 'support_agent_l1',
    label: 'Support Agent L1',
    boundary: 'Tier-1 queue & omnichannel intake',
    features: [
      'Respond to customer threads & log hidden internal technician notes',
      'Convert Live Chat / Email / Form intake into tracked tickets',
      'Run HTTP & OAuth diagnostic triage checklists',
      'Escalate verified issues to Tier-2 Engineers or Team Lead'
    ]
  },
  {
    id: 'support_engineer_l2',
    label: 'Support Engineer L2',
    boundary: 'Engineering workbench, RCA & infrastructure',
    features: [
      'Coordinate Major Incident War Rooms and link impacted tickets',
      'Author 5-Whys Root Cause Analysis & Known Error Database (KEDB)',
      'Inspect HTTP status codes, OAuth scopes, DNS/VPN & AD diagnostics',
      'Manage CMDB asset dependencies, monitoring alerts & change requests'
    ]
  },
  {
    id: 'support_team_lead',
    label: 'Support Team Lead',
    boundary: 'SLA governance, escalations & workforce capacity',
    features: [
      'Configure priority & customer-specific business-hours SLA policies',
      'Execute manual or cron SLA sweeps (70% / 85% / 100% breach alerts)',
      'Balance queues with the weighted skill + capacity auto-assignment engine',
      'Approve/reject Change Approval Board (CAB) requests & KB articles'
    ]
  },
  {
    id: 'customer_success_exec',
    label: 'Customer Success Exec',
    boundary: 'Account health telemetry & retention risk',
    features: [
      'Inspect Customer 360 timelines combining tickets, assets & CSAT',
      'Recalculate explainable account health scores from SLA & CSAT rules',
      'Receive automated follow-up alerts when CSAT drops to <= 2 stars',
      'Generate scheduled customer service report summaries'
    ]
  },
  {
    id: 'finance_exec',
    label: 'Finance Exec',
    boundary: 'Isolated billing & approval lifecycle (INR ₹)',
    features: [
      'Create internal Draft service invoices in Indian Rupees (₹)',
      'Review and approve invoices before revealing them to customers',
      'Record invoice settlements (Approved -> Paid) with audit logging',
      'Restricted access: separated from technical diagnostic logs'
    ]
  },
  {
    id: 'system_admin',
    label: 'System Admin',
    boundary: 'Platform RBAC, integrations & audit security',
    features: [
      'Provision users, update roles across 8 permission sets & create orgs',
      'Monitor Catalyst Data Store (29-table schema) & Cloud Cache sync state',
      'Review retry/dead-letter integration logs & security access events',
      'Audit all state-mutating operations across the immutable audit log'
    ]
  },
  {
    id: 'read_only_manager',
    label: 'Read-Only Manager',
    boundary: 'Strict GET-only executive visibility (403 on writes)',
    features: [
      'Monitor FRT, MTTR, FCR, SLA compliance & rolling CSAT metrics',
      'Inspect category/priority distributions & team workload utilization',
      'Export sanitized operational performance CSV reports',
      'Review audit trails without mutating operational records'
    ]
  }
];

const CORE_ENGINES = [
  {
    id: 'Business-Hours SLA Engine',
    title: 'Deterministic Business-Hours SLA & Breach Escalation Engine',
    description: 'Unlike simple timestamp addition, slaEngine.js steps across configurable business days, skips weekends/holidays, adjusts deadlines for Waiting-on-Customer pauses, and fires tiered escalations.',
    specs: [
      'Resolves customer-specific SLA contracts before falling back to global priority policies',
      'Tracks exact elapsed percentage across 70% warning, 85% Team Lead alert, and 100% breach thresholds',
      'Triggered both synchronously during ticket updates and asynchronously via sla_monitor_cron'
    ],
    formula: 'DueTimestamp = addBusinessMinutes(createdAt + pauseOffsetMins, policy.resolutionMins, orgCalendar)'
  },
  {
    id: 'Weighted Assignment Engine',
    title: 'Skill, Department & Workload Capacity Auto-Routing',
    description: 'When a ticket arrives, assignmentEngine.js ranks eligible engineers dynamically rather than picking round-robin blindly.',
    specs: [
      'Evaluates skill-tag overlap against ticket category/subcategory keywords',
      'Applies active availability status filters (Online / Busy / Offline) and department match bonus',
      'Penalizes high active ticket load to balance queue utilization across Tier-1/Tier-2 engineers'
    ],
    formula: 'Score = (skillMatch * 40) + (deptMatch * 25) + availabilityBonus - (activeTickets * 8)'
  },
  {
    id: 'Problem, 5-Whys RCA & KEDB',
    title: 'Incident Correlation, 5-Whys RCA & KEDB Deflection',
    description: 'Prevents repeat firefighting by connecting recurring customer ticket symptoms into structured engineering problems and Known Error workarounds.',
    specs: [
      'intelligenceService.js detects recurring symptom clusters across organizations automatically',
      'Enforces structured 5-Whys Root Cause Analysis fields before moving problems to Known Error',
      'Surfaces matching KEDB & published KB articles in real time as customers type new tickets'
    ],
    formula: 'Cluster Alert -> Problem Record -> 5-Whys RCA -> Published KEDB -> Ticket Form Deflection'
  },
  {
    id: 'Multi-Tenant Security & RBAC',
    title: 'Server-Side RBAC, Scrypt Auth & Tenant Data Isolation',
    description: 'Authorization and data redaction run on every Catalyst backend API route rather than relying on frontend UI hiding alone.',
    specs: [
      'Password hashing with Node crypto.scryptSync + per-user salt & timing-safe verification',
      'HMAC-SHA256 signed session tokens passed via X-TechCare-Token header cleanly past Catalyst Edge',
      'Strips isInternal technician notes and Draft invoices before returning JSON payloads to customers'
    ],
    formula: 'requireAuth -> requireRoles(...) -> assertOrgAccess(req.authUser.organizationId) -> sanitizeForRole()'
  }
];

const FAQS = [
  ['What problem does TechCare 360 solve?', 'In many IT teams, support tickets live in emails or spreadsheets, SLA deadlines are missed due to manual tracking, customers lack isolated self-service portals, and engineering root causes (RCA) are never linked to recurring incidents. TechCare 360 unifies all of these workflows inside one role-isolated platform.'],
  ['Why are there 8 user roles?', 'Real service operations separate duties for security and compliance: Customers cannot view internal notes or draft invoices, Finance Executives manage INR billing approvals separately from L1/L2 engineers, and Read-Only Managers can export metrics without mutating tickets.'],
  ['How does the SLA engine handle business hours?', 'Instead of counting 24x7 clock hours, the SLA calculator iterates business minutes (Mon–Fri working hours) so an urgent ticket logged Friday evening calculates its due window accurately on Monday morning and pauses when Waiting on Customer.'],
  ['How does multi-tenant isolation work technically?', 'Every organization receives a unique organizationId. Middleware checks the authenticated session token server-side and filters ticket, invoice, service request, and 360 queries strictly to that tenant unless the user is an authorized internal staff role.'],
  ['How does persistence work on Zoho Catalyst?', 'The storage bridge writes structured records across Catalyst Cloud Cache (chunked JSON state in Default segment) and supports write-through to the 29 Catalyst Data Store tables via ZCQL and Data Store SDKs.'],
  ['Why is billing strictly in Indian Rupees (INR / ₹)?', 'The project models enterprise Indian IT support billing conventions with draft invoice creation, mandatory Finance approval gates before customer visibility, and audit-logged settlement statuses in ₹ (INR).']
];

export const LandingPage: React.FC<Props> = ({ currentPath, onNavigatePath }) => {
  const [selectedRoleId, setSelectedRoleId] = useState(ROLE_BLUEPRINTS[0].id);
  const [activeEngineId, setActiveEngineId] = useState(CORE_ENGINES[0].id);
  const [faqQuery, setFaqQuery] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const selectedRole = ROLE_BLUEPRINTS.find((r) => r.id === selectedRoleId) || ROLE_BLUEPRINTS[0];
  const selectedEngine = CORE_ENGINES.find((e) => e.id === activeEngineId) || CORE_ENGINES[0];
  const filteredFaqs = FAQS.filter(
    ([q, a]) => q.toLowerCase().includes(faqQuery.toLowerCase()) || a.toLowerCase().includes(faqQuery.toLowerCase())
  );

  return (
    <PublicLayout currentPath={currentPath} onNavigatePath={onNavigatePath}>
      {/* Hero Section: Honest Full-Stack Engineering Overview */}
      <section className="relative overflow-hidden bg-gradient-to-b from-slate-950 via-slate-900 to-blue-950 text-white py-14 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-6 space-y-6 pt-2">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/15 border border-cyan-400/30 text-cyan-300 text-xs font-semibold">
              <Layers className="w-3.5 h-3.5" /> TechCare 360 · Full-Stack ITSM &amp; Technical Support System
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              Role-Isolated IT Service &amp;{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-400">
                Support Operations Platform.
              </span>
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
              An integrated help desk, business-hours SLA automation, incident-to-RCA problem engineering, diagnostic
              workbench, CMDB, and INR billing platform engineered with React, TypeScript, and Zoho Catalyst Serverless
              Functions.
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => onNavigatePath('/login')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm shadow-lg"
              >
                Open Workspace (Sign In) <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => onNavigatePath('/register')}
                className="px-6 py-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 font-semibold text-sm"
              >
                Create Account
              </button>
              <button
                onClick={() => onNavigatePath('/docs')}
                className="px-4 py-3 rounded-xl text-cyan-300 hover:text-white font-semibold text-sm"
              >
                Architecture &amp; Docs →
              </button>
            </div>

            {/* Verifiable Stack Badges */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 text-[11px]">
              {[
                ['React 18 + TS', 'Typed SPA UI'],
                ['Node.js 18 API', 'Zoho Catalyst IO'],
                ['8 RBAC Roles', 'Tenant Isolation'],
                ['29 DB Tables', 'Cache + Data Store']
              ].map(([title, sub]) => (
                <div key={title} className="p-2.5 rounded-xl bg-slate-900/70 border border-slate-700/70">
                  <p className="font-bold text-white">{title}</p>
                  <p className="text-slate-400">{sub}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Interactive Role Architecture & RBAC Blueprint Card */}
          <div className="lg:col-span-6">
            <div className="bg-slate-900/95 border border-slate-700/80 rounded-2xl p-5 sm:p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <Lock className="w-4 h-4 text-cyan-400" />
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
                    Interactive 8-Role RBAC Architecture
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
                  <span className="font-bold text-sm text-white">{selectedRole.label} Workspace</span>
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

      {/* Problem -> Engineering Solution Matrix */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 space-y-8">
        <div className="text-center max-w-2xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Problems Addressed &amp; System Architecture
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            Designed around practical Tier-1/Tier-2 IT support bottlenecks and strict multi-tenant data governance.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          {[
            ['Manual email/sheet support intake', 'Centralized portal with instant KB deflection'],
            ['Subjective ticket assignment', 'Weighted skill, dept & capacity auto-routing'],
            ['Silent SLA deadline breaches', 'Business-hours timers & 70/85/100% alerts'],
            ['Repeated debugging of known bugs', '5-Whys RCA linked to reusable KEDB entries'],
            ['Cross-tenant data leaks', 'Server-side organizationId query isolation'],
            ['Unverified external tool access', 'Mandatory customer consent before remote session'],
            ['Uncontrolled production changes', 'Risk-tagged Change Approval Board (CAB) flow'],
            ['Premature billing exposure', 'Finance Draft -> Approval gate before customer view']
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

      {/* Deep-Dive Core Engines & Algorithms (Built for Technical Reviews & Interviews) */}
      <section className="bg-white border-y border-slate-200 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              Core Engineering Engines &amp; Backend Logic
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Inspect the deterministic algorithms and security controls powering TechCare 360.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            {CORE_ENGINES.map((eng) => (
              <button
                key={eng.id}
                onClick={() => setActiveEngineId(eng.id)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-xl border transition ${
                  activeEngineId === eng.id
                    ? 'bg-blue-600 text-white border-blue-600 shadow'
                    : 'bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-700'
                }`}
              >
                {eng.id}
              </button>
            ))}
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
            <div className="space-y-4">
              <h3 className="text-xl font-bold text-slate-900">{selectedEngine.title}</h3>
              <p className="text-sm text-slate-600">{selectedEngine.description}</p>
              <ul className="space-y-2 text-xs text-slate-700">
                {selectedEngine.specs.map((s) => (
                  <li key={s} className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" /> {s}
                  </li>
                ))}
              </ul>
              <button
                onClick={() => onNavigatePath('/docs')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
              >
                Read Technical Specs <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="p-5 rounded-xl bg-slate-950 text-slate-100 space-y-3 text-xs">
              <p className="text-cyan-400 font-bold uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                <GitBranch className="w-3.5 h-3.5" /> Implementation Rule / Pipeline
              </p>
              <p className="font-mono text-sm leading-relaxed text-emerald-300">{selectedEngine.formula}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Implemented Application Modules Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 space-y-8">
        <div className="text-center max-w-2xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Implemented System Modules
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            Role-scoped operational modules backed by REST endpoints under <code className="text-blue-700">/api/v1</code>.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            [<Ticket className="w-5 h-5 text-blue-600" />, 'Support Ticketing', 'Full ticket lifecycle, comments, CSAT & reopen tracking', '/solutions/itsm'],
            [<Users className="w-5 h-5 text-indigo-600" />, 'Skill & Load Routing', 'Capacity-aware engineer assignment & team queues', '/solutions/itsm'],
            [<Clock className="w-5 h-5 text-amber-600" />, 'SLA & Escalations', 'Business calendars, pause logic & breach sweeps', '/solutions/itsm'],
            [<ShieldAlert className="w-5 h-5 text-rose-600" />, 'Major Incident War Room', 'Group affected tickets & coordinate outage recovery', '/solutions/it-operations'],
            [<Wrench className="w-5 h-5 text-purple-600" />, '5-Whys RCA & KEDB', 'Document root causes and publish reusable workarounds', '/solutions/product-support'],
            [<TerminalSquare className="w-5 h-5 text-cyan-600" />, 'Diagnostics Workbench', 'HTTP error triage, OAuth scopes, DNS/VPN & AD checklists', '/solutions/product-support'],
            [<Server className="w-5 h-5 text-slate-700" />, 'Assets & Monitoring', 'Environment CIs, alert correlation & CAB changes', '/solutions/it-operations'],
            [<BookOpen className="w-5 h-5 text-emerald-600" />, 'KB & Service Catalogue', 'Self-service deflection & approval-gated IT requests', '/solutions/itsm'],
            [<MonitorSmartphone className="w-5 h-5 text-blue-600" />, 'Consented Remote Assist', 'Customer-confirmed remote troubleshooting metadata', '/solutions/customer-experience'],
            [<BarChart3 className="w-5 h-5 text-emerald-600" />, 'Analytics & INR Billing', 'FRT/MTTR/CSAT KPIs, CSV exports & Draft-to-Paid INR flow', '/solutions/customer-experience'],
            [<Workflow className="w-5 h-5 text-indigo-600" />, 'Automation & Cron Jobs', 'Scheduled SLA checks & async event retry queues', '/platform'],
            [<Database className="w-5 h-5 text-slate-700" />, 'Audit & Data Governance', 'Immutable actor/entity logs & 29-table schema', '/security']
          ].map(([icon, name, desc, target]) => (
            <div key={String(name)} className="p-4 rounded-xl border border-slate-200 bg-white space-y-2">
              <div>{icon}</div>
              <h3 className="text-sm font-bold text-slate-900">{name}</h3>
              <p className="text-xs text-slate-500">{desc}</p>
              <button onClick={() => onNavigatePath(String(target))} className="text-[11px] font-semibold text-blue-600 hover:underline">
                View Module Spec →
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Security Controls & Searchable Technical FAQs */}
      <section className="bg-white border-t border-slate-200 py-14">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900">Technical &amp; Review FAQs</h2>
              <p className="text-xs text-slate-500">Architecture, isolation boundaries, and SLA calculations explained.</p>
            </div>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
              <input
                value={faqQuery}
                onChange={(e) => setFaqQuery(e.target.value)}
                placeholder="Search technical FAQs..."
                className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
              />
            </div>
          </div>
          <div className="space-y-2">
            {filteredFaqs.map(([q, a], idx) => (
              <div key={q} className="bg-slate-50 border border-slate-200 rounded-xl overflow-hidden">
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
        </div>
      </section>
    </PublicLayout>
  );
};
