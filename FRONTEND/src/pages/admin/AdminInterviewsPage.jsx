import React, { useEffect, useState } from 'react';
import { CalendarClock, Edit, XCircle, ClipboardCheck } from 'lucide-react';
import { adminService } from '../../services/adminService';
import { useAuth } from '../../context/AuthContext';
import { LoadingSpinner } from '../../components/common/LoadingState';
import Toast from '../../components/common/Toast';
import { formatDateTime } from '../../utils/format';

export default function AdminInterviewsPage() {
  const { admin } = useAuth();
  const isAdmin = admin?.role === 'superadmin' || admin?.role === 'admin';

  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState({ message: '', type: 'success' });
  const [activeModal, setActiveModal] = useState(null); // { type: 'reschedule'|'feedback', iv }
  const [form, setForm] = useState({});

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast({ message: '', type: 'success' }), 3500);
  };

  const load = async () => {
    setLoading(true);
    try {
      const res = await adminService.listInterviews();
      setInterviews(res.data || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openReschedule = (iv) => {
    setActiveModal({ type: 'reschedule', iv });
    setForm({
      scheduledAt: iv.scheduledAt ? new Date(iv.scheduledAt).toISOString().slice(0, 16) : '',
      locationOrLink: iv.locationOrLink || '',
      candidateMessage: iv.candidateMessage || '',
      note: '',
    });
  };

  const openFeedback = (iv) => {
    setActiveModal({ type: 'feedback', iv });
    setForm({
      status: iv.status === 'SCHEDULED' || iv.status === 'RESCHEDULED' ? 'COMPLETED' : iv.status,
      feedback: iv.feedback || '',
      privateNotes: iv.privateNotes || '',
      technical: iv.scores?.technical ?? '',
      communication: iv.scores?.communication ?? '',
      problemSolving: iv.scores?.problemSolving ?? '',
      cultureFit: iv.scores?.cultureFit ?? '',
      overall: iv.scores?.overall ?? '',
    });
  };

  const handleCancel = async (iv) => {
    try {
      await adminService.cancelInterview(iv.id, { note: 'Cancelled from Interview Desk' });
      showToast('Interview cancelled.');
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const submitModal = async (e) => {
    e.preventDefault();
    try {
      if (activeModal.type === 'reschedule') {
        await adminService.rescheduleInterview(activeModal.iv.id, {
          ...form,
          scheduledAt: new Date(form.scheduledAt).toISOString(),
        });
        showToast('Interview rescheduled.');
      } else {
        await adminService.saveInterviewFeedback(activeModal.iv.id, {
          status: form.status,
          feedback: form.feedback,
          privateNotes: form.privateNotes,
          scores: {
            technical: form.technical === '' ? null : Number(form.technical),
            communication: form.communication === '' ? null : Number(form.communication),
            problemSolving: form.problemSolving === '' ? null : Number(form.problemSolving),
            cultureFit: form.cultureFit === '' ? null : Number(form.cultureFit),
            overall: form.overall === '' ? null : Number(form.overall),
          },
        });
        showToast('Evaluation saved.');
      }
      setActiveModal(null);
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return <LoadingSpinner label="Loading Interviews..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-white font-mono uppercase tracking-tight">
          Interviews
        </h1>
        <p className="text-xs text-zinc-400 font-mono mt-1">
          Manage schedules, reschedules, evaluation scores, and private interviewer feedback. Schedule new slots from any candidate profile.
        </p>
      </div>

      {interviews.length === 0 ? (
        <div className="p-12 rounded-3xl glass-panel border border-zinc-800 text-center space-y-2">
          <CalendarClock className="w-8 h-8 text-indigo-400 mx-auto" />
          <p className="text-sm text-zinc-300 font-mono">No interviews scheduled yet.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {interviews.map((iv) => (
            <div key={iv.id} className="p-5 sm:p-6 rounded-3xl glass-panel border border-zinc-800 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-white">{iv.candidateName}</span>
                    <span className="text-[10px] font-mono text-indigo-300">{iv.applicationId}</span>
                  </div>
                  <div className="text-xs text-zinc-400 mt-0.5">
                    {iv.department} • Interviewer: {iv.interviewerName}
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full text-[10px] font-mono font-bold uppercase bg-indigo-500/15 border border-indigo-500/30 text-indigo-200 self-start">
                  {iv.status}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-zinc-300">
                <div><span className="text-[10px] font-mono text-zinc-500 uppercase block">Date & Time</span>{formatDateTime(iv.scheduledAt)} ({iv.durationMinutes}m)</div>
                <div><span className="text-[10px] font-mono text-zinc-500 uppercase block">Mode</span>{iv.mode}</div>
                <div className="break-all"><span className="text-[10px] font-mono text-zinc-500 uppercase block">Location / Link</span>{iv.locationOrLink}</div>
              </div>

              {iv.scores?.overall !== null && iv.scores?.overall !== undefined && (
                <div className="text-xs font-mono text-emerald-300">
                  Overall Score: {iv.scores.overall}/10
                </div>
              )}

              <div className="flex flex-wrap gap-2 pt-2 border-t border-zinc-800/80">
                <button
                  type="button"
                  onClick={() => openFeedback(iv)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-950/50 border border-emerald-800/50 text-xs font-mono text-emerald-300 cursor-pointer"
                >
                  <ClipboardCheck className="w-3.5 h-3.5" />
                  <span>Evaluation</span>
                </button>
                {isAdmin && iv.status !== 'CANCELLED' && (
                  <>
                    <button
                      type="button"
                      onClick={() => openReschedule(iv)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.05] border border-white/10 text-xs font-mono text-zinc-200 cursor-pointer"
                    >
                      <Edit className="w-3.5 h-3.5" />
                      <span>Reschedule</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCancel(iv)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-950/50 border border-red-800/50 text-xs font-mono text-red-300 cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Cancel</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {activeModal && (
        <div
          className="fixed inset-0 z-[150] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setActiveModal(null)}
        >
          <form
            onSubmit={submitModal}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-[#0a0a10] border border-zinc-800 p-6 space-y-4"
          >
            <h3 className="text-lg font-black text-white font-mono uppercase">
              {activeModal.type === 'reschedule' ? 'Reschedule Interview' : 'Interview Evaluation'}
            </h3>
            {activeModal.type === 'reschedule' ? (
              <>
                <input
                  type="datetime-local"
                  required
                  value={form.scheduledAt}
                  onChange={(e) => setForm((p) => ({ ...p, scheduledAt: e.target.value }))}
                  className="w-full px-3 py-2.5 rounded-xl minimal-input text-xs"
                />
                <input
                  type="text"
                  value={form.locationOrLink}
                  onChange={(e) => setForm((p) => ({ ...p, locationOrLink: e.target.value }))}
                  placeholder="Location or meeting link"
                  className="w-full px-3 py-2.5 rounded-xl minimal-input text-xs"
                />
                <textarea
                  rows={2}
                  value={form.candidateMessage}
                  onChange={(e) => setForm((p) => ({ ...p, candidateMessage: e.target.value }))}
                  placeholder="Candidate message"
                  className="w-full px-3 py-2 rounded-xl minimal-input text-xs"
                />
              </>
            ) : (
              <>
                <select
                  value={form.status}
                  onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
                  className="w-full px-3 py-2.5 rounded-xl minimal-input text-xs"
                >
                  <option value="COMPLETED">Completed</option>
                  <option value="NO_SHOW">No Show</option>
                  <option value="SCHEDULED">Scheduled</option>
                </select>
                <div className="grid grid-cols-2 gap-2">
                  {['technical', 'communication', 'problemSolving', 'cultureFit', 'overall'].map((k) => (
                    <div key={k}>
                      <label className="text-[10px] font-mono uppercase text-zinc-500">{k} (0–10)</label>
                      <input
                        type="number"
                        min={0}
                        max={10}
                        step="0.5"
                        value={form[k]}
                        onChange={(e) => setForm((p) => ({ ...p, [k]: e.target.value }))}
                        className="w-full mt-0.5 px-3 py-2 rounded-xl minimal-input text-xs"
                      />
                    </div>
                  ))}
                </div>
                <textarea
                  rows={2}
                  value={form.feedback}
                  onChange={(e) => setForm((p) => ({ ...p, feedback: e.target.value }))}
                  placeholder="Private interview feedback..."
                  className="w-full px-3 py-2 rounded-xl minimal-input text-xs"
                />
                <textarea
                  rows={2}
                  value={form.privateNotes}
                  onChange={(e) => setForm((p) => ({ ...p, privateNotes: e.target.value }))}
                  placeholder="Private notes..."
                  className="w-full px-3 py-2 rounded-xl minimal-input text-xs"
                />
              </>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="px-4 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-mono text-zinc-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-mono font-bold text-white cursor-pointer"
              >
                Save
              </button>
            </div>
          </form>
        </div>
      )}

      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />
    </div>
  );
}
