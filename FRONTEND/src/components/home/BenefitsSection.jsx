import React from 'react';
import { Sparkles } from 'lucide-react';
import SpotlightCard from '../reactbits/SpotlightCard';
import { getDynamicIcon } from '../../utils/icons';

export default function BenefitsSection({ benefits = [] }) {
  if (!benefits.length) return null;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 border-t border-zinc-800/80">
      <div className="max-w-2xl mb-10">
        <div className="inline-flex items-center gap-2 text-indigo-300 text-xs font-mono uppercase tracking-wider mb-3">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Why Join PixelIT</span>
        </div>
        <h2 className="text-2xl sm:text-3xl font-black text-white font-mono uppercase tracking-tight">
          Benefits of Joining
        </h2>
        <p className="text-xs sm:text-sm text-zinc-400 mt-2">
          Real responsibilities, mentorship, and opportunities that compound across your college journey.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {benefits.map((b, idx) => {
          const Icon = getDynamicIcon(b.icon, Sparkles);
          return (
            <SpotlightCard key={`${b.title}-${idx}`} className="p-6">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-500/20 to-pink-500/15 border border-white/10 flex items-center justify-center text-indigo-300 mb-4">
                <Icon className="w-5 h-5" />
              </div>
              <h3 className="text-sm sm:text-base font-bold text-white font-mono uppercase tracking-tight mb-2">
                {b.title}
              </h3>
              <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">{b.description}</p>
            </SpotlightCard>
          );
        })}
      </div>
    </section>
  );
}
