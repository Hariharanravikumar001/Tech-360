import React, { useState } from 'react';
import {
  ArrowRight, CheckCircle2, Ticket, Users, Clock, ShieldAlert, Wrench, Server,
  BookOpen, MonitorSmartphone, Workflow, Sparkles, BarChart3, ShieldCheck,
  ChevronDown, Search, Layers, Cpu, Activity
} from 'lucide-react';
import { PublicLayout } from '../components/public/PublicLayout';

interface Props {
  currentPath: string;
  onNavigatePath: (path: string) => void;
}

const MODULE_TABS = [
  {
    id: 'Service Desk',
    title: 'Omnichannel Service Desk',
    description: 'Centralize ticket intake across Web Portal, Zoho Desk, Email, SalesIQ Live Chat, and Zoho Forms.',
    benefits: ['Unique Zoho Desk Ticket IDs', 'Public replies vs. internal technician notes', 'Automated duplicate & similar ticket hints', 'Customer self-service portal & CSAT'],
    workflow: 'Ticket Submitted → KB Deflection Check → Desk Ticket Created → Auto-Assigned → Customer Notified'
  },
  {
    id: 'Incident Management',
    title: 'Major Incident Command Center',
    description: 'Coordinate SEV1/SEV2 outages in one war room without managing hundreds of complaints separately.',
    benefits: ['Incident Commander assignment', 'Group affected customer tickets into one incident', 'Live recovery progress & war-room timeline', 'Customer status-page announcements'],
    workflow: 'Correlated Alerts → Major Incident Declared → Tickets Linked → War Room Recovery → PIR'
  },
  {
    id: 'Problem Management',
    title: 'Problem, 5-Whys RCA & KEDB',
    description: 'Separate individual incidents from recurring technical root causes and publish reusable workarounds.',
    benefits: ['Structured 5-Whys Root Cause Analysis', 'Known Error Database (KEDB) symptom matching', 'Linked Zoho Projects engineering tasks', 'Proactive recurring cluster detection'],
    workflow: 'Recurring Cluster → Problem Created → 5-Whys RCA → KEDB Published → Permanent Fix Verified'
  },
  {
    id: 'Asset Management',
    title: 'Asset Management & CMDB',
    description: 'Register hardware, servers, software licenses, and map service-to-server CI dependencies.',
    benefits: ['Laptop, server, network & OS inventory', 'Warranty & lifecycle tracking', 'Service-to-server dependency impact map', 'Unauthorized asset & audit reporting'],
    workflow: 'CI Registered → Mapped to Business Service → Incident Impact Identified → Maintenance Logged'
  },
  {
    id: 'Change Management',
    title: 'Change & Release Management',
    description: 'Prevent unauthorized production changes with risk assessment, CAB approvals, and rollback plans.',
    benefits: ['Standard, Normal & Emergency change flows', 'Change Approval Board (CAB) sign-off', 'Maintenance windows & release versions', 'Post-implementation review & rollback tracking'],
    workflow: 'Change Submitted → Risk & Impact Review → CAB Approved → Deployed → Verified / PIR'
  },
  {
    id: 'SLA Management',
    title: 'SLA Policies & Predictive Escalations',
    description: 'Enforce priority and customer-contract SLA commitments with business calendars and pause rules.',
    benefits: ['Business-hours & holiday calendars', 'Pause timers on Waiting on Customer', '70% technician warning & 85% manager alert', '100% breach escalation & reason audit'],
    workflow: 'Ticket Created → Policy Matched → 70% Warning → 85% Manager Alert → Escalated if Breached'
  },
  {
    id: 'Customer Experience',
    title: 'Customer Success & Account Health',
    description: 'Combine ticket history, rolling CSAT, environment profiles, and account health scores in Customer 360.',
    benefits: ['Multi-tenant organization isolation', 'Automatic manager follow-up on <= 2-star CSAT', 'Customer environment & contract tracking', 'At-risk account health alerts'],
    workflow: 'Ticket Resolved → CSAT Survey → Low Score Flagged → Manager Follow-Up Task Created'
  },
  {
    id: 'Analytics',
    title: 'Operational & Predictive Intelligence',
    description: 'Measure FRT, MTTR, FCR, SLA compliance, technician scorecards, and recurring problem trends.',
    benefits: ['Real-time KPI scorecards', 'Technician workload & utilization metrics', 'Zoho Analytics BI synchronization', 'Exportable CSV management reports'],
    workflow: 'Operational Events → Catalyst Aggregation → Role Dashboards & Zoho Analytics → CSV Export'
  }
];

