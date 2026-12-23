import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ExternalLink,
  CalendarPlus,
  MessageSquarePlus,
  Save,
  Lock,
  Loader2,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { adminService } from '../../services/adminService';
import { useAuth } from '../../context/AuthContext';
import { ApplicationStatusBadge } from '../../components/common/StatusBadge';
import { LoadingSpinner } from '../../components/common/LoadingState';
import Toast from '../../components/common/Toast';
import { APPLICATION_STATUS_META, formatDateTime } from '../../utils/format';

const EVALUATORS = ['Guru Gokul', 'Sai Teja', 'Logesh', 'Karthikeya'];

const QUICK_STATUS_BUTTONS = [
  { key: 'UNDER_REVIEW', label: 'Under Review', active: 'bg-cyan-600 text-white border-cyan-500' },
  { key: 'SHORTLISTED', label: 'Shortlisted', active: 'bg-purple-600 text-white border-purple-500' },
  { key: 'SELECTED', label: 'Selected', active: 'bg-emerald-600 text-white border-emerald-500', adminOnly: true },
  { key: 'WAITLISTED', label: 'Waitlisted', active: 'bg-amber-600 text-white border-amber-500', adminOnly: true },
  { key: 'NOT_SELECTED', label: 'Not Selected', active: 'bg-red-600 text-white border-red-500', adminOnly: true },
];

