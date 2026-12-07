import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard, Ticket, Building2, ShieldAlert, Wrench, Clock, AlertTriangle,
  Users, BookOpen, MonitorSmartphone, Server, GitPullRequest, BarChart3, Activity,
  Bell, ShieldCheck, Settings, UserCircle2, LogOut, Sun, Moon, Menu, X, ChevronRight, Search,
  ClipboardList, Cpu, Sparkles, TerminalSquare, Receipt, HeartHandshake, MessageSquare, Video
} from 'lucide-react';
import { NavSection, NotificationItem, RoleKey } from '../../types/techcare';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { apiRequest, apiRequestWithMeta } from '../../services/apiClient';
import { BrandLogo } from '../common/BrandLogo';

interface NavItem {
  id: NavSection;
  label: string;
  icon: React.ReactNode;
  roles: RoleKey[];
}

const ALL_NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'My Dashboard', icon: <LayoutDashboard className="w-4 h-4" />, roles: ['system_admin', 'support_team_lead', 'support_agent_l1', 'support_engineer_l2', 'customer_success_exec', 'finance_exec', 'customer', 'read_only_manager'] },
  { id: 'tickets', label: 'Tickets', icon: <Ticket className="w-4 h-4" />, roles: ['system_admin', 'support_team_lead', 'support_agent_l1', 'support_engineer_l2', 'customer_success_exec', 'customer', 'read_only_manager'] },
  { id: 'omnichannel', label: 'Live Chat & Omnichannel', icon: <MessageSquare className="w-4 h-4" />, roles: ['system_admin', 'support_team_lead', 'support_agent_l1', 'support_engineer_l2', 'customer'] },
  { id: 'customers', label: 'Customers & CRM', icon: <Building2 className="w-4 h-4" />, roles: ['system_admin', 'support_team_lead', 'support_agent_l1', 'support_engineer_l2', 'customer_success_exec', 'customer', 'read_only_manager'] },
  { id: 'customer-success', label: 'Customer Success', icon: <HeartHandshake className="w-4 h-4" />, roles: ['system_admin', 'support_team_lead', 'customer_success_exec', 'read_only_manager'] },
  { id: 'incidents', label: 'Incidents & War Room', icon: <ShieldAlert className="w-4 h-4" />, roles: ['system_admin', 'support_team_lead', 'support_agent_l1', 'support_engineer_l2', 'read_only_manager'] },
  { id: 'problems', label: 'Problems, RCA & KEDB', icon: <Wrench className="w-4 h-4" />, roles: ['system_admin', 'support_team_lead', 'support_agent_l1', 'support_engineer_l2', 'read_only_manager'] },
  { id: 'diagnostics', label: 'Diagnostics Workbench', icon: <TerminalSquare className="w-4 h-4" />, roles: ['system_admin', 'support_team_lead', 'support_agent_l1', 'support_engineer_l2'] },
  { id: 'sla', label: 'SLA Management', icon: <Clock className="w-4 h-4" />, roles: ['system_admin', 'support_team_lead', 'support_agent_l1', 'support_engineer_l2', 'customer_success_exec', 'read_only_manager'] },
  { id: 'escalations', label: 'Escalations', icon: <AlertTriangle className="w-4 h-4" />, roles: ['system_admin', 'support_team_lead', 'support_agent_l1', 'support_engineer_l2', 'customer_success_exec', 'customer', 'read_only_manager'] },
  { id: 'technicians', label: 'Technicians', icon: <Users className="w-4 h-4" />, roles: ['system_admin', 'support_team_lead', 'support_agent_l1', 'support_engineer_l2', 'read_only_manager'] },
  { id: 'knowledge', label: 'Knowledge Base', icon: <BookOpen className="w-4 h-4" />, roles: ['system_admin', 'support_team_lead', 'support_agent_l1', 'support_engineer_l2', 'customer_success_exec', 'customer', 'read_only_manager'] },
  { id: 'remote-support', label: 'Remote Support', icon: <MonitorSmartphone className="w-4 h-4" />, roles: ['system_admin', 'support_team_lead', 'support_agent_l1', 'support_engineer_l2', 'customer'] },
  { id: 'billing', label: 'Billing & Books Invoices', icon: <Receipt className="w-4 h-4" />, roles: ['system_admin', 'finance_exec', 'customer_success_exec', 'customer', 'read_only_manager'] },
  { id: 'service-catalogue', label: 'Service Catalogue', icon: <ClipboardList className="w-4 h-4" />, roles: ['system_admin', 'support_team_lead', 'support_agent_l1', 'support_engineer_l2', 'customer', 'read_only_manager'] },
  { id: 'assets', label: 'CMDB & Assets', icon: <Server className="w-4 h-4" />, roles: ['system_admin', 'support_team_lead', 'support_agent_l1', 'support_engineer_l2', 'customer', 'read_only_manager'] },
  { id: 'monitoring', label: 'Infra & Alert Correlation', icon: <Cpu className="w-4 h-4" />, roles: ['system_admin', 'support_team_lead', 'support_engineer_l2', 'read_only_manager'] },
  { id: 'changes', label: 'Change & Releases', icon: <GitPullRequest className="w-4 h-4" />, roles: ['system_admin', 'support_team_lead', 'support_engineer_l2', 'read_only_manager'] },
  { id: 'enterprise-ops', label: 'Intelligent Ops & Automation', icon: <Sparkles className="w-4 h-4" />, roles: ['system_admin', 'support_team_lead', 'support_agent_l1', 'support_engineer_l2', 'read_only_manager'] },
  { id: 'reports', label: 'Reports & Analytics', icon: <BarChart3 className="w-4 h-4" />, roles: ['system_admin', 'support_team_lead', 'support_agent_l1', 'support_engineer_l2', 'customer_success_exec', 'finance_exec', 'read_only_manager'] },
  { id: 'integrations', label: 'Integrations & Health', icon: <Activity className="w-4 h-4" />, roles: ['system_admin', 'support_team_lead', 'support_engineer_l2', 'read_only_manager'] },
  { id: 'notifications', label: 'Notifications', icon: <Bell className="w-4 h-4" />, roles: ['system_admin', 'support_team_lead', 'support_agent_l1', 'support_engineer_l2', 'customer_success_exec', 'finance_exec', 'customer', 'read_only_manager'] },
  { id: 'audit-logs', label: 'Audit Logs', icon: <ShieldCheck className="w-4 h-4" />, roles: ['system_admin', 'support_team_lead', 'read_only_manager'] },
  { id: 'settings', label: 'Admin & RBAC', icon: <Settings className="w-4 h-4" />, roles: ['system_admin'] },
  { id: 'demo-studio', label: 'Demo Videos & Recorder', icon: <Video className="w-4 h-4" />, roles: ['system_admin', 'support_team_lead', 'support_agent_l1', 'support_engineer_l2', 'customer_success_exec', 'finance_exec', 'customer', 'read_only_manager'] },
  { id: 'profile', label: 'My Profile', icon: <UserCircle2 className="w-4 h-4" />, roles: ['system_admin', 'support_team_lead', 'support_agent_l1', 'support_engineer_l2', 'customer_success_exec', 'finance_exec', 'customer', 'read_only_manager'] }
];

