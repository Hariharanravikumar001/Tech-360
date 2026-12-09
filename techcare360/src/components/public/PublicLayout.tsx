import React, { useState } from 'react';
import { ChevronDown, Search, X, Menu, ArrowRight, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '../common/BrandLogo';

interface Props {
  currentPath: string;
  onNavigatePath: (path: string) => void;
  children: React.ReactNode;
}

const PUBLIC_SEARCH_INDEX = [
  { title: 'Project Overview & Role Architecture', path: '/', category: 'Overview' },
  { title: 'System Architecture & Design', path: '/platform', category: 'Architecture' },
  { title: 'Core Engineering Modules', path: '/solutions', category: 'Modules' },
  { title: 'IT Service Management (ITSM)', path: '/solutions/itsm', category: 'Modules' },
  { title: 'Operations & Alert Correlation', path: '/solutions/it-operations', category: 'Modules' },
  { title: 'Engineering Diagnostics & RCA', path: '/solutions/product-support', category: 'Modules' },
  { title: 'Customer Health & INR Billing', path: '/solutions/customer-experience', category: 'Modules' },
  { title: 'API, Database & Formula Docs', path: '/docs', category: 'Documentation' },
  { title: 'Security, Auth & RBAC Matrix', path: '/security', category: 'Security' },
  { title: 'Live Service Availability & Status', path: '/status', category: 'Operations' },
  { title: 'Frequently Asked Questions (FAQ)', path: '/faq', category: 'Documentation' },
  { title: 'About TechCare 360 Project', path: '/about', category: 'Project' }
];

export const PublicLayout: React.FC<Props> = ({ currentPath, onNavigatePath, children }) => {
  const [mobileMenu, setMobileMenu] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const navMenus = [
    { label: 'Overview', path: '/' },
    { label: 'Architecture', path: '/platform' },
    {
      label: 'Modules',
      items: [
        { label: 'All Engineering Modules', path: '/solutions' },
        { label: 'IT Service Management & SLAs', path: '/solutions/itsm' },
        { label: 'Monitoring & Alert Correlation', path: '/solutions/it-operations' },
        { label: 'Diagnostics, RCA & KEDB', path: '/solutions/product-support' },
        { label: 'Customer Portal & INR Billing', path: '/solutions/customer-experience' }
      ]
    },
    {
      label: 'Documentation',
      items: [
        { label: 'API, Schema & Formulas', path: '/docs' },
        { label: 'Security & RBAC Controls', path: '/security' },
        { label: 'System Status', path: '/status' },
        { label: 'FAQs', path: '/faq' },
        { label: 'About Project', path: '/about' }
      ]
    }
  ];

  const searchHits = PUBLIC_SEARCH_INDEX.filter(
    (item) =>
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Header & Navigation */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <button onClick={() => onNavigatePath('/')} className="hover:opacity-95 transition">
            <BrandLogo size="md" subtitle="ITSM & Support Platform" />
          </button>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1">
            {navMenus.map((menu) =>
              menu.path ? (
                <button
                  key={menu.label}
                  onClick={() => onNavigatePath(menu.path!)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
                    currentPath === menu.path
                      ? 'text-blue-600 bg-blue-50'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {menu.label}
                </button>
              ) : (
                <div key={menu.label} className="relative group">
                  <button className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg text-slate-700 hover:bg-slate-100">
                    {menu.label} <ChevronDown className="w-3.5 h-3.5" />
                  </button>
                  <div className="invisible opacity-0 group-hover:visible group-hover:opacity-100 transition-all absolute left-0 top-full pt-1.5 w-60 z-50">
                    <div className="bg-white border border-slate-200 rounded-xl shadow-xl p-1.5 space-y-0.5">
                      {menu.items?.map((sub) => (
                        <button
                          key={sub.path}
                          onClick={() => onNavigatePath(sub.path)}
                          className="w-full text-left px-3 py-2 text-xs font-medium rounded-lg hover:bg-blue-50 text-slate-700"
                        >
                          {sub.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )
            )}
          </nav>

          {/* Header Actions */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSearchOpen(true)}
              className="p-2 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700"
              aria-label="Search site"
            >
              <Search className="w-4 h-4" />
            </button>
            <button
              onClick={() => onNavigatePath('/login')}
              className="hidden sm:inline-flex px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 hover:bg-slate-100 text-slate-700"
            >
              Sign In
            </button>
            <button
              onClick={() => onNavigatePath('/register')}
              className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 shadow-sm"
            >
              Register
            </button>
            <button
              onClick={() => setMobileMenu(!mobileMenu)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-700"
              aria-label="Menu"
            >
              <Menu className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileMenu && (
          <div className="lg:hidden border-t border-slate-200 bg-white p-4 space-y-2 text-xs">
            <div className="grid grid-cols-2 gap-2">
              {PUBLIC_SEARCH_INDEX.map((item) => (
                <button
                  key={item.path}
                  onClick={() => {
                    onNavigatePath(item.path);
                    setMobileMenu(false);
                  }}
                  className="text-left px-3 py-2 rounded-lg bg-slate-50 font-medium text-slate-700"
                >
                  {item.title.split('—')[0]}
                </button>
              ))}
            </div>
            <div className="flex gap-2 pt-2">
              <button onClick={() => onNavigatePath('/login')} className="flex-1 py-2 rounded-lg border border-slate-300 font-semibold">
                Sign In
              </button>
              <button onClick={() => onNavigatePath('/register')} className="flex-1 py-2 rounded-lg bg-blue-600 text-white font-semibold">
                Register
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Clean Project Footer */}
      <footer className="bg-slate-950 text-slate-300 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 text-xs">
          <div className="lg:col-span-2 space-y-3">
            <BrandLogo size="sm" subtitle="TechCare 360" invertText />
            <p className="text-slate-400 max-w-md leading-relaxed">
              Full-stack Customer Support &amp; IT Service Management application engineered with React, TypeScript, and Zoho Catalyst Serverless Functions.
            </p>
            <div className="inline-flex items-center gap-1.5 text-cyan-400 font-semibold">
              <ShieldCheck className="w-4 h-4" /> 8-Role RBAC · Multi-Tenant Isolation · Auditable Workflows
            </div>
          </div>

          <div className="space-y-2">
            <p className="font-bold text-white uppercase tracking-wider text-[11px]">System Design</p>
            {[
              ['System Architecture', '/platform'],
              ['Engineering Modules', '/solutions'],
              ['API & DB Schema', '/docs'],
              ['Security & RBAC', '/security']
            ].map(([label, path]) => (
              <button key={path} onClick={() => onNavigatePath(path)} className="block text-slate-400 hover:text-white">
                {label}
              </button>
            ))}
          </div>

          <div className="space-y-2">
            <p className="font-bold text-white uppercase tracking-wider text-[11px]">Portal Access</p>
            {[
              ['Sign In', '/login'],
              ['Create Account', '/register'],
              ['System Status', '/status'],
              ['FAQs & About', '/faq']
            ].map(([label, path]) => (
              <button key={path} onClick={() => onNavigatePath(path)} className="block text-slate-400 hover:text-white">
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="border-t border-slate-800/80 py-4 px-4 sm:px-6 text-[11px] text-slate-500 max-w-7xl mx-auto flex flex-wrap justify-between gap-2">
          <span>TechCare 360 — IT Service Management &amp; Technical Support Engineering Project</span>
          <div className="flex gap-4">
            <button onClick={() => onNavigatePath('/security')} className="hover:text-slate-300">Security Controls</button>
            <button onClick={() => onNavigatePath('/docs')} className="hover:text-slate-300">Documentation</button>
          </div>
        </div>
      </footer>

      {/* Search Modal */}
      {searchOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/60 p-4 pt-20">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg p-4 shadow-2xl space-y-3">
            <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
              <Search className="w-4 h-4 text-slate-400" />
              <input
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search architecture, modules, API docs, security, status..."
                className="flex-1 bg-transparent text-sm outline-none"
              />
              <button onClick={() => setSearchOpen(false)} className="p-1"><X className="w-4 h-4" /></button>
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
                  <span className="font-medium">{hit.title}</span>
                  <span className="text-[11px] text-blue-600 flex items-center gap-1">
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
