import React from 'react';
import { Loader2 } from 'lucide-react';

export function LoadingSpinner({ label = 'Loading...' }) {
  return (
    <div
      className="min-h-[50vh] flex flex-col items-center justify-center px-4"
      role="status"
      aria-live="polite"
    >
      <Loader2 className="w-6 h-6 animate-spin text-indigo-400 mb-3" />
      <p className="text-xs font-medium tracking-wider uppercase text-zinc-400 font-mono">
        {label}
      </p>
    </div>
  );
}

export function CardSkeletonGrid({ count = 6 }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="h-64 rounded-3xl bg-zinc-900/50 border border-zinc-800/80 animate-pulse p-6 flex flex-col justify-between"
        >
          <div className="space-y-3">
            <div className="h-5 w-24 rounded-full bg-zinc-800/80" />
            <div className="h-6 w-3/4 rounded-lg bg-zinc-800/80" />
            <div className="h-4 w-full rounded bg-zinc-800/60" />
            <div className="h-4 w-2/3 rounded bg-zinc-800/60" />
          </div>
          <div className="h-10 w-full rounded-xl bg-zinc-800/70" />
        </div>
      ))}
    </div>
  );
}
