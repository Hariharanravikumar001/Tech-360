import React, { useEffect, useState } from 'react';
import { Plus, Search, Filter, ArrowUpDown } from 'lucide-react';
import { Ticket } from '../types/techcare';
import { apiRequest } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import { EmptyState, LoadingSkeleton, PriorityPill, SlaCountdownBadge, StatusBadge } from '../components/common/Badges';
import { AnimatedPage, PaginationBar } from '../components/common/MotionPrimitives';

interface Props {
  onOpenTicket: (ticketId: string) => void;
  onCreateTicket: () => void;
  refreshSignal: number;
}

const PRIORITY_RANK: Record<string, number> = { Critical: 1, High: 2, Medium: 3, Low: 4 };

export const TicketsPage: React.FC<Props> = ({ onOpenTicket, onCreateTicket, refreshSignal }) => {
  const { currentUser } = useAuth();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'priority'>('newest');
  const [page, setPage] = useState(1);

  const pageSize = 8;

  const loadTickets = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('q', search.trim());
      if (statusFilter) params.set('status', statusFilter);
      if (priorityFilter) params.set('priority', priorityFilter);
      const data = await apiRequest<Ticket[]>(`/tickets?${params.toString()}`);
      setTickets(data);
      setPage(1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load support tickets.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTickets();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?.id, statusFilter, priorityFilter, refreshSignal]);

  const sorted = [...tickets].sort((a, b) => {
    if (sortBy === 'priority') {
      return (PRIORITY_RANK[a.priority] || 9) - (PRIORITY_RANK[b.priority] || 9);
    }
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
  const totalPages = Math.ceil(sorted.length / pageSize);
  const paged = sorted.slice((page - 1) * pageSize, page * pageSize);

  const canCreate = currentUser?.roleKey !== 'read_only_manager' && currentUser?.roleKey !== 'finance_exec';

  return (
    <AnimatedPage className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">Support Tickets (Zoho Desk Synced)</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Authoritative ticket lifecycle with live SLA deadlines, auto-assignment &amp; incident linking
          </p>
        </div>
        {canCreate && (
          <button
            onClick={onCreateTicket}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700"
          >
            <Plus className="w-4 h-4" /> Create Ticket
          </button>
        )}
      </div>

      {/* Filters & Sorting */}
      <div className="flex flex-wrap items-center gap-3 bg-white p-3.5 rounded-xl border border-slate-200">
        <div className="relative flex-1 min-w-[200px] flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && loadTickets()}
              placeholder="Search by ticket #, subject, or description..."
              className="w-full pl-9 pr-3 py-1.5 text-sm rounded-lg border border-slate-300 bg-white"
            />
          </div>
          <button
            type="button"
            onClick={loadTickets}
            className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700"
          >
            Search
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400" />
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
          >
            <option value="">All Statuses</option>
            <option value="Open">Open</option>
            <option value="In Progress">In Progress</option>
            <option value="Waiting on Customer">Waiting on Customer</option>
            <option value="Escalated">Escalated</option>
            <option value="Resolved">Resolved</option>
          </select>
          <select
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
          >
            <option value="">All Priorities</option>
            <option value="Critical">Critical</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
          <button
            type="button"
            onClick={() => setSortBy((s) => (s === 'newest' ? 'priority' : 'newest'))}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700"
          >
            <ArrowUpDown className="w-3.5 h-3.5" /> Sort: {sortBy === 'priority' ? 'Priority' : 'Newest'}
          </button>
          <button
            onClick={loadTickets}
            className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-900 text-white dark:bg-slate-700 hover:opacity-90"
          >
            Apply
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center justify-between gap-2">
          <span>{error}</span>
          <button onClick={loadTickets} className="font-semibold underline">Retry</button>
        </div>
      )}

      {loading ? (
        <LoadingSkeleton rows={5} label="Loading Zoho Desk synchronized tickets..." />
      ) : paged.length === 0 ? (
        <EmptyState
          title="No matching tickets"
          description="Try clearing your filters or create a new support ticket."
          action={
            canCreate ? (
              <button
                onClick={onCreateTicket}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 text-white"
              >
                Create Ticket
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-3">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
                  <tr>
                    <th className="py-3 px-4">Ticket / Desk ID</th>
                    <th className="py-3 px-4">Subject &amp; Category</th>
                    <th className="py-3 px-4">Organization</th>
                    <th className="py-3 px-4">Priority</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Assignee</th>
                    <th className="py-3 px-4">SLA Timer</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {paged.map((t) => (
                    <tr
                      key={t.id}
                      onClick={() => onOpenTicket(t.id)}
                      className="cursor-pointer hover:bg-blue-50/40 dark:hover:bg-slate-800/60 transition"
                    >
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-mono font-bold text-blue-600 dark:text-blue-400">{t.ticketNumber}</div>
                        <div className="text-[11px] text-slate-400">{t.deskTicketId}</div>
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-900 dark:text-white">{t.subject}</p>
                        <p className="text-[11px] text-slate-500">
                          {t.category} / {t.subcategory || 'General'} · {t.channel}
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-medium text-slate-800 dark:text-slate-200">{t.organizationName}</span>
                        <span className="block text-[11px] text-slate-400">{t.organizationTier}</span>
                      </td>
                      <td className="py-3 px-4"><PriorityPill priority={t.priority} /></td>
                      <td className="py-3 px-4"><StatusBadge status={t.status} /></td>
                      <td className="py-3 px-4 text-slate-700 dark:text-slate-300">{t.assignedUserName}</td>
                      <td className="py-3 px-4 whitespace-nowrap"><SlaCountdownBadge sla={t.slaStatus} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <PaginationBar page={page} totalPages={totalPages} totalItems={sorted.length} onPageChange={setPage} />
        </div>
      )}
    </AnimatedPage>
  );
};
