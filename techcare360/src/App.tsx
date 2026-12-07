import React, { useEffect, useState } from 'react';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AppShell, isSectionAllowedForRole } from './components/layout/AppShell';
import { NavSection, RegisterPrefill } from './types/techcare';
import { LandingPage } from './pages/LandingPage';
import { PublicSubPages } from './pages/public/PublicSubPages';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { ProfilePage } from './pages/ProfilePage';
import { RoleDashboardPage } from './pages/RoleDashboardPage';
import { TicketsPage } from './pages/TicketsPage';
import { CustomersPage } from './pages/CustomersPage';
import { IncidentsProblemsPage } from './pages/IncidentsProblemsPage';
import { SlaWorkforcePage } from './pages/SlaWorkforcePage';
import { KnowledgeRemoteAssetsPage } from './pages/KnowledgeRemoteAssetsPage';
import { GovernanceAnalyticsPage } from './pages/GovernanceAnalyticsPage';
import { SettingsUsersPage } from './pages/SettingsUsersPage';
import { ServiceCataloguePage } from './pages/ServiceCataloguePage';
import { MonitoringAlertsPage } from './pages/MonitoringAlertsPage';
import { EnterpriseOpsPage } from './pages/EnterpriseOpsPage';
import { DemoStudioPage } from './pages/DemoStudioPage';
import {
  DiagnosticsWorkbenchPage, BillingFinancePage, CustomerSuccessPage, OmnichannelChatPage
} from './pages/SuiteOperationsPages';
import { CreateTicketModal } from './components/tickets/CreateTicketModal';
import { TicketDetailDrawer } from './components/tickets/TicketDetailDrawer';
import { LoadingSkeleton } from './components/common/Badges';
import { ToastProvider } from './components/common/MotionPrimitives';

const PUBLIC_MARKETING_ROUTES = new Set([
  '/platform',
  '/features',
  '/solutions',
  '/solutions/itsm',
  '/solutions/it-operations',
  '/solutions/product-support',
  '/solutions/customer-experience',
  '/ai',
  '/integrations',
  '/pricing',
  '/about',
  '/contact',
  '/request-demo',
  '/docs',
  '/faq',
  '/status',
  '/security',
  '/demo-studio'
]);

const ROUTE_TITLES: Record<string, string> = {
  '/': 'TechCare 360 — Enterprise ITSM & Intelligent Support Operations Platform',
  '/login': 'Sign In — TechCare 360',
  '/register': 'Create Account — TechCare 360',
  '/platform': 'Platform Overview — TechCare 360',
  '/features': '32 Enterprise Modules — TechCare 360',
  '/solutions': 'Enterprise Solutions — TechCare 360',
  '/solutions/itsm': 'IT Service Management (ITSM) — TechCare 360',
  '/solutions/it-operations': 'IT Operations & Monitoring — TechCare 360',
  '/solutions/product-support': 'Product Support Engineering — TechCare 360',
  '/solutions/customer-experience': 'Customer Experience & Success — TechCare 360',
  '/ai': 'AI Support Copilot — TechCare 360',
  '/integrations': 'Zoho Ecosystem Integrations — TechCare 360',
  '/pricing': 'Pricing Plans — TechCare 360',
  '/about': 'About TechCare 360',
  '/contact': 'Contact Sales & Support — TechCare 360',
  '/request-demo': 'Request a Demo — TechCare 360',
  '/docs': 'Documentation & Release Notes — TechCare 360',
  '/faq': 'Frequently Asked Questions — TechCare 360',
  '/status': 'System Status — TechCare 360',
  '/security': 'Security & Data Governance — TechCare 360',
  '/demo-studio': 'Demo Videos & Screen Recorder (EN / Tamil) — TechCare 360'
};

