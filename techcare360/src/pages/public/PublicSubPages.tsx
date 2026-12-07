import React, { useEffect, useState } from 'react';
import { CheckCircle2, ArrowRight, ShieldCheck, Server } from 'lucide-react';
import { PublicLayout } from '../../components/public/PublicLayout';
import { apiRequest } from '../../services/apiClient';

interface Props {
  currentPath: string;
  onNavigatePath: (path: string) => void;
}

const PAGE_COPY: Record<string, { title: string; subtitle: string; bullets: string[] }> = {
  '/platform': {
    title: 'TechCare 360 Platform Overview',
    subtitle: 'Five unified service pillars powered by Zoho Catalyst, Zoho Desk, and Zoho CRM.',
    bullets: ['IT Service Management (Tickets, SLA, Service Catalogue)', 'IT Operations Management (CMDB, Infrastructure Monitoring, Alert Correlation)', 'Product Support Engineering (Major Incident War Room, 5-Whys RCA, KEDB, DevOps Releases)', 'Customer Experience Management (Customer 360, CSAT, Health Scores)', 'AI-Powered Support Automation (Advisory Copilot & Deflection)']
  },
  '/features': {
    title: '32 Enterprise ITSM & ITOM Modules',
    subtitle: 'Built to go far beyond basic CRUD ticketing.',
    bullets: ['Modules 1–16: Ticketing, Auto-Assignment, Incidents, SLAs, Workforce, Escalations, KB, Omnichannel, Assist, CSAT, AI, Analytics, Alerts, Integrations, Admin', 'Modules 17–22: CMDB & Asset Dependencies, Change/CAB, Service Catalogue, Major Incident War Room, Infra Monitoring, Alert Correlation', 'Modules 23–32: Customer Success, Multi-Tenant SaaS, Subscriptions, Security Ops, BCDR (RPO/RTO), DevOps Releases, Vendors, Automation, Compliance, AI Copilot']
  },
  '/solutions': {
    title: 'Enterprise Support & IT Solutions',
    subtitle: 'Purpose-built workflows across IT Service Management, IT Operations, Product Engineering, and Customer Experience.',
    bullets: ['ITSM (/solutions/itsm): Service Catalogue, SLA calendars, CAB approvals & change rollbacks', 'IT Operations (/solutions/it-operations): CMDB dependencies, host telemetry & alert correlation', 'Product Support (/solutions/product-support): Zoho Projects defect links, RCA & KEDB playbooks', 'Customer Experience (/solutions/customer-experience): Customer 360, CSAT follow-ups & Zoho Books invoicing']
  },
  '/solutions/itsm': {
    title: 'IT Service Management (ITSM)',
    subtitle: 'Standardize ticket intake, service catalogue fulfilment, SLAs, and change approvals.',
    bullets: ['Predefined IT Service Catalogue (Account, Access, Laptop, Software, VPN, Mailbox, MFA, Server)', 'Business-hours SLA timers with automatic 70%/85%/100% escalations', 'Change Approval Board (CAB) & rollback enforcement']
  },
  '/solutions/it-operations': {
    title: 'IT Operations & Event Correlation',
    subtitle: 'Suppress alert storms and connect failing infrastructure directly to impacted services.',
    bullets: ['Server CPU, RAM, Disk, Latency, Packet Loss & SSL expiry telemetry', 'Group raw alerts into correlated root-cause candidates', '1-click conversion from correlated alert groups to Incidents']
  },
  '/solutions/product-support': {
    title: 'Product Support Engineering',
    subtitle: 'Close the loop between customer complaints, reproduction environments, and software releases.',
    bullets: ['Track application releases and correlate version-specific issues', 'Log defects with standardized reproduction templates & Zoho Projects links', 'Verify fixes before closing customer tickets']
  },
  '/solutions/customer-experience': {
    title: 'Customer Experience & Success',
    subtitle: 'Keep VIP accounts healthy with isolated portals, proactive health scores, and CSAT follow-ups.',
    bullets: ['Strict multi-tenant organization isolation', 'Automated follow-up tasks when CSAT <= 2 stars', 'Customer 360 view combining history, contracts & environments']
  },
  '/ai': {
    title: 'AI Support Copilot & Intelligent Automation',
    subtitle: 'Advisory troubleshooting assistance that keeps humans in control of high-impact decisions.',
    bullets: ['Natural-language ticket & error lookup (e.g. HTTP 500, 401 SAML)', 'Instant KB self-service deflection while customers type tickets', 'Clearly distinguishes verified findings from advisory suggestions']
  },
  '/integrations': {
    title: 'Zoho Ecosystem Integrations',
    subtitle: 'Purpose-built orchestration without duplicating authoritative systems of record.',
    bullets: ['Zoho Desk owns official tickets; Zoho CRM owns customer accounts & contacts', 'Zoho Catalyst orchestrates SLA, CMDB, RBAC, retries, and webhooks', 'Zoho Assist, SalesIQ, Analytics, Projects, Mail, Cliq, WorkDrive, Flow & Forms']
  },
  '/pricing': {
    title: 'Flexible Pricing Plans',
    subtitle: 'Starter (Free), Professional (Paid), and Enterprise (Custom) tiers.',
    bullets: ['Starter: Core ticketing, Customer portal, Basic SLA & reporting', 'Professional: Automation, Incident/Problem RCA, CMDB, Service Catalogue & Integrations', 'Enterprise: Multi-tenant isolation, Security & Compliance ops, Custom workflows & CAB']
  },
  '/about': {
    title: 'About TechCare 360',
    subtitle: 'Architected as an industrial-grade ITSM & Product Support platform on Zoho Catalyst.',
    bullets: ['Designed for IT Managers, Support Engineers, Help Desks & Enterprise Customers', 'Modular API-first Node.js + React + TypeScript + Tailwind architecture', 'Built for transparency, operational reliability, and real-world support workflows']
  },
  '/contact': {
    title: 'Contact Sales & Technical Team',
    subtitle: 'Have questions about deployment, Zoho integrations, or enterprise onboarding?',
    bullets: ['Submit an inquiry via the form below or request a guided walkthrough', 'Enterprise onboarding & Catalyst region (.in / .com / .eu / .au) guidance']
  },
  '/docs': {
    title: 'Documentation & Release Notes',
    subtitle: 'Architecture specs, Catalyst Data Store schema, REST API reference & Release v2.5 updates.',
    bullets: ['Release v2.5: Added 18-module Enterprise ITSM/ITOM suite & multi-page public site', 'REST API v1 contracts with Idempotency-Key & OAuth 2.0 multi-DC routing', 'Catalyst Console Data Store CSV import & deployment guide']
  },
  '/faq': {
    title: 'Frequently Asked Questions',
    subtitle: 'Answers to common questions about TechCare 360 architecture, security, and integrations.',
    bullets: ['Supports 8 isolated user roles with Google OAuth, Email Verification & Account Recovery', 'Uses Catalyst Data Store + ZCQL and Zoho Desk/CRM/Books adapters', 'Mobile-responsive across desktop, tablet, and smartphone browsers']
  },
  '/security': {
    title: 'Security & Data Governance',
    subtitle: 'Defense-in-depth controls built across authentication, APIs, and tenant isolation.',
    bullets: ['Salted scrypt password hashing & HMAC-SHA256 signed session tokens', 'Organization-level query isolation preventing cross-tenant access', 'Immutable audit logs, security event monitoring & compliance evidence tracking']
  }
};

