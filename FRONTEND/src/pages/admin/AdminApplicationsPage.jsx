import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Download, ChevronLeft, ChevronRight, Eye, Loader2 } from 'lucide-react';
import { adminService } from '../../services/adminService';
import { useAuth } from '../../context/AuthContext';
import { ApplicationStatusBadge } from '../../components/common/StatusBadge';
import { APPLICATION_STATUS_META, formatDate } from '../../utils/format';

export default function AdminApplicationsPage() {
  const { admin } = useAuth();
  const canExport = admin?.role === 'superadmin' || admin?.role === 'admin';

  const [departments, setDepartments] = useState([]);
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);

  const [filters, setFilters] = useState({
    search: '',
    department: '',
    status: '',
    academicYear: '',
    dateFrom: '',
    dateTo: '',
    page: 1,
    limit: 20,
  });

  useEffect(() => {
    adminService
      .listDepartments()
      .then((res) => setDepartments(res.data || []))
      .catch(() => {});
  }, []);

  const fetchApps = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminService.listApplications(filters);
      setItems(res.data?.items || []);
      setPagination(res.data?.pagination || { page: 1, limit: 20, total: 0, totalPages: 1 });
    } catch (err) {
      setError(err.message || 'Failed to load applications.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    const t = setTimeout(fetchApps, 200);
    return () => clearTimeout(t);
  }, [fetchApps]);

  const setFilter = (k, v) => setFilters((prev) => ({ ...prev, [k]: v, page: 1 }));

  const handleExport = async () => {
    setExporting(true);
    try {
      await adminService.downloadCsv(filters);
    } catch (err) {
      setError(err.message);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white font-mono uppercase tracking-tight">
            Applications
          </h1>
          <p className="text-xs text-zinc-400 font-mono mt-1">
            {pagination.total} total matching record{pagination.total === 1 ? '' : 's'}
          </p>
        </div>
        {canExport && (
          <button
            type="button"
            disabled={exporting}
            onClick={handleExport}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-xs font-mono font-bold text-white cursor-pointer self-start"
          >
            {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            <span>Export CSV</span>
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="p-4 sm:p-5 rounded-2xl glass-panel border border-zinc-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
        <div className="lg:col-span-2 relative">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search name, email, ref ID, reg no..."
            value={filters.search}
            onChange={(e) => setFilter('search', e.target.value)}
            className="w-full pl-9 pr-3 py-2.5 rounded-xl minimal-input text-xs"
          />
        </div>

        <select
          value={filters.department}
          onChange={(e) => setFilter('department', e.target.value)}
          className="px-3 py-2.5 rounded-xl minimal-input text-xs"
        >
          <option value="">All Domains</option>
          {departments.map((d) => (
            <option key={d.id} value={d.id}>{d.name}</option>
          ))}
        </select>

        <select
          value={filters.status}
          onChange={(e) => setFilter('status', e.target.value)}
          className="px-3 py-2.5 rounded-xl minimal-input text-xs"
        >
          <option value="">All Statuses</option>
          {Object.entries(APPLICATION_STATUS_META).map(([k, m]) => (
            <option key={k} value={k}>{m.label}</option>
          ))}
        </select>

        <select
          value={filters.academicYear}
          onChange={(e) => setFilter('academicYear', e.target.value)}
          className="px-3 py-2.5 rounded-xl minimal-input text-xs"
        >
          <option value="">All Years</option>
          {['1st Year', '2nd Year'].map((y) => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>

        <input
          type="date"
          value={filters.dateFrom}
          onChange={(e) => setFilter('dateFrom', e.target.value)}
          title="Submitted from date"
          className="px-3 py-2.5 rounded-xl minimal-input text-xs"
        />
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-950/60 border border-red-800/50 text-xs text-red-200">
          {error}
        </div>
      )}

      {/* Table */}
      <div className="rounded-3xl glass-panel border border-zinc-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-zinc-800 bg-zinc-950/80 text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                <th className="py-3.5 px-4">Reference</th>
                <th className="py-3.5 px-4">Candidate</th>
                <th className="py-3.5 px-4">Preference</th>
                <th className="py-3.5 px-4">Year</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Submitted</th>
                <th className="py-3.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-zinc-400">
                    <Loader2 className="w-5 h-5 animate-spin inline mr-2 text-indigo-400" />
                    Loading applications...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-zinc-500">
                    No applications match your current filters.
                  </td>
                </tr>
              ) : (
                items.map((a) => (
                  <tr key={a.applicationId} className="hover:bg-white/[0.025] transition-colors">
                    <td className="py-3.5 px-4 font-mono text-indigo-300 font-semibold whitespace-nowrap">
                      {a.applicationId}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-white">{a.fullName}</div>
                      <div className="text-[11px] text-zinc-400 font-mono">{a.registerNumber}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="text-zinc-200">{a.firstDepartmentName}</div>
                      {a.evaluatorName && (
                        <div className="text-[10px] font-mono text-indigo-300/90 mt-0.5">
                          Eval: {a.evaluatorName}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-zinc-300 whitespace-nowrap">{a.academicYear}</td>
                    <td className="py-3.5 px-4">
                      <ApplicationStatusBadge status={a.status} />
                    </td>
                    <td className="py-3.5 px-4 text-zinc-400 whitespace-nowrap font-mono">
                      {formatDate(a.submittedAt)}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <Link
                        to={`/admin/applications/${encodeURIComponent(a.applicationId)}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/[0.05] hover:bg-indigo-600/30 border border-white/10 text-zinc-200 text-[11px] font-mono transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>View</span>
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-4 py-3 border-t border-zinc-800/80 flex items-center justify-between text-xs font-mono text-zinc-400">
          <span>
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => setFilters((p) => ({ ...p, page: Math.max(1, p.page - 1) }))}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Prev
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => setFilters((p) => ({ ...p, page: p.page + 1 }))}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 disabled:opacity-40 cursor-pointer"
            >
              Next
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
