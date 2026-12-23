import React from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowRight } from 'lucide-react';
import { useConfig } from '../context/ConfigContext';
import { LoadingSpinner } from '../components/common/LoadingState';
import HeroSection from '../components/home/HeroSection';
import AboutSection from '../components/home/AboutSection';
import DepartmentsSection from '../components/home/DepartmentsSection';
import ProcessSection from '../components/home/ProcessSection';
import ApplicantStatusBoard from '../components/home/ApplicantStatusBoard';
import BenefitsSection from '../components/home/BenefitsSection';
import FaqSection from '../components/home/FaqSection';
import GlowButton from '../components/common/GlowButton';

export default function HomePage() {
  const { config, departments, faqs, loading, error, refresh } = useConfig();

  if (loading && !config) {
    return <LoadingSpinner label="Loading PixelIT Recruitments..." />;
  }

  if (error && !config) {
    return (
      <div className="max-w-lg mx-auto px-4 py-24 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-red-950/60 border border-red-800/50 text-red-300 flex items-center justify-center mx-auto">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h1 className="text-xl font-bold text-white font-mono uppercase">Service Unavailable</h1>
        <p className="text-xs sm:text-sm text-zinc-400">{error}</p>
        <button
          type="button"
          onClick={() => refresh()}
          className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-mono font-bold text-white cursor-pointer"
        >
          Retry
        </button>
      </div>
    );
  }

  const recruitmentOpen = config?.status !== 'CLOSED';

  return (
    <div className="relative overflow-hidden text-zinc-100">
      <HeroSection config={config} />

      {/* Below the hero divider line: dim Galaxy from 40% down to 5% effective brightness for crisp readability */}
      <div className="border-t border-zinc-800/80 bg-[#030305]/[0.875]">
        <AboutSection config={config} />
        <DepartmentsSection
          departments={departments}
          loading={loading}
          recruitmentOpen={recruitmentOpen}
        />
        <ProcessSection stages={config?.processStages || []} />
        <ApplicantStatusBoard />
        <BenefitsSection benefits={config?.benefits || []} />
        <FaqSection faqs={faqs} />

        {/* Bottom CTA */}
        <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="rounded-3xl glass-panel border-gradient-glow p-8 sm:p-12 text-center relative overflow-hidden">
            <div className="absolute -top-24 -right-24 w-56 h-56 rounded-full bg-indigo-600/20 blur-3xl pointer-events-none" />
            <div className="absolute -bottom-24 -left-24 w-56 h-56 rounded-full bg-purple-600/20 blur-3xl pointer-events-none" />
            <h2 className="text-2xl sm:text-4xl font-black text-white tracking-tight mb-3 relative">
              Ready to build with PixelIT?
            </h2>
            <p className="text-xs sm:text-sm text-zinc-300 max-w-xl mx-auto mb-7 relative">
              {recruitmentOpen
                ? 'Submit your application in a few minutes and track every update securely.'
                : 'This cycle is currently closed. Already applied? Track your status securely anytime.'}
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 relative">
              <Link to={recruitmentOpen ? '/apply' : '/track'}>
                <GlowButton innerClassName="px-7 py-3">
                  <span>{recruitmentOpen ? 'Start Application' : 'Track Status'}</span>
                  <ArrowRight className="w-4 h-4" />
                </GlowButton>
              </Link>
              {recruitmentOpen && (
                <Link
                  to="/track"
                  className="px-6 py-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-xs font-mono font-semibold text-zinc-200 transition-colors"
                >
                  Track Existing Application
                </Link>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
