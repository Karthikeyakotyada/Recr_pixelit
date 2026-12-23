import React from 'react';
import { APPLICATION_STATUS_META, RECRUITMENT_STATUS_META } from '../../utils/format';

export function RecruitmentStatusBadge({ status }) {
  const meta = RECRUITMENT_STATUS_META[status] || RECRUITMENT_STATUS_META.CLOSED;
  return (
    <span
      className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-mono font-bold uppercase tracking-wider border ${meta.classes}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${meta.dot} ${status === 'CLOSING_SOON' ? 'animate-pulse' : ''}`} />
      <span>{meta.label}</span>
    </span>
  );
}

export function ApplicationStatusBadge({ status }) {
  const meta = APPLICATION_STATUS_META[status] || {
    label: status || 'Unknown',
    classes: 'bg-zinc-800/80 text-zinc-300 border-zinc-700',
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider border whitespace-nowrap ${meta.classes}`}
    >
      {meta.label}
    </span>
  );
}
