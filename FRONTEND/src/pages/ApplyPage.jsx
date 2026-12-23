import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Lock,
  Send,
  Edit3,
} from 'lucide-react';
import { useConfig } from '../context/ConfigContext';
import { publicService } from '../services/publicService';
import { applicationService } from '../services/applicationService';
import StepIndicator from '../components/common/StepIndicator';
import { RecruitmentStatusBadge } from '../components/common/StatusBadge';
import { LoadingSpinner } from '../components/common/LoadingState';
import { validateStep } from '../utils/validation';

const DRAFT_KEY = 'pixelit_recr_application_draft_v1';
const CONFIRMATION_KEY = 'pixelit_recr_last_confirmation';

const STEPS = ['Personal', 'Preferences', 'Skills', 'Motivation', 'Review'];

const EMPTY_FORM = {
  personalInfo: {
    fullName: '',
    collegeEmail: '',
    personalEmail: '',
    registerNumber: '',
    phone: '',
    academicDepartment: '',
    academicYear: '',
    collegeName: 'Kalasalingam Academy of Research and Education',
  },
  preferences: {
    firstDepartment: '',
    secondDepartment: '',
    preferredPosition: '',
    otherInterests: '',
  },
  skillsExperience: {
    technicalSkills: '',
    creativeSkills: '',
    previousExperience: '',
    projectsAndAchievements: '',
    githubUrl: '',
    linkedinUrl: '',
    portfolioUrl: '',
  },
  motivation: {
    whyJoin: '',
    expectations: '',
    additionalInfo: '',
  },
};

function classifyDepartmentCategory(dept) {
  if (!dept) return null;
  const text = `${dept.slug || ''} ${dept.name || ''}`.toLowerCase();
  if (/\b(web|tech|technical|dev|development|coding|software|ai|ml|cyber|cloud|data|app|android|ios|blockchain)\b/.test(text)) {
    return 'technical';
  }
  if (/\b(media|design|creative|video|photo|ui|ux|graphic)\b/.test(text)) {
    return 'creative';
  }
  if (/\b(event|market|marketing|outreach|operation|operations|management|content|pr|hr|finance|sponsorship|community)\b/.test(text)) {
    return 'management';
  }
  return 'general';
}

