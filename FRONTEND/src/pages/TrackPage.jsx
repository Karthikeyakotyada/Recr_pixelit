import React, { useState } from 'react';
import {
  Search,
  Loader2,
  AlertCircle,
  CalendarClock,
  MapPin,
  Clock,
  CheckCircle2,
  Award,
  XCircle,
} from 'lucide-react';
import { applicationService } from '../services/applicationService';
import { ApplicationStatusBadge } from '../components/common/StatusBadge';
import PartyPopper from '../components/common/PartyPopper';
import { formatDateTime } from '../utils/format';

const kluEmailRegex = /^[^\s@]+@klu\.ac\.in$/i;
const regNoRegex = /^\d{10,12}$/;

const PIPELINE_STEPS = [
  { key: 'SUBMITTED', label: 'Submitted' },
  { key: 'UNDER_REVIEW', label: 'Under Review' },
  { key: 'SHORTLISTED', label: 'Shortlisted' },
  { key: 'INTERVIEW_SCHEDULED', label: 'Interview' },
  { key: 'DECISION', label: 'Decision' },
];

function getStepIndex(status) {
  switch (status) {
    case 'SUBMITTED':
      return 0;
    case 'UNDER_REVIEW':
      return 1;
    case 'SHORTLISTED':
      return 2;
    case 'INTERVIEW_SCHEDULED':
      return 3;
    case 'SELECTED':
    case 'WAITLISTED':
    case 'NOT_SELECTED':
      return 4;
    default:
      return 0;
  }
}

function getStatusBanner(status) {
  switch (status) {
    case 'SELECTED':
      return {
        title: 'Congratulations! You have been selected!',
        defaultText:
          'Welcome to PixelIT! Our coordinators will reach out shortly with onboarding details and next steps.',
        classes: 'bg-emerald-950/50 border-emerald-700/60 text-emerald-100',
        titleClass: 'text-emerald-300',
        Icon: Award,
      };
    case 'SHORTLISTED':
      return {
        title: 'You have been shortlisted!',
        defaultText:
          'Our review team shortlisted your application for the next stage. Check here for interview updates.',
        classes: 'bg-purple-950/50 border-purple-700/60 text-purple-100',
        titleClass: 'text-purple-300',
        Icon: CheckCircle2,
      };
    case 'INTERVIEW_SCHEDULED':
      return {
        title: 'Interview Scheduled',
        defaultText: 'Your interview has been scheduled. See the details below.',
        classes: 'bg-blue-950/50 border-blue-700/60 text-blue-100',
        titleClass: 'text-blue-300',
        Icon: CalendarClock,
      };
    case 'WAITLISTED':
      return {
        title: 'Application Waitlisted',
        defaultText:
          'Your application is currently on the waitlist. We will update you if a spot opens up.',
        classes: 'bg-amber-950/50 border-amber-700/60 text-amber-100',
        titleClass: 'text-amber-300',
        Icon: Clock,
      };
    case 'NOT_SELECTED':
      return {
        title: 'Application Not Selected',
        defaultText:
          'Thank you for applying to PixelIT. We encourage you to stay involved and apply again in future cycles.',
        classes: 'bg-red-950/50 border-red-800/60 text-red-100',
        titleClass: 'text-red-300',
        Icon: XCircle,
      };
    case 'UNDER_REVIEW':
      return {
        title: 'Application Under Review',
        defaultText: 'Our team is currently reviewing your application.',
        classes: 'bg-cyan-950/40 border-cyan-800/50 text-cyan-100',
        titleClass: 'text-cyan-300',
        Icon: Clock,
      };
    default:
      return {
        title: 'Application Submitted',
        defaultText: 'Your application has been received and is waiting for review.',
        classes: 'bg-indigo-500/10 border-indigo-500/30 text-indigo-100',
        titleClass: 'text-indigo-300',
        Icon: CheckCircle2,
      };
  }
}

