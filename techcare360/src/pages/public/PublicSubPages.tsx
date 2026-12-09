import React, { useEffect, useState } from 'react';
import { CheckCircle2, ArrowRight, ShieldCheck, Server, Cpu, Layers } from 'lucide-react';
import { PublicLayout } from '../../components/public/PublicLayout';
import { apiRequest } from '../../services/apiClient';

interface Props {
  currentPath: string;
  onNavigatePath: (path: string) => void;
}

const PAGE_COPY: Record<string, { title: string; subtitle: string; bullets: string[] }> = {
  '/platform': {
    title: 'TechCare 360 Platform Overview',
    subtitle: 'Unified Customer Support, ITSM, Technical Diagnostics, and Billing Operations powered by Zoho Catalyst.',
    bullets: [
      'IT Service Management: Omnichannel ticketing, IT Service Catalogue, business-hours SLAs, and CAB Change Management',
      'IT Operations Management: CMDB dependency mapping, host health telemetry, and automated alert-to-incident correlation',
      'Product Support Engineering: Major Incident War Rooms, 5-Whys RCA, Known Error Database (KEDB), and release tracking',
      'Customer Experience & Billing: Organization-isolated Customer 360, account health scorecards, CSAT alerts, and Zoho Books invoicing',
      'Governance & Security: 8 canonical role workspaces, signed session auth, audit logging, and strict tenant data boundaries'
    ]
  },
  '/features': {
    title: 'Enterprise ITSM & ITOM Capability Suite',
    subtitle: 'Structured workflows spanning intake, diagnostics, SLA governance, asset dependencies, and customer billing.',
    bullets: [
      'Service Operations: Ticketing, Skill/Capacity Auto-Assignment, Omnichannel Intake (SalesIQ/Mail/Forms), KB Deflection & CSAT',
      'Engineering & Stability: Major Incident War Room, 5-Whys RCA, KEDB, Guided HTTP/OAuth/DNS Diagnostics & Remote Assist Consent',
      'Governance & Scale: CMDB & CI Dependencies, CAB Change Approvals, Monitoring Correlation, Service Catalogue, BCDR & Audit Readiness'
    ]
  },
  '/solutions': {
    title: 'Enterprise Support & IT Solutions',
    subtitle: 'Purpose-built operational workflows tailored to ITSM, IT Operations, Product Engineering, and Customer Success teams.',
    bullets: [
      'IT Service Management: Predefined Service Catalogue, SLA calendars, escalation routing, and change windows',
      'IT Operations Management: Host CPU/RAM/SSL telemetry, alert deduplication, and rapid incident conversion',
      'Product Support Engineering: Defect reproduction tracking, release correlation, 5-Whys RCA, and Zoho Projects tasks',
      'Customer Experience & Success: Strict tenant isolation, health scoring rules, CRM sync, and Books billing gates'
    ]
  },
  '/solutions/itsm': {
    title: 'IT Service Management (ITSM)',
    subtitle: 'Standardize ticket intake, service catalogue fulfilment, business-hours SLAs, and CAB approvals.',
    bullets: [
      'Predefined IT Service Catalogue (Account, Access, Hardware, Software, VPN, Mailbox, MFA, Server)',
      'Business-hours SLA timers with automated 70%, 85%, and 100% breach escalation paths',
      'Change Approval Board (CAB) risk review and mandatory rollback enforcement'
    ]
  },
  '/solutions/it-operations': {
    title: 'IT Operations & Event Correlation',
    subtitle: 'Suppress alert noise and map infrastructure telemetry directly to affected services.',
    bullets: [
      'Server CPU, RAM, Disk, latency, packet loss, and SSL expiry monitoring',
      'Correlate alert storms into actionable root-cause groups with maintenance mode support',
      'One-click conversion from correlated alert groups into Major Incidents'
    ]
  },
  '/solutions/product-support': {
    title: 'Product Support Engineering',
    subtitle: 'Connect customer escalations directly to technical reproduction diagnostics and software releases.',
    bullets: [
      'Endpoint Diagnostics Workbench for HTTP status codes, OAuth scopes, DNS/VPN, and AD verification',
      'Structured 5-Whys RCA, Known Error Database workarounds, and Zoho Projects defect links',
      'Application version tracking with release-linked incident rollback readiness'
    ]
  },
  '/solutions/customer-experience': {
    title: 'Customer Experience & Account Health',
    subtitle: 'Protect enterprise retention with tenant-isolated portals, explainable health rules, and CSAT workflows.',
    bullets: [
      'Strict organization-level record and billing draft isolation',
      'Automated follow-up alerts on low CSAT ratings (<= 2 stars)',
      'Customer 360 account timeline combining tickets, contracts, environments, and Zoho CRM records'
    ]
  },
  '/ai': {
    title: 'Intelligent Triage & Troubleshooting Guidance',
    subtitle: 'Symptom pattern matching, Knowledge Base deflection, and KEDB recommendations integrated into technician workflows.',
    bullets: [
      'Automatic symptom analysis for HTTP failures, OAuth scope issues, and SAML authentication errors',
      'Real-time Knowledge Base article deflection during customer ticket submission',
      'Similar incident detection and curated investigation checklists grounded in KEDB history'
    ]
  },
  '/integrations': {
    title: 'Zoho Ecosystem Integrations (14 Products)',
    subtitle: 'Native server-side orchestration respecting Zoho Desk, CRM, and Books as authoritative systems of record.',
    bullets: [
      'Core Platforms: Zoho Catalyst (Runtime, Auth, Cache & Data Store), Zoho Desk (Tickets & SLAs), Zoho CRM (Accounts & Contacts), Zoho Analytics (BI), Zoho Books (Invoicing)',
      'Support & Operations: Zoho SalesIQ (Live Chat), Zoho Assist (Remote Consent), Zoho Cliq (Incident Alerts), Zoho WorkDrive (Evidence), Zoho Forms (Intake), Zoho Mail (Notifications), Zoho Projects (Defects)',
      'Extensibility & Compliance: Optional outbound Zoho Flow webhooks and Zoho Sign SLA/agreement workflows with transparent per-product status monitoring'
    ]
  },
  '/pricing': {
    title: 'Flexible Pricing Plans',
    subtitle: 'Transparent per-agent tiers built to scale with support operations and multi-tenant governance.',
    bullets: [
      'Starter (Free): Up to 5 agents · Core ticketing, Isolated Customer Portal, Knowledge Base & Basic SLA tracking',
      'Professional ($29 / agent / mo): Unlimited queues · Business-hours SLA engine, Incidents/RCA/KEDB, CMDB & Zoho ecosystem adapters',
      'Enterprise (Custom Quote): 8-role RBAC & strict tenant isolation · Security Ops, BCDR drills, CAB governance & Zoho Books billing gates'
    ]
  },
  '/about': {
    title: 'About TechCare 360',
    subtitle: 'Built as an enterprise ITSM, IT Operations, and Customer Support platform on Zoho Catalyst.',
    bullets: [
      'Engineered for IT Managers, Tier-1/Tier-2 Support Teams, Customer Success, Finance Executives & Enterprise Customers',
      'Modular React, TypeScript, Tailwind CSS frontend paired with Zoho Catalyst Node.js 18 Serverless Functions',
      'Architected for operational reliability, tenant isolation, and auditable end-to-end support delivery'
    ]
  },
  '/contact': {
    title: 'Contact Sales & Technical Team',
    subtitle: 'Questions about Zoho ecosystem setup, Catalyst deployment regions, or enterprise onboarding?',
    bullets: [
      'Submit your inquiry below to log a consultation request directly in our operations queue',
      'Guidance across Zoho Data Centers (.in / .com / .eu / .com.au) and Catalyst Data Store provisioning'
    ]
  },
  '/docs': {
    title: 'Architecture & API Documentation',
    subtitle: 'REST API contracts, Zoho Catalyst deployment setup, 29-table Data Store schema, and role security controls.',
    bullets: [
      'REST API v1: Role-guarded /api/v1 endpoints with Idempotency-Key support and X-TechCare-Token session transport',
      'Database Governance: 29 normalized Catalyst Data Store table schemas (CSV import templates) with Cloud Cache resilience',
      'Integration Monitoring: Multi-DC OAuth 2.0 token vault, retry/dead-letter queues, and correlation ID logging'
    ]
  },
  '/faq': {
    title: 'Frequently Asked Questions',
    subtitle: 'Key technical and operational answers about TechCare 360 security, deployment, and Zoho integrations.',
    bullets: [
      'Enforces 8 distinct user role workspaces with Email Verification, Password Recovery, and strict tenant isolation',
      'Integrates cleanly with 14 Zoho ecosystem products while keeping Zoho Desk, CRM, and Books authoritative',
      'Responsive UI tested across desktop, tablet, and mobile viewports with zero horizontal overflow'
    ]
  },
  '/security': {
    title: 'Security & Data Governance',
    subtitle: 'Defense-in-depth controls built across authentication, APIs, and tenant isolation.',
    bullets: [
      'Salted scrypt password hashing & HMAC-SHA256 signed session tokens with strict RBAC enforcement',
      'Organization-level query boundaries and internal-note/draft-invoice stripping for customer accounts',
      'Immutable security & operational audit logs with administrative permission review visibility'
    ]
  }
};

