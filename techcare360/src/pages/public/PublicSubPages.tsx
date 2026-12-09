import React, { useEffect, useState } from 'react';
import { CheckCircle2, ArrowRight, ShieldCheck, Server, Layers, Code2 } from 'lucide-react';
import { PublicLayout } from '../../components/public/PublicLayout';
import { apiRequest } from '../../services/apiClient';

interface Props {
  currentPath: string;
  onNavigatePath: (path: string) => void;
}

const PAGE_COPY: Record<string, { title: string; subtitle: string; bullets: string[] }> = {
  '/platform': {
    title: 'System Architecture & Stack',
    subtitle: 'Full-stack separation across React/TypeScript UI, Catalyst Node.js 18 APIs, business-rule engines, and persistent Cloud Storage.',
    bullets: [
      'Frontend Tier: React 18, TypeScript, Tailwind CSS SPA communicating over typed apiClient with X-TechCare-Token session transport',
      'Serverless API Tier: Express router running on Zoho Catalyst Advanced I/O (techcare_api) plus Cron SLA sweeps (sla_monitor_cron) and async worker (sync_worker)',
      'Core Domain Engines: Business-hours SLA engine, Weighted skill+workload Assignment Engine, Symptom Cluster & KEDB Engine, and Customer Health Calculator',
      'Data & Security Layer: Salted scrypt password hashing, HMAC-SHA256 tokens, 8-role RBAC guards, organization isolation, and 29-table Data Store schema'
    ]
  },
  '/solutions': {
    title: 'Implemented Engineering Modules',
    subtitle: 'Core service desk, technical diagnostics, incident/problem lifecycle, and financial governance modules built in TechCare 360.',
    bullets: [
      'IT Service Management: Customer ticket portal, Service Catalogue requests, business-hours SLA timers, and CAB change approvals',
      'Operations & Alert Correlation: Host CPU/RAM/SSL telemetry, duplicate suppression, and one-click incident creation',
      'Technical Diagnostics & RCA: HTTP/OAuth/DNS/AD troubleshooting playbooks, 5-Whys Root Cause Analysis, and Known Error Database',
      'Customer Health & INR Billing: Explainable risk score calculation and Draft-to-Finance-Approved customer billing in ₹ (INR)'
    ]
  },
  '/solutions/itsm': {
    title: 'IT Service Management, Routing & SLA Engine',
    subtitle: 'Automated ticket intake, KB self-service deflection, skill-weighted technician assignment, and progressive breach alerts.',
    bullets: [
      'Predefined IT Service Catalogue (Account, Access, Hardware, Software, VPN, Mailbox, MFA, Server) with approval gating',
      'Business-hours SLA calculator skipping weekends and pausing timers on Waiting on Customer',
      'Automated 70%, 85%, and 100% escalation thresholds evaluated synchronously and via sla_monitor_cron'
    ]
  },
  '/solutions/it-operations': {
    title: 'Operations Telemetry, CMDB & Alert Correlation',
    subtitle: 'Connect server/network telemetry, infrastructure configuration items, and Change Management into Major Incident workflows.',
    bullets: [
      'Tracks CPU, RAM, disk, network latency, packet loss, and SSL certificate expiry across monitored hosts',
      'Suppresses duplicate alerts into correlated root-cause groups and promotes critical groups to Major Incidents',
      'Manages hardware/software assets, client environments, and risk-assessed CAB change windows'
    ]
  },
  '/solutions/product-support': {
    title: 'Diagnostics Workbench, 5-Whys RCA & KEDB',
    subtitle: 'Practical technical support engineering tools modeled for real Tier-1 and Tier-2 escalation workflows.',
    bullets: [
      'Endpoint Diagnostics Workbench evaluating HTTP error codes (401/403/502/504), OAuth scopes, DNS/VPN, and Active Directory checks',
      'Structured Five-Whys Root Cause Analysis enforcing root cause and corrective actions before KEDB publication',
      'Defect reproduction logs and release version rollback tracking linked directly to customer tickets'
    ]
  },
  '/solutions/customer-experience': {
    title: 'Customer Portal, Remote Consent & INR (₹) Billing',
    subtitle: 'Strict organization-level tenant isolation from self-service ticket creation through consented assistance and billing.',
    bullets: [
      'Organization isolation middleware guarantees Customer A never sees Customer B tickets, notes, or invoices',
      'Customer consent gate enforces explicit approval before remote support sessions become active',
      'Finance Draft invoices in Indian Rupees (₹ / INR) stay hidden from customer portals until approved by Finance Exec / Admin'
    ]
  },
  '/about': {
    title: 'About the TechCare 360 Project',
    subtitle: 'Built as a production-structured full-stack IT Service Management & Technical Support Engineering project.',
    bullets: [
      'Demonstrates backend RBAC enforcement, algorithm design (SLA & routing), cryptographic authentication, and clean TypeScript UI',
      'Covers 8 distinct user roles without duplicating systems of record or bypassing authorization checks',
      'Verified with automated backend unit tests, React UI security tests, and end-to-end functional workflows'
    ]
  },
  '/docs': {
    title: 'API Contracts, Formulas & Database Schema',
    subtitle: 'Technical documentation for project evaluation, architecture review, and developer onboarding.',
    bullets: [
      'API Versioning & Headers: Endpoints exposed under /api/v1/* and /server/techcare_api/api/v1/* using X-TechCare-Token and Idempotency-Key',
      'SLA Calculation Formula: Iterates business minutes across Mon–Fri windows, subtracts Waiting-on-Customer pause duration, and checks 70/85/100% elapsed thresholds',
      'Technician Routing Score: Ranks engineers via skill match weight + department bonus + availability - active queue load penalty',
      'Database Schema: 29 Catalyst Data Store tables with Cloud Cache chunked state persistence and CSV schema templates'
    ]
  },
  '/faq': {
    title: 'Frequently Asked Project & Technical Questions',
    subtitle: 'Clear explanations of TechCare 360 implementation choices, security boundaries, and workflows.',
    bullets: [
      'Authentication uses salted scrypt password hashing and HMAC-SHA256 signed session tokens with email verification and password reset flows',
      'Read-Only Managers are blocked on all mutating endpoints (HTTP 403), and Customers are isolated strictly to their organization',
      'All service billing amounts and approvals operate in Indian Rupees (₹ / INR) with full audit logging'
    ]
  },
  '/security': {
    title: 'Security & Multi-Tenant Governance Controls',
    subtitle: 'Defense-in-depth enforcement across authentication, API authorization, data redaction, and audit trails.',
    bullets: [
      'Salted scrypt hashing & timing-safe signature verification with strict RBAC middleware across 8 canonical roles',
      'Server-side tenant scoping (assertOrgAccess) plus internal technician note and draft invoice redaction for customer accounts',
      'Immutable audit logs tracking user provisioning, role updates, ticket escalations, billing approvals, and DR drills'
    ]
  }
};

