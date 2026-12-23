import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Sparkles, Compass, CalendarClock } from 'lucide-react';
import BlurText from '../reactbits/BlurText';
import GlowButton from '../common/GlowButton';
import { RecruitmentStatusBadge } from '../common/StatusBadge';
import { formatDate } from '../../utils/format';

export default function HeroSection({ config }) {
  const navigate = useNavigate();
  const hero = config?.hero || {};
  const status = config?.status || 'CLOSED';
  const isOpen = status !== 'CLOSED';

  const scrollToDepartments = () => {
    const el = document.getElementById('departments');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section
      id="top"
      className="relative pt-14 sm:pt-24 pb-20 sm:pb-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto flex flex-col items-center text-center select-none"
    >
      {/* Top Brand Pill — mirrors PixelIT Registrations */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="inline-flex flex-wrap items-center justify-center gap-2.5 px-4 py-1.5 rounded-full glass-panel border-gradient-glow text-zinc-300 text-xs font-mono mb-6 shadow-xl"
      >
        <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
        <span className="font-semibold text-white">PIXELIT</span>
        <span className="text-zinc-600">•</span>
        <span className="text-indigo-300">{hero.badge || `Recruitments • ${config?.cycle || 'Current Cycle'}`}</span>
      </motion.div>

      {/* Live Backend Recruitment Status */}
      <motion.div
        initial={{ opacity: 0, y: -6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.08 }}
        className="mb-7 flex flex-wrap items-center justify-center gap-3"
      >
        <RecruitmentStatusBadge status={status} />
        {config?.closeDate && status !== 'CLOSED' && (
          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-zinc-400">
            <CalendarClock className="w-3.5 h-3.5 text-indigo-400" />
            <span>Closes {formatDate(config.closeDate)}</span>
          </span>
        )}
      </motion.div>

      {/* Headline */}
      <h1 className="text-4xl sm:text-6xl md:text-7xl font-black tracking-tight text-white max-w-5xl mx-auto leading-[1.06] mb-6 font-sans drop-shadow-2xl">
        <BlurText text={hero.headlineTop || 'BEYOND MEMBERSHIP.'} delay={0.1} />
        <br className="hidden sm:inline" />{' '}
        <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-300 via-purple-300 to-pink-300">
          {hero.headlineAccent || 'BUILD SOMETHING.'}
        </span>
      </h1>

      {/* Supporting copy */}
      <motion.p
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, delay: 0.2 }}
        className="text-base sm:text-lg text-zinc-300 max-w-2xl mx-auto mb-10 leading-relaxed"
      >
        {hero.subtitle ||
          'Join PixelIT. Collaborate with passionate minds, build meaningful experiences, and turn your ideas into impact.'}
      </motion.p>

      {/* CTAs */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, delay: 0.28 }}
        className="flex flex-col sm:flex-row items-center justify-center gap-4 w-full max-w-lg mx-auto"
      >
        <GlowButton
          onClick={() => navigate('/apply')}
          className="w-full sm:w-auto"
          innerClassName="px-7 py-3 text-sm"
        >
          <span>{isOpen ? hero.primaryCtaText || 'Apply Now' : 'View Application Status'}</span>
          <ArrowRight className="w-4 h-4" />
        </GlowButton>

        <button
          type="button"
          onClick={scrollToDepartments}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 hover:border-indigo-400/40 text-zinc-200 hover:text-white text-sm font-semibold transition-all cursor-pointer min-h-[46px]"
        >
          <Compass className="w-4 h-4 text-indigo-300" />
          <span>{hero.secondaryCtaText || 'Explore Departments'}</span>
        </button>
      </motion.div>
    </section>
  );
}
