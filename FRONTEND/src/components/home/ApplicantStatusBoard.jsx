import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, Award, Clock, CheckCircle2, Search, RefreshCw } from 'lucide-react';
import { publicService } from '../../services/publicService';
import { ApplicationStatusBadge } from '../common/StatusBadge';

const GROUPS = [
  {
    key: 'SELECTED',
    label: 'Selected',
    icon: Award,
    statuses: ['SELECTED'],
    badgeClass: 'bg-emerald-950/70 text-emerald-300 border-emerald-700/60',
    cardClass: 'border-emerald-700/50 bg-emerald-950/25',
    emptyText: 'No candidates selected yet.',
  },
  {
    key: 'INTERVIEW',
    label: 'Shortlisted / Interview',
    icon: CheckCircle2,
    statuses: ['SHORTLISTED', 'INTERVIEW_SCHEDULED'],
    badgeClass: 'bg-purple-950/70 text-purple-300 border-purple-700/50',
    cardClass: 'border-purple-800/40 bg-purple-950/15',
    emptyText: 'No candidates in shortlist or interview stage yet.',
  },
  {
    key: 'UNDER_PROCESS',
    label: 'Under Process',
    icon: Clock,
    statuses: ['SUBMITTED', 'UNDER_REVIEW'],
    badgeClass: 'bg-cyan-950/60 text-cyan-300 border-cyan-800/50',
    cardClass: 'border-zinc-800 bg-white/[0.02]',
    emptyText: 'No applications currently under process.',
  },
  {
    key: 'WAITLISTED',
    label: 'Waitlisted',
    icon: Users,
    statuses: ['WAITLISTED'],
    badgeClass: 'bg-amber-950/60 text-amber-300 border-amber-800/50',
    cardClass: 'border-amber-800/40 bg-amber-950/15',
    emptyText: 'No waitlisted candidates.',
  },
];

export default function ApplicantStatusBoard() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('ALL');
  const [query, setQuery] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const data = await publicService.getApplicantsStatus();
      setItems(Array.isArray(data) ? data : []);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((a) => {
      if (!q) return true;
      return (
        a.fullName.toLowerCase().includes(q) ||
        a.domain.toLowerCase().includes(q)
      );
    });
  }, [items, query]);

  const grouped = useMemo(() => {
    const map = {};
    for (const g of GROUPS) {
      map[g.key] = filtered.filter((a) => g.statuses.includes(a.status));
    }
    return map;
  }, [filtered]);

  const visibleGroups = activeTab === 'ALL' ? GROUPS : GROUPS.filter((g) => g.key === activeTab);

  if (!loading && items.length === 0) return null;

  return (
    <section
      id="status-board"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 border-t border-zinc-800/80"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <div className="inline-flex items-center gap-2 text-indigo-300 text-xs font-mono uppercase tracking-wider mb-2">
            <Users className="w-4 h-4" />
            <span>Live Recruitment Board</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-white font-mono uppercase tracking-tight">
            Applicant Status
          </h2>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1.5">
            Live status grouped by stage. For full details,{' '}
            <Link to="/track" className="text-indigo-300 hover:text-white underline underline-offset-2">
              track with your college email or register number
            </Link>
            .
          </p>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-56">
            <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name or domain..."
              className="w-full pl-8 pr-3 py-2 rounded-xl minimal-input text-xs"
            />
          </div>
          <button
            type="button"
            onClick={load}
            aria-label="Refresh applicant status"
            className="p-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-zinc-300 hover:text-white cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap gap-2 mb-6">
        <button
          type="button"
          onClick={() => setActiveTab('ALL')}
          className={`px-3.5 py-1.5 rounded-full text-xs font-mono font-bold border transition-colors cursor-pointer ${
            activeTab === 'ALL'
              ? 'bg-indigo-600 text-white border-indigo-500'
              : 'bg-zinc-900/70 text-zinc-400 border-zinc-800 hover:text-white'
          }`}
        >
          All ({filtered.length})
        </button>
        {GROUPS.map((g) => (
          <button
            key={g.key}
            type="button"
            onClick={() => setActiveTab(g.key)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-mono font-bold border transition-colors cursor-pointer ${
              activeTab === g.key
                ? g.badgeClass
                : 'bg-zinc-900/70 text-zinc-400 border-zinc-800 hover:text-white'
            }`}
          >
            {g.label} ({(grouped[g.key] || []).length})
          </button>
        ))}
      </div>

      {/* Grouped Applicant Lists */}
      <div className="space-y-6">
        {visibleGroups.map((g) => {
          const Icon = g.icon;
          const list = grouped[g.key] || [];
          if (activeTab === 'ALL' && g.key === 'WAITLISTED' && list.length === 0) return null;

          return (
            <div key={g.key} className="space-y-3">
              <div className="flex items-center gap-2">
                <Icon className="w-4 h-4 text-zinc-300" />
                <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-200">
                  {g.label}
                </h3>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono border ${g.badgeClass}`}>
                  {list.length}
                </span>
              </div>

              {list.length === 0 ? (
                <div className="p-5 rounded-2xl border border-zinc-800/80 bg-zinc-950/40 text-xs text-zinc-500">
                  {g.emptyText}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {list.map((person) => (
                    <div
                      key={person.id}
                      className={`p-4 rounded-2xl border flex items-center justify-between gap-3 ${g.cardClass}`}
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-white truncate">
                          {person.fullName}
                        </div>
                        <div className="text-[11px] font-mono text-zinc-400 truncate mt-0.5">
                          {person.domain}
                        </div>
                      </div>
                      <ApplicationStatusBadge status={person.status} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