const SOLUTIONS_LINKS = [
  { label: 'IT Service Management', path: '/solutions/itsm', desc: 'Ticketing, Service Catalogue, SLAs & CAB Change Control' },
  { label: 'IT Operations & Monitoring', path: '/solutions/it-operations', desc: 'CMDB asset mapping, host telemetry & alert correlation' },
  { label: 'Product Support Engineering', path: '/solutions/product-support', desc: 'Endpoint diagnostics, 5-Whys RCA, KEDB & defect tracking' },
  { label: 'Customer Experience & Success', path: '/solutions/customer-experience', desc: 'Customer 360 health rules, CRM sync & billing gates' }
];

const ZOHO_GROUPS = [
  { group: 'Core Systems of Record', items: ['Zoho Catalyst', 'Zoho Desk', 'Zoho CRM', 'Zoho Analytics', 'Zoho Books'] },
  { group: 'Support & Operations', items: ['Zoho SalesIQ', 'Zoho Assist', 'Zoho Cliq', 'Zoho WorkDrive', 'Zoho Forms', 'Zoho Mail', 'Zoho Projects'] },
  { group: 'Workflow & Compliance', items: ['Zoho Flow', 'Zoho Sign'] }
];

export const PublicSubPages: React.FC<Props> = ({ currentPath, onNavigatePath }) => {
  const [services, setServices] = useState<Array<{ id: string; serviceName: string; status: string }>>([]);
  const [seatEstimate, setSeatEstimate] = useState(25);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [notes, setNotes] = useState('');
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [submitErr, setSubmitErr] = useState<string | null>(null);

  useEffect(() => {
    if (currentPath === '/status') {
      apiRequest<{ services: Array<{ id: string; serviceName: string; status: string }> }>('/public/status')
        .then((res) => setServices(res.services))
        .catch(() => {});
    }
  }, [currentPath]);

  const handleDemoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitErr(null);
    try {
      const res = await apiRequest<{ referenceId: string }>('/public/demo-request', {
        method: 'POST',
        body: JSON.stringify({ fullName, email, company, notes, requestType: currentPath === '/contact' ? 'CONTACT' : 'CONSULTATION' })
      });
      setSubmittedRef(res.referenceId);
      setFullName('');
      setEmail('');
      setCompany('');
      setNotes('');
    } catch (err) {
      setSubmitErr(err instanceof Error ? err.message : 'Unable to submit request.');
    }
  };

  const page = PAGE_COPY[currentPath] || {
    title: currentPath === '/status' ? 'Live Service Availability & Status' : 'Book a TechCare 360 Consultation',
    subtitle:
      currentPath === '/status'
        ? 'Real-time operational status across TechCare 360 core platform services.'
        : 'Schedule an architecture walkthrough of TechCare 360 ITSM, CMDB, and Zoho ecosystem integrations.',
    bullets: []
  };

  return (
    <PublicLayout currentPath={currentPath} onNavigatePath={onNavigatePath}>
      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-14 space-y-8">
        <div className="space-y-3">
          <span className="text-xs font-bold uppercase tracking-wider text-blue-600">{currentPath}</span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">{page.title}</h1>
          <p className="text-base text-slate-600 dark:text-slate-300">{page.subtitle}</p>
        </div>

        {page.bullets.length > 0 && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-3">
            {page.bullets.map((b) => (
              <div key={b} className="flex items-start gap-2.5 text-sm">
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
                className="text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-500 rounded-2xl p-5 space-y-2 transition"
              >
                <p className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Layers className="w-4 h-4 text-blue-600" /> {s.label}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{s.desc}</p>
                <span className="text-xs font-semibold text-blue-600 inline-flex items-center gap-1">
                  Explore solution <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </button>
            ))}
          </div>
        )}

        {currentPath === '/integrations' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {ZOHO_GROUPS.map((grp) => (
              <div key={grp.group} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
                <h2 className="text-sm font-bold flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-blue-600" /> {grp.group}
                </h2>
                <div className="flex flex-wrap gap-1.5">
                  {grp.items.map((item) => (
                    <span key={item} className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold">
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {currentPath === '/pricing' && (
          <div className="space-y-5">
            <div className="inline-flex flex-wrap items-center gap-3 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-4 py-2.5 rounded-xl">
              <span>Agent Seat Estimator: <strong>{seatEstimate} agents</strong></span>
              <input type="range" min={5} max={200} step={5} value={seatEstimate} onChange={(e) => setSeatEstimate(Number(e.target.value))} />
              <span className="text-blue-600 font-bold">Estimated Professional Total: ${(seatEstimate * 29).toLocaleString()} / mo</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                { name: 'Starter', price: 'Free', desc: 'Up to 5 agents · Core ticketing, Customer Portal, Knowledge Base & Basic SLA' },
                { name: 'Professional', price: `$29 / agent / mo ($${(seatEstimate * 29).toLocaleString()}/mo est.)`, desc: `Priced for ${seatEstimate} agents · Auto-Assignment, Incidents/RCA/KEDB, CMDB, Service Catalogue & Zoho Sync`, featured: true },
                { name: 'Enterprise', price: 'Custom Quote', desc: 'Multi-tenant isolation · CAB Change Windows, BCDR Drills, Security Ops, Zoho Books Billing & Audit Export' }
              ].map((tier) => (
                <div
                  key={tier.name}
                  className={`rounded-2xl p-6 border space-y-3 ${
                    tier.featured
                      ? 'border-blue-600 bg-blue-50/40 dark:bg-blue-950/30 shadow-md'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-extrabold">{tier.name}</h2>
                    {tier.featured && <span className="px-2 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-bold">Popular</span>}
                  </div>
                  <p className="text-xl font-black text-blue-600">{tier.price}</p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{tier.desc}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {currentPath === '/status' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {services.map((s) => (
              <div key={s.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex items-center justify-between">
                <span className="font-bold text-sm flex items-center gap-2">
                  <Server className="w-4 h-4 text-blue-600" /> {s.serviceName}
                </span>
                <span className="px-2.5 py-1 text-xs font-semibold rounded-md bg-slate-100 dark:bg-slate-800">
                  {s.status}
                </span>
              </div>
            ))}
          </div>
        )}

        {(currentPath === '/request-demo' || currentPath === '/contact') && (
          <form onSubmit={handleDemoSubmit} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4 text-sm">
            <h2 className="text-lg font-bold">Submit Your Inquiry</h2>
            {submittedRef && (
              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-xs font-semibold">
                Request received and logged (Reference: {submittedRef}).
              </div>
            )}
            {submitErr && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 text-xs font-semibold">
                {submitErr}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Full Name *" className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
              <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Work Email *" className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <input value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Organization / Company" className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Tell us about your team, Zoho setup, or support requirements..." className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            <button type="submit" className="px-5 py-2.5 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700">
              Submit Request
            </button>
          </form>
        )}

        <div className="flex flex-wrap gap-3 pt-2">
          <button
            onClick={() => onNavigatePath('/register')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white font-semibold text-sm hover:bg-blue-700"
          >
            Get Started Free <ArrowRight className="w-4 h-4" />
          </button>
          <button
            onClick={() => onNavigatePath('/login')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 font-semibold text-sm"
          >
            <ShieldCheck className="w-4 h-4 text-blue-600" /> Sign In
          </button>
        </div>
      </section>
    </PublicLayout>
  );
};
