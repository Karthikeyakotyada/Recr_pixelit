import React, { useEffect, useState } from 'react';
import { RefreshCw, Bell } from 'lucide-react';
import { adminService } from '../../services/adminService';
import { LoadingSpinner } from '../../components/common/LoadingState';
import Toast from '../../components/common/Toast';
import { formatDateTime } from '../../utils/format';

export default function AdminNotificationsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState({ message: '', type: 'success' });

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast({ message: '', type: 'success' }), 3500);
  };

  const load = async () => {
    setLoading(true);
    try {
      const res = await adminService.listNotifications();
      setItems(res.data || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const retry = async (id) => {
    try {
      const res = await adminService.retryNotification(id);
      showToast(res.message);
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return <LoadingSpinner label="Loading Notification Log..." />;

  const statusStyle = (status) => {
    if (status === 'SENT') return 'text-emerald-300 bg-emerald-950/60 border-emerald-800/50';
    if (status === 'FAILED') return 'text-red-300 bg-red-950/60 border-red-800/50';
    if (status === 'SKIPPED_UNCONFIGURED') return 'text-amber-300 bg-amber-950/60 border-amber-800/50';
    return 'text-indigo-300 bg-indigo-500/10 border-indigo-500/30';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-white font-mono uppercase tracking-tight">
            Notifications
          </h1>
          <p className="text-xs text-zinc-400 font-mono mt-1">
            Idempotent delivery log for candidate emails. Failed notifications never block submissions.
          </p>
        </div>
        <button
          type="button"
          onClick={() => retry('failed-batch')}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-mono font-bold text-white cursor-pointer self-start"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Retry Failed</span>
        </button>
      </div>

      {items.length === 0 ? (
        <div className="p-12 rounded-3xl glass-panel border border-zinc-800 text-center space-y-2">
          <Bell className="w-7 h-7 text-indigo-400 mx-auto" />
          <p className="text-xs text-zinc-400 font-mono">No notifications recorded yet.</p>
        </div>
      ) : (
        <div className="rounded-3xl glass-panel border border-zinc-800 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-800 bg-zinc-950/80 text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                  <th className="py-3 px-4">Recipient</th>
                  <th className="py-3 px-4">Event</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Attempts</th>
                  <th className="py-3 px-4">Time</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70">
                {items.map((n) => (
                  <tr key={n.id}>
                    <td className="py-3 px-4 font-mono text-zinc-200">{n.recipientEmail}</td>
                    <td className="py-3 px-4 text-zinc-300">{n.eventType}</td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border ${statusStyle(n.status)}`}>
                        {n.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-zinc-400">{n.attempts}</td>
                    <td className="py-3 px-4 font-mono text-zinc-500 whitespace-nowrap">{formatDateTime(n.createdAt)}</td>
                    <td className="py-3 px-4 text-right">
                      {n.status !== 'SENT' && (
                        <button
                          type="button"
                          onClick={() => retry(n.id)}
                          className="px-2.5 py-1 rounded-lg bg-white/[0.05] hover:bg-indigo-600/30 border border-white/10 text-[11px] font-mono text-zinc-200 cursor-pointer"
                        >
                          Retry
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />
    </div>
  );
}