function loadDraft() {
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function makeIdempotencyKey() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `pix_${crypto.randomUUID()}`;
  }
  return `pix_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
}

function FieldError({ message }) {
  if (!message) return null;
  return <p className="mt-1.5 text-[11px] font-mono text-rose-400">{message}</p>;
}

export default function ApplyPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preselectedDept = searchParams.get('dept') || '';
  const { config, loading: configLoading } = useConfig();

  const initialDraft = useMemo(() => loadDraft(), []);
  const [step, setStep] = useState(initialDraft?.step || 1);
  const [idempotencyKey, setIdempotencyKey] = useState(
    () => initialDraft?.idempotencyKey || makeIdempotencyKey()
  );
  const [form, setForm] = useState(() => ({
    personalInfo: {
      ...EMPTY_FORM.personalInfo,
      collegeName: config?.formConfig?.collegeDefault || EMPTY_FORM.personalInfo.collegeName,
      ...(initialDraft?.form?.personalInfo || {}),
    },
    preferences: {
      ...EMPTY_FORM.preferences,
      ...(initialDraft?.form?.preferences || {}),
      ...(preselectedDept ? { firstDepartment: preselectedDept } : {}),
    },
    skillsExperience: {
      ...EMPTY_FORM.skillsExperience,
      ...(initialDraft?.form?.skillsExperience || {}),
    },
    motivation: {
      ...EMPTY_FORM.motivation,
      ...(initialDraft?.form?.motivation || {}),
    },
  }));

  const [acceptingDepts, setAcceptingDepts] = useState([]);
  const [deptsLoading, setDeptsLoading] = useState(true);
  const [errors, setErrors] = useState({});
  const [shake, setShake] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Fetch only departments currently accepting applications from backend
  useEffect(() => {
    let active = true;
    publicService
      .getDepartments({ acceptingOnly: true })
      .then((list) => {
        if (!active) return;
        setAcceptingDepts(list);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setDeptsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Save draft to sessionStorage so mobile refreshes / spotty networks never lose progress
  useEffect(() => {
    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ step, form, idempotencyKey }));
    } catch {
      // ignore quota errors
    }
  }, [step, form, idempotencyKey]);

  const updateField = (section, field, value) => {
    setForm((prev) => {
      const nextSection = { ...prev[section], [field]: value };
      if (section === 'preferences' && field === 'firstDepartment') {
        nextSection.preferredPosition = '';
        if (nextSection.secondDepartment === value) nextSection.secondDepartment = '';
      }
      return { ...prev, [section]: nextSection };
    });
    const key = `${section}.${field}`;
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
    if (submitError) setSubmitError('');
  };

  const selectedFirstDept = useMemo(
    () => acceptingDepts.find((d) => d.id === form.preferences.firstDepartment) || null,
    [acceptingDepts, form.preferences.firstDepartment]
  );

  const selectedSecondDept = useMemo(
    () => acceptingDepts.find((d) => d.id === form.preferences.secondDepartment) || null,
    [acceptingDepts, form.preferences.secondDepartment]
  );

  const skillConfig = useMemo(() => {
    const selected = [selectedFirstDept, selectedSecondDept].filter(Boolean);
    const categories = selected.map(classifyDepartmentCategory);
    const hasTech = categories.includes('technical');
    const hasCreative = categories.includes('creative');
    const hasManagement = categories.includes('management');
    const hasGeneral = categories.includes('general');

    const showTechnical = hasTech || hasGeneral || selected.length === 0;
    const showNonTech = hasCreative || hasManagement;

    const techDepts = selected.filter((d) => ['technical', 'general'].includes(classifyDepartmentCategory(d)));
    const nonTechDepts = selected.filter((d) => ['creative', 'management'].includes(classifyDepartmentCategory(d)));

    const techPlaceholder =
      techDepts
        .flatMap((d) => d.skills || [])
        .filter((v, i, a) => a.indexOf(v) === i)
        .slice(0, 5)
        .join(', ') || 'React, Node.js, Python, Git...';

    const nonTechPlaceholder =
      nonTechDepts
        .flatMap((d) => d.skills || [])
        .filter((v, i, a) => a.indexOf(v) === i)
        .slice(0, 5)
        .join(', ') || 'Figma, Video Editing, Hosting...';

    let nonTechLabel = 'Creative / Management Skills';
    if (hasCreative && !hasManagement) nonTechLabel = 'Creative Skills';
    else if (hasManagement && !hasCreative) nonTechLabel = 'Management & Outreach Skills';

    return {
      showTechnical,
      showNonTech,
      techLabel: hasTech ? 'Technical Skills (comma-separated)' : 'Relevant Skills (comma-separated)',
      techPlaceholder,
      nonTechLabel: `${nonTechLabel} (comma-separated)`,
      nonTechShortLabel: nonTechLabel,
      nonTechPlaceholder,
      deptSummary: selected.map((d) => d.name).join(' & '),
    };
  }, [selectedFirstDept, selectedSecondDept]);

  const academicYears = ['1st Year', '2nd Year'];

  const triggerShake = () => {
    setShake(true);
    setTimeout(() => setShake(false), 400);
  };

  const handleNext = () => {
    const stepErrors = validateStep(step, form);
    if (Object.keys(stepErrors).length > 0) {
      setErrors(stepErrors);
      triggerShake();
      return;
    }
    setErrors({});
    setStep((s) => Math.min(5, s + 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBack = () => {
    setStep((s) => Math.max(1, s - 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async () => {
    setSubmitError('');
    // Validate steps 1–4 before sending
    const allErrors = {
      ...validateStep(1, form),
      ...validateStep(2, form),
      ...validateStep(3, form),
      ...validateStep(4, form),
    };
    if (Object.keys(allErrors).length > 0) {
      setErrors(allErrors);
      const firstErrKey = Object.keys(allErrors)[0];
      if (firstErrKey.startsWith('personalInfo')) setStep(1);
      else if (firstErrKey.startsWith('preferences')) setStep(2);
      else if (firstErrKey.startsWith('skillsExperience')) setStep(3);
      else setStep(4);
      triggerShake();
      return;
    }

    setSubmitting(true);
    try {
      const res = await applicationService.submit({
        idempotencyKey,
        personalInfo: {
          ...form.personalInfo,
          collegeEmail: form.personalInfo.collegeEmail.trim().toLowerCase(),
          registerNumber: form.personalInfo.registerNumber.trim(),
          phone: form.personalInfo.phone.trim(),
        },
        preferences: {
          firstDepartment: form.preferences.firstDepartment,
          secondDepartment: form.preferences.secondDepartment,
          preferredPosition: '',
          otherInterests: form.preferences.otherInterests,
        },
        skillsExperience: {
          technicalSkills: skillConfig.showTechnical ? form.skillsExperience.technicalSkills : '',
          creativeSkills: skillConfig.showNonTech ? form.skillsExperience.creativeSkills : '',
          previousExperience: form.skillsExperience.previousExperience,
          projectsAndAchievements: form.skillsExperience.projectsAndAchievements,
          githubUrl: form.skillsExperience.githubUrl.trim(),
          linkedinUrl: form.skillsExperience.linkedinUrl.trim(),
          portfolioUrl: form.skillsExperience.portfolioUrl.trim(),
        },
        motivation: {
          whyJoin: form.motivation.whyJoin,
          expectations: form.motivation.expectations,
          additionalInfo: form.motivation.additionalInfo,
        },
      });

      const confirmation = {
        ...res.data,
        fullName: form.personalInfo.fullName,
        collegeEmail: form.personalInfo.collegeEmail,
      };
      try {
        sessionStorage.setItem(CONFIRMATION_KEY, JSON.stringify(confirmation));
        sessionStorage.removeItem(DRAFT_KEY);
      } catch {
        // ignore storage failures
      }
      navigate('/confirmation', { state: { confirmation }, replace: true });
    } catch (err) {
      setSubmitError(err.message || 'Submission failed. Please check your details and try again.');
      if (err.errors) {
        setErrors(err.errors);
      }
      if (err.status === 409) {
        // Rotate key if user ever fixes identity info
        setIdempotencyKey(makeIdempotencyKey());
      }
      // Refresh departments in case one closed mid-application
      publicService
        .getDepartments({ acceptingOnly: true })
        .then(setAcceptingDepts)
        .catch(() => {});
    } finally {
      setSubmitting(false);
    }
  };

  if (configLoading || deptsLoading) {
    return <LoadingSpinner label="Preparing Application Form..." />;
  }

  if (config?.status === 'CLOSED') {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-5">
        <div className="w-14 h-14 rounded-2xl bg-red-950/60 border border-red-800/50 text-red-300 flex items-center justify-center mx-auto">
          <Lock className="w-7 h-7" />
        </div>
        <RecruitmentStatusBadge status="CLOSED" />
        <h1 className="text-2xl sm:text-3xl font-black text-white font-mono uppercase">
          Applications Are Closed
        </h1>
        <p className="text-sm text-zinc-400 leading-relaxed">
          Submissions for cycle <strong className="text-zinc-200">{config.cycle}</strong> are currently closed. If you have already applied, you can securely track your status anytime.
        </p>
        <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
          <Link
            to="/track"
            className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-mono font-bold text-white transition-colors"
          >
            Track Application Status
          </Link>
          <Link
            to="/"
            className="px-6 py-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-xs font-mono text-zinc-200 transition-colors"
          >
            Return Home
          </Link>
        </div>
      </div>
    );
  }

  const inputClass = (key) =>
    `w-full min-h-[46px] px-4 py-2.5 rounded-xl minimal-input text-sm ${
      errors[key] ? 'minimal-input-error' : ''
    }`;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <div className="text-center space-y-3 mb-8">
        <RecruitmentStatusBadge status={config?.status || 'OPEN'} />
        <h1 className="text-3xl sm:text-4xl font-black text-white font-mono uppercase tracking-tight">
          Join PixelIT
        </h1>
        <p className="text-xs sm:text-sm text-zinc-400 max-w-lg mx-auto">
          Complete the 5 steps below. Your progress is automatically saved in this browser tab.
        </p>
      </div>

      <div className={`rounded-3xl glass-panel border-gradient-glow p-6 sm:p-8 shadow-2xl space-y-8 ${shake ? 'shake-invalid' : ''}`}>
        <StepIndicator steps={STEPS} currentStep={step} onStepClick={setStep} />

        {submitError && (
          <div className="p-4 rounded-2xl bg-red-950/60 border border-red-800/60 flex items-start gap-3 text-xs sm:text-sm text-red-200">
            <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
            <span>{submitError}</span>
          </div>
        )}

        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -12 }}
            transition={{ duration: 0.2 }}
            className="space-y-5"
          >
            {/* STEP 1 — Personal Information */}
            {step === 1 && (
              <>
                <h2 className="text-lg font-extrabold text-white font-mono uppercase tracking-tight">
                  1. Personal Information
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-mono text-zinc-300 uppercase tracking-wider mb-1.5">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      value={form.personalInfo.fullName}
                      onChange={(e) => updateField('personalInfo', 'fullName', e.target.value)}
                      placeholder="Enter your full name"
                      className={inputClass('personalInfo.fullName')}
                    />
                    <FieldError message={errors['personalInfo.fullName']} />
                  </div>

                  <div>
                    <label className="block text-xs font-mono text-zinc-300 uppercase tracking-wider mb-1.5">
                      College Email *
                    </label>
                    <input
                      type="email"
                      value={form.personalInfo.collegeEmail}
                      onChange={(e) => updateField('personalInfo', 'collegeEmail', e.target.value)}
                      placeholder="name@klu.ac.in"
                      className={inputClass('personalInfo.collegeEmail')}
                    />
                    <FieldError message={errors['personalInfo.collegeEmail']} />
                  </div>

                  <div>
                    <label className="block text-xs font-mono text-zinc-300 uppercase tracking-wider mb-1.5">
                      Personal Email (Optional)
                    </label>
                    <input
                      type="email"
                      value={form.personalInfo.personalEmail}
                      onChange={(e) => updateField('personalInfo', 'personalEmail', e.target.value)}
                      placeholder="you@gmail.com"
                      className={inputClass('personalInfo.personalEmail')}
                    />
                    <FieldError message={errors['personalInfo.personalEmail']} />
                  </div>

                  <div>
                    <label className="block text-xs font-mono text-zinc-300 uppercase tracking-wider mb-1.5">
                      Register Number *
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={12}
                      value={form.personalInfo.registerNumber}
                      onChange={(e) =>
                        updateField(
                          'personalInfo',
                          'registerNumber',
                          e.target.value.replace(/\D/g, '').slice(0, 12)
                        )
                      }
                      placeholder="10–12 digit register number"
                      className={`${inputClass('personalInfo.registerNumber')} font-mono`}
                    />
                    <FieldError message={errors['personalInfo.registerNumber']} />
                  </div>

                  <div>
                    <label className="block text-xs font-mono text-zinc-300 uppercase tracking-wider mb-1.5">
                      Phone Number *
                    </label>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      value={form.personalInfo.phone}
                      onChange={(e) =>
                        updateField(
                          'personalInfo',
                          'phone',
                          e.target.value.replace(/\D/g, '').slice(0, 10)
                        )
                      }
                      placeholder="9876543210"
                      className={`${inputClass('personalInfo.phone')} font-mono`}
                    />
                    <FieldError message={errors['personalInfo.phone']} />
                  </div>

                  <div>
                    <label className="block text-xs font-mono text-zinc-300 uppercase tracking-wider mb-1.5">
                      Department / Branch *
                    </label>
                    <input
                      type="text"
                      value={form.personalInfo.academicDepartment}
                      onChange={(e) =>
                        updateField('personalInfo', 'academicDepartment', e.target.value)
                      }
                      placeholder="e.g. CSE, ECE, IT"
                      className={inputClass('personalInfo.academicDepartment')}
                    />
                    <FieldError message={errors['personalInfo.academicDepartment']} />
                  </div>

                  <div>
                    <label className="block text-xs font-mono text-zinc-300 uppercase tracking-wider mb-1.5">
                      Academic Year *
                    </label>
                    <select
                      value={form.personalInfo.academicYear}
                      onChange={(e) => updateField('personalInfo', 'academicYear', e.target.value)}
                      className={inputClass('personalInfo.academicYear')}
                    >
                      <option value="">Select year</option>
                      {academicYears.map((yr) => (
                        <option key={yr} value={yr}>
                          {yr}
                        </option>
                      ))}
                    </select>
                    <FieldError message={errors['personalInfo.academicYear']} />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-mono text-zinc-300 uppercase tracking-wider mb-1.5">
                      College Name
                    </label>
                    <input
                      type="text"
                      value={form.personalInfo.collegeName}
                      onChange={(e) => updateField('personalInfo', 'collegeName', e.target.value)}
                      className={inputClass('personalInfo.collegeName')}
                    />
                  </div>
                </div>
              </>
            )}

            {/* STEP 2 — Domain Preferences */}
            {step === 2 && (
              <>
                <h2 className="text-lg font-extrabold text-white font-mono uppercase tracking-tight">
                  2. Domain Preferences
                </h2>
                {acceptingDepts.length === 0 ? (
                  <div className="p-5 rounded-2xl bg-amber-950/50 border border-amber-800/50 text-xs text-amber-200">
                    No domains are currently accepting applications. Please check back later.
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-mono text-zinc-300 uppercase tracking-wider mb-1.5">
                        First Preferred Domain *
                      </label>
                      <select
                        value={form.preferences.firstDepartment}
                        onChange={(e) =>
                          updateField('preferences', 'firstDepartment', e.target.value)
                        }
                        className={inputClass('preferences.firstDepartment')}
                      >
                        <option value="">Select your top domain</option>
                        {acceptingDepts.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.name}
                          </option>
                        ))}
                      </select>
                      <FieldError message={errors['preferences.firstDepartment']} />
                    </div>

                    {config?.formConfig?.allowSecondDepartment !== false && (
                      <div>
                        <label className="block text-xs font-mono text-zinc-300 uppercase tracking-wider mb-1.5">
                          Second Preferred Domain (Optional)
                        </label>
                        <select
                          value={form.preferences.secondDepartment}
                          onChange={(e) =>
                            updateField('preferences', 'secondDepartment', e.target.value)
                          }
                          className={inputClass('preferences.secondDepartment')}
                        >
                          <option value="">None</option>
                          {acceptingDepts
                            .filter((d) => d.id !== form.preferences.firstDepartment)
                            .map((d) => (
                              <option key={d.id} value={d.id}>
                                {d.name}
                              </option>
                            ))}
                        </select>
                        <FieldError message={errors['preferences.secondDepartment']} />
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-mono text-zinc-300 uppercase tracking-wider mb-1.5">
                        Other Interests (Optional)
                      </label>
                      <textarea
                        rows={3}
                        value={form.preferences.otherInterests}
                        onChange={(e) =>
                          updateField('preferences', 'otherInterests', e.target.value)
                        }
                        placeholder="Any other areas you'd like to explore at PixelIT?"
                        className={inputClass('preferences.otherInterests')}
                      />
                    </div>
                  </div>
                )}
              </>
            )}

            {/* STEP 3 — Skills & Experience */}
            {step === 3 && (
              <>
                <div className="space-y-1">
                  <h2 className="text-lg font-extrabold text-white font-mono uppercase tracking-tight">
                    3. Skills & Experience
                  </h2>
                  {skillConfig.deptSummary && (
                    <p className="text-xs text-zinc-400">
                      Tailored for <span className="text-indigo-300 font-medium">{skillConfig.deptSummary}</span>
                    </p>
                  )}
                </div>
                <div className="space-y-4">
                  <div
                    className={`grid grid-cols-1 ${
                      skillConfig.showTechnical && skillConfig.showNonTech ? 'sm:grid-cols-2' : ''
                    } gap-4`}
                  >
                    {skillConfig.showTechnical && (
                      <div>
                        <label className="block text-xs font-mono text-zinc-300 uppercase tracking-wider mb-1.5">
                          {skillConfig.techLabel}
                        </label>
                        <input
                          type="text"
                          value={form.skillsExperience.technicalSkills}
                          onChange={(e) =>
                            updateField('skillsExperience', 'technicalSkills', e.target.value)
                          }
                          placeholder={skillConfig.techPlaceholder}
                          className={inputClass('skillsExperience.technicalSkills')}
                        />
                      </div>
                    )}

                    {skillConfig.showNonTech && (
                      <div>
                        <label className="block text-xs font-mono text-zinc-300 uppercase tracking-wider mb-1.5">
                          {skillConfig.nonTechLabel}
                        </label>
                        <input
                          type="text"
                          value={form.skillsExperience.creativeSkills}
                          onChange={(e) =>
                            updateField('skillsExperience', 'creativeSkills', e.target.value)
                          }
                          placeholder={skillConfig.nonTechPlaceholder}
                          className={inputClass('skillsExperience.creativeSkills')}
                        />
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-mono text-zinc-300 uppercase tracking-wider mb-1.5">
                      Previous Experience
                    </label>
                    <textarea
                      rows={3}
                      value={form.skillsExperience.previousExperience}
                      onChange={(e) =>
                        updateField('skillsExperience', 'previousExperience', e.target.value)
                      }
                      placeholder="Internships, freelance work, event organizing, or self-driven learning..."
                      className={inputClass('skillsExperience.previousExperience')}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-mono text-zinc-300 uppercase tracking-wider mb-1.5">
                      Projects & Achievements
                    </label>
                    <textarea
                      rows={3}
                      value={form.skillsExperience.projectsAndAchievements}
                      onChange={(e) =>
                        updateField('skillsExperience', 'projectsAndAchievements', e.target.value)
                      }
                      placeholder="Highlight projects, hackathons, designs, or events you're proud of..."
                      className={inputClass('skillsExperience.projectsAndAchievements')}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-mono text-zinc-300 uppercase tracking-wider mb-1.5">
                        GitHub
                      </label>
                      <input
                        type="text"
                        value={form.skillsExperience.githubUrl}
                        onChange={(e) =>
                          updateField('skillsExperience', 'githubUrl', e.target.value)
                        }
                        placeholder="https://github.com/... or username"
                        className={inputClass('skillsExperience.githubUrl')}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-mono text-zinc-300 uppercase tracking-wider mb-1.5">
                        LinkedIn
                      </label>
                      <input
                        type="text"
                        value={form.skillsExperience.linkedinUrl}
                        onChange={(e) =>
                          updateField('skillsExperience', 'linkedinUrl', e.target.value)
                        }
                        placeholder="https://linkedin.com/in/... or username"
                        className={inputClass('skillsExperience.linkedinUrl')}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-mono text-zinc-300 uppercase tracking-wider mb-1.5">
                        Portfolio URL (Optional)
                      </label>
                      <input
                        type="url"
                        value={form.skillsExperience.portfolioUrl}
                        onChange={(e) =>
                          updateField('skillsExperience', 'portfolioUrl', e.target.value)
                        }
                        placeholder="https://..."
                        className={inputClass('skillsExperience.portfolioUrl')}
                      />
                      <FieldError message={errors['skillsExperience.portfolioUrl']} />
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* STEP 4 — Motivation */}
            {step === 4 && (
              <>
                <h2 className="text-lg font-extrabold text-white font-mono uppercase tracking-tight">
                  4. Motivation
                </h2>
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-mono text-zinc-300 uppercase tracking-wider mb-1.5">
                      Why do you want to join PixelIT, and what can you contribute? *
                    </label>
                    <textarea
                      rows={5}
                      value={form.motivation.whyJoin}
                      onChange={(e) => updateField('motivation', 'whyJoin', e.target.value)}
                      placeholder="Tell us what draws you to PixelIT and the skills, energy, or fresh perspectives you can contribute..."
                      className={inputClass('motivation.whyJoin')}
                    />
                    <FieldError message={errors['motivation.whyJoin']} />
                  </div>

                  <div>
                    <label className="block text-xs font-mono text-zinc-300 uppercase tracking-wider mb-1.5">
                      What do you expect to learn? *
                    </label>
                    <textarea
                      rows={3}
                      value={form.motivation.expectations}
                      onChange={(e) => updateField('motivation', 'expectations', e.target.value)}
                      placeholder="Growth areas, skills, or experiences you hope to gain..."
                      className={inputClass('motivation.expectations')}
                    />
                    <FieldError message={errors['motivation.expectations']} />
                  </div>

                  <div>
                    <label className="block text-xs font-mono text-zinc-300 uppercase tracking-wider mb-1.5">
                      Additional Information (Optional)
                    </label>
                    <textarea
                      rows={2}
                      value={form.motivation.additionalInfo}
                      onChange={(e) => updateField('motivation', 'additionalInfo', e.target.value)}
                      placeholder="Anything else you'd like the review panel to know..."
                      className={inputClass('motivation.additionalInfo')}
                    />
                  </div>
                </div>
              </>
            )}

            {/* STEP 5 — Review & Submit */}
            {step === 5 && (
              <>
                <h2 className="text-lg font-extrabold text-white font-mono uppercase tracking-tight">
                  5. Review & Submit
                </h2>
                <p className="text-xs text-zinc-400">
                  Please double-check every detail before submitting. You can jump back to any step to edit.
                </p>

                <div className="space-y-4">
                  {[
                    {
                      title: 'Personal Information',
                      stepNum: 1,
                      items: [
                        ['Full Name', form.personalInfo.fullName],
                        ['College Email', form.personalInfo.collegeEmail],
                        ['Register Number', form.personalInfo.registerNumber],
                        ['Phone', form.personalInfo.phone],
                        ['Branch / Year', `${form.personalInfo.academicDepartment} • ${form.personalInfo.academicYear}`],
                        ['College', form.personalInfo.collegeName],
                      ],
                    },
                    {
                      title: 'Domain Preferences',
                      stepNum: 2,
                      items: [
                        ['First Choice', selectedFirstDept?.name || '—'],
                        ['Second Choice', selectedSecondDept?.name || 'None'],
                        ['Other Interests', form.preferences.otherInterests || '—'],
                      ],
                    },
                    {
                      title: 'Skills & Experience',
                      stepNum: 3,
                      items: [
                        ...(skillConfig.showTechnical
                          ? [['Technical Skills', form.skillsExperience.technicalSkills || '—']]
                          : []),
                        ...(skillConfig.showNonTech
                          ? [[skillConfig.nonTechShortLabel, form.skillsExperience.creativeSkills || '—']]
                          : []),
                        ['Projects', form.skillsExperience.projectsAndAchievements || '—'],
                        [
                          'Links',
                          [
                            form.skillsExperience.githubUrl,
                            form.skillsExperience.linkedinUrl,
                            form.skillsExperience.portfolioUrl,
                          ]
                            .filter(Boolean)
                            .join(' • ') || '—',
                        ],
                      ],
                    },
                    {
                      title: 'Motivation',
                      stepNum: 4,
                      items: [
                        ['Why PixelIT & Contribution', form.motivation.whyJoin],
                        ['Expectations', form.motivation.expectations],
                      ],
                    },
                  ].map((section) => (
                    <div
                      key={section.title}
                      className="p-4 sm:p-5 rounded-2xl bg-white/[0.025] border border-zinc-800 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-indigo-300">
                          {section.title}
                        </h3>
                        <button
                          type="button"
                          onClick={() => setStep(section.stepNum)}
                          className="inline-flex items-center gap-1 text-[11px] font-mono text-zinc-400 hover:text-white cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>Edit</span>
                        </button>
                      </div>
                      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2.5 text-xs">
                        {section.items.map(([label, val]) => (
                          <div key={label} className={section.stepNum === 4 ? 'sm:col-span-2' : ''}>
                            <dt className="text-zinc-500 font-mono text-[10px] uppercase">{label}</dt>
                            <dd className="text-zinc-200 mt-0.5 break-words">{val}</dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  ))}

                  <div className="p-4 rounded-2xl bg-emerald-950/30 border border-emerald-800/40 flex items-start gap-2.5 text-xs text-emerald-200">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>
                      Your application is recorded only after our database confirms the submission. You can track your status anytime using your college email or register number.
                    </span>
                  </div>
                </div>
              </>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Step Navigation */}
        <div className="flex items-center justify-between gap-3 pt-4 border-t border-zinc-800/80">
          <button
            type="button"
            onClick={handleBack}
            disabled={step === 1 || submitting}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-xs font-mono font-semibold text-zinc-200 disabled:opacity-35 disabled:pointer-events-none cursor-pointer min-h-[44px]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>

          {step < 5 ? (
            <button
              type="button"
              onClick={handleNext}
              disabled={step === 2 && acceptingDepts.length === 0}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-mono font-bold text-white shadow-lg shadow-indigo-950 disabled:opacity-50 cursor-pointer min-h-[44px]"
            >
              <span>Continue</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={submitting}
              className="inline-flex items-center gap-2 px-7 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 via-purple-600 to-blue-600 hover:brightness-110 text-xs font-mono font-bold uppercase tracking-wider text-white shadow-lg shadow-indigo-600/30 disabled:opacity-60 cursor-pointer min-h-[44px]"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Submitting...</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>Submit Application</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
