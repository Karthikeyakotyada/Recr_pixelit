import React from 'react';

/**
 * Exact signature CTA button inherited from PixelIT Registrations:
 * gradient outer shell (indigo-600 -> purple-500 -> blue-600) with dark zinc-950 inner pill.
 */
export default function GlowButton({
  children,
  className = '',
  innerClassName = '',
  onClick,
  disabled = false,
  type = 'button',
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`group relative inline-flex items-center justify-center p-[1px] rounded-xl overflow-hidden cursor-pointer active:scale-95 transition-all duration-300 disabled:opacity-50 disabled:pointer-events-none ${className}`}
      {...props}
    >
      <span
        className="absolute inset-0 bg-gradient-to-r from-indigo-600 via-purple-500 to-blue-600 opacity-75 group-hover:opacity-100 transition-opacity duration-300"
        aria-hidden="true"
      />
      <span
        className="absolute inset-0 bg-gradient-to-r from-indigo-600 via-purple-500 to-blue-600 blur-md opacity-0 group-hover:opacity-50 transition-opacity duration-500"
        aria-hidden="true"
      />
      <span
        className={`relative flex items-center justify-center gap-2 px-5 py-2.5 rounded-[11px] bg-zinc-950/90 group-hover:bg-zinc-900/90 transition-colors w-full h-full text-white font-semibold text-xs sm:text-sm whitespace-nowrap ${innerClassName}`}
      >
        {children}
      </span>
    </button>
  );
}
