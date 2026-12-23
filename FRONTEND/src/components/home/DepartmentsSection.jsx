import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Layers, ChevronRight, X, CheckCircle2 } from 'lucide-react';
import SpotlightCard from '../reactbits/SpotlightCard';
import { CardSkeletonGrid } from '../common/LoadingState';
import { getDynamicIcon } from '../../utils/icons';

export default function DepartmentsSection({ departments = [], loading = false, recruitmentOpen = true }) {
  const navigate = useNavigate();
  const [selected, setSelected] = useState(null);

  return (
    <section
      id="departments"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 border-t border-zinc-800/80"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Layers className="w-5 h-5 text-indigo-400" />
            <h2 className="text-2xl sm:text-3xl font-black text-white font-mono uppercase tracking-tight">
              Open Domains
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-zinc-400 font-mono">
            Explore teams and responsibilities currently managed by PixelIT.
          </p>
        </div>
      </div>

      {loading ? (
        <CardSkeletonGrid count={6} />
      ) : departments.length === 0 ? (
        <div className="p-12 rounded-3xl glass-panel border border-zinc-800 text-center space-y-2">
          <h3 className="text-base font-bold text-white font-mono uppercase">
            No Domains Listed Yet
          </h3>
          <p className="text-xs text-zinc-400 max-w-md mx-auto">
            Administrators have not activated domains for this cycle yet. Please check back shortly.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {departments.map((dept) => {
            const Icon = getDynamicIcon(dept.icon, Layers);
            const canApply = recruitmentOpen && dept.acceptingApplications;
            return (
              <SpotlightCard key={dept.id} className="p-6 flex flex-col justify-between h-full">
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="w-11 h-11 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-300">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider border ${
                        dept.acceptingApplications
                          ? 'bg-emerald-950/70 text-emerald-300 border-emerald-800/50'
                          : 'bg-red-950/70 text-red-300 border-red-800/50'
                      }`}
                    >
                      {dept.acceptingApplications ? '● Accepting' : '● Closed'}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-lg font-extrabold text-white font-mono uppercase tracking-tight">
                      {dept.name}
                    </h3>
                    <p className="text-xs text-zinc-400 mt-1.5 leading-relaxed">
                      {dept.tagline || dept.description}
                    </p>
                  </div>
                </div>

                <div className="pt-5 mt-5 border-t border-zinc-800/80">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setSelected(dept)}
                      className="flex-1 min-h-[42px] px-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 text-zinc-200 text-xs font-mono font-semibold transition-colors cursor-pointer"
                    >
                      Details
                    </button>
                    <button
                      type="button"
                      disabled={!canApply}
                      onClick={() => navigate(`/apply?dept=${encodeURIComponent(dept.id)}`)}
                      className={`flex-1 min-h-[42px] px-3 rounded-xl text-xs font-mono font-bold transition-all inline-flex items-center justify-center gap-1 ${
                        canApply
                          ? 'bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer shadow-lg shadow-indigo-950'
                          : 'bg-zinc-800/80 text-zinc-500 cursor-not-allowed border border-zinc-800'
                      }`}
                    >
                      <span>{canApply ? 'Apply' : 'Closed'}</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </SpotlightCard>
            );
          })}
        </div>
      )}

      {/* Department Details Modal */}
      <AnimatePresence>
        {selected && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[150] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setSelected(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-3xl bg-[#0a0a10] border border-zinc-800 border-gradient-glow p-6 sm:p-8 shadow-2xl space-y-6"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-widest text-indigo-300">
                    Domain Overview
                  </span>
                  <h3 className="text-2xl font-black text-white font-mono uppercase mt-1">
                    {selected.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  aria-label="Close modal"
                  className="p-2 rounded-xl bg-white/[0.05] text-zinc-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-sm text-zinc-300 leading-relaxed">{selected.description}</p>

              {selected.responsibilities?.length > 0 && (
                <div>
                  <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-200 mb-2.5">
                    Responsibilities
                  </h4>
                  <ul className="space-y-2">
                    {selected.responsibilities.map((r, i) => (
                      <li key={i} className="flex items-start gap-2 text-xs sm:text-sm text-zinc-300">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        <span>{r}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {selected.skills?.length > 0 && (
                <div>
                  <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-200 mb-2">
                    Skills & Interests
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {selected.skills.map((s) => (
                      <span
                        key={s}
                        className="px-2.5 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] font-mono text-cyan-300"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {selected.eligibility && (
                <div className="p-4 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-xs text-indigo-200">
                  <strong className="font-mono uppercase tracking-wider text-[10px] block mb-1 text-indigo-300">
                    Eligibility
                  </strong>
                  {selected.eligibility}
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="px-5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-mono text-zinc-300 hover:text-white cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  disabled={!recruitmentOpen || !selected.acceptingApplications}
                  onClick={() => {
                    const id = selected.id;
                    setSelected(null);
                    navigate(`/apply?dept=${encodeURIComponent(id)}`);
                  }}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-xs font-mono font-bold text-white cursor-pointer"
                >
                  Apply for {selected.name}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