const FAQS = [
  ['What is TechCare 360?', 'TechCare 360 is an enterprise IT Service Management, IT Operations, Product Support, and Customer Experience platform built on React, TypeScript, Tailwind CSS, and Zoho Catalyst.'],
  ['What is IT Service Management (ITSM)?', 'ITSM structures how IT teams design, deliver, manage, and improve IT services—covering incident resolution, problem RCA, change control, service catalogues, and SLA governance.'],
  ['How does ticket management work?', 'Tickets are created via the portal or omnichannel intake, backed by Zoho Desk IDs, assigned SLA deadlines, routed to skilled technicians, and tracked through verified closure and CSAT.'],
  ['Can TechCare 360 automatically assign technicians?', 'Yes. The weighted Assignment Engine evaluates technician skills, category, department, live availability, and active workload capacity.'],
  ['Does it support SLA management?', 'Yes. Policies support priority and customer-specific targets, business-hours/holiday calendars, pause rules, and automated 70%/85%/100% escalation thresholds.'],
  ['Can customers track their support tickets?', 'Yes. Authenticated customers enter an isolated Customer Self-Service Portal showing only their own organization’s tickets, public replies, SLA targets, and Knowledge Base articles.'],
  ['Does TechCare 360 support remote troubleshooting?', 'Yes. Technicians can initiate Zoho Assist remote support sessions linked to tickets, requiring explicit customer consent before access is granted.'],
  ['Which Zoho products can be integrated?', 'TechCare 360 orchestrates 14 Zoho products: Catalyst, Desk, CRM, Analytics, Books, SalesIQ, Assist, Cliq, WorkDrive, Forms, Mail, Projects, Flow, and Sign with explicit status monitoring.'],
  ['Does it support multiple organizations?', 'Yes. Multi-tenant organization isolation ensures users in Organization A can never access Organization B tickets, assets, or reports.'],
  ['Is the platform mobile responsive?', 'Yes. Every public marketing page and authenticated dashboard adapts cleanly across desktop, laptop, tablet, and mobile browsers.'],
  ['Does it support intelligent troubleshooting?', 'TechCare 360 combines structured troubleshooting playbooks, symptom cluster matching, and Known Error Database (KEDB) recommendations to accelerate root-cause investigation.'],
  ['How does TechCare 360 protect customer data?', 'Through salted scrypt password hashing, signed session tokens, 8-role access control, organization-level isolation, internal-note stripping, and audit logs.'],
  ['Can workflows be customized?', 'Yes. Administrators and team leads can configure trigger-condition-action automation rules and approval workflows.'],
  ['Does it provide real-time dashboards?', 'Yes. Each of the 8 roles gets a dedicated dashboard with live SLA countdowns, ticket queues, billing controls, and operational KPIs.'],
  ['Can the platform scale with business growth?', 'Yes. Its modular Catalyst serverless architecture separates APIs, cron monitors, and async retry workers for scalable operations.']
];