export const PublicSubPages: React.FC<Props> = ({ currentPath, onNavigatePath }) => {
  const [services, setServices] = useState<Array<{ id: string; serviceName: string; status: string }>>([]);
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
        body: JSON.stringify({ fullName, email, company, notes, requestType: currentPath === '/contact' ? 'CONTACT' : 'DEMO' })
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
    title: currentPath === '/status' ? 'Live Service Availability & Status' : 'Request a TechCare 360 Demo',
    subtitle:
      currentPath === '/status'
        ? 'Real-time operational status across TechCare 360 core services.'
        : 'Schedule a technical walkthrough of TechCare 360 ITSM, CMDB, and Zoho integrations.',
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

        {currentPath === '/pricing' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              { name: 'Starter', price: 'Free', desc: 'Up to 5 agents · Core ticketing, Customer Portal, Knowledge Base & Basic SLA' },
              { name: 'Professional', price: '$29 / agent', desc: 'Unlimited queues · Auto-Assignment, Incidents/RCA/KEDB, CMDB, Service Catalogue & Zoho Sync', featured: true },
              { name: 'Enterprise', price: 'Custom', desc: 'Multi-tenant isolation · CAB Change Windows, AI Copilot, BCDR Drills, Security Ops & Audit Export' }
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
                <p className="text-2xl font-black text-blue-600">{tier.price}</p>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{tier.desc}</p>
              </div>
            ))}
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
