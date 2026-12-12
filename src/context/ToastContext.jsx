import React, { createContext, useContext, useState, useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, AlertTriangle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (message, type = 'success', duration = 3800) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { id, message, type }]);
      if (duration > 0) {
        setTimeout(() => {
          dismissToast(id);
        }, duration);
      }
      return id;
    },
    [dismissToast]
  );

  return (
    <ToastContext.Provider value={{ addToast, dismissToast }}>
      {children}
      <div
        className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0"
        aria-live="polite"
      >
        <AnimatePresence>
          {toasts.map((toast) => {
            const isError = toast.type === 'error';
            const isInfo = toast.type === 'info';
            return (
              <motion.div
                key={toast.id}
                initial={{ opacity: 0, y: 20, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, x: 40, scale: 0.95 }}
                transition={{ duration: 0.2 }}
                className={`pointer-events-auto flex items-center justify-between gap-3 px-4 py-3 rounded-lg bg-[#0b0e14]/95 backdrop-blur-xl border shadow-[0_12px_35px_rgba(0,0,0,0.8)] ${
                  isError
                    ? 'border-[#ff2800]/60 shadow-[0_0_20px_rgba(255,40,0,0.25)]'
                    : isInfo
                    ? 'border-[#00e5ff]/60 shadow-[0_0_20px_rgba(0,229,255,0.2)]'
                    : 'border-[#ff1379]/60 shadow-[0_0_20px_rgba(255,19,121,0.25)]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {isError ? (
                    <AlertTriangle className="w-4 h-4 text-[#ff2800] shrink-0" />
                  ) : isInfo ? (
                    <Info className="w-4 h-4 text-[#00e5ff] shrink-0" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-[#00e5ff] shrink-0" />
                  )}
                  <span className="text-xs sm:text-sm font-display font-semibold tracking-wide text-white truncate">
                    {toast.message}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => dismissToast(toast.id)}
                  className="text-gray-400 hover:text-white transition-colors cursor-pointer shrink-0"
                  aria-label="Dismiss notification"
                >
                  <X className="w-4 h-4" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used inside ToastProvider');
  }
  return ctx;
}