export default function AdminApplicationDetailPage() {
  const { applicationId } = useParams();
  const { admin } = useAuth();
  const isAdmin = admin?.role === 'superadmin' || admin?.role === 'admin';

  const [app, setApp] = useState(null);
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState({ message: '', type: 'success' });

  const [statusForm, setStatusForm] = useState({ status: '', publicMessage: '', internalReason: '', notifyCandidate: true });
  const [savingStatus, setSavingStatus] = useState(false);
  const [statusNotice, setStatusNotice] = useState({ type: '', message: '' });
  const [noteText, setNoteText] = useState('');
  const [onboardingForm, setOnboardingForm] = useState({ status: 'NOT_STARTED', remarks: '' });
  const [interviewForm, setInterviewForm] = useState({
    scheduledAt: '',
    durationMinutes: 30,
    mode: 'ONLINE',
    locationOrLink: '',
    interviewerName: EVALUATORS[0],
    candidateMessage: '',
    privateNotes: '',
  });
  const [showInterviewModal, setShowInterviewModal] = useState(false);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast({ message: '', type: 'success' }), 3500);
  };

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const res = await adminService.getApplication(applicationId);
      setApp(res.data);
      setStatusForm({
        status: res.data.status,
        publicMessage: res.data.decision?.publicMessage || '',
        internalReason: '',
        notifyCandidate: true,
      });
      setOnboardingForm({
        status: res.data.onboarding?.status || 'NOT_STARTED',
        remarks: res.data.onboarding?.remarks || '',
      });
      if (isAdmin) {
        adminService.listAdmins().then((r) => setAdmins(r.data || [])).catch(() => {});
      }
    } catch (err) {
      showToast(err.message || 'Could not load application.', 'error');
    } finally {
      if (!silent) setLoading(false);
    }
  }, [applicationId, isAdmin]);

  useEffect(() => {
    load();
  }, [load]);

  const handleStatusSave = async (e) => {
    e.preventDefault();
    setSavingStatus(true);
    setStatusNotice({ type: '', message: '' });
    try {
      const res = await adminService.updateStatus(applicationId, statusForm);
      if (res.data) {
        setApp((prev) =>
          prev
            ? {
                ...prev,
                status: res.data.status,
                decision: res.data.decision || prev.decision,
                onboarding: res.data.onboarding || prev.onboarding,
              }
            : prev
        );
      }
      const msg = res.message || 'Application status updated.';
      setStatusNotice({ type: 'success', message: msg });
      showToast(msg);
      await load({ silent: true });
    } catch (err) {
      const msg = err.message || 'Could not update status.';
      setStatusNotice({ type: 'error', message: msg });
      showToast(msg, 'error');
    } finally {
      setSavingStatus(false);
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    try {
      await adminService.addNote(applicationId, noteText.trim());
      setNoteText('');
      showToast('Internal note saved.');
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleAssignEvaluator = async (evaluatorName) => {
    try {
      await adminService.assignEvaluator(applicationId, evaluatorName);
      setApp((prev) => (prev ? { ...prev, evaluatorName } : prev));
      showToast(evaluatorName ? `Assigned evaluator: ${evaluatorName}` : 'Evaluator unassigned.');
      load({ silent: true });
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleOnboardingSave = async (e) => {
    e.preventDefault();
    try {
      await adminService.updateOnboarding(applicationId, onboardingForm);
      showToast('Onboarding updated.');
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleScheduleInterview = async (e) => {
    e.preventDefault();
    try {
      await adminService.scheduleInterview({
        applicationId,
        ...interviewForm,
        scheduledAt: new Date(interviewForm.scheduledAt).toISOString(),
      });
      setShowInterviewModal(false);
      showToast('Interview scheduled and status updated.');
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return <LoadingSpinner label="Loading Candidate Profile..." />;
  if (!app) {
    return (
      <div className="space-y-4">
        <Link to="/admin/applications" className="text-xs font-mono text-indigo-300 inline-flex items-center gap-1">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to applications
        </Link>
        <div className="p-8 rounded-3xl glass-panel border border-zinc-800 text-zinc-400">
          Application not found.
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <Link to="/admin/applications" className="inline-flex items-center gap-1 text-xs font-mono text-zinc-400 hover:text-white">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Applications
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-black text-white font-mono uppercase">
              {app.personalInfo.fullName}
            </h1>
            <ApplicationStatusBadge status={app.status} />
          </div>
          <p className="text-xs font-mono text-indigo-300">
            {app.applicationId} • Cycle {app.cycle} • Submitted {formatDateTime(app.submittedAt)}
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={() => {
              setInterviewForm((prev) => ({
                ...prev,
                interviewerName: app.evaluatorName || prev.interviewerName || EVALUATORS[0],
              }));
              setShowInterviewModal(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-mono font-bold text-white cursor-pointer self-start"
          >
            <CalendarPlus className="w-4 h-4" />
            <span>Schedule Interview</span>
          </button>
        )}
      </div>

      {/* Prominent Saved Status Banner */}
      {app.status === 'SELECTED' && (
        <div className="p-4 sm:p-5 rounded-2xl bg-emerald-950/60 border border-emerald-600/60 flex items-center gap-3 text-emerald-100 shadow-lg shadow-emerald-950/40">
          <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />
          <div>
            <div className="text-xs font-mono font-bold uppercase tracking-wider text-emerald-300">
              Selected Candidate
            </div>
            <p className="text-xs text-emerald-100/90 mt-0.5">
              This applicant is marked as Selected and is shown under Selected on the home page and tracking portal.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Profile Column */}
        <div className="lg:col-span-2 space-y-6">
          {/* Personal & Preferences */}
          <div className="p-6 rounded-3xl glass-panel border border-zinc-800 space-y-5">
            <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-indigo-300">
              Candidate Profile
            </h2>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              {[
                ['College Email', app.personalInfo.collegeEmail],
                ['Personal Email', app.personalInfo.personalEmail || '—'],
                ['Register Number', app.personalInfo.registerNumber],
                ['Phone', app.personalInfo.phone],
                ['Academic Dept', app.personalInfo.academicDepartment],
                ['Academic Year', app.personalInfo.academicYear],
                ['First Preference', app.preferences.firstDepartmentName],
                ['Second Preference', app.preferences.secondDepartmentName || 'None'],
                ['College', app.personalInfo.collegeName],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt className="text-[10px] font-mono uppercase text-zinc-500">{k}</dt>
                  <dd className="text-zinc-200 mt-0.5 break-words">{v}</dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Skills & Links */}
          <div className="p-6 rounded-3xl glass-panel border border-zinc-800 space-y-4">
            <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-indigo-300">
              Skills & Experience
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {(app.skillsExperience.technicalSkills || []).map((s) => (
                <span key={s} className="px-2.5 py-1 rounded bg-zinc-950 border border-zinc-800 text-[11px] font-mono text-cyan-300">{s}</span>
              ))}
              {(app.skillsExperience.creativeSkills || []).map((s) => (
                <span key={s} className="px-2.5 py-1 rounded bg-zinc-950 border border-zinc-800 text-[11px] font-mono text-purple-300">{s}</span>
              ))}
            </div>
            <div className="space-y-3 text-xs text-zinc-300">
              {app.skillsExperience.previousExperience && (
                <div><span className="text-[10px] font-mono uppercase text-zinc-500 block">Experience</span>{app.skillsExperience.previousExperience}</div>
              )}
              {app.skillsExperience.projectsAndAchievements && (
                <div><span className="text-[10px] font-mono uppercase text-zinc-500 block">Projects & Achievements</span>{app.skillsExperience.projectsAndAchievements}</div>
              )}
            </div>
            <div className="flex flex-wrap gap-3 pt-1">
              {[
                ['GitHub', app.skillsExperience.githubUrl],
                ['LinkedIn', app.skillsExperience.linkedinUrl],
                ['Portfolio', app.skillsExperience.portfolioUrl],
              ]
                .filter(([, url]) => url)
                .map(([label, url]) => (
                  <a
                    key={label}
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/[0.04] border border-white/10 text-xs font-mono text-indigo-300 hover:text-white"
                  >
                    <span>{label}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                ))}
            </div>
          </div>

          {/* Motivation */}
          <div className="p-6 rounded-3xl glass-panel border border-zinc-800 space-y-4 text-xs text-zinc-300">
            <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-indigo-300">
              Motivation Responses
            </h2>
            <div>
              <span className="text-[10px] font-mono uppercase text-zinc-500 block mb-1">Why PixelIT & Contribution</span>
              <p className="leading-relaxed whitespace-pre-wrap">{app.motivation.whyJoin}</p>
            </div>
            {app.motivation.contribution && (
              <div>
                <span className="text-[10px] font-mono uppercase text-zinc-500 block mb-1">Contribution (Legacy)</span>
                <p className="leading-relaxed whitespace-pre-wrap">{app.motivation.contribution}</p>
              </div>
            )}
            <div>
              <span className="text-[10px] font-mono uppercase text-zinc-500 block mb-1">Expectations</span>
              <p className="leading-relaxed whitespace-pre-wrap">{app.motivation.expectations}</p>
            </div>
          </div>

          {/* Audit History */}
          <div className="p-6 rounded-3xl glass-panel border border-zinc-800 space-y-3">
            <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-indigo-300">
              Application History
            </h2>
            <div className="space-y-2">
              {(app.history || []).map((h) => (
                <div key={h.id} className="p-3 rounded-xl bg-zinc-950/70 border border-zinc-800/80 text-xs flex items-start justify-between gap-3">
                  <div>
                    <span className="text-zinc-200">{h.summary}</span>
                    <div className="text-[10px] font-mono text-zinc-500 mt-0.5">
                      by {h.actorName} ({h.actorType}) • {h.isPublic ? 'Visible to candidate' : 'Internal only'}
                    </div>
                  </div>
                  <span className="text-[10px] font-mono text-zinc-500 shrink-0">
                    {formatDateTime(h.createdAt)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Actions Column */}
        <div className="space-y-6">
          {/* Status Transition */}
          <form onSubmit={handleStatusSave} className="p-5 rounded-3xl glass-panel border border-zinc-800 space-y-3">
            <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-white">
              Update Status / Decision
            </h2>
            {!isAdmin && (
              <p className="text-[11px] text-amber-300/90 bg-amber-950/40 border border-amber-800/40 rounded-xl px-3 py-2">
                Reviewer accounts cannot finalize Selected, Waitlisted, or Not Selected decisions.
              </p>
            )}
            <div className="space-y-1.5">
              <span className="block text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                Quick Select Status
              </span>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_STATUS_BUTTONS.map((btn) => {
                  const locked = btn.adminOnly && !isAdmin;
                  const isActive = statusForm.status === btn.key;
                  return (
                    <button
                      key={btn.key}
                      type="button"
                      disabled={locked}
                      onClick={() => {
                        setStatusForm((p) => ({ ...p, status: btn.key }));
                        setStatusNotice({ type: '', message: '' });
                      }}
                      className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-mono font-semibold transition-all disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer ${
                        isActive
                          ? btn.active
                          : 'bg-zinc-900/80 border-zinc-800 text-zinc-300 hover:text-white hover:border-zinc-600'
                      }`}
                    >
                      {btn.label}
                    </button>
                  );
                })}
              </div>
            </div>
            <select
              value={statusForm.status}
              onChange={(e) => {
                setStatusForm((p) => ({ ...p, status: e.target.value }));
                setStatusNotice({ type: '', message: '' });
              }}
              className="w-full px-3 py-2.5 rounded-xl minimal-input text-xs"
            >
              {Object.entries(APPLICATION_STATUS_META).map(([k, m]) => (
                <option
                  key={k}
                  value={k}
                  disabled={!isAdmin && ['SELECTED', 'WAITLISTED', 'NOT_SELECTED'].includes(k)}
                >
                  {m.label}
                </option>
              ))}
            </select>
            {statusForm.status && statusForm.status !== app.status && (
              <p className="text-[11px] font-mono text-amber-300">
                Unsaved change: click Save Status to update the candidate&apos;s tracking page.
              </p>
            )}
            <div>
              <label className="block text-[10px] font-mono uppercase tracking-wider text-zinc-400 mb-1">
                Public Message (Optional — not the status)
              </label>
              <textarea
                rows={2}
                value={statusForm.publicMessage}
                onChange={(e) => setStatusForm((p) => ({ ...p, publicMessage: e.target.value }))}
                placeholder="Optional note shown to candidate..."
                className="w-full px-3 py-2 rounded-xl minimal-input text-xs"
              />
            </div>
            <textarea
              rows={2}
              value={statusForm.internalReason}
              onChange={(e) => setStatusForm((p) => ({ ...p, internalReason: e.target.value }))}
              placeholder="Internal decision reason (private)..."
              className="w-full px-3 py-2 rounded-xl minimal-input text-xs"
            />
            <label className="flex items-center gap-2 text-[11px] text-zinc-400 cursor-pointer">
              <input
                type="checkbox"
                checked={statusForm.notifyCandidate}
                onChange={(e) => setStatusForm((p) => ({ ...p, notifyCandidate: e.target.checked }))}
              />
              <span>Queue email notification if applicable</span>
            </label>
            {statusNotice.message && (
              <div
                className={`p-2.5 rounded-xl border text-[11px] flex items-start gap-2 ${
                  statusNotice.type === 'error'
                    ? 'bg-red-950/60 border-red-800/50 text-red-200'
                    : 'bg-emerald-950/50 border-emerald-800/50 text-emerald-200'
                }`}
              >
                {statusNotice.type === 'error' ? (
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-red-400" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5 text-emerald-400" />
                )}
                <span>{statusNotice.message}</span>
              </div>
            )}
            <button
              type="submit"
              disabled={savingStatus}
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-xs font-mono font-bold text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {savingStatus ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span>{savingStatus ? 'Saving...' : 'Save Status'}</span>
            </button>
          </form>

          {/* Assign Evaluator */}
          {isAdmin && (
            <div className="p-5 rounded-3xl glass-panel border border-zinc-800 space-y-3">
              <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-white">
                Assigned Evaluator
              </h2>
              <select
                value={app.evaluatorName || ''}
                onChange={(e) => handleAssignEvaluator(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl minimal-input text-xs"
              >
                <option value="">Unassigned</option>
                {EVALUATORS.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Onboarding (only for SELECTED) */}
          {app.status === 'SELECTED' && isAdmin && (
            <form onSubmit={handleOnboardingSave} className="p-5 rounded-3xl glass-panel border border-emerald-800/50 space-y-3">
              <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-emerald-300">
                Onboarding Tracking
              </h2>
              <select
                value={onboardingForm.status}
                onChange={(e) => setOnboardingForm((p) => ({ ...p, status: e.target.value }))}
                className="w-full px-3 py-2.5 rounded-xl minimal-input text-xs"
              >
                <option value="NOT_STARTED">Not Started</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="COMPLETED">Completed</option>
              </select>
              <textarea
                rows={2}
                value={onboardingForm.remarks}
                onChange={(e) => setOnboardingForm((p) => ({ ...p, remarks: e.target.value }))}
                placeholder="Onboarding remarks (shared with selected member)..."
                className="w-full px-3 py-2 rounded-xl minimal-input text-xs"
              />
              <button
                type="submit"
                className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-mono font-bold text-white cursor-pointer"
              >
                Update Onboarding
              </button>
            </form>
          )}

          {/* Internal Notes (strictly private) */}
          <div className="p-5 rounded-3xl glass-panel border border-zinc-800 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-white">
                Internal Notes
              </h2>
              <span className="inline-flex items-center gap-1 text-[10px] font-mono text-amber-300">
                <Lock className="w-3 h-3" /> Private
              </span>
            </div>
            <div className="space-y-2 max-h-56 overflow-y-auto">
              {(app.internalNotes || []).length === 0 ? (
                <p className="text-xs text-zinc-500">No internal notes yet.</p>
              ) : (
                app.internalNotes.map((n, i) => (
                  <div key={n._id || i} className="p-3 rounded-xl bg-zinc-950/80 border border-zinc-800 text-xs">
                    <p className="text-zinc-200 whitespace-pre-wrap">{n.note}</p>
                    <div className="text-[10px] font-mono text-zinc-500 mt-1">
                      {n.authorName} • {formatDateTime(n.createdAt)}
                    </div>
                  </div>
                ))
              )}
            </div>
            <form onSubmit={handleAddNote} className="space-y-2 pt-2">
              <textarea
                rows={2}
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Write a private note..."
                className="w-full px-3 py-2 rounded-xl minimal-input text-xs"
              />
              <button
                type="submit"
                className="w-full py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] border border-white/10 text-xs font-mono font-semibold text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <MessageSquarePlus className="w-3.5 h-3.5" />
                <span>Add Internal Note</span>
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Schedule Interview Modal */}
      {showInterviewModal && (
        <div
          className="fixed inset-0 z-[150] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowInterviewModal(false)}
        >
          <form
            onSubmit={handleScheduleInterview}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-3xl bg-[#0a0a10] border border-zinc-800 p-6 space-y-4 shadow-2xl"
          >
            <h3 className="text-lg font-black text-white font-mono uppercase">
              Schedule Interview
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="text-[10px] font-mono uppercase text-zinc-400">Date & Time *</label>
                <input
                  type="datetime-local"
                  required
                  value={interviewForm.scheduledAt}
                  onChange={(e) => setInterviewForm((p) => ({ ...p, scheduledAt: e.target.value }))}
                  className="w-full mt-1 px-3 py-2.5 rounded-xl minimal-input text-xs"
                />
              </div>
              <div>
                <label className="text-[10px] font-mono uppercase text-zinc-400">Mode</label>
                <select
                  value={interviewForm.mode}
                  onChange={(e) => setInterviewForm((p) => ({ ...p, mode: e.target.value }))}
                  className="w-full mt-1 px-3 py-2.5 rounded-xl minimal-input text-xs"
                >
                  <option value="ONLINE">Online</option>
                  <option value="IN_PERSON">In Person</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] font-mono uppercase text-zinc-400">Duration (mins)</label>
                <input
                  type="number"
                  min={10}
                  max={180}
                  value={interviewForm.durationMinutes}
                  onChange={(e) => setInterviewForm((p) => ({ ...p, durationMinutes: e.target.value }))}
                  className="w-full mt-1 px-3 py-2.5 rounded-xl minimal-input text-xs"
                />
              </div>
              <div className="col-span-2">
                <label className="text-[10px] font-mono uppercase text-zinc-400">Meeting Link or Room *</label>
                <input
                  type="text"
                  required
                  value={interviewForm.locationOrLink}
                  onChange={(e) => setInterviewForm((p) => ({ ...p, locationOrLink: e.target.value }))}
                  placeholder="https://meet.google.com/... or Block 9, Room 9301"
                  className="w-full mt-1 px-3 py-2.5 rounded-xl minimal-input text-xs"
                />
              </div>
              <div className="col-span-2">
                <label className="text-[10px] font-mono uppercase text-zinc-400">Evaluator *</label>
                <select
                  required
                  value={interviewForm.interviewerName}
                  onChange={(e) => setInterviewForm((p) => ({ ...p, interviewerName: e.target.value }))}
                  className="w-full mt-1 px-3 py-2.5 rounded-xl minimal-input text-xs"
                >
                  {EVALUATORS.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-span-2">
                <label className="text-[10px] font-mono uppercase text-zinc-400">Candidate Message (Visible)</label>
                <textarea
                  rows={2}
                  value={interviewForm.candidateMessage}
                  onChange={(e) => setInterviewForm((p) => ({ ...p, candidateMessage: e.target.value }))}
                  className="w-full mt-1 px-3 py-2 rounded-xl minimal-input text-xs"
                />
              </div>
              <div className="col-span-2">
                <label className="text-[10px] font-mono uppercase text-zinc-400">Private Notes (Admin Only)</label>
                <textarea
                  rows={2}
                  value={interviewForm.privateNotes}
                  onChange={(e) => setInterviewForm((p) => ({ ...p, privateNotes: e.target.value }))}
                  className="w-full mt-1 px-3 py-2 rounded-xl minimal-input text-xs"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowInterviewModal(false)}
                className="px-4 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-mono text-zinc-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-mono font-bold text-white cursor-pointer"
              >
                Schedule
              </button>
            </div>
          </form>
        </div>
      )}

      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />
    </div>
  );
}
