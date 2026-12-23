import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { CheckCircle2, Copy, Check, ArrowRight, ShieldCheck } from 'lucide-react';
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
  const [copiedId, setCopiedId] = useState(false);
  const [copiedToken, setCopiedToken] = useState(false);

  const copyText = async (text, setter) => {
    try {
      await navigator.clipboard.writeText(text);
      setter(true);
      setTimeout(() => setter(false), 1800);
    } catch {
      // ignore clipboard block
    }
  };

  if (!data) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-black text-white font-mono uppercase">
          No Recent Submission Found
        </h1>
        <p className="text-sm text-zinc-400">
          If you have already submitted an application, use the Track Status page to securely verify and view your status.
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

  const trackUrl = data.trackingToken
    ? `/track?id=${encodeURIComponent(data.applicationId)}&token=${encodeURIComponent(data.trackingToken)}`
    : `/track?id=${encodeURIComponent(data.applicationId)}`;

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

        {/* Reference ID */}
        <div className="p-5 rounded-2xl bg-zinc-950/90 border border-zinc-800 space-y-2 text-left">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-mono uppercase tracking-widest text-indigo-300">
              Application Reference ID
            </span>
            <button
              type="button"
              onClick={() => copyText(data.applicationId, setCopiedId)}
              className="inline-flex items-center gap-1 text-[11px] font-mono text-zinc-400 hover:text-white cursor-pointer"
            >
              {copiedId ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedId ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
          <div className="text-2xl sm:text-3xl font-black font-mono text-white tracking-wider">
            {data.applicationId}
          </div>
          <div className="text-xs text-zinc-400 pt-1">
            {data.firstDepartmentName}
            {data.preferredPositionTitle ? ` • ${data.preferredPositionTitle}` : ''}
            {data.submittedAt ? ` • ${formatDateTime(data.submittedAt)}` : ''}
          </div>
        </div>

        {/* One-Time Private Tracking Token */}
        {data.trackingToken && (
          <div className="p-5 rounded-2xl bg-indigo-500/10 border border-indigo-500/30 space-y-2 text-left">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-widest text-indigo-200 font-bold">
                <ShieldCheck className="w-3.5 h-3.5" />
                Private Tracking Token (Save This!)
              </span>
              <button
                type="button"
                onClick={() => copyText(data.trackingToken, setCopiedToken)}
                className="inline-flex items-center gap-1 text-[11px] font-mono text-indigo-200 hover:text-white cursor-pointer"
              >
                {copiedToken ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedToken ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <code className="block text-xs font-mono text-white break-all bg-black/40 p-3 rounded-xl border border-white/10">
              {data.trackingToken}
            </code>
            <p className="text-[11px] text-indigo-200/80 leading-relaxed">
              For your privacy, nobody can view your application with just your reference ID. Save this token (or use email OTP verification when configured) to check your status anytime.
            </p>
          </div>
        )}

        <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
          <Link
            to={trackUrl}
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
