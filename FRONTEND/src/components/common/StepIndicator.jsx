import React from 'react';
import { Check } from 'lucide-react';

export default function StepIndicator({ steps, currentStep, onStepClick }) {
  const pct = Math.round(((currentStep - 1) / Math.max(1, steps.length - 1)) * 100);
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 overflow-x-auto pb-1">
        {steps.map((label, idx) => {
          const stepNum = idx + 1;
          const isDone = stepNum < currentStep;
          const isCurrent = stepNum === currentStep;
          const clickable = onStepClick && stepNum <= currentStep;
          return (
            <button
              key={label}
              type="button"
              disabled={!clickable}
              onClick={() => clickable && onStepClick(stepNum)}
              className={`flex items-center gap-2 shrink-0 transition-all ${
                clickable ? 'cursor-pointer' : 'cursor-default'
              }`}
            >
              <span
                className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-mono font-bold border transition-all ${
                  isDone
                    ? 'bg-emerald-500/20 border-emerald-500/60 text-emerald-300'
                    : isCurrent
                    ? 'bg-indigo-600 border-indigo-400 text-white shadow-lg shadow-indigo-600/30'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-500'
                }`}
              >
                {isDone ? <Check className="w-3.5 h-3.5" /> : stepNum}
              </span>
              <span
                className={`text-[11px] font-mono uppercase tracking-wider hidden sm:inline ${
                  isCurrent ? 'text-white font-bold' : isDone ? 'text-emerald-300' : 'text-zinc-500'
                }`}
              >
                {label}
              </span>
            </button>
          );
        })}
      </div>
      <div className="w-full h-1.5 bg-zinc-950 rounded-full overflow-hidden border border-zinc-800">
        <div
          className="h-full bg-gradient-to-r from-indigo-500 via-purple-400 to-emerald-400 rounded-full transition-all duration-500"
          style={{ width: `${Math.max(8, pct)}%` }}
        />
      </div>
    </div>
  );
}
