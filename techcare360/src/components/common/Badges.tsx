import React from 'react';
import { Clock, AlertTriangle, CheckCircle2, PauseCircle } from 'lucide-react';
import { SlaStatus } from '../../types/techcare';

export const PriorityPill: React.FC<{ priority: string }> = ({ priority }) => {
  const styles: Record<string, string> = {
    Critical: 'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800',
    High: 'bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800',
    Medium: 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
    Low: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
    SEV1: 'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800',
    SEV2: 'bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800',
    SEV3: 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
    SEV4: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 text-xs font-semibold rounded-full border ${styles[priority] || styles.Medium}`}>
      {priority}
    </span>
  );
};

export const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const styles: Record<string, string> = {
    Open: 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300',
    'In Progress': 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300',
    'Waiting on Customer': 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
    Escalated: 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300',
    Resolved: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
    Closed: 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
    Healthy: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
    Operational: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
    Degraded: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
    'Partial Outage': 'bg-orange-100 text-orange-800 dark:bg-orange-950/60 dark:text-orange-300',
    SUCCESS: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
    RECOVERED: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
    PENDING_RETRY: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
    FAILED: 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300',
    Approved: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
    Pending: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
    Rejected: 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 text-xs font-medium rounded-md ${styles[status] || 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'}`}>
      {status}
    </span>
  );
};

export const SlaCountdownBadge: React.FC<{ sla: SlaStatus }> = ({ sla }) => {
  const formatDuration = (ms: number) => {
    const totalMins = Math.max(0, Math.floor(ms / 60000));
    const hrs = Math.floor(totalMins / 60);
    const mins = totalMins % 60;
    return hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
  };

  if (sla.state === 'MET') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-300">
        <CheckCircle2 className="w-3.5 h-3.5" /> Met
      </span>
    );
  }
  if (sla.isPaused) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 dark:text-amber-300">
        <PauseCircle className="w-3.5 h-3.5" /> Paused
      </span>
    );
  }
  if (sla.state === 'BREACHED') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
        <AlertTriangle className="w-3.5 h-3.5" /> Breached
      </span>
    );
  }

  const tone =
    sla.state === 'CRITICAL_85'
      ? 'text-orange-600 dark:text-orange-400 font-semibold'
      : sla.state === 'WARNING_70'
      ? 'text-amber-600 dark:text-amber-400 font-semibold'
      : 'text-slate-600 dark:text-slate-300';

  return (
    <span className={`inline-flex items-center gap-1 text-xs tabular-nums ${tone}`}>
      <Clock className="w-3.5 h-3.5" /> {formatDuration(sla.remainingMs)} ({sla.percentConsumed}%)
    </span>
  );
};

export const KpiCard: React.FC<{
  label: string;
  value: string | number;
  sublabel?: string;
  icon: React.ReactNode;
  accent?: 'blue' | 'emerald' | 'amber' | 'rose' | 'indigo';
}> = ({ label, value, sublabel, icon, accent = 'blue' }) => {
  const accentMap: Record<string, string> = {
    blue: 'bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400',
    emerald: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400',
    amber: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400',
    rose: 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400',
    indigo: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400'
  };
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wide">{label}</p>
          <p className="mt-1.5 text-2xl font-bold text-slate-900 dark:text-white tabular-nums">{value}</p>
          {sublabel && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{sublabel}</p>}
        </div>
        <div className={`p-2.5 rounded-lg ${accentMap[accent]}`}>{icon}</div>
      </div>
    </div>
  );
};

export const LoadingSkeleton: React.FC<{ rows?: number; label?: string }> = ({
  rows = 4,
  label = 'Loading TechCare 360 data...'
}) => (
  <div className="space-y-3" role="status" aria-busy="true">
    <p className="text-xs font-medium text-slate-400">{label}</p>
    <div className="space-y-3 animate-pulse">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-12 bg-slate-200/80 dark:bg-slate-800 rounded-lg" />
      ))}
    </div>
  </div>
);

export const EmptyState: React.FC<{ title: string; description: string; action?: React.ReactNode }> = ({
  title,
  description,
  action
}) => (
  <div className="bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-8 text-center">
    <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">{title}</p>
    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">{description}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);
