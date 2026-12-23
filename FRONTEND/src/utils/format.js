export const APPLICATION_STATUS_META = {
  SUBMITTED: {
    label: 'Submitted',
    classes: 'bg-indigo-500/10 text-indigo-300 border-indigo-500/30',
  },
  UNDER_REVIEW: {
    label: 'Under Review',
    classes: 'bg-cyan-950/60 text-cyan-300 border-cyan-800/50',
  },
  SHORTLISTED: {
    label: 'Shortlisted',
    classes: 'bg-purple-950/60 text-purple-300 border-purple-700/50',
  },
  INTERVIEW_SCHEDULED: {
    label: 'Interview Scheduled',
    classes: 'bg-blue-950/70 text-blue-300 border-blue-700/50',
  },
  SELECTED: {
    label: 'Selected',
    classes: 'bg-emerald-950/70 text-emerald-300 border-emerald-800/50',
  },
  WAITLISTED: {
    label: 'Waitlisted',
    classes: 'bg-amber-950/70 text-amber-300 border-amber-800/50',
  },
  NOT_SELECTED: {
    label: 'Not Selected',
    classes: 'bg-red-950/70 text-red-300 border-red-800/50',
  },
};

export const RECRUITMENT_STATUS_META = {
  OPEN: {
    label: 'Applications Open',
    short: 'OPEN',
    classes: 'bg-emerald-950/70 text-emerald-300 border-emerald-800/50',
    dot: 'bg-emerald-400',
  },
  CLOSING_SOON: {
    label: 'Applications Closing Soon',
    short: 'CLOSING SOON',
    classes: 'bg-amber-950/70 text-amber-300 border-amber-800/50',
    dot: 'bg-amber-400',
  },
  CLOSED: {
    label: 'Applications Closed',
    short: 'CLOSED',
    classes: 'bg-red-950/70 text-red-300 border-red-800/50',
    dot: 'bg-red-400',
  },
};

export function formatDateTime(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export function formatDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', { dateStyle: 'medium' });
}
