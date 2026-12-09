import React, { useEffect, useState } from 'react';
import {
  X, Send, Lock, Sparkles, AlertTriangle, MonitorSmartphone, Star, UserCheck, RotateCcw
} from 'lucide-react';
import { AdvisoryAiInsights, TechnicianWorkload, Ticket } from '../../types/techcare';
import { apiRequest } from '../../services/apiClient';
import { useAuth } from '../../context/AuthContext';
import { PriorityPill, SlaCountdownBadge, StatusBadge } from '../common/Badges';
import { useToast } from '../common/MotionPrimitives';

interface Props {
  ticketId: string | null;
  onClose: () => void;
  onUpdated: () => void;
}

export const TicketDetailDrawer: React.FC<Props> = ({ ticketId, onClose, onUpdated }) => {
  const { currentUser } = useAuth();
  const { pushToast } = useToast();
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [aiInsights, setAiInsights] = useState<AdvisoryAiInsights | null>(null);
  const [technicians, setTechnicians] = useState<TechnicianWorkload[]>([]);
  const [commentBody, setCommentBody] = useState('');
  const [isInternal, setIsInternal] = useState(false);
  const [escalateReason, setEscalateReason] = useState('');
  const [csatRating, setCsatRating] = useState(5);
  const [csatNote, setCsatNote] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const loadTicket = async (id: string) => {
    try {
      setActionError(null);
      const res = await apiRequest<{ ticket: Ticket; aiInsights: AdvisoryAiInsights | null }>(`/tickets/${id}`);
      setTicket(res.ticket);
      setAiInsights(res.aiInsights);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to load ticket details.');
    }
  };

  useEffect(() => {
    if (!ticketId) return;
    setFeedbackMsg(null);
    setActionError(null);
    loadTicket(ticketId);
    if (currentUser && ['system_admin', 'support_team_lead'].includes(currentUser.roleKey)) {
      apiRequest<TechnicianWorkload[]>('/technicians/workload')
        .then(setTechnicians)
        .catch(() => {});
    }
  }, [ticketId, currentUser]);

  if (!ticketId || !ticket) return null;

  const isStaff = currentUser && !['customer', 'read_only_manager', 'finance_exec'].includes(currentUser.roleKey);
  const canManage = currentUser && ['system_admin', 'support_team_lead'].includes(currentUser.roleKey);

  const runMutation = async (fn: () => Promise<void>, fallbackError: string) => {
    setActionError(null);
    try {
      await fn();
    } catch (err) {
      const msg = err instanceof Error ? err.message : fallbackError;
      setActionError(msg);
      pushToast(msg, 'error');
    }
  };

  const handleStatusChange = (nextStatus: string) =>
    runMutation(async () => {
      await apiRequest(`/tickets/${ticket.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus })
      });
      await loadTicket(ticket.id);
      pushToast(`Ticket marked ${nextStatus}.`, 'success');
      onUpdated();
    }, 'Failed to update ticket status.');

  const handleComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentBody.trim()) return;
    runMutation(async () => {
      await apiRequest(`/tickets/${ticket.id}/comments`, {
        method: 'POST',
        body: JSON.stringify({ body: commentBody, isInternal })
      });
      setCommentBody('');
      await loadTicket(ticket.id);
      pushToast(isInternal ? 'Internal note saved.' : 'Reply dispatched.', 'success');
      onUpdated();
    }, 'Failed to post comment.');
  };

  const handleAssign = (techUserId: string) =>
    runMutation(async () => {
      await apiRequest(`/tickets/${ticket.id}/assign`, {
        method: 'POST',
        body: JSON.stringify({ technicianUserId: techUserId, overrideReason: 'Manual assignment from ticket drawer' })
      });
      await loadTicket(ticket.id);
      pushToast('Ticket technician updated.', 'success');
      onUpdated();
    }, 'Failed to reassign ticket.');

  const handleEscalate = () => {
    if (!escalateReason.trim()) return;
    runMutation(async () => {
      await apiRequest(`/tickets/${ticket.id}/escalate`, {
        method: 'POST',
        body: JSON.stringify({ reason: escalateReason, level: 2 })
      });
      setEscalateReason('');
      setFeedbackMsg('Escalation submitted and Support Team Lead notified.');
      await loadTicket(ticket.id);
      onUpdated();
    }, 'Failed to escalate ticket.');
  };

  const handleStartAssist = () =>
    runMutation(async () => {
      await apiRequest('/remote-support/sessions', {
        method: 'POST',
        body: JSON.stringify({ ticketId: ticket.id })
      });
      setFeedbackMsg('Zoho Assist session invited — awaiting explicit customer consent.');
    }, 'Failed to request Zoho Assist session.');

  const handleSubmitCsat = () =>
    runMutation(async () => {
      await apiRequest(`/tickets/${ticket.id}/csat`, {
        method: 'POST',
        body: JSON.stringify({ rating: csatRating, comments: csatNote })
      });
      setFeedbackMsg(
        csatRating <= 2
          ? 'CSAT recorded. Low-rating follow-up alert created for Support Team Lead.'
          : 'Thank you! CSAT feedback recorded.'
      );
      setCsatNote('');
    }, 'Failed to submit CSAT feedback.');

  const handleReopen = () =>
    runMutation(async () => {
      await apiRequest(`/tickets/${ticket.id}/reopen`, {
        method: 'POST',
        body: JSON.stringify({ reason: 'Issue persisted after verification' })
      });
      await loadTicket(ticket.id);
      pushToast('Ticket reopened cleanly.', 'info');
      onUpdated();
    }, 'Failed to reopen ticket.');

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/50">
      <div className="bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 w-full max-w-3xl h-full overflow-y-auto shadow-2xl flex flex-col">
        <div className="sticky top-0 z-10 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-6 py-4 flex items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-mono font-semibold text-blue-600 dark:text-blue-400">
                {ticket.ticketNumber} · Desk {ticket.deskTicketId}
              </span>
              <PriorityPill priority={ticket.priority} />
              <StatusBadge status={ticket.status} />
              <SlaCountdownBadge sla={ticket.slaStatus} />
            </div>
            <h2 className="mt-1.5 text-lg font-bold text-slate-900 dark:text-white">{ticket.subject}</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {ticket.organizationName} ({ticket.organizationTier}) · Channel: {ticket.channel} · Assigned:{' '}
              <span className="font-semibold text-slate-700 dark:text-slate-200">{ticket.assignedUserName}</span>
            </p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 flex-1">
          {actionError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
              {actionError}
            </div>
          )}
          {feedbackMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
              {feedbackMsg}
            </div>
          )}

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-1">
              Issue Description
            </p>
            <p className="text-sm text-slate-800 dark:text-slate-200 whitespace-pre-line">{ticket.description}</p>
          </div>

          {isStaff && (
            <div className="flex flex-wrap items-center gap-2">
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Status:</label>
              {['Open', 'In Progress', 'Waiting on Customer', 'Resolved', 'Closed'].map((st) => (
                <button
                  key={st}
                  onClick={() => handleStatusChange(st)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-lg border transition ${
                    ticket.status === st
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {st}
                </button>
              ))}
              <button
                onClick={handleStartAssist}
                className="ml-auto inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-indigo-600 text-white hover:bg-indigo-700"
              >
                <MonitorSmartphone className="w-3.5 h-3.5" /> Request Zoho Assist
              </button>
            </div>
          )}

          {canManage && technicians.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
              <UserCheck className="w-4 h-4 text-blue-600" />
              <span className="text-xs font-semibold">Reassign Technician:</span>
              <select
                value={ticket.assignedUserId || ''}
                onChange={(e) => handleAssign(e.target.value)}
                className="px-2.5 py-1 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              >
                <option value="">Select technician...</option>
                {technicians.map((t) => (
                  <option key={t.userId} value={t.userId}>
                    {t.fullName} ({t.availability} · {t.activeTicketCount}/{t.maxCapacity})
                  </option>
                ))}
              </select>
            </div>
          )}

          {aiInsights && isStaff && (
            <div className="p-4 rounded-xl bg-indigo-50/70 border border-indigo-200 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-800">
                  <Sparkles className="w-4 h-4" /> Guided Triage &amp; KEDB Rules (Advisory)
                </span>
                <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-white text-indigo-700">
                  Urgency Rule: {aiInsights.sentiment} · Suggested Priority: {aiInsights.recommendedPriority}
                </span>
              </div>
              <p className="text-xs text-slate-600">{aiInsights.summary}</p>
              {aiInsights.matchedKnownErrors.length > 0 && (
                <div className="text-xs bg-white p-2.5 rounded-lg border border-indigo-100">
                  <span className="font-semibold text-indigo-700">
                    Matched {aiInsights.matchedKnownErrors[0].errorCode}:
                  </span>{' '}
                  {aiInsights.matchedKnownErrors[0].workaround}
                </div>
              )}
              <button
                type="button"
                onClick={() => {
                  setIsInternal(false);
                  setCommentBody(aiInsights.suggestedResponseDraft);
                }}
                className="text-xs font-semibold text-indigo-700 hover:underline"
              >
                Insert Guided Response Template into Reply Box →
              </button>
            </div>
          )}

          {/* Conversation Thread */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Conversation & Notes</h3>
            {ticket.comments.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">No replies yet.</p>
            ) : (
              <div className="space-y-2.5">
                {ticket.comments.map((c) => (
                  <div
                    key={c.id}
                    className={`p-3 rounded-xl border text-sm ${
                      c.isInternal
                        ? 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800'
                        : 'bg-white dark:bg-slate-800/60 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1">
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {c.authorName}{' '}
                        {c.isInternal && (
                          <span className="inline-flex items-center gap-1 ml-1 text-amber-700 dark:text-amber-300">
                            <Lock className="w-3 h-3" /> Internal Note
                          </span>
                        )}
                      </span>
                      <span>{new Date(c.createdAt).toLocaleString()}</span>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 whitespace-pre-line">{c.body}</p>
                  </div>
                ))}
              </div>
            )}

            {currentUser?.roleKey !== 'read_only_manager' && (
              <form onSubmit={handleComment} className="space-y-2 pt-2">
                <textarea
                  rows={3}
                  value={commentBody}
                  onChange={(e) => setCommentBody(e.target.value)}
                  placeholder={isInternal ? 'Write internal engineering note (hidden from customer)...' : 'Write reply...'}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
                <div className="flex items-center justify-between">
                  {isStaff ? (
                    <label className="inline-flex items-center gap-1.5 text-xs text-amber-700 dark:text-amber-300">
                      <input type="checkbox" checked={isInternal} onChange={(e) => setIsInternal(e.target.checked)} />
                      <Lock className="w-3.5 h-3.5" /> Internal Technician Note
                    </label>
                  ) : (
                    <span />
                  )}
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700"
                  >
                    <Send className="w-3.5 h-3.5" /> {isInternal ? 'Save Note' : 'Send Reply'}
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Customer / Agent Escalation & CSAT */}
          {currentUser?.roleKey !== 'read_only_manager' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-rose-600 dark:text-rose-400">
                  <AlertTriangle className="w-4 h-4" /> Request Escalation
                </div>
                <input
                  value={escalateReason}
                  onChange={(e) => setEscalateReason(e.target.value)}
                  placeholder="Business impact or reason..."
                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
                <button
                  type="button"
                  onClick={handleEscalate}
                  className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-rose-600 text-white hover:bg-rose-700"
                >
                  Escalate Ticket
                </button>
              </div>

              {(ticket.status === 'Resolved' || ticket.status === 'Closed') && (
                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600">
                      <Star className="w-4 h-4" /> CSAT Rating & Closure
                    </span>
                    <button
                      type="button"
                      onClick={handleReopen}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
                    >
                      <RotateCcw className="w-3 h-3" /> Reopen
                    </button>
                  </div>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setCsatRating(star)}
                        className={`px-2 py-1 text-xs rounded font-semibold ${
                          csatRating >= star ? 'bg-amber-400 text-slate-900' : 'bg-slate-200 dark:bg-slate-800'
                        }`}
                      >
                        {star}★
                      </button>
                    ))}
                  </div>
                  <input
                    value={csatNote}
                    onChange={(e) => setCsatNote(e.target.value)}
                    placeholder="Optional feedback..."
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                  <button
                    type="button"
                    onClick={handleSubmitCsat}
                    className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
                  >
                    Submit CSAT
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Activity Timeline */}
          <div className="space-y-2">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Activity Timeline</h3>
            <div className="space-y-2 border-l-2 border-slate-200 dark:border-slate-700 pl-4">
              {ticket.timeline.map((item) => (
                <div key={item.id} className="text-xs">
                  <p className="font-medium text-slate-800 dark:text-slate-200">{item.event}</p>
                  <p className="text-slate-500 dark:text-slate-400">
                    {item.actor} · {new Date(item.timestamp).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
