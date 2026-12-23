import React from 'react';

/**
 * React Bits-inspired lightweight Aurora ambient backdrop
 * tuned strictly to PixelIT's indigo / purple / pink palette.
 * GPU-composited only; automatically disabled under prefers-reduced-motion.
 */
export default function Aurora({ className = '' }) {
  return (
    <div
      className={`pointer-events-none absolute inset-0 overflow-hidden -z-10 ${className}`}
      aria-hidden="true"
    >
      <div className="aurora-layer absolute -top-40 left-1/2 -translate-x-1/2 w-[900px] h-[520px] rounded-full bg-gradient-to-tr from-indigo-600/25 via-purple-600/20 to-pink-600/15 blur-[110px]" />
      <div className="aurora-layer absolute top-24 -left-32 w-[420px] h-[420px] rounded-full bg-indigo-500/15 blur-[100px]" style={{ animationDelay: '-5s' }} />
      <div className="aurora-layer absolute top-16 -right-32 w-[380px] h-[380px] rounded-full bg-purple-500/15 blur-[100px]" style={{ animationDelay: '-9s' }} />
      <div className="absolute inset-0 pixelit-dot-grid opacity-35 [mask-image:radial-gradient(ellipse_at_center,black_25%,transparent_75%)]" />
    </div>
  );
}