const SECTION_TITLES: Record<NavSection, string> = {
  dashboard: 'Dashboard',
  tickets: 'Support Tickets',
  omnichannel: 'Live Chat & Omnichannel',
  customers: 'Customers & CRM 360',
  'customer-success': 'Customer Success',
  incidents: 'Incidents & War Room',
  problems: 'Problems, RCA & KEDB',
  diagnostics: 'Diagnostics Workbench',
  sla: 'SLA Management',
  escalations: 'Escalations',
  technicians: 'Technician Workforce',
  knowledge: 'Knowledge Base',
  'remote-support': 'Remote Support (Zoho Assist)',
  billing: 'Service Billing & Invoices',
  'service-catalogue': 'IT Service Catalogue',
  assets: 'CMDB & Assets',
  monitoring: 'Infrastructure & Alert Correlation',
  changes: 'Change & Release Management',
  'enterprise-ops': 'Intelligent Ops & Automation',
  reports: 'Reports & Analytics',
  integrations: 'Integrations & Catalyst DB Health',
  notifications: 'Notifications',
  'audit-logs': 'Security & Audit Logs',
  settings: 'Admin & RBAC',
  'demo-studio': 'Demo Videos & Screen Recorder',
  profile: 'My Profile'
};

const IS_CATALYST_APP_PREFIX = window.location.pathname.startsWith('/app');

function normalizePath(p: string, hash = ''): string {
  if (hash && hash.startsWith('#/')) {
    const cleanHash = hash.slice(1).toLowerCase().replace(/\/+$/, '');
    return cleanHash || '/';
  }
  let clean = (p || '/').toLowerCase();
  if (clean.startsWith('/app/index.html')) clean = clean.slice('/app/index.html'.length);
  else if (clean.startsWith('/app')) clean = clean.slice('/app'.length);
  clean = clean.replace(/\/+$/, '');
  return clean || '/';
}

