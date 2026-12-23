import React from 'react';
import { GitBranch } from 'lucide-react';

export default function ProcessSection({ stages = [] }) {
  if (!stages.length) return null;

  return (
    <section
      id="process"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 border-t border-zinc-800/80"
    >
      <div className="max-w-2xl mb-10">
        <div className="inline-flex items-center gap-2 text-indigo-300 text-xs font-mono uppercase tracking-wider mb-3">
          <GitBranch className="w-3.5 h-3.5" />
          <span>How It Works</span>
        </div>
        <h2 className="text-2xl sm:text-3xl font-black text-white font-mono uppercase tracking-tight">
          Recruitment Process
        </h2>
        <p className="text-xs sm:text-sm text-zinc-400 mt-2">
          A transparent selection journey designed to discover curiosity, craft, and team spirit.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {stages.map((stage) => (
          <div
            key={stage.stepNumber}
            className="p-6 rounded-3xl minimal-card border border-zinc-800 hover:border-indigo-500/40 transition-colors"
          >
            <div className="flex items-center justify-between mb-4">
              <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600/30 to-purple-600/20 border border-indigo-500/40 text-xs font-mono font-bold text-indigo-200">
                {String(stage.stepNumber).padStart(2, '0')}
              </span>
              {stage.timeline && (
                <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 px-2.5 py-1 rounded-full bg-zinc-950 border border-zinc-800">
                  {stage.timeline}
                </span>
              )}
            </div>
            <h3 className="text-base font-bold text-white font-mono uppercase tracking-tight mb-2">
              {stage.title}
            </h3>
            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">{stage.description}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
