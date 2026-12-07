import React, { useEffect, useState } from 'react';
import { BookOpen, Sparkles, X, AlertCircle } from 'lucide-react';
import { apiRequest } from '../../services/apiClient';
import { Organization } from '../../types/techcare';
import { useAuth } from '../../context/AuthContext';

interface SuggestedKb {
  id: string;
  articleCode: string;
  title: string;
  summary: string;
  relevance: number;
}

interface Props {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}

export const CreateTicketModal: React.FC<Props> = ({ open, onClose, onCreated }) => {
  const { currentUser } = useAuth();
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [organizationId, setOrganizationId] = useState('');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Networking');
  const [subcategory, setSubcategory] = useState('VPN');
  const [priority, setPriority] = useState<'Critical' | 'High' | 'Medium' | 'Low'>('High');
  const [autoAssign, setAutoAssign] = useState(true);
  const [simulateCrmFailure, setSimulateCrmFailure] = useState(false);
  const [kbSuggestions, setKbSuggestions] = useState<SuggestedKb[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    apiRequest<Organization[]>('/organizations')
      .then((orgs) => {
        setOrganizations(orgs);
        if (currentUser?.roleKey === 'customer') {
          setOrganizationId(currentUser.organizationId);
        } else if (orgs.length > 0) {
          const customerOrg = orgs.find((o) => o.id !== 'org-1') || orgs[0];
          setOrganizationId(customerOrg.id);
        }
      })
      .catch(() => {});
  }, [open, currentUser]);

  // Pre-submit Knowledge Base deflection suggestions as user types
  useEffect(() => {
    if (!open || subject.trim().length < 3) {
      setKbSuggestions([]);
      return;
    }
    const timer = setTimeout(() => {
      apiRequest<{ recommendedKbArticles: SuggestedKb[] }>(
        `/knowledge/suggest?q=${encodeURIComponent(subject + ' ' + description)}&category=${encodeURIComponent(category)}`
      )
        .then((res) => setKbSuggestions(res.recommendedKbArticles || []))
        .catch(() => {});
    }, 300);
    return () => clearTimeout(timer);
  }, [open, subject, description, category]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await apiRequest('/tickets', {
        method: 'POST',
        idempotencyKey: `ui-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        body: JSON.stringify({
          organizationId,
          subject,
          description,
          category,
          subcategory,
          priority,
          autoAssign,
          simulateCrmFailure
        })
      });
      setSubject('');
      setDescription('');
      onCreated();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create ticket');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Create Support Ticket</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Creates official ticket in Zoho Desk, computes SLA deadlines & runs auto-assignment
            </p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" /> {error}
            </div>
          )}

          {currentUser?.roleKey !== 'customer' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Customer Organization
              </label>
              <select
                value={organizationId}
                onChange={(e) => setOrganizationId(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              >
                {organizations.map((org) => (
                  <option key={org.id} value={org.id}>
                    {org.name} ({org.tier})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Subject *
            </label>
            <input
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g., VPN tunnel disconnects every 15 minutes or SAML login loop"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
            />
          </div>

          {kbSuggestions.length > 0 && (
            <div className="p-3 rounded-xl bg-blue-50/80 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-800 dark:text-blue-300 mb-2">
                <BookOpen className="w-4 h-4" /> Recommended Knowledge Articles (Self-Service Deflection)
              </div>
              <div className="space-y-1.5">
                {kbSuggestions.map((kb) => (
                  <div key={kb.id} className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-blue-100 dark:border-blue-900">
                    <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                      {kb.articleCode}: {kb.title}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">{kb.summary}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              >
                <option value="Networking">Networking</option>
                <option value="Application">Application</option>
                <option value="Security">Security</option>
                <option value="Cloud">Cloud</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Subcategory</label>
              <input
                value={subcategory}
                onChange={(e) => setSubcategory(e.target.value)}
                placeholder="VPN / SSO / REST API"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as 'Critical' | 'High' | 'Medium' | 'Low')}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              >
                <option value="Critical">Critical (15m / 4h)</option>
                <option value="High">High (30m / 8h)</option>
                <option value="Medium">Medium (4h / 24h)</option>
                <option value="Low">Low (8h / 48h)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Technical Description *
            </label>
            <textarea
              required
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe impact, error codes, reproduction steps, and affected users..."
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="space-y-1">
              <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={autoAssign}
                  onChange={(e) => setAutoAssign(e.target.checked)}
                  className="rounded border-slate-300"
                />
                <Sparkles className="w-3.5 h-3.5 text-blue-500" /> Auto-assign via Skill & Workload Engine
              </label>
              {currentUser?.roleKey === 'system_admin' && (
                <label className="flex items-center gap-2 text-xs text-amber-600 dark:text-amber-400">
                  <input
                    type="checkbox"
                    checked={simulateCrmFailure}
                    onChange={(e) => setSimulateCrmFailure(e.target.checked)}
                  />
                  Simulate Zoho CRM transient 503 (tests retry queue)
                </label>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 text-sm font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {submitting ? 'Creating in Desk...' : 'Submit Ticket'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