const SOLUTIONS_LINKS = [
  { label: 'IT Service Management & SLAs', path: '/solutions/itsm', desc: 'Ticketing, weighted routing, Service Catalogue & business-hours SLAs' },
  { label: 'Operations & Alert Correlation', path: '/solutions/it-operations', desc: 'CMDB asset mapping, host telemetry, alert grouping & CAB changes' },
  { label: 'Diagnostics, RCA & KEDB', path: '/solutions/product-support', desc: 'HTTP/OAuth/DNS endpoint inspector, 5-Whys RCA & defect tracking' },
  { label: 'Customer Portal & INR Billing', path: '/solutions/customer-experience', desc: 'Customer 360 health rules, remote consent & Finance-approved ₹ billing' }
];

const API_GROUPS = [
  { group: 'Auth & Security', items: ['POST /auth/login', 'POST /auth/register', 'POST /auth/verify-email', 'POST /auth/reset-password', 'GET /audit/logs'] },
  { group: 'Ticketing, SLA & Engineering', items: ['GET/POST /tickets', 'POST /tickets/:id/escalate', 'POST /sla/sweep', 'POST /diagnostics/inspect-endpoint', 'POST /rca & /known-errors'] },
  { group: 'Billing (INR), CS & Admin', items: ['GET/POST /billing/invoices', 'POST /billing/invoices/:id/approve', 'POST /customer-success/accounts/:orgId/recalculate', 'GET /integrations/catalyst-db'] }
];

