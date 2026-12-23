import React, { useEffect, useState } from 'react';
import { Plus, Trash2, ToggleLeft, ToggleRight, Layers } from 'lucide-react';
import { adminService } from '../../services/adminService';
import { useAuth } from '../../context/AuthContext';
import { LoadingSpinner } from '../../components/common/LoadingState';
import Toast from '../../components/common/Toast';

export default function AdminDepartmentsPage() {
  const { admin } = useAuth();
  const canEdit = admin?.role === 'superadmin' || admin?.role === 'admin';
  const isSuper = admin?.role === 'superadmin';

  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState({ message: '', type: 'success' });

  const [newDept, setNewDept] = useState({
    name: '',
    tagline: '',
    description: '',
    icon: 'Code2',
    skills: '',
    eligibility: '',
  });

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast({ message: '', type: 'success' }), 3500);
  };

  const load = async () => {
    setLoading(true);
    try {
      const res = await adminService.listDepartments();
      setDepartments(res.data || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreateDept = async (e) => {
    e.preventDefault();
    try {
      await adminService.createDepartment({
        name: newDept.name,
        tagline: newDept.tagline,
        description: newDept.description,
        icon: newDept.icon,
        skills: newDept.skills
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        eligibility: newDept.eligibility,
      });
      setNewDept({ name: '', tagline: '', description: '', icon: 'Code2', skills: '', eligibility: '' });
      showToast('Domain created.');
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const toggleFlag = async (dept, field) => {
    try {
      await adminService.updateDepartment(dept.id, { [field]: !dept[field] });
      showToast('Domain updated.');
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteDept = async (dept) => {
    if (!window.confirm(`Delete domain "${dept.name}"?`)) return;
    try {
      await adminService.deleteDepartment(dept.id);
      showToast('Domain deleted.');
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return <LoadingSpinner label="Loading Domains..." />;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-black text-white font-mono uppercase tracking-tight">
          Domains
        </h1>
        <p className="text-xs text-zinc-400 font-mono mt-1">
          Changes persist directly to MongoDB and update the public site and application form immediately.
        </p>
      </div>

      {/* Add Department */}
      {canEdit && (
        <form
          onSubmit={handleCreateDept}
          className="p-6 rounded-3xl glass-panel border border-zinc-800 space-y-4"
        >
          <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-indigo-300 flex items-center gap-2">
            <Plus className="w-4 h-4" />
            Create New Domain
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <input
              type="text"
              required
              placeholder="Domain name"
              value={newDept.name}
              onChange={(e) => setNewDept((p) => ({ ...p, name: e.target.value }))}
              className="px-3.5 py-2.5 rounded-xl minimal-input text-xs"
            />
            <input
              type="text"
              placeholder="Short tagline"
              value={newDept.tagline}
              onChange={(e) => setNewDept((p) => ({ ...p, tagline: e.target.value }))}
              className="px-3.5 py-2.5 rounded-xl minimal-input text-xs"
            />
            <select
              value={newDept.icon}
              onChange={(e) => setNewDept((p) => ({ ...p, icon: e.target.value }))}
              className="px-3.5 py-2.5 rounded-xl minimal-input text-xs"
            >
              {['Globe', 'Code2', 'Palette', 'CalendarCheck', 'Megaphone', 'Layers', 'Terminal', 'Camera', 'Cpu'].map(
                (i) => (
                  <option key={i} value={i}>{i}</option>
                )
              )}
            </select>
            <textarea
              required
              rows={2}
              placeholder="Full description (min 10 chars)"
              value={newDept.description}
              onChange={(e) => setNewDept((p) => ({ ...p, description: e.target.value }))}
              className="sm:col-span-2 lg:col-span-3 px-3.5 py-2.5 rounded-xl minimal-input text-xs"
            />
            <input
              type="text"
              placeholder="Skills (comma-separated)"
              value={newDept.skills}
              onChange={(e) => setNewDept((p) => ({ ...p, skills: e.target.value }))}
              className="sm:col-span-2 px-3.5 py-2.5 rounded-xl minimal-input text-xs"
            />
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-mono font-bold text-white cursor-pointer"
            >
              Add Domain
            </button>
          </div>
        </form>
      )}

      {/* Existing Departments */}
      <div className="space-y-5">
        {departments.map((d) => (
          <div key={d.id} className="p-6 rounded-3xl glass-panel border border-zinc-800 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 flex items-center justify-center">
                    <Layers className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-white font-mono uppercase">{d.name}</h3>
                    <p className="text-xs text-zinc-400">{d.tagline || d.description}</p>
                  </div>
                </div>

                {canEdit && (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleFlag(d, 'isActive')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[11px] font-mono cursor-pointer ${
                        d.isActive
                          ? 'bg-emerald-950/50 border-emerald-800/50 text-emerald-300'
                          : 'bg-zinc-900 border-zinc-800 text-zinc-500'
                      }`}
                    >
                      {d.isActive ? <ToggleRight className="w-4 h-4" /> : <ToggleLeft className="w-4 h-4" />}
                      <span>{d.isActive ? 'Visible' : 'Hidden'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleFlag(d, 'acceptingApplications')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[11px] font-mono cursor-pointer ${
                        d.acceptingApplications
                          ? 'bg-indigo-500/15 border-indigo-500/40 text-indigo-200'
                          : 'bg-red-950/50 border-red-800/50 text-red-300'
                      }`}
                    >
                      <span>{d.acceptingApplications ? 'Accepting Apps' : 'Apps Closed'}</span>
                    </button>
                    {isSuper && (
                      <button
                        type="button"
                        onClick={() => handleDeleteDept(d)}
                        className="p-2 rounded-lg bg-red-950/40 border border-red-900/50 text-red-300 hover:bg-red-900/50 cursor-pointer"
                        aria-label={`Delete ${d.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </div>
          </div>
        ))}
      </div>

      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />
    </div>
  );
}
