import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, ArrowRight, Search } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import GlowButton from '../common/GlowButton';

const SECTION_LINKS = [
  { label: 'Home', hash: 'top' },
  { label: 'About', hash: 'about' },
  { label: 'Departments', hash: 'departments' },
  { label: 'Process', hash: 'process' },
  { label: 'FAQ', hash: 'faq' },
];

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const handleNav = (hash) => {
    setMobileOpen(false);
    if (hash === 'top') {
      if (location.pathname !== '/') {
        navigate('/');
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

    const scrollToEl = () => {
      const el = document.getElementById(hash);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    if (location.pathname === '/') {
      scrollToEl();
    } else {
      navigate('/');
      setTimeout(scrollToEl, 120);
    }
  };

  return (
    <header className="sticky top-0 w-full z-[100] bg-black/60 backdrop-blur-md border-b border-white/10 transition-all select-none">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand Logo — exact match to PixelIT Registrations */}
          <Link to="/" className="flex items-center gap-3 group shrink-0">
            <div className="w-8 h-8 rounded-full overflow-hidden border border-zinc-700/80 p-0.5 bg-zinc-900 shrink-0 group-hover:border-indigo-400/70 transition-colors">
              <img
                src="/logo.jpeg"
                alt="PixelIT Logo"
                className="w-full h-full object-cover rounded-full"
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-base font-bold tracking-tight text-white font-sans">
                PIXELIT
              </span>
              <span className="hidden sm:inline text-[10px] font-mono uppercase tracking-widest px-2 py-0.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-300">
                Recruitments
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1" aria-label="Primary navigation">
            {SECTION_LINKS.map((item) => (
              <button
                key={item.hash}
                type="button"
                onClick={() => handleNav(item.hash)}
                className="px-3.5 py-2 rounded-lg text-xs font-medium text-zinc-300 hover:text-white hover:bg-white/[0.05] transition-colors cursor-pointer"
              >
                {item.label}
              </button>
            ))}
            <Link
              to="/track"
              className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors inline-flex items-center gap-1.5 ${
                location.pathname === '/track'
                  ? 'text-indigo-300 bg-indigo-500/10'
                  : 'text-zinc-300 hover:text-white hover:bg-white/[0.05]'
              }`}
            >
              <Search className="w-3.5 h-3.5" />
              <span>Track Status</span>
            </Link>
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2.5">
            <div className="hidden sm:block">
              <GlowButton onClick={() => navigate('/apply')}>
                <span>Apply Now</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </GlowButton>
            </div>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl bg-white/[0.04] border border-white/10 text-zinc-200 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.nav
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22 }}
            className="lg:hidden overflow-hidden border-t border-white/10 bg-[#050508]/95 backdrop-blur-xl"
            aria-label="Mobile navigation"
          >
            <div className="px-4 py-4 space-y-1">
              {SECTION_LINKS.map((item) => (
                <button
                  key={item.hash}
                  type="button"
                  onClick={() => handleNav(item.hash)}
                  className="w-full text-left px-4 py-2.5 rounded-xl text-sm font-medium text-zinc-200 hover:text-white hover:bg-white/[0.06] cursor-pointer"
                >
                  {item.label}
                </button>
              ))}
              <Link
                to="/track"
                onClick={() => setMobileOpen(false)}
                className="block w-full px-4 py-2.5 rounded-xl text-sm font-medium text-zinc-200 hover:text-white hover:bg-white/[0.06]"
              >
                Track Application Status
              </Link>
              <div className="pt-2">
                <GlowButton
                  className="w-full"
                  onClick={() => {
                    setMobileOpen(false);
                    navigate('/apply');
                  }}
                >
                  <span>Apply Now</span>
                  <ArrowRight className="w-4 h-4" />
                </GlowButton>
              </div>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