const TechCareWorkspace: React.FC = () => {
  const { currentUser, loading } = useAuth();
  const [publicPath, setPublicPath] = useState<string>(() =>
    normalizePath(window.location.pathname, window.location.hash)
  );
  const [loginEmailPrefill, setLoginEmailPrefill] = useState('');
  const [loginBanner, setLoginBanner] = useState<string | null>(null);
  const [registerPrefill, setRegisterPrefill] = useState<RegisterPrefill | null>(null);

  const [section, setSection] = useState<NavSection>('dashboard');
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [refreshSignal, setRefreshSignal] = useState(0);

  const navigatePublic = (targetPath: string) => {
    const next = normalizePath(targetPath);
    setPublicPath(next);
    const urlPath = IS_CATALYST_APP_PREFIX
      ? next === '/'
        ? '/app/index.html'
        : `/app/index.html#${next}`
      : next;
    if (`${window.location.pathname}${window.location.hash}` !== urlPath) {
      window.history.pushState({}, '', urlPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    const onPop = () => setPublicPath(normalizePath(window.location.pathname, window.location.hash));
    window.addEventListener('popstate', onPop);
    window.addEventListener('hashchange', onPop);
    return () => {
      window.removeEventListener('popstate', onPop);
      window.removeEventListener('hashchange', onPop);
    };
  }, []);

  useEffect(() => {
    if (currentUser) {
      const roleLabel = currentUser.roleKey.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
      const sectionLabel = SECTION_TITLES[section] || 'Portal';
      document.title = `${sectionLabel} · ${roleLabel} — TechCare 360`;
    } else {
      document.title = ROUTE_TITLES[publicPath] || 'TechCare 360 — Enterprise ITSM & Support Platform';
    }
  }, [currentUser, publicPath, section]);

  useEffect(() => {
    if (currentUser?.id) {
      setSection('dashboard');
      if (['/login', '/register'].includes(normalizePath(window.location.pathname, window.location.hash))) {
        window.history.replaceState({}, '', IS_CATALYST_APP_PREFIX ? '/app/index.html' : '/dashboard');
      }
    }
  }, [currentUser?.id]);

  const triggerRefresh = () => setRefreshSignal((s) => s + 1);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-6">
        <div className="w-full max-w-md space-y-3">
          <p className="text-sm font-bold text-center text-slate-700 dark:text-slate-200">
            Loading TechCare 360...
          </p>
          <LoadingSkeleton rows={4} />
        </div>
      </div>
    );
  }

  // Unauthenticated Public Flow: 18-section Landing + 16 Marketing Routes + Login <-> Register
  if (!currentUser) {
    if (publicPath === '/login') {
      return (
        <LoginPage
          initialEmail={loginEmailPrefill}
          successBanner={loginBanner}
          onBackLanding={() => navigatePublic('/')}
          onGoRegister={(prefill) => {
            setRegisterPrefill(prefill || null);
            setLoginBanner(null);
            navigatePublic('/register');
          }}
        />
      );
    }

    if (publicPath === '/register') {
      return (
        <RegisterPage
          prefill={registerPrefill}
          onBackLanding={() => navigatePublic('/')}
          onGoLogin={(registeredEmail, banner) => {
            if (registeredEmail) setLoginEmailPrefill(registeredEmail);
            setLoginBanner(banner || null);
            setRegisterPrefill(null);
            navigatePublic('/login');
          }}
        />
      );
    }

    if (publicPath === '/demo-studio') {
      return <DemoStudioPage onNavigatePath={navigatePublic} />;
    }

    if (PUBLIC_MARKETING_ROUTES.has(publicPath)) {
      return <PublicSubPages currentPath={publicPath} onNavigatePath={navigatePublic} />;
    }

    return <LandingPage currentPath="/" onNavigatePath={navigatePublic} />;
  }

  // Authenticated Workspace (Strictly Locked to Logged-In User's Role & Profile)
  const safeSection: NavSection = isSectionAllowedForRole(section, currentUser.roleKey) ? section : 'dashboard';

  return (
    <AppShell
      activeSection={safeSection}
      onSelectSection={setSection}
      onOpenTicket={setSelectedTicketId}
      onLoggedOut={() => {
        setSection('dashboard');
        setSelectedTicketId(null);
        setCreateOpen(false);
        setLoginBanner('You have signed out cleanly.');
        navigatePublic('/login');
      }}
    >
      {safeSection === 'dashboard' && (
        <RoleDashboardPage
          onNavigate={setSection}
          onOpenTicket={setSelectedTicketId}
          onCreateTicket={() => setCreateOpen(true)}
          refreshSignal={refreshSignal}
        />
      )}
      {safeSection === 'tickets' && (
        <TicketsPage
          onOpenTicket={setSelectedTicketId}
          onCreateTicket={() => setCreateOpen(true)}
          refreshSignal={refreshSignal}
        />
      )}
      {safeSection === 'omnichannel' && <OmnichannelChatPage onTicketCreated={triggerRefresh} />}
      {safeSection === 'customers' && <CustomersPage onOpenTicket={setSelectedTicketId} />}
      {safeSection === 'customer-success' && <CustomerSuccessPage />}
      {(safeSection === 'incidents' || safeSection === 'problems') && (
        <IncidentsProblemsPage initialTab={safeSection} />
      )}
      {safeSection === 'diagnostics' && <DiagnosticsWorkbenchPage />}
      {(safeSection === 'sla' || safeSection === 'escalations' || safeSection === 'technicians') && (
        <SlaWorkforcePage initialTab={safeSection} />
      )}
      {(safeSection === 'knowledge' || safeSection === 'remote-support' || safeSection === 'assets' || safeSection === 'changes') && (
        <KnowledgeRemoteAssetsPage section={safeSection} />
      )}
      {safeSection === 'billing' && <BillingFinancePage />}
      {safeSection === 'service-catalogue' && <ServiceCataloguePage />}
      {safeSection === 'monitoring' && <MonitoringAlertsPage />}
      {safeSection === 'enterprise-ops' && <EnterpriseOpsPage />}
      {(safeSection === 'reports' || safeSection === 'integrations' || safeSection === 'notifications' || safeSection === 'audit-logs') && (
        <GovernanceAnalyticsPage section={safeSection} />
      )}
      {safeSection === 'settings' && currentUser.roleKey === 'system_admin' && <SettingsUsersPage />}
      {safeSection === 'demo-studio' && <DemoStudioPage embedded />}
      {safeSection === 'profile' && <ProfilePage />}

      <CreateTicketModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={triggerRefresh}
      />
      <TicketDetailDrawer
        ticketId={selectedTicketId}
        onClose={() => setSelectedTicketId(null)}
        onUpdated={triggerRefresh}
      />
    </AppShell>
  );
};

export function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <TechCareWorkspace />
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

export default App;
