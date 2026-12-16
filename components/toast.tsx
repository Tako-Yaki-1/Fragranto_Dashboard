"use client";

import { createContext, useCallback, useContext, useRef, useState, useTransition, type ReactNode } from "react";

export type ToastInput = {
  /** Same id as the visible toast updates it and restarts the timer instead of stacking. */
  id?: string;
  message: string;
  undoLabel?: string;
  undo?: () => void;
};

const ToastContext = createContext<{ show: (input: ToastInput) => void } | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<(ToastInput & { key: number }) | null>(null);
  const timer = useRef(0);
  const seq = useRef(0);
  const [pending, startUndo] = useTransition();

  const show = useCallback((input: ToastInput) => {
    seq.current += 1;
    setToast({ ...input, key: seq.current });
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setToast(null), 6000);
  }, []);

  function undo() {
    const current = toast;
    window.clearTimeout(timer.current);
    setToast(null);
    if (current?.undo) startUndo(current.undo);
  }

  return (
    <ToastContext.Provider value={{ show }}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 z-40 flex justify-center px-4"
        style={{ bottom: "calc(5.25rem + env(safe-area-inset-bottom))" }}
      >
        {toast && (
          <div
            key={toast.key}
            role="status"
            className="fade-in pointer-events-auto flex items-center gap-3 rounded-xl border border-line bg-surface py-2.5 pl-4 pr-2.5 text-sm shadow-lg transition-theme"
          >
            <span>{toast.message}</span>
            {toast.undo && (
              <button
                type="button"
                onClick={undo}
                disabled={pending}
                className="btn btn-primary !min-h-9 !px-3 !text-xs"
              >
                {pending ? "Undoing…" : (toast.undoLabel ?? "Undo")}
              </button>
            )}
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast must be used inside <ToastProvider>.");
  return context;
}