export function isSectionAllowedForRole(section: NavSection, role: RoleKey): boolean {
  const item = ALL_NAV_ITEMS.find((i) => i.id === section);
  return Boolean(item && item.roles.includes(role));
}

interface Props {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  onOpenTicket?: (ticketId: string) => void;
  onLoggedOut: () => void;
  children: React.ReactNode;
}

interface SearchResults {
  tickets: Array<{ id: string; ticketNumber: string; subject: string; status: string }>;
  incidents: Array<{ id: string; incidentCode: string; title: string }>;
  kedb: Array<{ id: string; errorCode: string; title: string }>;
  articles: Array<{ id: string; articleCode: string; title: string }>;
}

export const AppShell: React.FC<Props> = ({
  activeSection,
  onSelectSection,
  onOpenTicket,
  onLoggedOut,
  children
}) => {
  const { currentUser, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [globalQuery, setGlobalQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResults | null>(null);

  useEffect(() => {
    if (!currentUser) return;
    apiRequestWithMeta<NotificationItem[], { unreadCount?: number }>('/notifications')
      .then((res) => setUnreadCount(res.meta.unreadCount || 0))
      .catch(() => {});
  }, [currentUser, activeSection]);

  useEffect(() => {
    if (!globalQuery.trim() || globalQuery.trim().length < 2) {
      setSearchResults(null);
      return;
    }
    const timer = setTimeout(() => {
      apiRequest<SearchResults>(`/search?q=${encodeURIComponent(globalQuery.trim())}`)
        .then(setSearchResults)
        .catch(() => {});
    }, 250);
    return () => clearTimeout(timer);
  }, [globalQuery]);

  if (!currentUser) return null;

  const role = currentUser.roleKey;
  const visibleNav = ALL_NAV_ITEMS.filter((item) => item.roles.includes(role));
  const activeItem = ALL_NAV_ITEMS.find((i) => i.id === activeSection) || visibleNav[0];

  const handleSelect = (section: NavSection) => {
    onSelectSection(section);
    setMobileOpen(false);
  };

  const handleLogout = async () => {
    await logout();
    onLoggedOut();
  };

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <BrandLogo size="sm" subtitle={role.replace('_', ' ')} />
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {visibleNav.map((item) => (
            <button
              key={item.id}
              onClick={() => handleSelect(item.id)}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition ${
                activeSection === item.id
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <span className="flex items-center gap-2.5">
                {item.icon}
                {item.label}
              </span>
              {item.id === 'notifications' && unreadCount > 0 && (
                <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-rose-500 text-white">
                  {unreadCount}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
          <button
            onClick={() => handleSelect('profile')}
            className="w-full text-left p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">{currentUser.fullName}</p>
            <p className="text-[11px] text-slate-500 truncate">{currentUser.email}</p>
          </button>
          <button
            onClick={handleLogout}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-semibold"
          >
            <LogOut className="w-3.5 h-3.5" /> Logout
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-950/60" onClick={() => setMobileOpen(false)} />
          <aside className="relative w-72 max-w-[85vw] bg-white dark:bg-slate-900 h-full flex flex-col z-10 shadow-xl">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <BrandLogo size="sm" subtitle={role.replace('_', ' ')} />
              <button onClick={() => setMobileOpen(false)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-3 space-y-1">
              {visibleNav.map((item) => (
                <button
                  key={item.id}
                  onClick={() => handleSelect(item.id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-medium ${
                    activeSection === item.id
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {item.icon}
                  {item.label}
                </button>
              ))}
            </nav>
            <div className="p-3 border-t border-slate-200 dark:border-slate-800">
              <button
                onClick={handleLogout}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-rose-600 text-white text-xs font-semibold"
              >
                <LogOut className="w-3.5 h-3.5" /> Logout
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 bg-white/90 dark:bg-slate-900/90 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-700"
              aria-label="Open navigation"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <span className="font-semibold text-slate-800 dark:text-slate-200">TechCare 360</span>
              <ChevronRight className="w-3.5 h-3.5" />
              <span className="font-medium text-blue-600 dark:text-blue-400">{activeItem?.label}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Global Search */}
            <div className="relative hidden md:block">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
              <input
                value={globalQuery}
                onChange={(e) => setGlobalQuery(e.target.value)}
                placeholder="Global search (tickets, KEDB, KB)..."
                className="pl-8 pr-3 py-1 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 w-56"
              />
              {searchResults && (
                <div className="fixed sm:absolute left-4 right-4 sm:left-0 lg:left-auto lg:right-0 mt-1.5 sm:w-80 max-w-[calc(100vw-2rem)] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl p-3 z-50 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-500">Search Results</span>
                    <button onClick={() => setGlobalQuery('')} className="text-slate-400 hover:text-slate-700">Clear</button>
                  </div>
                  {searchResults.tickets.map((t) => (
                    <button
                      key={t.id}
                      onClick={() => {
                        setGlobalQuery('');
                        if (onOpenTicket) onOpenTicket(t.id);
                      }}
                      className="w-full text-left p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 block"
                    >
                      <span className="font-mono font-bold text-blue-600 mr-1.5">{t.ticketNumber}</span>
                      <span>{t.subject}</span>
                    </button>
                  ))}
                  {searchResults.incidents.map((i) => (
                    <button
                      key={i.id}
                      onClick={() => {
                        setGlobalQuery('');
                        handleSelect('incidents');
                      }}
                      className="w-full text-left p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 block"
                    >
                      <span className="font-mono font-bold text-rose-600 mr-1.5">{i.incidentCode}</span>
                      <span>{i.title}</span>
                    </button>
                  ))}
                  {searchResults.kedb.map((k) => (
                    <button
                      key={k.id}
                      onClick={() => {
                        setGlobalQuery('');
                        handleSelect('problems');
                      }}
                      className="w-full text-left p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 block"
                    >
                      <span className="font-mono font-bold text-indigo-600 mr-1.5">{k.errorCode}</span>
                      <span>{k.title}</span>
                    </button>
                  ))}
                  {searchResults.tickets.length === 0 &&
                    searchResults.incidents.length === 0 &&
                    searchResults.kedb.length === 0 &&
                    searchResults.articles.length === 0 && (
                      <p className="text-slate-400">No matches found.</p>
                    )}
                </div>
              )}
            </div>

            {/* Authenticated User Profile Pill (Locked to Logged-In Role) */}
            <button
              onClick={() => handleSelect('profile')}
              className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs"
            >
              <UserCircle2 className="w-4 h-4 text-blue-600" />
              <span className="hidden sm:inline font-semibold max-w-[140px] truncate">{currentUser.fullName}</span>
              <span className="px-1.5 py-0.5 rounded bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 font-bold text-[10px] uppercase">
                {role.replace('_', ' ')}
              </span>
            </button>

            <button
              onClick={() => handleSelect('notifications')}
              className="relative p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>

            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Toggle color theme"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-semibold"
              aria-label="Logout"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 pb-20 lg:pb-6 max-w-7xl w-full mx-auto">{children}</main>

        {/* Mobile Bottom Quick Nav */}
        <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex justify-around py-1.5">
          {[visibleNav[0], visibleNav[1], visibleNav[2], visibleNav.find((i) => i.id === 'profile') || visibleNav[3]]
            .filter(Boolean)
            .map((item) => (
              <button
                key={item.id}
                onClick={() => handleSelect(item.id)}
                className={`flex flex-col items-center gap-0.5 px-2 py-1 text-[10px] font-medium ${
                  activeSection === item.id ? 'text-blue-600' : 'text-slate-500'
                }`}
              >
                {item.icon}
                <span>{item.label.split(' ')[0]}</span>
              </button>
            ))}
        </nav>
      </div>
    </div>
  );
};