export default function TrackPage() {
  const [identifier, setIdentifier] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [celebrationKey, setCelebrationKey] = useState(0);

  const handleLookup = async (e) => {
    e.preventDefault();
    const cleaned = identifier.trim();
    setError('');

    if (!kluEmailRegex.test(cleaned) && !regNoRegex.test(cleaned)) {
      setResult(null);
      setError('Enter a valid @klu.ac.in college email or a 10–12 digit register number.');
      return;
    }

    setLoading(true);
    try {
      const res = await applicationService.track(cleaned);
      setResult(res.data);
      if (res.data?.status === 'SELECTED') {
        setCelebrationKey((k) => k + 1);
      }
    } catch (err) {
      setResult(null);
      setError(err.message || 'Could not find an application for that email or register number.');
    } finally {
      setLoading(false);
    }
  };

  const activeStepIdx = result ? getStepIndex(result.status) : 0;
  const banner = result ? getStatusBanner(result.status) : null;
  const BannerIcon = banner?.Icon;

  return (
    <div className="min-h-[80vh] py-12 px-4 sm:px-6 lg:px-8">
      <PartyPopper triggerKey={celebrationKey} />
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-zinc-900 border border-zinc-800 text-zinc-400 text-xs font-mono">
            <Search className="w-3.5 h-3.5 text-indigo-400" />
            <span>Candidate Status Lookup</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight font-mono uppercase">
            Application Status
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400 max-w-md mx-auto">
            Enter your college email (<code className="text-indigo-300">@klu.ac.in</code>) or register number to instantly check your application status.
          </p>
        </div>

        {/* Instant Lookup Form */}
        <div className="p-6 rounded-3xl glass-panel border border-zinc-800 space-y-4 shadow-xl">
          {error && (
            <div className="p-3.5 rounded-xl bg-red-950/60 border border-red-800/50 flex items-start gap-2.5 text-xs text-red-200">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleLookup} className="space-y-4">
            <div>
              <label className="block text-xs font-mono font-semibold text-zinc-300 uppercase tracking-wider mb-1.5">
                College Email or Register Number *
              </label>
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => {
                  setIdentifier(e.target.value);
                  if (error) setError('');
                }}
                placeholder="name@klu.ac.in or 10–12 digit register number"
                className="w-full min-h-[46px] px-4 py-2.5 rounded-xl minimal-input text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-mono font-bold transition-colors cursor-pointer"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              <span>Check Application Status</span>
            </button>
          </form>
        </div>

        {/* Candidate-Safe Status View */}
        {result && (
          <div
            className={`p-6 sm:p-7 rounded-3xl glass-panel space-y-6 shadow-2xl border ${
              result.status === 'SELECTED'
                ? 'border-emerald-500/70 shadow-emerald-950/50'
                : 'border-gradient-glow border-zinc-800'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-zinc-800">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-widest text-indigo-400">
                  Cycle {result.cycle}
                </span>
                <h2 className="text-xl font-bold text-white font-mono uppercase mt-0.5">
                  {result.candidate.fullName}
                </h2>
                <p className="text-xs text-zinc-400 font-mono mt-0.5">
                  {result.preferences.firstDepartmentName}
                </p>
              </div>
              <ApplicationStatusBadge status={result.status} />
            </div>

            {/* Live Progress Bar */}
            <div className="grid grid-cols-5 gap-2">
              {PIPELINE_STEPS.map((st, idx) => {
                const isDone = idx < activeStepIdx;
                const isCurrent = idx === activeStepIdx;
                const barLabel =
                  st.key === 'DECISION' && result.status === 'SELECTED'
                    ? 'Selected'
                    : st.key === 'DECISION' && result.status === 'WAITLISTED'
                      ? 'Waitlisted'
                      : st.key === 'DECISION' && result.status === 'NOT_SELECTED'
                        ? 'Not Selected'
                        : st.label;

                const dotColor = isCurrent
                  ? result.status === 'NOT_SELECTED'
                    ? 'bg-red-400'
                    : result.status === 'WAITLISTED'
                      ? 'bg-amber-400'
                      : result.status === 'SELECTED'
                        ? 'bg-emerald-400'
                        : 'bg-indigo-400'
                  : isDone
                    ? 'bg-emerald-400'
                    : 'bg-zinc-800';

                return (
                  <div key={st.key} className="space-y-1.5 text-center">
                    <div className={`h-1.5 rounded-full transition-all ${dotColor}`} />
                    <span
                      className={`block text-[10px] font-mono leading-tight ${
                        isCurrent
                          ? 'text-white font-bold'
                          : isDone
                            ? 'text-emerald-300/90'
                            : 'text-zinc-500'
                      }`}
                    >
                      {barLabel}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Prominent Status Banner */}
            {banner && (
              <div className={`p-4 rounded-2xl border flex items-start gap-3 ${banner.classes}`}>
                {BannerIcon && <BannerIcon className={`w-5 h-5 shrink-0 mt-0.5 ${banner.titleClass}`} />}
                <div className="space-y-1 text-xs sm:text-sm">
                  <strong className={`font-mono text-xs uppercase tracking-wider block ${banner.titleClass}`}>
                    {banner.title}
                  </strong>
                  <p className="leading-relaxed">
                    {result.decision?.publicMessage || banner.defaultText}
                  </p>
                </div>
              </div>
            )}

            {result.onboarding && (
              <div className="p-4 rounded-2xl bg-emerald-950/40 border border-emerald-800/40 text-xs text-emerald-200">
                <strong className="font-mono text-[10px] uppercase tracking-wider text-emerald-300 block mb-1">
                  Onboarding Status: {result.onboarding.status.replace(/_/g, ' ')}
                </strong>
                {result.onboarding.remarks || 'Our onboarding coordinators will reach out with next steps.'}
              </div>
            )}

            {/* Interviews */}
            {result.interviews?.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-200 flex items-center gap-2">
                  <CalendarClock className="w-4 h-4 text-indigo-400" />
                  <span>Interview Schedule</span>
                </h3>
                {result.interviews.map((iv, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-2xl bg-white/[0.03] border border-zinc-800 space-y-1.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-white">
                        {formatDateTime(iv.scheduledAt)}
                      </span>
                      <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-zinc-900 border border-zinc-700 text-indigo-300">
                        {iv.status} • {iv.mode}
                      </span>
                    </div>
                    {iv.locationOrLink && (
                      <div className="flex items-center gap-1.5 text-zinc-300 break-all">
                        <MapPin className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                        <span>{iv.locationOrLink}</span>
                      </div>
                    )}
                    {iv.candidateMessage && (
                      <p className="text-zinc-400 pt-1">{iv.candidateMessage}</p>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Public Status Timeline */}
            <div className="space-y-3">
              <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-200 flex items-center gap-2">
                <Clock className="w-4 h-4 text-indigo-400" />
                <span>Timeline</span>
              </h3>
              <div className="space-y-2.5">
                {(result.timeline || []).length === 0 ? (
                  <p className="text-xs text-zinc-500">No timeline updates yet.</p>
                ) : (
                  result.timeline.map((entry, i) => (
                    <div
                      key={i}
                      className="p-3.5 rounded-2xl bg-zinc-950/70 border border-zinc-800/80 flex items-start justify-between gap-3 text-xs"
                    >
                      <span className="text-zinc-200">{entry.summary}</span>
                      <span className="text-[10px] font-mono text-zinc-500 shrink-0">
                        {formatDateTime(entry.at)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
