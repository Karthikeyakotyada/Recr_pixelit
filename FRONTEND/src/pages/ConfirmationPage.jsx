import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { CheckCircle2, ArrowRight, Search } from 'lucide-react';
import { formatDateTime } from '../utils/format';

const CONFIRMATION_KEY = 'pixelit_recr_last_confirmation';

function readStoredConfirmation() {
  try {
    const raw = sessionStorage.getItem(CONFIRMATION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export default function ConfirmationPage() {
  const location = useLocation();
  const data = location.state?.confirmation || readStoredConfirmation();

  if (!data) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-black text-white font-mono uppercase">
          No Recent Submission Found
        </h1>
        <p className="text-sm text-zinc-400">
          If you have already submitted an application, use the Track Status page with your college email or register number to view your status.
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <Link
            to="/track"
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-mono font-bold text-white"
          >
            Track Status
          </Link>
          <Link
            to="/apply"
            className="px-5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-xs font-mono text-zinc-200"
          >
            Apply Now
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-14">
      <div className="rounded-3xl glass-panel border-gradient-glow p-7 sm:p-10 shadow-2xl space-y-7 text-center">
        <div className="w-16 h-16 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 flex items-center justify-center mx-auto shadow-lg shadow-emerald-950/50">
          <CheckCircle2 className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <span className="inline-block px-3 py-1 rounded-full bg-emerald-950/70 border border-emerald-800/50 text-emerald-300 text-[10px] font-mono font-bold uppercase tracking-wider">
            Submission Confirmed
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-white font-mono uppercase tracking-tight">
            Application Received!
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400 max-w-md mx-auto">
            Thank you{data.fullName ? `, ${data.fullName}` : ''}. Your application is safely saved in our database for cycle{' '}
            <strong className="text-zinc-200">{data.cycle}</strong>.
          </p>
        </div>

        {/* Tracking Instruction */}
        <div className="p-5 rounded-2xl bg-zinc-950/90 border border-zinc-800 space-y-2 text-left">
          <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-widest text-indigo-300 font-bold">
            <Search className="w-3.5 h-3.5" />
            <span>How to Track Your Status</span>
          </div>
          <p className="text-sm text-zinc-200 leading-relaxed">
            For tracking your application status, use your <strong className="text-white">college email</strong> (<code className="text-indigo-300">@klu.ac.in</code>) or your <strong className="text-white">register number</strong>.
          </p>
          <div className="text-xs text-zinc-400 pt-1">
            {data.firstDepartmentName}
            {data.submittedAt ? ` • ${formatDateTime(data.submittedAt)}` : ''}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
          <Link
            to="/track"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-mono font-bold text-white shadow-lg shadow-indigo-950"
          >
            <span>Track Application Status</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            to="/"
            className="inline-flex items-center justify-center px-6 py-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-xs font-mono text-zinc-200"
          >
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
