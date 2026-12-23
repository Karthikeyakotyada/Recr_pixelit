import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, Clock, CheckCircle2, CalendarClock, Award, XCircle, ArrowRight, RefreshCw } from 'lucide-react';
import { adminService } from '../../services/adminService';
import { LoadingSpinner } from '../../components/common/LoadingState';
import { ApplicationStatusBadge } from '../../components/common/StatusBadge';
import { formatDateTime } from '../../utils/format';

export default function AdminOverviewPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminService.getStats();
      setStats(res.data);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard metrics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) return <LoadingSpinner label="Loading Dashboard Overview..." />;
  if (error) {
    return (
      <div className="p-8 rounded-3xl glass-panel border border-red-800/50 text-center space-y-3">
        <p className="text-sm text-red-300">{error}</p>
        <button onClick={load} className="px-4 py-2 rounded-xl bg-indigo-600 text-xs font-mono font-bold text-white cursor-pointer">
          Retry
        </button>
      </div>
    );
  }

  const s = stats?.byStatus || {};
  const cards = [
    { label: 'Total Applications', value: stats?.total || 0, icon: Users, accent: 'text-white' },
    { label: 'New / Submitted', value: s.SUBMITTED || 0, icon: Clock, accent: 'text-indigo-300' },
    { label: 'Under Review', value: s.UNDER_REVIEW || 0, icon: Clock, accent: 'text-cyan-300' },
    { label: 'Shortlisted', value: s.SHORTLISTED || 0, icon: CheckCircle2, accent: 'text-purple-300' },
    { label: 'Interviews', value: s.INTERVIEW_SCHEDULED || 0, icon: CalendarClock, accent: 'text-blue-300' },
    { label: 'Selected', value: s.SELECTED || 0, icon: Award, accent: 'text-emerald-300' },
    { label: 'Not Selected', value: s.NOT_SELECTED || 0, icon: XCircle, accent: 'text-red-300' },
  ];

  const maxDept = Math.max(1, ...(stats?.byDepartment || []).map((d) => d.total));

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-white font-mono uppercase tracking-tight">
            Dashboard Overview
          </h1>
          <p className="text-xs text-zinc-400 mt-1 font-mono">
            Live recruitment pipeline metrics stored in MongoDB.
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-xs font-mono text-zinc-200 cursor-pointer self-start"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh</span>
        </button>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="p-5 rounded-2xl glass-panel border border-zinc-800 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                  {c.label}
                </span>
                <Icon className={`w-4 h-4 ${c.accent}`} />
              </div>
              <div className={`text-3xl font-black font-mono ${c.accent}`}>{c.value}</div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Department Breakdown */}
        <div className="p-6 rounded-3xl glass-panel border border-zinc-800 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white font-mono uppercase tracking-wider">
              Department Statistics
            </h2>
            <Link to="/admin/departments" className="text-[11px] font-mono text-indigo-300 hover:text-white">
              Manage
            </Link>
          </div>
          {(stats?.byDepartment || []).length === 0 ? (
            <p className="text-xs text-zinc-500 py-6 text-center">No applications received yet.</p>
          ) : (
            <div className="space-y-3.5">
              {stats.byDepartment.map((d) => (
                <div key={d.department} className="space-y-1.5">
                  <div className="flex justify-between text-xs font-mono">
                    <span className="text-zinc-200">{d.department}</span>
                    <span className="text-zinc-400">
                      <strong className="text-white">{d.total}</strong> total • {d.selected} selected
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-zinc-950 border border-zinc-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-purple-400 to-emerald-400"
                      style={{ width: `${Math.round((d.total / maxDept) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Applications */}
        <div className="p-6 rounded-3xl glass-panel border border-zinc-800 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white font-mono uppercase tracking-wider">
              Recent Applications
            </h2>
            <Link
              to="/admin/applications"
              className="inline-flex items-center gap-1 text-[11px] font-mono text-indigo-300 hover:text-white"
            >
              <span>View All</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          {(stats?.recentApplications || []).length === 0 ? (
            <p className="text-xs text-zinc-500 py-6 text-center">No applications yet.</p>
          ) : (
            <div className="space-y-2.5">
              {stats.recentApplications.map((a) => (
                <Link
                  key={a.applicationId}
                  to={`/admin/applications/${encodeURIComponent(a.applicationId)}`}
                  className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-white/[0.025] hover:bg-white/[0.05] border border-zinc-800/80 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white truncate">{a.fullName}</div>
                    <div className="text-[10px] font-mono text-zinc-400 truncate">
                      {a.applicationId} • {a.department} • {formatDateTime(a.submittedAt)}
                    </div>
                  </div>
                  <ApplicationStatusBadge status={a.status} />
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
