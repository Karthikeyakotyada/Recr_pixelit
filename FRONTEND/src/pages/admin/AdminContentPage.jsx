import React, { useEffect, useState } from 'react';
import { Save, Plus, Trash2, ArrowUp, ArrowDown } from 'lucide-react';
import { adminService } from '../../services/adminService';
import { useAuth } from '../../context/AuthContext';
import { useConfig } from '../../context/ConfigContext';
import { ICON_NAMES, getDynamicIcon } from '../../utils/icons';
import { LoadingSpinner } from '../../components/common/LoadingState';
import Toast from '../../components/common/Toast';

export default function AdminContentPage() {
  const { admin } = useAuth();
  const { refresh: refreshPublicConfig } = useConfig();
  const canEdit = admin?.role === 'superadmin' || admin?.role === 'admin';

  const [config, setConfig] = useState(null);
  const [faqs, setFaqs] = useState([]);
  const [newFaq, setNewFaq] = useState({ question: '', answer: '', category: 'General' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState({ message: '', type: 'success' });

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast({ message: '', type: 'success' }), 3500);
  };

  const load = async () => {
    setLoading(true);
    try {
      const [cfgRes, faqRes] = await Promise.all([
        adminService.getConfig(),
        adminService.listFaqs(),
      ]);
      setConfig({
        ...cfgRes.data,
        about: {
          ...cfgRes.data?.about,
          highlights: Array.isArray(cfgRes.data?.about?.highlights)
            ? cfgRes.data.about.highlights
            : [],
        },
        processStages: Array.isArray(cfgRes.data?.processStages)
          ? [...cfgRes.data.processStages].sort((a, b) => (a.stepNumber || 0) - (b.stepNumber || 0))
          : [],
        benefits: Array.isArray(cfgRes.data?.benefits) ? cfgRes.data.benefits : [],
      });
      setFaqs(faqRes.data || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const updateHighlight = (idx, value) => {
    setConfig((p) => {
      const next = [...(p.about?.highlights || [])];
      next[idx] = value;
      return { ...p, about: { ...p.about, highlights: next } };
    });
  };

  const addHighlight = () => {
    setConfig((p) => {
      const current = p.about?.highlights || [];
      if (current.length >= 30) return p;
      return { ...p, about: { ...p.about, highlights: [...current, ''] } };
    });
  };

  const removeHighlight = (idx) => {
    setConfig((p) => {
      const next = (p.about?.highlights || []).filter((_, i) => i !== idx);
      return { ...p, about: { ...p.about, highlights: next } };
    });
  };

  const updateStage = (idx, field, value) => {
    setConfig((p) => {
      const next = (p.processStages || []).map((stage, i) =>
        i === idx ? { ...stage, [field]: value } : stage
      );
      return { ...p, processStages: next };
    });
  };

  const addStage = () => {
    setConfig((p) => {
      const current = p.processStages || [];
      if (current.length >= 12) return p;
      return {
        ...p,
        processStages: [
          ...current,
          { stepNumber: current.length + 1, title: '', description: '', timeline: '' },
        ],
      };
    });
  };

  const removeStage = (idx) => {
    setConfig((p) => {
      const next = (p.processStages || [])
        .filter((_, i) => i !== idx)
        .map((stage, i) => ({ ...stage, stepNumber: i + 1 }));
      return { ...p, processStages: next };
    });
  };

  const moveStage = (idx, direction) => {
    setConfig((p) => {
      const current = [...(p.processStages || [])];
      const target = idx + direction;
      if (target < 0 || target >= current.length) return p;
      [current[idx], current[target]] = [current[target], current[idx]];
      const renumbered = current.map((stage, i) => ({ ...stage, stepNumber: i + 1 }));
      return { ...p, processStages: renumbered };
    });
  };

  const updateBenefit = (idx, field, value) => {
    setConfig((p) => {
      const next = (p.benefits || []).map((benefit, i) =>
        i === idx ? { ...benefit, [field]: value } : benefit
      );
      return { ...p, benefits: next };
    });
  };

  const addBenefit = () => {
    setConfig((p) => {
      const current = p.benefits || [];
      if (current.length >= 12) return p;
      return {
        ...p,
        benefits: [...current, { title: '', description: '', icon: 'Sparkles' }],
      };
    });
  };

  const removeBenefit = (idx) => {
    setConfig((p) => {
      const next = (p.benefits || []).filter((_, i) => i !== idx);
      return { ...p, benefits: next };
    });
  };

  const handleSaveConfig = async (e) => {
    e.preventDefault();
    const cleanedHighlights = (config.about?.highlights || [])
      .map((item) => item.trim())
      .filter(Boolean);

    const cleanedStages = (config.processStages || []).map((stage, i) => ({
      stepNumber: i + 1,
      title: (stage.title || '').trim(),
      description: (stage.description || '').trim(),
      timeline: (stage.timeline || '').trim(),
    }));

    const invalidStage = cleanedStages.find((s) => s.title.length < 2 || s.description.length < 2);
    if (invalidStage) {
      showToast('Each recruitment process stage needs a title and description (min 2 chars).', 'error');
      return;
    }

    const cleanedBenefits = (config.benefits || []).map((b) => ({
      title: (b.title || '').trim(),
      description: (b.description || '').trim(),
      icon: (b.icon || 'Sparkles').trim(),
    }));

    const invalidBenefit = cleanedBenefits.find((b) => b.title.length < 2 || b.description.length < 2);
    if (invalidBenefit) {
      showToast('Each benefit needs a title and description (min 2 chars).', 'error');
      return;
    }

    setSaving(true);
    try {
      const res = await adminService.updateConfig({
        cycle: config.cycle,
        status: config.status,
        openDate: config.openDate || null,
        closeDate: config.closeDate || null,
        hero: config.hero,
        about: {
          ...config.about,
          highlights: cleanedHighlights,
        },
        processStages: cleanedStages,
        benefits: cleanedBenefits,
        contact: config.contact,
        formConfig: config.formConfig,
      });
      if (res?.data) {
        setConfig({
          ...res.data,
          about: {
            ...res.data.about,
            highlights: Array.isArray(res.data.about?.highlights) ? res.data.about.highlights : [],
          },
          processStages: Array.isArray(res.data.processStages) ? res.data.processStages : [],
          benefits: Array.isArray(res.data.benefits) ? res.data.benefits : [],
        });
      }
      await refreshPublicConfig({ silent: true });
      showToast('Configuration saved and synced to public website.');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleAddFaq = async (e) => {
    e.preventDefault();
    try {
      await adminService.createFaq({ ...newFaq, order: faqs.length + 1 });
      setNewFaq({ question: '', answer: '', category: 'General' });
      await refreshPublicConfig({ silent: true });
      showToast('FAQ added.');
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteFaq = async (id) => {
    try {
      await adminService.deleteFaq(id);
      await refreshPublicConfig({ silent: true });
      showToast('FAQ deleted.');
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading || !config) return <LoadingSpinner label="Loading Configuration..." />;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-black text-white font-mono uppercase tracking-tight">
          Config, Content & FAQ
        </h1>
        <p className="text-xs text-zinc-400 font-mono mt-1">
          Control live recruitment status, dates, hero text, mission/vision, what we do, process stages, benefits, contact details, and FAQs.
        </p>
      </div>

      <form onSubmit={handleSaveConfig} className="space-y-6">
        {/* Cycle & Status */}
        <div className="p-6 rounded-3xl glass-panel border border-zinc-800 space-y-4">
          <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-indigo-300">
            Recruitment Cycle & Status
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="text-[10px] font-mono uppercase text-zinc-400">Cycle ID</label>
              <input
                type="text"
                disabled={!canEdit}
                value={config.cycle || ''}
                onChange={(e) => setConfig((p) => ({ ...p, cycle: e.target.value.toUpperCase() }))}
                className="w-full mt-1 px-3 py-2.5 rounded-xl minimal-input font-mono text-xs"
              />
            </div>
            <div>
              <label className="text-[10px] font-mono uppercase text-zinc-400">Live Status</label>
              <select
                disabled={!canEdit}
                value={config.status || 'OPEN'}
                onChange={(e) => setConfig((p) => ({ ...p, status: e.target.value }))}
                className="w-full mt-1 px-3 py-2.5 rounded-xl minimal-input text-xs"
              >
                <option value="OPEN">Applications Open</option>
                <option value="CLOSING_SOON">Applications Closing Soon</option>
                <option value="CLOSED">Applications Closed</option>
              </select>
            </div>
            <div>
              <label className="text-[10px] font-mono uppercase text-zinc-400">Open Date (Optional)</label>
              <input
                type="date"
                disabled={!canEdit}
                value={config.openDate ? new Date(config.openDate).toISOString().slice(0, 10) : ''}
                onChange={(e) => setConfig((p) => ({ ...p, openDate: e.target.value || null }))}
                className="w-full mt-1 px-3 py-2.5 rounded-xl minimal-input text-xs"
              />
            </div>
            <div>
              <label className="text-[10px] font-mono uppercase text-zinc-400">Close Date (Optional)</label>
              <input
                type="date"
                disabled={!canEdit}
                value={config.closeDate ? new Date(config.closeDate).toISOString().slice(0, 10) : ''}
                onChange={(e) => setConfig((p) => ({ ...p, closeDate: e.target.value || null }))}
                className="w-full mt-1 px-3 py-2.5 rounded-xl minimal-input text-xs"
              />
            </div>
          </div>
        </div>

        {/* Hero Copy */}
        <div className="p-6 rounded-3xl glass-panel border border-zinc-800 space-y-4">
          <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-indigo-300">
            Hero Section Copy
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              type="text"
              disabled={!canEdit}
              placeholder="Headline Top"
              value={config.hero?.headlineTop || ''}
              onChange={(e) => setConfig((p) => ({ ...p, hero: { ...p.hero, headlineTop: e.target.value } }))}
              className="px-3 py-2.5 rounded-xl minimal-input text-xs"
            />
            <input
              type="text"
              disabled={!canEdit}
              placeholder="Headline Accent"
              value={config.hero?.headlineAccent || ''}
              onChange={(e) => setConfig((p) => ({ ...p, hero: { ...p.hero, headlineAccent: e.target.value } }))}
              className="px-3 py-2.5 rounded-xl minimal-input text-xs"
            />
            <textarea
              rows={2}
              disabled={!canEdit}
              placeholder="Supporting subtitle"
              value={config.hero?.subtitle || ''}
              onChange={(e) => setConfig((p) => ({ ...p, hero: { ...p.hero, subtitle: e.target.value } }))}
              className="sm:col-span-2 px-3 py-2.5 rounded-xl minimal-input text-xs"
            />
          </div>
        </div>

        {/* About, Mission, Vision, What We Do & Contact */}
        <div className="p-6 rounded-3xl glass-panel border border-zinc-800 space-y-4">
          <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-indigo-300">
            About, Mission, Vision & Contact
          </h2>
          <div>
            <label className="text-[10px] font-mono uppercase text-zinc-400">About Description</label>
            <textarea
              rows={3}
              maxLength={1500}
              disabled={!canEdit}
              value={config.about?.description || ''}
              onChange={(e) => setConfig((p) => ({ ...p, about: { ...p.about, description: e.target.value } }))}
              className="w-full mt-1 px-3 py-2.5 rounded-xl minimal-input text-xs"
              placeholder="About PixelIT description"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div>
              <label className="text-[10px] font-mono uppercase text-zinc-400">Our Mission</label>
              <textarea
                rows={3}
                maxLength={800}
                disabled={!canEdit}
                value={config.about?.mission || ''}
                onChange={(e) => setConfig((p) => ({ ...p, about: { ...p.about, mission: e.target.value } }))}
                className="w-full mt-1 px-3 py-2.5 rounded-xl minimal-input text-xs"
                placeholder="Our mission statement"
              />
            </div>
            <div>
              <label className="text-[10px] font-mono uppercase text-zinc-400">Our Vision</label>
              <textarea
                rows={3}
                maxLength={800}
                disabled={!canEdit}
                value={config.about?.vision || ''}
                onChange={(e) => setConfig((p) => ({ ...p, about: { ...p.about, vision: e.target.value } }))}
                className="w-full mt-1 px-3 py-2.5 rounded-xl minimal-input text-xs"
                placeholder="Our vision statement"
              />
            </div>
          </div>

          <div className="space-y-2.5 pt-2 border-t border-zinc-800/80">
            <div className="flex items-center justify-between gap-2">
              <label className="text-[10px] font-mono uppercase text-zinc-400">
                What We Do ({(config.about?.highlights || []).length})
              </label>
              {canEdit && (
                <button
                  type="button"
                  disabled={(config.about?.highlights || []).length >= 30}
                  onClick={addHighlight}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.1] disabled:opacity-40 border border-white/10 text-[11px] font-mono font-semibold text-white cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  <span>Add Item</span>
                </button>
              )}
            </div>
            <div className="space-y-2">
              {(config.about?.highlights || []).map((item, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    maxLength={200}
                    disabled={!canEdit}
                    value={item}
                    onChange={(e) => updateHighlight(idx, e.target.value)}
                    placeholder={`Highlight #${idx + 1}`}
                    className="flex-1 px-3 py-2 rounded-xl minimal-input text-xs"
                  />
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => removeHighlight(idx)}
                      className="p-2 rounded-lg text-zinc-500 hover:text-red-400 hover:bg-red-500/10 cursor-pointer shrink-0"
                      aria-label="Remove highlight"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
              {!(config.about?.highlights || []).length && (
                <p className="text-[11px] font-mono text-zinc-500">No items added yet.</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-zinc-800/80">
            <div>
              <label className="text-[10px] font-mono uppercase text-zinc-400">Contact Email</label>
              <input
                type="email"
                disabled={!canEdit}
                value={config.contact?.email || ''}
                onChange={(e) => setConfig((p) => ({ ...p, contact: { ...p.contact, email: e.target.value } }))}
                className="w-full mt-1 px-3 py-2.5 rounded-xl minimal-input text-xs"
                placeholder="Contact email"
              />
            </div>
            <div>
              <label className="text-[10px] font-mono uppercase text-zinc-400">Contact Phone</label>
              <input
                type="text"
                disabled={!canEdit}
                value={config.contact?.phone || ''}
                onChange={(e) => setConfig((p) => ({ ...p, contact: { ...p.contact, phone: e.target.value } }))}
                className="w-full mt-1 px-3 py-2.5 rounded-xl minimal-input text-xs"
                placeholder="Contact phone"
              />
            </div>
          </div>
        </div>

        {/* Recruitment Process */}
        <div className="p-6 rounded-3xl glass-panel border border-zinc-800 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-indigo-300">
                Recruitment Process ({(config.processStages || []).length})
              </h2>
              <p className="text-[11px] text-zinc-500 mt-0.5">
                Steps shown in the "Recruitment Process" section on the homepage (max 12).
              </p>
            </div>
            {canEdit && (
              <button
                type="button"
                disabled={(config.processStages || []).length >= 12}
                onClick={addStage}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] disabled:opacity-40 border border-white/10 text-xs font-mono font-bold text-white cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Stage</span>
              </button>
            )}
          </div>

          <div className="space-y-3">
            {(config.processStages || []).map((stage, idx) => (
              <div
                key={idx}
                className="p-4 rounded-2xl bg-zinc-950/70 border border-zinc-800 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center justify-center px-2.5 py-1 rounded-lg bg-indigo-500/15 border border-indigo-500/30 text-[11px] font-mono font-bold text-indigo-300">
                    Step {String(idx + 1).padStart(2, '0')}
                  </span>
                  {canEdit && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveStage(idx, -1)}
                        className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 disabled:opacity-30 cursor-pointer"
                        aria-label="Move stage up"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === (config.processStages || []).length - 1}
                        onClick={() => moveStage(idx, 1)}
                        className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 disabled:opacity-30 cursor-pointer"
                        aria-label="Move stage down"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeStage(idx)}
                        className="p-1.5 rounded-lg text-zinc-500 hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                        aria-label="Remove stage"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    required
                    maxLength={80}
                    disabled={!canEdit}
                    placeholder="Stage title"
                    value={stage.title || ''}
                    onChange={(e) => updateStage(idx, 'title', e.target.value)}
                    className="sm:col-span-2 px-3 py-2 rounded-xl minimal-input text-xs"
                  />
                  <input
                    type="text"
                    maxLength={60}
                    disabled={!canEdit}
                    placeholder="Timeline (e.g. Week 1)"
                    value={stage.timeline || ''}
                    onChange={(e) => updateStage(idx, 'timeline', e.target.value)}
                    className="px-3 py-2 rounded-xl minimal-input text-xs font-mono"
                  />
                </div>

                <textarea
                  rows={2}
                  required
                  maxLength={400}
                  disabled={!canEdit}
                  placeholder="Stage description"
                  value={stage.description || ''}
                  onChange={(e) => updateStage(idx, 'description', e.target.value)}
                  className="w-full px-3 py-2 rounded-xl minimal-input text-xs"
                />
              </div>
            ))}
            {!(config.processStages || []).length && (
              <p className="text-xs font-mono text-zinc-500">No process stages configured.</p>
            )}
          </div>
        </div>

        {/* Benefits of Joining */}
        <div className="p-6 rounded-3xl glass-panel border border-zinc-800 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-indigo-300">
                Benefits of Joining ({(config.benefits || []).length})
              </h2>
              <p className="text-[11px] text-zinc-500 mt-0.5">
                Cards shown in the "Benefits of Joining" section on the homepage (max 12).
              </p>
            </div>
            {canEdit && (
              <button
                type="button"
                disabled={(config.benefits || []).length >= 12}
                onClick={addBenefit}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] disabled:opacity-40 border border-white/10 text-xs font-mono font-bold text-white cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Benefit</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {(config.benefits || []).map((benefit, idx) => {
              const IconPreview = getDynamicIcon(benefit.icon);
              return (
                <div
                  key={idx}
                  className="p-4 rounded-2xl bg-zinc-950/70 border border-zinc-800 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-indigo-500/20 to-pink-500/15 border border-white/10 flex items-center justify-center text-indigo-300 shrink-0">
                        <IconPreview className="w-4 h-4" />
                      </div>
                      <select
                        disabled={!canEdit}
                        value={benefit.icon || 'Sparkles'}
                        onChange={(e) => updateBenefit(idx, 'icon', e.target.value)}
                        className="px-2.5 py-1.5 rounded-lg minimal-input text-xs font-mono"
                      >
                        {ICON_NAMES.map((name) => (
                          <option key={name} value={name}>
                            {name}
                          </option>
                        ))}
                      </select>
                    </div>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => removeBenefit(idx)}
                        className="p-1.5 rounded-lg text-zinc-500 hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                        aria-label="Remove benefit"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <input
                    type="text"
                    required
                    maxLength={80}
                    disabled={!canEdit}
                    placeholder="Benefit title"
                    value={benefit.title || ''}
                    onChange={(e) => updateBenefit(idx, 'title', e.target.value)}
                    className="w-full px-3 py-2 rounded-xl minimal-input text-xs"
                  />

                  <textarea
                    rows={2}
                    required
                    maxLength={400}
                    disabled={!canEdit}
                    placeholder="Benefit description"
                    value={benefit.description || ''}
                    onChange={(e) => updateBenefit(idx, 'description', e.target.value)}
                    className="w-full px-3 py-2 rounded-xl minimal-input text-xs"
                  />
                </div>
              );
            })}
            {!(config.benefits || []).length && (
              <p className="text-xs font-mono text-zinc-500">No benefits configured.</p>
            )}
          </div>
        </div>

        {canEdit && (
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-xs font-mono font-bold text-white cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Configuration'}</span>
          </button>
        )}
      </form>

      {/* FAQs */}
      <div className="p-6 rounded-3xl glass-panel border border-zinc-800 space-y-5">
        <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-indigo-300">
          FAQ Management ({faqs.length})
        </h2>

        <div className="space-y-3">
          {faqs.map((faq) => (
            <div key={faq.id} className="p-4 rounded-2xl bg-zinc-950/70 border border-zinc-800 flex items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="text-xs font-bold text-white">{faq.question}</div>
                <div className="text-xs text-zinc-400">{faq.answer}</div>
              </div>
              {canEdit && (
                <button
                  type="button"
                  onClick={() => handleDeleteFaq(faq.id)}
                  className="text-zinc-500 hover:text-red-400 cursor-pointer shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>

        {canEdit && (
          <form onSubmit={handleAddFaq} className="space-y-3 pt-3 border-t border-zinc-800/80">
            <input
              type="text"
              required
              placeholder="New FAQ question"
              value={newFaq.question}
              onChange={(e) => setNewFaq((p) => ({ ...p, question: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl minimal-input text-xs"
            />
            <textarea
              required
              rows={2}
              placeholder="Answer"
              value={newFaq.answer}
              onChange={(e) => setNewFaq((p) => ({ ...p, answer: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl minimal-input text-xs"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] border border-white/10 text-xs font-mono font-bold text-white cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add FAQ</span>
            </button>
          </form>
        )}
      </div>

      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />
    </div>
  );
}
