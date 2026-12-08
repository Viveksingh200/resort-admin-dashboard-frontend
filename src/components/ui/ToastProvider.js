"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";

const ToastContext = createContext({
  showToast: () => {},
  success: () => {},
  error: () => {},
  info: () => {},
  dismissToast: () => {},
});

const TONE_STYLES = {
  success: {
    container: "border-[#cfe0d5] bg-[#f4faf6] text-[#143527]",
    badge: "bg-[#1b4332] text-white",
    glyph: "✓",
  },
  error: {
    container: "border-[#f0cbc3] bg-[#fdf5f3] text-[#7c2d1d]",
    badge: "bg-[#b9503a] text-white",
    glyph: "!",
  },
  warning: {
    container: "border-[#edd9c6] bg-[#fdf8f2] text-[#7c4d1f]",
    badge: "bg-[#a4632a] text-white",
    glyph: "!",
  },
  info: {
    container: "border-[#d8d5cc] bg-white text-[#181e1b]",
    badge: "bg-[#315744] text-white",
    glyph: "i",
  },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const seqRef = useRef(0);
  const timersRef = useRef(new Map());

  const dismissToast = useCallback((id) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    ({ title, message = "", type = "info", duration = 3800 } = {}) => {
      if (!title && !message) return null;
      seqRef.current += 1;
      const id = `toast-${seqRef.current}`;

      setToasts((prev) => [
        ...prev.slice(-3),
        { id, title, message, type },
      ]);

      if (duration > 0) {
        const timer = setTimeout(() => {
          dismissToast(id);
        }, duration);
        timersRef.current.set(id, timer);
      }
      return id;
    },
    [dismissToast]
  );

  const api = useMemo(
    () => ({
      showToast,
      dismissToast,
      success(title, message = "") {
        return showToast({ title, message, type: "success" });
      },
      error(title, message = "") {
        return showToast({ title, message, type: "error", duration: 4800 });
      },
      warning(title, message = "") {
        return showToast({ title, message, type: "warning" });
      },
      info(title, message = "") {
        return showToast({ title, message, type: "info" });
      },
    }),
    [showToast, dismissToast]
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="pointer-events-none fixed right-4 bottom-4 z-50 flex w-full max-w-sm flex-col gap-2 sm:right-6 sm:bottom-6"
      >
        {toasts.map((toast) => {
          const tone = TONE_STYLES[toast.type] || TONE_STYLES.info;
          return (
            <div
              key={toast.id}
              role="status"
              className={`pointer-events-auto flex items-start gap-3 rounded-[10px] border px-3.5 py-3 shadow-md transition-all ${tone.container}`}
            >
              <span
                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${tone.badge}`}
              >
                {tone.glyph}
              </span>
              <div className="min-w-0 flex-1">
                {toast.title ? (
                  <p className="text-xs font-semibold leading-snug">
                    {toast.title}
                  </p>
                ) : null}
                {toast.message ? (
                  <p className="mt-0.5 text-[11.5px] leading-snug opacity-85">
                    {toast.message}
                  </p>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Dismiss notification"
                className="shrink-0 rounded px-1 text-xs opacity-60 transition-opacity hover:opacity-100"
              >
                ✕
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
