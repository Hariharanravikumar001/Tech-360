import React, { useState } from 'react';
import { ChevronDown, Search, X, Menu, ArrowRight, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '../common/BrandLogo';

interface Props {
  currentPath: string;
  onNavigatePath: (path: string) => void;
  children: React.ReactNode;
}

const PUBLIC_SEARCH_INDEX = [
  { title: 'Platform Overview — TechCare 360 Unified ITSM', path: '/platform', category: 'Platform' },
  { title: 'Enterprise Solutions Overview', path: '/solutions', category: 'Solutions' },
  { title: 'IT Service Management (ITSM)', path: '/solutions/itsm', category: 'Solutions' },
  { title: 'IT Operations & Alert Correlation', path: '/solutions/it-operations', category: 'Solutions' },
  { title: 'Product Support Engineering', path: '/solutions/product-support', category: 'Solutions' },
  { title: 'Customer Experience & Billing', path: '/solutions/customer-experience', category: 'Solutions' },
  { title: 'Pricing Plans (Indian Rupee ₹)', path: '/pricing', category: 'Pricing' },
  { title: 'Architecture & REST API Documentation', path: '/docs', category: 'Resources' },
  { title: 'Enterprise Security & Data Governance', path: '/security', category: 'Trust' },
  { title: 'Live Service Availability & Status', path: '/status', category: 'Trust' },
  { title: 'Frequently Asked Questions (FAQ)', path: '/faq', category: 'Resources' },
  { title: 'About TechCare 360', path: '/about', category: 'Company' },
  { title: 'Book a Consultation / Contact Sales', path: '/request-demo', category: 'Company' }
];

export const PublicLayout: React.FC<Props> = ({ currentPath, onNavigatePath, children }) => {
  const [mobileMenu, setMobileMenu] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [cookieSaved, setCookieSaved] = useState(() => Boolean(localStorage.getItem('tc360_cookie_consent')));

  const navMenus = [
    { label: 'Platform', path: '/platform' },
    {
      label: 'Solutions',
      items: [
        { label: 'Solutions Overview', path: '/solutions' },
        { label: 'IT Service Management', path: '/solutions/itsm' },
        { label: 'IT Operations & Monitoring', path: '/solutions/it-operations' },
        { label: 'Product Support Engineering', path: '/solutions/product-support' },
        { label: 'Customer Experience & Billing', path: '/solutions/customer-experience' }
      ]
    },
    { label: 'Pricing', path: '/pricing' },
    {
      label: 'Resources',
      items: [
        { label: 'Documentation', path: '/docs' },
        { label: 'Security & Governance', path: '/security' },
        { label: 'System Status', path: '/status' },
        { label: 'FAQs', path: '/faq' },
        { label: 'About Us', path: '/about' },
        { label: 'Contact Sales', path: '/contact' }
      ]
    }
  ];

  const searchHits = PUBLIC_SEARCH_INDEX.filter(
    (item) =>
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const acceptCookies = () => {
    localStorage.setItem('tc360_cookie_consent', 'essential');
    setCookieSaved(true);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Sticky Header & Navigation */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <button onClick={() => onNavigatePath('/')} className="hover:opacity-95 transition">
            <BrandLogo size="md" subtitle="Enterprise ITSM" />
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
              onClick={() => onNavigatePath('/request-demo')}
              className="hidden md:inline-flex px-3.5 py-2 text-xs font-semibold rounded-lg border border-blue-200 text-blue-700 hover:bg-blue-50"
            >
              Book Consultation
            </button>
            <button
              onClick={() => onNavigatePath('/register')}
              className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 shadow-sm"
            >
              Get Started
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

      {/* Enterprise Footer */}
      <footer className="bg-slate-950 text-slate-300 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-8 text-xs">
          <div className="lg:col-span-2 space-y-3">
            <BrandLogo size="sm" subtitle="TechCare 360" invertText />
            <p className="text-slate-400 max-w-sm leading-relaxed">
              Unified Enterprise IT Service Management, Technical Support Operations, SLA Governance, and Billing Platform.
            </p>
            <div className="inline-flex items-center gap-1.5 text-cyan-400 font-semibold">
              <ShieldCheck className="w-4 h-4" /> Role-Based Isolation · Auditable Workflows
            </div>
          </div>

          <div className="space-y-2">
            <p className="font-bold text-white uppercase tracking-wider text-[11px]">TechCare 360</p>
            {[
              ['Platform Overview', '/platform'],
              ['Enterprise Solutions', '/solutions'],
              ['Pricing & Plans (₹)', '/pricing'],
              ['System Status', '/status']
            ].map(([label, path]) => (
              <button key={path} onClick={() => onNavigatePath(path)} className="block text-slate-400 hover:text-white">
                {label}
              </button>
            ))}
          </div>

          <div className="space-y-2">
            <p className="font-bold text-white uppercase tracking-wider text-[11px]">Company</p>
            {[
              ['About Us', '/about'],
              ['Contact Sales', '/contact'],
              ['Book Consultation', '/request-demo'],
              ['Security & Trust', '/security']
            ].map(([label, path]) => (
              <button key={path} onClick={() => onNavigatePath(path)} className="block text-slate-400 hover:text-white">
                {label}
              </button>
            ))}
          </div>

          <div className="space-y-2">
            <p className="font-bold text-white uppercase tracking-wider text-[11px]">Resources</p>
            {[
              ['Documentation', '/docs'],
              ['FAQs', '/faq'],
              ['Sign In', '/login'],
              ['Create Account', '/register']
            ].map(([label, path]) => (
              <button key={path} onClick={() => onNavigatePath(path)} className="block text-slate-400 hover:text-white">
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="border-t border-slate-800/80 py-4 px-4 sm:px-6 text-[11px] text-slate-500 max-w-7xl mx-auto flex flex-wrap justify-between gap-2">
          <span>© 2026 TechCare 360. Enterprise IT Service &amp; Support Operations Platform.</span>
          <div className="flex gap-4">
            <button onClick={() => onNavigatePath('/security')} className="hover:text-slate-300">Privacy &amp; Data Protection</button>
            <button onClick={() => onNavigatePath('/docs')} className="hover:text-slate-300">Documentation</button>
          </div>
        </div>
      </footer>

      {/* Global Public Search Modal */}
      {searchOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/60 p-4 pt-20">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg p-4 shadow-2xl space-y-3">
            <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
              <Search className="w-4 h-4 text-slate-400" />
              <input
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search platform, solutions, pricing, docs, FAQs..."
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

      {/* Cookie Consent Bar */}
      {!cookieSaved && (
        <div className="fixed bottom-4 right-4 z-40 max-w-sm bg-white border border-slate-200 rounded-xl p-4 shadow-2xl text-xs space-y-2">
          <p className="font-bold">Privacy &amp; Cookie Notice</p>
          <p className="text-slate-500">
            TechCare 360 uses essential session storage for secure authentication.
          </p>
          <button onClick={acceptCookies} className="px-3 py-1.5 rounded-lg bg-blue-600 text-white font-semibold">
            Accept Essential
          </button>
        </div>
      )}
    </div>
  );
};
