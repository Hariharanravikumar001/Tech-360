import React, { useEffect, useState } from 'react';
import { CheckCircle2, ArrowRight, ShieldCheck, Server, Layers } from 'lucide-react';
import { PublicLayout } from '../../components/public/PublicLayout';
import { apiRequest } from '../../services/apiClient';

interface Props {
  currentPath: string;
  onNavigatePath: (path: string) => void;
}

const PAGE_COPY: Record<string, { title: string; subtitle: string; bullets: string[] }> = {
  '/platform': {
    title: 'TechCare 360 Platform Overview',
    subtitle: 'One unified enterprise platform for Customer Support, IT Service Management, Technical Diagnostics, and Billing Operations.',
    bullets: [
      'Service Management: Omnichannel ticketing, IT Service Catalogue, business-hours SLAs, and CAB Change Management',
      'Operations & Reliability: CMDB asset tracking, host telemetry, alert correlation, and Major Incident War Rooms',
      'Engineering & Diagnostics: Guided HTTP/OAuth/DNS playbooks, 5-Whys Root Cause Analysis, and Known Error Database (KEDB)',
      'Customer Experience & Billing: Organization-isolated Customer 360, account health scorecards, CSAT alerts, and INR (₹) invoicing',
      'Governance & Security: 8 canonical role workspaces, signed session authentication, and immutable audit logs'
    ]
  },
  '/features': {
    title: 'TechCare 360 Core Capabilities',
    subtitle: 'End-to-end operational workflows built inside a single cohesive ITSM platform.',
    bullets: [
      'Service Operations: Ticketing, Skill/Capacity Auto-Assignment, Omnichannel Intake, KB Deflection & CSAT',
      'Engineering & Stability: Major Incident War Room, 5-Whys RCA, KEDB, Endpoint Diagnostics & Remote Assistance',
      'Governance & Scale: CMDB Assets, CAB Change Approvals, Monitoring Correlation, Service Catalogue & Audit Readiness'
    ]
  },
  '/solutions': {
    title: 'Enterprise Support & IT Solutions',
    subtitle: 'Workflows tailored for ITSM, IT Operations, Product Engineering, and Customer Success teams inside TechCare 360.',
    bullets: [
      'IT Service Management: Predefined Service Catalogue, SLA calendars, escalation routing, and change windows',
      'IT Operations Management: Host CPU/RAM/SSL telemetry, alert deduplication, and rapid incident conversion',
      'Product Support Engineering: Defect reproduction tracking, release correlation, 5-Whys RCA, and engineering tasks',
      'Customer Experience & Success: Strict tenant isolation, health scoring rules, and Finance-gated billing'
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
      'Structured 5-Whys RCA, Known Error Database workarounds, and engineering defect tracking',
      'Application version tracking with release-linked incident rollback readiness'
    ]
  },
  '/solutions/customer-experience': {
    title: 'Customer Experience & Account Health',
    subtitle: 'Protect enterprise retention with tenant-isolated portals, explainable health rules, and CSAT workflows.',
    bullets: [
      'Strict organization-level record and draft invoice isolation',
      'Automated follow-up alerts on low CSAT ratings (<= 2 stars)',
      'Customer 360 timeline combining tickets, contracts, environments, and account health'
    ]
  },
  '/pricing': {
    title: 'Pricing Plans (Indian Rupees ₹)',
    subtitle: 'Predictable per-agent pricing in INR (₹) designed to scale across growing IT and support operations.',
    bullets: [
      'Starter (₹0 / Free): Up to 5 agents · Core ticketing, Isolated Customer Portal, Knowledge Base & Basic SLA tracking',
      'Professional (₹1,999 / agent / mo): Unlimited queues · Business-hours SLA engine, Incidents/RCA/KEDB, CMDB & Analytics',
      'Enterprise (Custom Quote): 8-role RBAC & strict tenant isolation · Security Ops, BCDR drills, CAB governance & ₹ billing gates'
    ]
  },
  '/about': {
    title: 'About TechCare 360',
    subtitle: 'Engineered as a unified enterprise ITSM, IT Operations, and Customer Support platform.',
    bullets: [
      'Designed for IT Managers, Tier-1/Tier-2 Support Teams, Customer Success, Finance Executives & Enterprise Customers',
      'Responsive React + TypeScript architecture backed by serverless REST APIs and strict multi-tenant governance',
      'Built for operational reliability, tenant isolation, and auditable end-to-end support delivery'
    ]
  },
  '/contact': {
    title: 'Contact Sales & Technical Team',
    subtitle: 'Questions about enterprise onboarding, deployment architecture, or custom SLA policies?',
    bullets: [
      'Submit your inquiry below to log a consultation request directly in our operations queue',
      'Dedicated onboarding support for multi-tenant enterprise teams in India and globally'
    ]
  },
  '/docs': {
    title: 'Architecture & API Documentation',
    subtitle: 'REST API contracts, 29-table Data Store schema, authentication model, and operational workflows.',
    bullets: [
      'REST API v1: Role-guarded /api/v1 endpoints with Idempotency-Key support and X-TechCare-Token session transport',
      'Database Architecture: 29 normalized Catalyst Data Store table schemas with Cloud Cache resilience',
      'Governance & Auditing: Correlation ID request tracing, retry queues, and immutable administrative audit logs'
    ]
  },
  '/faq': {
    title: 'Frequently Asked Questions',
    subtitle: 'Technical and operational answers about TechCare 360 security, billing, and capabilities.',
    bullets: [
      'Enforces 8 distinct role workspaces with Email Verification, Password Recovery, and strict tenant isolation',
      'Supports Indian Rupee (₹ / INR) service invoicing with mandatory Finance approval before customer visibility',
      'Responsive UI across desktop, laptop, tablet, and mobile viewports with zero horizontal overflow'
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
  { label: 'Customer Experience & Success', path: '/solutions/customer-experience', desc: 'Customer 360 health rules, CSAT & ₹ billing gates' }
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
        ? 'Real-time operational status across TechCare 360 platform services.'
        : 'Schedule an architecture walkthrough of TechCare 360 ITSM, CMDB, and service billing.',
    bullets: []
  };

  const proMonthlyTotal = seatEstimate * 1999;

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
                  Explore solution <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </button>
            ))}
          </div>
        )}

        {currentPath === '/pricing' && (
          <div className="space-y-5">
            <div className="inline-flex flex-wrap items-center gap-3 text-xs bg-white border border-slate-200 px-4 py-2.5 rounded-xl">
              <span>Agent Seat Estimator: <strong>{seatEstimate} agents</strong></span>
              <input type="range" min={5} max={200} step={5} value={seatEstimate} onChange={(e) => setSeatEstimate(Number(e.target.value))} />
              <span className="text-blue-600 font-bold">
                Estimated Professional Total: ₹{proMonthlyTotal.toLocaleString('en-IN')} / mo
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                { name: 'Starter', price: '₹0 (Free)', desc: 'Up to 5 agents · Core ticketing, Customer Portal, Knowledge Base & Basic SLA' },
                { name: 'Professional', price: `₹1,999 / agent / mo (₹${proMonthlyTotal.toLocaleString('en-IN')}/mo est.)`, desc: `Priced for ${seatEstimate} agents · Auto-Assignment, Incidents/RCA/KEDB, CMDB & Service Catalogue`, featured: true },
                { name: 'Enterprise', price: 'Custom Quote', desc: 'Multi-tenant isolation · CAB Change Windows, BCDR Drills, Security Ops, ₹ Billing & Audit Export' }
              ].map((tier) => (
                <div
                  key={tier.name}
                  className={`rounded-2xl p-6 border space-y-3 ${
                    tier.featured ? 'border-blue-600 bg-blue-50/40 shadow-md' : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-extrabold text-slate-900">{tier.name}</h2>
                    {tier.featured && <span className="px-2 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-bold">Popular</span>}
                  </div>
                  <p className="text-xl font-black text-blue-600">{tier.price}</p>
                  <p className="text-xs text-slate-600 leading-relaxed">{tier.desc}</p>
                </div>
              ))}
            </div>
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

        {(currentPath === '/request-demo' || currentPath === '/contact') && (
          <form onSubmit={handleDemoSubmit} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 text-sm">
            <h2 className="text-lg font-bold text-slate-900">Submit Your Inquiry</h2>
            {submittedRef && (
              <div className="p-3 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-semibold">
                Request received and logged (Reference: {submittedRef}).
              </div>
            )}
            {submitErr && (
              <div className="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs font-semibold">
                {submitErr}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Full Name *" className="px-3 py-2 rounded-xl border border-slate-300 bg-white" />
              <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Work Email *" className="px-3 py-2 rounded-xl border border-slate-300 bg-white" />
            </div>
            <input value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Organization / Company" className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white" />
            <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Tell us about your team and support requirements..." className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white" />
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
            Get Started <ArrowRight className="w-4 h-4" />
          </button>
          <button
            onClick={() => onNavigatePath('/login')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-300 font-semibold text-sm text-slate-800"
          >
            <ShieldCheck className="w-4 h-4 text-blue-600" /> Sign In
          </button>
        </div>
      </section>
    </PublicLayout>
  );
};