export const PublicSubPages: React.FC<Props> = ({ currentPath, onNavigatePath }) => {
  const [services, setServices] = useState<Array<{ id: string; serviceName: string; status: string }>>([]);

  useEffect(() => {
    if (currentPath === '/status') {
      apiRequest<{ services: Array<{ id: string; serviceName: string; status: string }> }>('/public/status')
        .then((res) => setServices(res.services))
        .catch(() => {});
    }
  }, [currentPath]);

  const page = PAGE_COPY[currentPath] || {
    title: currentPath === '/status' ? 'Live Service Availability & Status' : 'TechCare 360 System Documentation',
    subtitle:
      currentPath === '/status'
        ? 'Real-time operational status across TechCare 360 core platform services.'
        : 'Explore the TechCare 360 system architecture, implemented modules, and security design.',
    bullets: []
  };

  return (
    <PublicLayout currentPath={currentPath} onNavigatePath={onNavigatePath}>
      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-14 space-y-8">
        <div className="space-y-3">
          <span className="text-xs font-bold uppercase tracking-wider text-blue-600">{currentPath}</span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900">{page.title}</h1>
          <p className="text-base text-slate-600">{page.subtitle}</p>
        </div>

        {page.bullets.length > 0 && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
            {page.bullets.map((b) => (
              <div key={b} className="flex items-start gap-2.5 text-sm text-slate-800">
                <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                <span>{b}</span>
              </div>
            ))}
          </div>
        )}

        {(currentPath === '/solutions' || currentPath === '/platform') && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {SOLUTIONS_LINKS.map((s) => (
              <button
                key={s.path}
                onClick={() => onNavigatePath(s.path)}
                className="text-left bg-white border border-slate-200 hover:border-blue-500 rounded-2xl p-5 space-y-2 transition"
              >
                <p className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Layers className="w-4 h-4 text-blue-600" /> {s.label}
                </p>
                <p className="text-xs text-slate-500">{s.desc}</p>
                <span className="text-xs font-semibold text-blue-600 inline-flex items-center gap-1">
                  Open specification <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </button>
            ))}
          </div>
        )}

        {currentPath === '/docs' && (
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
        )}

        {currentPath === '/status' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {services.map((s) => (
              <div key={s.id} className="bg-white border border-slate-200 rounded-xl p-5 flex items-center justify-between">
                <span className="font-bold text-sm flex items-center gap-2 text-slate-900">
                  <Server className="w-4 h-4 text-blue-600" /> {s.serviceName}
                </span>
                <span className="px-2.5 py-1 text-xs font-semibold rounded-md bg-slate-100 text-slate-800">
                  {s.status}
                </span>
              </div>
            ))}
          </div>
        )}

        <div className="flex flex-wrap gap-3 pt-2">
          <button
            onClick={() => onNavigatePath('/login')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white font-semibold text-sm hover:bg-blue-700"
          >
            Sign In to Workspace <ArrowRight className="w-4 h-4" />
          </button>
          <button
            onClick={() => onNavigatePath('/register')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-300 font-semibold text-sm text-slate-800"
          >
            <ShieldCheck className="w-4 h-4 text-blue-600" /> Create Customer Account
          </button>
        </div>
      </section>
    </PublicLayout>
  );
};
