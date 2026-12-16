"use client";

import { createContext, useCallback, useContext, useRef, useState, useTransition, type ReactNode } from "react";

export type ToastInput = {
  /** Same id as the visible toast updates it in place and restarts the timer instead of stacking. */
  id?: string;
  message: string;
  undoLabel?: string;
  undo?: () => void;
};

const TOAST_MS = 6000;
const EXIT_MS = 160;

const ToastContext = createContext<{ show: (input: ToastInput) => void } | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastInput | null>(null);
  const [toastKey, setToastKey] = useState("");
  const [drainSeq, setDrainSeq] = useState(0);
  const [closing, setClosing] = useState(false);
  const closingRef = useRef(false);
  const timer = useRef(0);
  const exitTimer = useRef(0);
  const seq = useRef(0);
  const [pending, startUndo] = useTransition();

  /** Play the exit animation, then drop the node. Faster than the entrance. */
  const dismiss = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    setClosing(true);
    window.clearTimeout(exitTimer.current);
    exitTimer.current = window.setTimeout(() => {
      setToast(null);
      closingRef.current = false;
      setClosing(false);
    }, EXIT_MS);
  }, []);

  const show = useCallback(
    (input: ToastInput) => {
      window.clearTimeout(timer.current);
      window.clearTimeout(exitTimer.current);
      closingRef.current = false;
      setClosing(false);
      setToast(input);
      // Same id keeps the node mounted, so aggregate updates never re-run the entrance.
      setToastKey(input.id ? `id-${input.id}` : `anon-${++seq.current}`);
      // The drain bar restarts with the timer, so it always maps the true remaining window.
      setDrainSeq((n) => n + 1);
      timer.current = window.setTimeout(dismiss, TOAST_MS);
    },
    [dismiss],
  );

  function undo() {
    const current = toast;
    if (current?.undo) startUndo(current.undo);
    dismiss();
  }

  return (
    <ToastContext.Provider value={{ show }}>
      <div
        aria-live="polite"
        className="toast-region pointer-events-none fixed inset-x-0 z-40 flex justify-center px-4"
        style={{ bottom: "calc(5.25rem + env(safe-area-inset-bottom))" }}
      >
        {toast && (
          <div
            key={toastKey}
            role="status"
            className={`toast pointer-events-auto relative flex items-center gap-3 overflow-hidden rounded-xl border border-line bg-surface py-2.5 pl-4 pr-2.5 text-sm shadow-lg transition-theme ${
              closing ? "toast-out" : ""
            }`}
          >
            <span key={toast.message} className="toast-swap">
              {toast.message}
            </span>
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
            <span aria-hidden key={`drain-${drainSeq}`} className="toast-drain" />
          </div>
        )}
      </div>
      {children}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast must be used inside <ToastProvider>.");
  return context;
}
