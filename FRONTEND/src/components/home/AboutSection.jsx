import React from 'react';
import { Target, Eye, CheckCircle2, Sparkles } from 'lucide-react';
import SpotlightCard from '../reactbits/SpotlightCard';

export default function AboutSection({ config }) {
  const about = config?.about || {};
  const highlights = about.highlights || [];

  return (
    <section
      id="about"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16"
    >
      <div className="max-w-3xl mb-10">
        <div className="inline-flex items-center gap-2 text-indigo-300 text-xs font-mono uppercase tracking-wider mb-3">
          <Sparkles className="w-3.5 h-3.5" />
          <span>About PixelIT</span>
        </div>
        <h2 className="text-2xl sm:text-4xl font-black text-white font-mono uppercase tracking-tight">
          {about.title || 'Who We Are'}
        </h2>
        <p className="text-sm sm:text-base text-zinc-300 mt-3 leading-relaxed">
          {about.description}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <SpotlightCard className="p-6 sm:p-7">
          <div className="w-10 h-10 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-300 mb-4">
            <Target className="w-5 h-5" />
          </div>
          <h3 className="text-base font-extrabold text-white font-mono uppercase tracking-tight mb-2">
            Our Mission
          </h3>
          <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">{about.mission}</p>
        </SpotlightCard>

        <SpotlightCard className="p-6 sm:p-7">
          <div className="w-10 h-10 rounded-xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-300 mb-4">
            <Eye className="w-5 h-5" />
          </div>
          <h3 className="text-base font-extrabold text-white font-mono uppercase tracking-tight mb-2">
            Our Vision
          </h3>
          <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">{about.vision}</p>
        </SpotlightCard>

        <SpotlightCard className="p-6 sm:p-7">
          <h3 className="text-base font-extrabold text-white font-mono uppercase tracking-tight mb-4">
            What We Do
          </h3>
          <ul className="space-y-3">
            {highlights.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2.5 text-xs sm:text-sm text-zinc-300">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </SpotlightCard>
      </div>
    </section>
  );
}
