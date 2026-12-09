import React, { useState } from 'react';
import { Search, X, Menu, ArrowRight, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '../common/BrandLogo';

interface Props {
  currentPath: string;
  onNavigatePath: (path: string) => void;
  children: React.ReactNode;
}

const PUBLIC_NAV_LINKS = [
  { label: 'Overview', path: '/' },
  { label: 'Platform Tour', path: '/platform' },
  { label: 'Integrations', path: '/integrations' },
  { label: 'INR Pricing', path: '/pricing' },
  { label: 'Security', path: '/security' },
  { label: 'Docs & Status', path: '/docs' },
  { label: 'Contact', path: '/contact' }
];

const PUBLIC_SEARCH_INDEX = [
  { title: 'TechCare 360 Enterprise Overview', path: '/', category: 'Overview' },
  { title: 'Interactive Platform & Support Lifecycle Tour', path: '/platform', category: 'Platform' },
  { title: 'System Integrations & External Connectors', path: '/integrations', category: 'Integrations' },
  { title: 'INR Subscription Plans & GST Billing', path: '/pricing', category: 'Pricing (INR)' },
  { title: 'Security, 8-Role RBAC & Tenant Data Isolation', path: '/security', category: 'Security' },
  { title: 'API Reference, Database Schema, FAQs & Live Status', path: '/docs', category: 'Docs & Status' },
  { title: 'Contact Sales & Technical Enquiries', path: '/contact', category: 'Contact' },
  { title: 'Sign In to Workspace', path: '/login', category: 'Account' },
  { title: 'Create Organization Account', path: '/register', category: 'Account' }
];

export const PublicLayout: React.FC<Props> = ({ currentPath, onNavigatePath, children }) => {
  const [mobileMenu, setMobileMenu] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const searchHits = PUBLIC_SEARCH_INDEX.filter(
    (item) =>
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Sticky Enterprise Navigation */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2.5 sm:py-3 flex items-center justify-between gap-2">
          <button onClick={() => onNavigatePath('/')} className="hover:opacity-95 transition shrink-0 min-w-0">
            <BrandLogo size="sm" subtitle="ITSM & Support" />
          </button>

          <nav className="hidden lg:flex items-center gap-1" aria-label="Primary Navigation">
            {PUBLIC_NAV_LINKS.map((item) => (
              <button
                key={item.path}
                onClick={() => onNavigatePath(item.path)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition whitespace-nowrap ${
                  currentPath === item.path
                    ? 'text-blue-700 bg-blue-50 border border-blue-100'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              onClick={() => setSearchOpen(true)}
              className="p-1.5 sm:p-2 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700"
              aria-label="Search site"
            >
              <Search className="w-4 h-4" />
            </button>
            <button
              onClick={() => onNavigatePath('/login')}
              className="hidden sm:inline-flex px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 hover:bg-slate-100 text-slate-800"
            >
              Sign In
            </button>
            <button
              onClick={() => onNavigatePath('/register')}
              className="px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 shadow-sm whitespace-nowrap"
            >
              Get Started
            </button>
            <button
              onClick={() => setMobileMenu(!mobileMenu)}
              className="lg:hidden p-1.5 sm:p-2 rounded-lg border border-slate-200 text-slate-700"
              aria-label="Toggle navigation menu"
            >
              {mobileMenu ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenu && (
          <div className="lg:hidden border-t border-slate-200 bg-white p-4 space-y-2 text-xs">
            <div className="grid grid-cols-2 gap-2">
              {PUBLIC_NAV_LINKS.map((item) => (
                <button
                  key={item.path}
                  onClick={() => {
                    onNavigatePath(item.path);
                    setMobileMenu(false);
                  }}
                  className={`text-left px-3 py-2 rounded-lg font-medium ${
                    currentPath === item.path ? 'bg-blue-50 text-blue-700' : 'bg-slate-50 text-slate-700'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="flex gap-2 pt-2">
              <button
                onClick={() => {
                  onNavigatePath('/login');
                  setMobileMenu(false);
                }}
                className="flex-1 py-2 rounded-lg border border-slate-300 font-semibold text-slate-800"
              >
                Sign In
              </button>
              <button
                onClick={() => {
                  onNavigatePath('/register');
                  setMobileMenu(false);
                }}
                className="flex-1 py-2 rounded-lg bg-blue-600 text-white font-semibold"
              >
                Get Started
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      {/* Enterprise Footer */}
      <footer className="bg-slate-950 text-slate-300 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 text-xs">
          <div className="lg:col-span-2 space-y-3">
            <BrandLogo size="sm" subtitle="TechCare 360" invertText />
            <p className="text-slate-400 max-w-md leading-relaxed">
              Independent SaaS platform by TechCare 360 for multi-tenant Customer Support, IT Service Management, Technical Diagnostics, and INR Subscription Operations — powered by Catalyst cloud runtime and optional third-party Zoho connectors.
            </p>
            <div className="inline-flex items-center gap-1.5 text-cyan-400 font-semibold">
              <ShieldCheck className="w-4 h-4" /> TechCare 360 · 8-Role RBAC · Tenant Isolation · Integer-Paise INR &amp; GST
            </div>
          </div>

          <div className="space-y-2">
            <p className="font-bold text-white uppercase tracking-wider text-[11px]">Platform</p>
            {[
              ['Overview', '/'],
              ['Platform Tour', '/platform'],
              ['Integrations', '/integrations'],
              ['INR Pricing Plans', '/pricing']
            ].map(([label, path]) => (
              <button key={path} onClick={() => onNavigatePath(path)} className="block text-slate-400 hover:text-white">
                {label}
              </button>
            ))}
          </div>

          <div className="space-y-2">
            <p className="font-bold text-white uppercase tracking-wider text-[11px]">Governance &amp; Support</p>
            {[
              ['Security & RBAC', '/security'],
              ['Docs, APIs & Status', '/docs'],
              ['Contact Us', '/contact'],
              ['Sign In', '/login']
            ].map(([label, path]) => (
              <button key={path} onClick={() => onNavigatePath(path)} className="block text-slate-400 hover:text-white">
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="border-t border-slate-800/80 py-4 px-4 sm:px-6 text-[11px] text-slate-500 max-w-7xl mx-auto flex flex-wrap justify-between gap-2">
          <span>TechCare 360 Enterprise — Unified Customer Support, ITSM &amp; Subscription Platform</span>
          <span>Currency Standard: Indian Rupee (INR / ₹)</span>
        </div>
      </footer>

      {/* Site Navigation Search Modal */}
      {searchOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/60 p-4 pt-20">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg p-4 shadow-2xl space-y-3">
            <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
              <Search className="w-4 h-4 text-slate-400" />
              <input
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search pages, INR pricing, Zoho integrations, security, docs..."
                className="flex-1 bg-transparent text-sm outline-none text-slate-900"
              />
              <button onClick={() => setSearchOpen(false)} className="p-1 text-slate-500 hover:text-slate-900" aria-label="Close search">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-72 overflow-y-auto space-y-1 text-xs">
              {searchHits.map((hit) => (
                <button
                  key={hit.path}
                  onClick={() => {
                    onNavigatePath(hit.path);
                    setSearchOpen(false);
                  }}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-slate-100 text-left"
                >
                  <span className="font-medium text-slate-800">{hit.title}</span>
                  <span className="text-[11px] text-blue-600 flex items-center gap-1 shrink-0">
                    {hit.category} <ArrowRight className="w-3 h-3" />
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
