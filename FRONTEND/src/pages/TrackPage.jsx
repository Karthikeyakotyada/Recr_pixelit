import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Search,
  KeyRound,
  Mail,
  Loader2,
  AlertCircle,
  CalendarClock,
  MapPin,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { applicationService } from '../services/applicationService';
import { ApplicationStatusBadge } from '../components/common/StatusBadge';
import { formatDateTime } from '../utils/format';

export default function TrackPage() {
  const [searchParams] = useSearchParams();
  const [mode, setMode] = useState(searchParams.get('token') ? 'token' : 'otp');

  const [applicationId, setApplicationId] = useState(searchParams.get('id') || '');
  const [trackingToken, setTrackingToken] = useState(searchParams.get('token') || '');
  const [email, setEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);

  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const handleTokenLookup = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);
    try {
      const res = await applicationService.trackByToken(
        applicationId.trim().toUpperCase(),
        trackingToken.trim()
      );
      setResult(res.data);
    } catch (err) {
      setResult(null);
      setError(err.message || 'Verification failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestOtp = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);
    try {
      const res = await applicationService.requestOtp(
        applicationId.trim().toUpperCase(),
        email.trim().toLowerCase()
      );
      setNotice(res.message);
      if (res.emailConfigured) {
        setOtpSent(true);
      }
    } catch (err) {
      setError(err.message || 'Could not send verification code.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await applicationService.verifyOtp(
        applicationId.trim().toUpperCase(),
        email.trim().toLowerCase(),
        otpCode.trim()
      );
      setResult(res.data);
    } catch (err) {
      setError(err.message || 'Invalid verification code.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-zinc-900 border border-zinc-800 text-zinc-400 text-xs font-mono">
            <Search className="w-3.5 h-3.5 text-indigo-400" />
            <span>Secure Candidate Lookup</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight font-mono uppercase">
            Application Status
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400 max-w-md mx-auto">
            Verify ownership using your private tracking token or a time-limited email OTP. Reference IDs alone never reveal applicant details.
          </p>
        </div>

        {/* Mode Tabs */}
        <div className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl bg-zinc-900/80 border border-zinc-800">
          <button
            type="button"
            onClick={() => {
              setMode('token');
              setError('');
              setNotice('');
            }}
            className={`inline-flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-mono font-bold transition-all cursor-pointer ${
              mode === 'token'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-950'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>Private Token</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('otp');
              setError('');
              setNotice('');
            }}
            className={`inline-flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-mono font-bold transition-all cursor-pointer ${
              mode === 'otp'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-950'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Mail className="w-3.5 h-3.5" />
            <span>Email OTP</span>
          </button>
        </div>

        {/* Verification Forms */}
        <div className="p-6 rounded-3xl glass-panel border border-zinc-800 space-y-4 shadow-xl">
          {error && (
            <div className="p-3.5 rounded-xl bg-red-950/60 border border-red-800/50 flex items-start gap-2.5 text-xs text-red-200">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
          {notice && (
            <div className="p-3.5 rounded-xl bg-indigo-500/10 border border-indigo-500/30 text-xs text-indigo-200">
              {notice}
            </div>
          )}

          {mode === 'token' ? (
            <form onSubmit={handleTokenLookup} className="space-y-4">
              <div>
                <label className="block text-xs font-mono font-semibold text-zinc-300 uppercase tracking-wider mb-1.5">
                  Application Reference ID *
                </label>
                <input
                  type="text"
                  required
                  value={applicationId}
                  onChange={(e) => setApplicationId(e.target.value.toUpperCase())}
                  placeholder="PIX-2026-XXXXXX"
                  className="w-full min-h-[46px] px-4 py-2.5 rounded-xl minimal-input font-mono text-sm uppercase"
                />
              </div>
              <div>
                <label className="block text-xs font-mono font-semibold text-zinc-300 uppercase tracking-wider mb-1.5">
                  Private Tracking Token *
                </label>
                <input
                  type="text"
                  required
                  value={trackingToken}
                  onChange={(e) => setTrackingToken(e.target.value)}
                  placeholder="Paste the private token saved on confirmation"
                  className="w-full min-h-[46px] px-4 py-2.5 rounded-xl minimal-input font-mono text-xs"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-mono font-bold transition-colors cursor-pointer"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                <span>Verify & View Status</span>
              </button>
            </form>
          ) : !otpSent ? (
            <form onSubmit={handleRequestOtp} className="space-y-4">
              <div>
                <label className="block text-xs font-mono font-semibold text-zinc-300 uppercase tracking-wider mb-1.5">
                  Application Reference ID *
                </label>
                <input
                  type="text"
                  required
                  value={applicationId}
                  onChange={(e) => setApplicationId(e.target.value.toUpperCase())}
                  placeholder="PIX-2026-XXXXXX"
                  className="w-full min-h-[46px] px-4 py-2.5 rounded-xl minimal-input font-mono text-sm uppercase"
                />
              </div>
              <div>
                <label className="block text-xs font-mono font-semibold text-zinc-300 uppercase tracking-wider mb-1.5">
                  Registered Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@klu.ac.in"
                  className="w-full min-h-[46px] px-4 py-2.5 rounded-xl minimal-input text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-mono font-bold transition-colors cursor-pointer"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4" />}
                <span>Send 6-Digit Verification Code</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div>
                <label className="block text-xs font-mono font-semibold text-zinc-300 uppercase tracking-wider mb-1.5">
                  6-Digit Code Sent to {email}
                </label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  inputMode="numeric"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="123456"
                  className="w-full min-h-[48px] px-4 py-2.5 rounded-xl minimal-input font-mono text-lg text-center tracking-[0.4em]"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setOtpSent(false)}
                  className="px-4 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-mono text-zinc-300 cursor-pointer"
                >
                  Change Details
                </button>
                <button
                  type="submit"
                  disabled={loading || otpCode.length !== 6}
                  className="flex-1 min-h-[46px] inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-mono font-bold cursor-pointer"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                  <span>Verify Code</span>
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Verified Candidate View (strictly candidate-safe fields only) */}
        {result && (
          <div className="p-6 sm:p-7 rounded-3xl glass-panel border-gradient-glow space-y-6 shadow-2xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-zinc-800">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-widest text-indigo-400">
                  {result.cycle} • {result.applicationId}
                </span>
                <h2 className="text-xl font-bold text-white font-mono uppercase mt-0.5">
                  {result.candidate.fullName}
                </h2>
                <p className="text-xs text-zinc-400 font-mono mt-0.5">
                  {result.preferences.firstDepartmentName}
                  {result.preferences.preferredPositionTitle
                    ? ` • ${result.preferences.preferredPositionTitle}`
                    : ''}
                </p>
              </div>
              <ApplicationStatusBadge status={result.status} />
            </div>

            {result.decision?.publicMessage && (
              <div className="p-4 rounded-2xl bg-indigo-500/10 border border-indigo-500/25 text-xs sm:text-sm text-indigo-100">
                <strong className="font-mono text-[10px] uppercase tracking-wider text-indigo-300 block mb-1">
                  Update From PixelIT
                </strong>
                {result.decision.publicMessage}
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
                {(result.timeline || []).map((entry, i) => (
                  <div
                    key={i}
                    className="p-3.5 rounded-2xl bg-zinc-950/70 border border-zinc-800/80 flex items-start justify-between gap-3 text-xs"
                  >
                    <span className="text-zinc-200">{entry.summary}</span>
                    <span className="text-[10px] font-mono text-zinc-500 shrink-0">
                      {formatDateTime(entry.at)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