export const LandingPage: React.FC<Props> = ({ currentPath, onNavigatePath }) => {
  const [activeModuleTab, setActiveModuleTab] = useState(MODULE_TABS[0].id);
  const [previewTab, setPreviewTab] = useState<'Service Desk View' | 'IT Operations View' | 'Management View'>('Service Desk View');
  const [aiErrorInput, setAiErrorInput] = useState('HTTP 500 – Internal Server Error');
  const [aiAnalyzed, setAiAnalyzed] = useState(true);
  const [faqQuery, setFaqQuery] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [seatEstimate, setSeatEstimate] = useState(25);

  const selectedModule = MODULE_TABS.find((t) => t.id === activeModuleTab) || MODULE_TABS[0];
  const filteredFaqs = FAQS.filter(
    ([q, a]) => q.toLowerCase().includes(faqQuery.toLowerCase()) || a.toLowerCase().includes(faqQuery.toLowerCase())
  );

  const getAiDemoOutput = (input: string) => {
    const low = input.toLowerCase();
    if (low.includes('401') || low.includes('saml') || low.includes('auth')) {
      return {
        causes: ['NTP clock drift between IdP and auth gateway', 'Expired SAML signing certificate or mismatched ACS URL'],
        steps: ['Verify chrony/NTP time sync on edge nodes', 'Inspect SAML assertion NotBefore/NotOnOrAfter timestamps'],
        kb: ['KB-104: Troubleshooting SSO SAML Redirect Loops', 'KEDB-001: Auth Node Clock Skew Workaround']
      };
    }
    return {
      causes: ['Unhandled application exception or downstream API timeout', 'Database query lock contention during batch payload processing'],
      steps: ['Trace request X-Correlation-Id in Catalyst function logs', 'Inspect Zoho Desk/CRM integration_logs for 5xx upstream errors', 'Check worker CPU & memory telemetry in Infrastructure Monitoring'],
      kb: ['KB-109: Preventing Webhook 504/500 Timeouts', 'KEDB-002: Batch Query Contention Workaround']
    };
  };

  const aiDemo = getAiDemoOutput(aiErrorInput);

  return (
    <PublicLayout currentPath={currentPath} onNavigatePath={onNavigatePath}>
      {/* Section 3: Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-slate-950 via-slate-900 to-blue-950 text-white py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-6">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/15 border border-cyan-400/30 text-cyan-300 text-xs font-semibold">
              <Layers className="w-3.5 h-3.5" /> Enterprise ITSM &amp; Intelligent Support Operations
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              Transform IT Support Into{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-400">
                Intelligent Service Operations.
              </span>
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
              Manage tickets, incidents, infrastructure, customer support, CMDB, and service performance from one
              intelligent enterprise platform. Automate workflows, prevent SLA breaches, and deliver better customer
              experiences.
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => onNavigatePath('/register')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm shadow-lg"
              >
                Start Free <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => onNavigatePath('/request-demo')}
                className="px-6 py-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 font-semibold text-sm"
              >
                Book Consultation
              </button>
              <button
                onClick={() => onNavigatePath('/platform')}
                className="px-5 py-3 rounded-xl text-cyan-300 hover:text-white font-semibold text-sm"
              >
                Explore Platform →
              </button>
            </div>
          </div>

          {/* Product Operations Telemetry Preview */}
          <div className="lg:col-span-6">
            <div className="bg-slate-900/90 border border-slate-700/80 rounded-2xl p-5 shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                  <span className="ml-2 text-xs font-semibold text-slate-300">TechCare 360 Operations Telemetry</span>
                </div>
                <span className="text-[11px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-semibold">
                  SLA Engine Active
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700">
                  <p className="text-slate-400">Open Tickets</p>
                  <p className="text-xl font-bold mt-1">248</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700">
                  <p className="text-slate-400">Active Incidents</p>
                  <p className="text-xl font-bold text-rose-400 mt-1">12</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700">
                  <p className="text-slate-400">SLA Compliance</p>
                  <p className="text-xl font-bold text-emerald-400 mt-1">96.8%</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700">
                  <p className="text-slate-400">Avg Resolution</p>
                  <p className="text-xl font-bold text-cyan-300 mt-1">3h 12m</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700">
                  <p className="text-slate-400">Technician Load</p>
                  <p className="text-xl font-bold mt-1">68%</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700">
                  <p className="text-slate-400">Service Health</p>
                  <p className="text-xl font-bold text-emerald-400 mt-1">24/26</p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200">
                  <p className="font-bold">SLA Warning · 85% Elapsed</p>
                  <p className="text-[11px] opacity-85">TC-1041 escalated to Support Manager</p>
                </div>
                <div className="p-3 rounded-xl bg-indigo-500/15 border border-indigo-400/30 text-indigo-200">
                  <p className="font-bold">Troubleshooting Guidance</p>
                  <p className="text-[11px] opacity-85">Matched KEDB-001 workaround playbook</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 4: Platform Credibility Strip */}
      <section className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-wrap justify-center sm:justify-between items-center gap-4 text-xs font-semibold text-slate-600 dark:text-slate-300">
          <span>Built on Zoho Catalyst</span>
          <span>•</span>
          <span>Integrated with Zoho Desk</span>
          <span>•</span>
          <span>Connected to Zoho CRM</span>
          <span>•</span>
          <span>Powered by Automated Workflows</span>
          <span>•</span>
          <span>Enterprise-Oriented Security Architecture</span>
        </div>
      </section>

      {/* Section 5: Problem & Solution Comparison */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 space-y-8">
        <div className="text-center max-w-2xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-extrabold">Your IT support shouldn&apos;t slow your business down.</h2>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            Replace fragmented spreadsheets and manual escalations with unified service operations.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          {[
            ['Unorganized support requests', 'Centralized ticket management'],
            ['Delayed ticket assignments', 'Intelligent technician routing'],
            ['Missed deadlines', 'Automated SLA monitoring'],
            ['Repeated technical issues', 'Problem & RCA management'],
            ['Poor communication', 'Omnichannel support'],
            ['Lack of visibility', 'Real-time operational dashboards'],
            ['Manual processes', 'Workflow automation'],
            ['Untracked infrastructure', 'Asset & CMDB management']
          ].map(([prob, sol]) => (
            <div key={prob} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2">
              <p className="text-rose-600 dark:text-rose-400 font-semibold line-through decoration-rose-400/60">{prob}</p>
              <p className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" /> {sol}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Section 6 & 7: 5 Product Pillars + 12 Core Feature Highlights */}
      <section className="bg-white dark:bg-slate-900 border-y border-slate-200 dark:border-slate-800 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="text-2xl sm:text-3xl font-extrabold">Powerful capabilities. Seamless service management.</h2>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Five integrated pillars: IT Service Management · IT Operations · Product Support · Customer Experience · AI Automation
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              [<Ticket className="w-5 h-5 text-blue-600" />, 'Smart Ticketing', 'Manage support tickets from one workspace'],
              [<Users className="w-5 h-5 text-indigo-600" />, 'Intelligent Assignment', 'Assign tickets based on skills and workload'],
              [<Clock className="w-5 h-5 text-amber-600" />, 'SLA Management', 'Monitor deadlines and prevent breaches'],
              [<ShieldAlert className="w-5 h-5 text-rose-600" />, 'Incident Management', 'Track and resolve service disruptions'],
              [<Wrench className="w-5 h-5 text-purple-600" />, 'Problem Management', 'Identify recurring problems and root causes'],
              [<Server className="w-5 h-5 text-cyan-600" />, 'CMDB & Assets', 'Understand assets and service dependencies'],
              [<BookOpen className="w-5 h-5 text-emerald-600" />, 'Knowledge Base', 'Help customers solve common issues'],
              [<MonitorSmartphone className="w-5 h-5 text-blue-600" />, 'Remote Support', 'Provide secure consented assistance'],
              [<Workflow className="w-5 h-5 text-indigo-600" />, 'Workflow Automation', 'Automate repetitive support activities'],
              [<Sparkles className="w-5 h-5 text-amber-500" />, 'AI Copilot', 'Assist technicians with troubleshooting'],
              [<BarChart3 className="w-5 h-5 text-emerald-600" />, 'Live Analytics', 'Understand service performance & KPIs'],
              [<ShieldCheck className="w-5 h-5 text-slate-700 dark:text-slate-300" />, 'Security & Audit', 'Protect data and track user activity']
            ].map(([icon, name, desc]) => (
              <div key={String(name)} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 space-y-2">
                <div>{icon}</div>
                <h3 className="text-sm font-bold">{name}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">{desc}</p>
                <button onClick={() => onNavigatePath('/solutions')} className="text-[11px] font-semibold text-blue-600 hover:underline">
                  View Solution →
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 8: Interactive Product Modules Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 space-y-8">
        <div className="text-center max-w-2xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-extrabold">A complete ecosystem for modern IT operations.</h2>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          {MODULE_TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveModuleTab(t.id)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-xl border transition ${
                activeModuleTab === t.id
                  ? 'bg-blue-600 text-white border-blue-600 shadow'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {t.id}
            </button>
          ))}
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-2 gap-6 items-center shadow-sm">
          <div className="space-y-4">
            <h3 className="text-xl font-bold">{selectedModule.title}</h3>
            <p className="text-sm text-slate-600 dark:text-slate-300">{selectedModule.description}</p>
            <ul className="space-y-2 text-xs">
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
            <p className="text-cyan-400 font-bold uppercase tracking-wider text-[11px]">Business Workflow</p>
            <p className="font-mono text-sm leading-relaxed">{selectedModule.workflow}</p>
          </div>
        </div>
      </section>

      {/* Section 9 & 10: Live Operations Preview + AI Intelligence Demo */}
      <section className="bg-slate-900 text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Section 9: Live Operations Preview */}
          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold">Stay ahead of every service issue.</h2>
                <p className="text-[11px] text-slate-400">Multi-role workspace views across Service Desk, IT Ops &amp; Executive KPIs</p>
              </div>
              <div className="flex gap-1 bg-slate-900 p-1 rounded-lg text-[11px]">
                {(['Service Desk View', 'IT Operations View', 'Management View'] as const).map((v) => (
                  <button
                    key={v}
                    onClick={() => setPreviewTab(v)}
                    className={`px-2 py-1 rounded ${previewTab === v ? 'bg-blue-600 text-white' : 'text-slate-400'}`}
                  >
                    {v.split(' ')[0]}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                <p className="text-slate-400">Open Tickets</p>
                <p className="text-lg font-bold mt-1">248</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                <p className="text-slate-400">Active Incidents</p>
                <p className="text-lg font-bold text-rose-400 mt-1">12</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                <p className="text-slate-400">Avg First Response</p>
                <p className="text-lg font-bold text-cyan-300 mt-1">18 min</p>
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs space-y-1.5">
              <p className="font-semibold text-cyan-300">{previewTab} Activity Feed</p>
              <p className="text-slate-300">• Auto-assigned networking ticket to lowest-workload engineer (5 active)</p>
              <p className="text-slate-300">• 14 raw infrastructure alerts grouped into CORR-901</p>
              <p className="text-slate-300">• 24/26 monitored services operational</p>
            </div>
          </div>

          {/* Section 10: Interactive AI Intelligence Demo */}
          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 space-y-4">
            <div>
              <h2 className="text-lg font-bold flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-cyan-400" /> Guided Diagnostic &amp; KEDB Triage
              </h2>
              <p className="text-[11px] text-slate-400">
                Enter an HTTP status, SAML error, or incident symptom to inspect matching runbooks and root-cause steps.
              </p>
            </div>
            <div className="flex gap-2">
              <input
                value={aiErrorInput}
                onChange={(e) => setAiErrorInput(e.target.value)}
                className="flex-1 px-3 py-2 text-xs rounded-lg bg-slate-900 border border-slate-700 text-white"
              />
              <button
                onClick={() => setAiAnalyzed(true)}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-cyan-500 text-slate-950 hover:bg-cyan-400"
              >
                Analyze
              </button>
            </div>
            {aiAnalyzed && (
              <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 text-xs space-y-2">
                <p className="font-bold text-cyan-300">Advisory Troubleshooting Output</p>
                <p className="text-slate-300"><strong>Possible Causes:</strong> {aiDemo.causes.join('; ')}</p>
                <p className="text-slate-300"><strong>Investigation Steps:</strong> {aiDemo.steps.join(' → ')}</p>
                <p className="text-indigo-300"><strong>Suggested KB / KEDB:</strong> {aiDemo.kb.join(' · ')}</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Section 11 & 12: Workflow Automation + Zoho Ecosystem */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 space-y-12">
        <div className="space-y-4">
          <h2 className="text-2xl font-extrabold text-center">Automate repetitive work. Focus on solving problems.</h2>
          <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
            {['New Ticket Received (Trigger)', 'Classify & Assess Priority (Condition)', 'Assign Suitable Technician (Action)', 'Notify Technician & Customer (Completion)'].map((step, i) => (
              <React.Fragment key={step}>
                <div className="px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-semibold shadow-sm">
                  {step}
                </div>
                {i < 3 && <ArrowRight className="w-4 h-4 text-blue-600 hidden sm:inline" />}
              </React.Fragment>
            ))}
          </div>
        </div>

        <div className="space-y-5">
          <h2 className="text-2xl font-extrabold text-center">Connect the tools your business already uses.</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 text-xs">
            {[
              ['Zoho Catalyst', 'Serverless backend, Auth & Cache'],
              ['Zoho Desk', 'Official ticket & SLA lifecycle'],
              ['Zoho CRM', 'Customer accounts & Customer 360'],
              ['Zoho Books', 'Service billing & invoice approvals'],
              ['Zoho Analytics', 'Business intelligence dashboards'],
              ['Zoho Projects', 'Engineering defect tracking'],
              ['Zoho Assist', 'Consented remote troubleshooting'],
              ['Zoho SalesIQ', 'Live chat-to-ticket intake'],
              ['Zoho Cliq', 'War-room & SLA breach alerts'],
              ['Zoho Mail', 'Verification & support email'],
              ['Zoho WorkDrive', 'Technical evidence & runbooks'],
              ['Zoho Forms', 'Structured incident intake']
            ].map(([prod, desc]) => (
              <div key={prod} className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <p className="font-bold flex items-center gap-1.5"><Cpu className="w-3.5 h-3.5 text-blue-600" /> {prod}</p>
                <p className="mt-1 text-slate-500">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 13, 14 & 15: Security, Industries & Before/After Outcomes */}
      <section className="bg-white dark:bg-slate-900 border-y border-slate-200 dark:border-slate-800 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-12">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
            <div className="space-y-3">
              <h2 className="text-2xl font-extrabold">Security and control built into every workflow.</h2>
              <p className="text-xs text-slate-500">
                Role-based access control, organization-level isolation, OAuth 2.0 architecture, MFA support, audit logging, and configurable retention.
              </p>
              <div className="grid grid-cols-2 gap-2 text-xs pt-2">
                {[
                  'Role-Based Access Control', 'Organization Data Isolation', 'OAuth 2.0 Authorization',
                  'MFA & Session Management', 'Immutable Audit Logs', 'Configurable Retention'
                ].map((sec) => (
                  <div key={sec} className="flex items-center gap-1.5 font-medium">
                    <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" /> {sec}
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <h2 className="text-2xl font-extrabold">Turn operational complexity into measurable progress.</h2>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {[
                  ['Manual assignment', 'Rule-based skill routing'],
                  ['Scattered issue history', 'Centralized Customer 360'],
                  ['Manual SLA checking', 'Automated deadline alerts'],
                  ['Repeated investigations', 'Knowledge & RCA reuse']
                ].map(([before, after]) => (
                  <div key={before} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                    <p className="text-slate-400 line-through">{before}</p>
                    <p className="font-bold text-emerald-600 dark:text-emerald-400">{after}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-bold text-center">Enterprise Industry Deployments</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              {[
                ['IT Services', 'Multi-customer support accounts'],
                ['Software Companies', 'Defect & release correlation'],
                ['Manufacturing', 'Infrastructure & plant IT incidents'],
                ['Healthcare', 'Cross-department IT requests'],
                ['Banking & Finance', 'Strict access-controlled ITSM'],
                ['Education', 'Campus devices & network support'],
                ['Retail', 'Branch & POS incident handling'],
                ['Telecommunications', 'Network incident monitoring']
              ].map(([ind, use]) => (
                <div key={ind} className="p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                  <p className="font-bold">{ind}</p>
                  <p className="text-slate-500 mt-0.5">{use}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Section 16 & 17: Pricing Plans + Interactive FAQ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 space-y-14">
        <div className="space-y-6">
          <div className="text-center space-y-2">
            <h2 className="text-2xl sm:text-3xl font-extrabold">Plans that grow with your service operations.</h2>
            <div className="inline-flex flex-wrap items-center justify-center gap-3 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-4 py-2 rounded-xl">
              <span>Agent Seat Estimator: <strong>{seatEstimate} agents</strong></span>
              <input type="range" min={5} max={200} step={5} value={seatEstimate} onChange={(e) => setSeatEstimate(Number(e.target.value))} />
              <span className="text-blue-600 font-bold">
                Est. Professional: ${(seatEstimate * 29).toLocaleString()}/mo
              </span>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs">
            {[
              { name: 'Starter', price: 'Free', desc: 'Up to 5 agents · Small support teams', items: ['Core ticket management', 'Isolated Customer Portal', 'Basic SLA tracking', 'Knowledge Base self-service'] },
              { name: 'Professional', price: `$29 / agent / mo ($${(seatEstimate * 29).toLocaleString()}/mo est.)`, popular: true, desc: `Priced for ${seatEstimate} agents · Growing IT teams`, items: ['Business-hours SLA & escalations', 'Incident, Problem, 5-Whys RCA & KEDB', 'CMDB & IT Service Catalogue', 'Zoho ecosystem integrations'] },
              { name: 'Enterprise', price: 'Custom Quote', desc: 'Large multi-tenant & governed enterprises', items: ['8-role RBAC & strict tenant isolation', 'Security Ops, BCDR Drills & Audit Export', 'Change Approval Board (CAB) & Zoho Books', 'Dedicated architecture onboarding'] }
            ].map((plan) => (
              <div
                key={plan.name}
                className={`p-6 rounded-2xl border flex flex-col justify-between space-y-4 ${
                  plan.popular
                    ? 'border-blue-600 bg-white dark:bg-slate-900 shadow-lg'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                }`}
              >
                <div className="space-y-2">
                  {plan.popular && <span className="px-2 py-0.5 rounded bg-blue-600 text-white font-bold text-[10px] uppercase">Popular</span>}
                  <h3 className="text-lg font-bold">{plan.name}</h3>
                  <p className="text-xl font-extrabold text-blue-600">{plan.price}</p>
                  <p className="text-slate-500">{plan.desc}</p>
                  <ul className="space-y-1.5 pt-2">
                    {plan.items.map((it) => (
                      <li key={it} className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> {it}</li>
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

        {/* Section 17: Searchable FAQs */}
        <div className="max-w-3xl mx-auto space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-2xl font-extrabold">Frequently asked questions.</h2>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
              <input
                value={faqQuery}
                onChange={(e) => setFaqQuery(e.target.value)}
                placeholder="Search FAQs..."
                className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
            </div>
          </div>
          <div className="space-y-2">
            {filteredFaqs.map(([q, a], idx) => (
              <div key={q} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <button
                  onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                  className="w-full px-4 py-3 text-left flex items-center justify-between text-xs sm:text-sm font-semibold"
                >
                  <span>{q}</span>
                  <ChevronDown className={`w-4 h-4 transition ${openFaq === idx ? 'rotate-180' : ''}`} />
                </button>
                {openFaq === idx && <p className="px-4 pb-3 text-xs text-slate-600 dark:text-slate-300">{a}</p>}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 18: Final CTA */}
      <section className="bg-gradient-to-r from-blue-700 to-indigo-800 text-white py-14 px-4 text-center">
        <div className="max-w-3xl mx-auto space-y-4">
          <Activity className="w-8 h-8 mx-auto text-cyan-300" />
          <h2 className="text-2xl sm:text-3xl font-extrabold">
            Ready to transform the way your organization manages IT support?
          </h2>
          <p className="text-sm text-blue-100">
            Bring your tickets, teams, services, and customer operations together with TechCare 360.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button onClick={() => onNavigatePath('/register')} className="px-6 py-3 rounded-xl bg-white text-blue-700 font-bold text-sm">
              Get Started Free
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
