import React, { useEffect, useState } from 'react';
import { ClipboardList, CheckCircle2, Clock } from 'lucide-react';
import { apiRequest } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import { LoadingSkeleton, StatusBadge } from '../components/common/Badges';

interface CatalogItem {
  id: string;
  service: string;
  title: string;
  slaHours: number;
  approvalRequired: boolean;
  category: string;
}

interface ServiceRequest {
  id: string;
  requestNumber: string;
  title: string;
  service: string;
  justification: string;
  status: string;
  approvedBy: string | null;
  createdAt: string;
}

export const ServiceCataloguePage: React.FC = () => {
  const { currentUser } = useAuth();
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [selectedItemId, setSelectedItemId] = useState('');
  const [justification, setJustification] = useState('');
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ items: CatalogItem[]; requests: ServiceRequest[] }>('/service-catalogue');
      setItems(res.items);
      setRequests(res.requests);
      if (!selectedItemId && res.items[0]) setSelectedItemId(res.items[0].id);
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Failed to load service catalogue.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?.id]);

  const canApprove = ['system_admin', 'support_team_lead'].includes(currentUser?.roleKey || '');

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItemId || !justification.trim()) return;
    setErrMsg(null);
    try {
      await apiRequest('/service-catalogue/requests', {
        method: 'POST',
        body: JSON.stringify({ catalogItemId: selectedItemId, justification })
      });
      setJustification('');
      setMsg('Service request submitted.');
      await loadData();
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Failed to submit service request.');
    }
  };

  const handleDecision = async (id: string, decision: 'Approved' | 'Rejected') => {
    setErrMsg(null);
    try {
      await apiRequest(`/service-catalogue/requests/${id}/decision`, {
        method: 'PATCH',
        body: JSON.stringify({ decision })
      });
      await loadData();
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Failed to process request decision.');
    }
  };

  if (loading) return <LoadingSkeleton rows={5} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <ClipboardList className="w-5 h-5 text-blue-600" /> IT Service Catalogue &amp; Request Fulfilment
        </h1>
        <p className="text-xs text-slate-500">
          Predefined IT requests (Accounts, VPN, Hardware, Access, MFA, Servers) with approval workflows
        </p>
      </div>

      {errMsg && (
        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 text-xs">
          {errMsg}
        </div>
      )}
      {msg && (
        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {msg}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        {items.map((item) => (
          <button
            key={item.id}
            onClick={() => setSelectedItemId(item.id)}
            className={`text-left p-4 rounded-xl border transition ${
              selectedItemId === item.id
                ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40'
                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/50'
            }`}
          >
            <span className="text-[10px] font-bold uppercase text-blue-600">{item.service}</span>
            <p className="mt-1 font-bold text-slate-900 dark:text-white">{item.title}</p>
            <p className="mt-1 text-slate-500 flex items-center gap-1">
              <Clock className="w-3 h-3" /> SLA: {item.slaHours}h · {item.approvalRequired ? 'Approval' : 'Auto'}
            </p>
          </button>
        ))}
      </div>

      <form onSubmit={handleRequest} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3 text-xs">
        <h2 className="text-sm font-bold">Submit Selected Service Request</h2>
        <div className="flex flex-wrap gap-3">
          <select
            value={selectedItemId}
            onChange={(e) => setSelectedItemId(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
          >
            {items.map((i) => (
              <option key={i.id} value={i.id}>{i.service} — {i.title}</option>
            ))}
          </select>
          <input
            required
            value={justification}
            onChange={(e) => setJustification(e.target.value)}
            placeholder="Business justification / target user / duration..."
            className="flex-1 min-w-[220px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
          />
          <button type="submit" className="px-4 py-2 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700">
            Request Fulfilment
          </button>
        </div>
      </form>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800">
            <tr>
              <th className="py-3 px-4">Request #</th>
              <th className="py-3 px-4">Service &amp; Item</th>
              <th className="py-3 px-4">Justification</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {requests.map((r) => (
              <tr key={r.id}>
                <td className="py-2.5 px-4 font-mono font-bold text-blue-600">{r.requestNumber}</td>
                <td className="py-2.5 px-4">
                  <p className="font-semibold">{r.title}</p>
                  <p className="text-[11px] text-slate-500">{r.service}</p>
                </td>
                <td className="py-2.5 px-4 text-slate-600 dark:text-slate-300">{r.justification}</td>
                <td className="py-2.5 px-4"><StatusBadge status={r.status === 'Fulfilled' ? 'Approved' : r.status} /></td>
                <td className="py-2.5 px-4">
                  {canApprove && r.status === 'Pending Approval' && (
                    <div className="flex gap-1.5">
                      <button onClick={() => handleDecision(r.id, 'Approved')} className="px-2.5 py-1 rounded bg-emerald-600 text-white font-semibold">
                        Approve
                      </button>
                      <button onClick={() => handleDecision(r.id, 'Rejected')} className="px-2.5 py-1 rounded border border-slate-300">
                        Reject
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
