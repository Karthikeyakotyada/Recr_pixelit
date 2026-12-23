import React from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';

export default function Toast({ message, type = 'success', onClose }) {
  const isError = type === 'error';
  return (
    <AnimatePresence>
      {message && (
        <motion.div
          initial={{ opacity: 0, y: 16, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.96 }}
          className="fixed bottom-5 right-5 z-[200] max-w-sm"
          role="status"
          aria-live="polite"
        >
          <div
            className={`flex items-start gap-2.5 px-4 py-3 rounded-2xl border backdrop-blur-xl shadow-2xl text-xs ${
              isError
                ? 'bg-red-950/90 border-red-700/60 text-red-200'
                : 'bg-emerald-950/90 border-emerald-700/60 text-emerald-200'
            }`}
          >
            {isError ? (
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            )}
            <span className="leading-relaxed">{message}</span>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Dismiss notification"
                className="ml-1 text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
