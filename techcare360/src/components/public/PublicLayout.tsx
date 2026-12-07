import React, { useState } from 'react';
import {
  ChevronDown, Sun, Moon, Search, X, Menu, ArrowRight, ShieldCheck
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { BrandLogo } from '../common/BrandLogo';

interface Props {
  currentPath: string;
  onNavigatePath: (path: string) => void;
  children: React.ReactNode;
}

const PUBLIC_SEARCH_INDEX = [
  { title: 'Platform Overview — 5 Product Pillars', path: '/platform', category: 'Platform' },
  { title: '32 ITSM & ITOM Features & CMDB', path: '/features', category: 'Features' },
  { title: 'IT Service Management (ITSM)', path: '/solutions/itsm', category: 'Solutions' },
  { title: 'IT Operations & Alert Correlation', path: '/solutions/it-operations', category: 'Solutions' },
  { title: 'Product Support & DevOps Releases', path: '/solutions/product-support', category: 'Solutions' },
  { title: 'Customer Experience & CSAT', path: '/solutions/customer-experience', category: 'Solutions' },
  { title: 'AI Support Copilot & Deflection', path: '/ai', category: 'AI' },
  { title: 'Zoho Ecosystem Integrations', path: '/integrations', category: 'Integrations' },
  { title: 'Starter, Professional & Enterprise Pricing', path: '/pricing', category: 'Pricing' },
  { title: 'Implementation & API Documentation', path: '/docs', category: 'Resources' },
  { title: 'Frequently Asked Questions (FAQ)', path: '/faq', category: 'Resources' },
  { title: 'Role Demo Videos & Screen Recorder (EN / Tamil)', path: '/demo-studio', category: 'Resources' },
  { title: 'Live Service Availability & Status', path: '/status', category: 'Trust' },
  { title: 'Enterprise Security & Governance', path: '/security', category: 'Trust' }
];

export const PublicLayout: React.FC<Props> = ({ currentPath, onNavigatePath, children }) => {
  const { theme, toggleTheme } = useTheme();
  const [showAnnouncement, setShowAnnouncement] = useState(true);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [cookieSaved, setCookieSaved] = useState(() => Boolean(localStorage.getItem('tc360_cookie_consent')));

  const navMenus = [
    {
      label: 'Product',
      items: [
        { label: 'Platform Overview', path: '/platform' },
        { label: 'Core Features (32 Modules)', path: '/features' },
        { label: 'AI Support Copilot', path: '/ai' }
      ]
    },
    {
      label: 'Solutions',
      items: [
        { label: 'IT Service Management', path: '/solutions/itsm' },
        { label: 'IT Operations & Monitoring', path: '/solutions/it-operations' },
        { label: 'Product Support Engineering', path: '/solutions/product-support' },
        { label: 'Customer Experience', path: '/solutions/customer-experience' }
      ]
    },
    {
      label: 'Integrations',
      items: [
        { label: 'Zoho Ecosystem Overview', path: '/integrations' },
        { label: 'System Status Page', path: '/status' }
      ]
    },
    {
      label: 'Resources',
      items: [
        { label: 'Documentation', path: '/docs' },
        { label: 'Demo Videos & Screen Recorder', path: '/demo-studio' },
        { label: 'FAQs', path: '/faq' },
        { label: 'Security Architecture', path: '/security' }
      ]
    },
    { label: 'Pricing', path: '/pricing' },
    { label: 'Company', items: [{ label: 'About TechCare 360', path: '/about' }, { label: 'Contact Sales', path: '/contact' }] }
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
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Section 1: Announcement Bar */}
      {showAnnouncement && (
        <div className="bg-slate-900 text-slate-100 text-xs py-2 pl-4 pr-10 flex items-center justify-center gap-3 relative">
          <span className="inline-flex flex-wrap items-center justify-center gap-2 text-center">
            <span className="px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 font-bold text-[10px] uppercase">
              Release v2.5
            </span>
            Introducing TechCare 360 — One platform for smarter IT support and service operations.
            <button onClick={() => onNavigatePath('/docs')} className="underline text-cyan-300 font-semibold">
              Release notes →
            </button>
          </span>
          <button
            onClick={() => setShowAnnouncement(false)}
            aria-label="Dismiss announcement"
            className="absolute right-3 p-1 text-slate-400 hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Section 2: Sticky Header & Navigation */}
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <button onClick={() => onNavigatePath('/')} className="hover:opacity-95 transition">
            <BrandLogo size="md" subtitle="Enterprise ITSM" />
          </button>

          {/* Desktop Dropdown Navigation */}
          <nav className="hidden lg:flex items-center gap-1">
            {navMenus.map((menu) =>
              menu.path ? (
                <button
                  key={menu.label}
                  onClick={() => onNavigatePath(menu.path!)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
                    currentPath === menu.path
                      ? 'text-blue-600 bg-blue-50 dark:bg-blue-950/60'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {menu.label}
                </button>
              ) : (
                <div key={menu.label} className="relative group">
                  <button className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800">
                    {menu.label} <ChevronDown className="w-3.5 h-3.5" />
                  </button>
                  <div className="invisible opacity-0 group-hover:visible group-hover:opacity-100 transition-all absolute left-0 top-full pt-1.5 w-60 z-50">
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl p-1.5 space-y-0.5">
                      {menu.items?.map((sub) => (
                        <button
                          key={sub.path}
                          onClick={() => onNavigatePath(sub.path)}
                          className="w-full text-left px-3 py-2 text-xs font-medium rounded-lg hover:bg-blue-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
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
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Search site"
            >
              <Search className="w-4 h-4" />
            </button>
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              onClick={() => onNavigatePath('/login')}
              className="hidden sm:inline-flex px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Sign In
            </button>
            <button
              onClick={() => onNavigatePath('/request-demo')}
              className="hidden md:inline-flex px-3.5 py-2 text-xs font-semibold rounded-lg border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-950/40"
            >
              Request Demo
            </button>
            <button
              onClick={() => onNavigatePath('/register')}
              className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 shadow-sm"
            >
              Get Started
            </button>
            <button
              onClick={() => setMobileMenu(!mobileMenu)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-700"
              aria-label="Menu"
            >
              <Menu className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileMenu && (
          <div className="lg:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2 text-xs">
            <div className="grid grid-cols-2 gap-2">
              {PUBLIC_SEARCH_INDEX.map((item) => (
                <button
                  key={item.path}
                  onClick={() => {
                    onNavigatePath(item.path);
                    setMobileMenu(false);
                  }}
                  className="text-left px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 font-medium"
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

      {/* Section 18: Enterprise Footer */}
      <footer className="bg-slate-950 text-slate-300 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-8 text-xs">
          <div className="lg:col-span-2 space-y-3">
            <BrandLogo size="sm" subtitle="Zoho Catalyst ITSM" invertText />
            <p className="text-slate-400 max-w-sm leading-relaxed">
              Enterprise ITSM &amp; Intelligent Support Operations Platform built on Zoho Catalyst and the Zoho ecosystem.
            </p>
            <div className="inline-flex items-center gap-1.5 text-cyan-400 font-semibold">
              <ShieldCheck className="w-4 h-4" /> Role-Based Isolation · OAuth 2.0 Architecture
            </div>
          </div>

          <div className="space-y-2">
            <p className="font-bold text-white uppercase tracking-wider text-[11px]">Product</p>
            {[
              ['Platform Overview', '/platform'],
              ['32 Enterprise Modules', '/features'],
              ['Zoho Integrations', '/integrations'],
              ['Pricing Plans', '/pricing']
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
              ['Request Demo', '/request-demo'],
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
              ['Demo Studio (EN + தமிழ்)', '/demo-studio'],
              ['AI Capabilities', '/ai'],
              ['Service Status', '/status'],
              ['FAQs', '/faq']
            ].map(([label, path]) => (
              <button key={path} onClick={() => onNavigatePath(path)} className="block text-slate-400 hover:text-white">
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="border-t border-slate-800/80 py-4 px-4 sm:px-6 text-[11px] text-slate-500 max-w-7xl mx-auto flex flex-wrap justify-between gap-2">
          <span>© 2026 TechCare 360. Built for Enterprise IT Service &amp; Support Operations.</span>
          <div className="flex gap-4">
            <button onClick={() => onNavigatePath('/security')} className="hover:text-slate-300">Privacy &amp; Data Protection</button>
            <button onClick={() => onNavigatePath('/docs')} className="hover:text-slate-300">Terms &amp; API Docs</button>
          </div>
        </div>
      </footer>

      {/* Global Public Search Modal */}
      {searchOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/60 p-4 pt-20">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-lg p-4 shadow-2xl space-y-3">
            <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
              <Search className="w-4 h-4 text-slate-400" />
              <input
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search features, solutions, docs, pricing, FAQs..."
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
                  className="w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-left"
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
        <div className="fixed bottom-4 right-4 z-40 max-w-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-4 shadow-2xl text-xs space-y-2">
          <p className="font-bold">Privacy &amp; Cookie Notice</p>
          <p className="text-slate-500 dark:text-slate-400">
            TechCare 360 uses essential session storage for authentication and theme preferences.
          </p>
          <button onClick={acceptCookies} className="px-3 py-1.5 rounded-lg bg-blue-600 text-white font-semibold">
            Accept Essential
          </button>
        </div>
      )}
    </div>
  );
};
