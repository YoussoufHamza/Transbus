"use client";

import { createContext, useContext, useState, useCallback } from "react";
import { CheckCircle2, XCircle, Info, X, AlertTriangle } from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

type ToastType = "success" | "error" | "info" | "warning";

interface ToastItem {
  id: string;
  type: ToastType;
  message: string;
}

interface ToastContextValue {
  add: (type: ToastType, message: string) => void;
  remove: (id: string) => void;
}

// ─── Context ─────────────────────────────────────────────────────────────────

const ToastContext = createContext<ToastContextValue>({
  add: () => {},
  remove: () => {},
});

// ─── Provider ─────────────────────────────────────────────────────────────────

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const remove = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const add = useCallback(
    (type: ToastType, message: string) => {
      const id = Math.random().toString(36).slice(2, 9);
      setToasts((prev) => [...prev.slice(-4), { id, type, message }]);
      setTimeout(() => remove(id), 4500);
    },
    [remove]
  );

  return (
    <ToastContext.Provider value={{ add, remove }}>
      {children}
      <style>{`
        @keyframes toast-in {
          from { opacity: 0; transform: translateY(10px) scale(0.97); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }
        .toast-animate { animation: toast-in 0.2s ease-out forwards; }
        @keyframes toast-progress {
          from { width: 100%; }
          to   { width: 0%; }
        }
        .toast-bar { animation: toast-progress 4.5s linear forwards; }
      `}</style>
      <div
        aria-live="polite"
        aria-label="Notifications"
        className="pointer-events-none fixed bottom-5 right-4 z-[9999] flex flex-col-reverse gap-2 sm:bottom-6 sm:right-6"
      >
        {toasts.map((toast) => (
          <SingleToast key={toast.id} toast={toast} onRemove={() => remove(toast.id)} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

// ─── Single toast ──────────────────────────────────────────────────────────────

const CONFIG: Record<ToastType, {
  icon: React.ElementType;
  iconClass: string;
  border: string;
  bar: string;
}> = {
  success: { icon: CheckCircle2, iconClass: "text-green-500",  border: "border-green-200", bar: "bg-green-400" },
  error:   { icon: XCircle,      iconClass: "text-red-500",    border: "border-red-200",   bar: "bg-red-400"   },
  warning: { icon: AlertTriangle, iconClass: "text-amber-500", border: "border-amber-200", bar: "bg-amber-400" },
  info:    { icon: Info,          iconClass: "text-blue-500",  border: "border-blue-200",  bar: "bg-blue-400"  },
};

function SingleToast({
  toast,
  onRemove,
}: {
  toast: ToastItem;
  onRemove: () => void;
}) {
  const cfg = CONFIG[toast.type];
  const Icon = cfg.icon;

  return (
    <div
      role="alert"
      className={`toast-animate pointer-events-auto relative flex w-full max-w-[340px] overflow-hidden rounded-xl border bg-white shadow-lg ${cfg.border}`}
    >
      <div className="flex flex-1 items-start gap-3 px-4 py-3">
        <Icon className={`mt-0.5 h-4.5 w-4.5 h-[18px] w-[18px] shrink-0 ${cfg.iconClass}`} />
        <p className="flex-1 text-sm font-medium leading-snug text-gray-800">{toast.message}</p>
        <button
          onClick={onRemove}
          aria-label="Fermer"
          className="shrink-0 rounded p-0.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      <div className="absolute bottom-0 left-0 h-[3px] w-full bg-gray-100">
        <div className={`toast-bar h-full origin-left rounded-full ${cfg.bar}`} />
      </div>
    </div>
  );
}

// ─── Hook ──────────────────────────────────────────────────────────────────────

export function useToast() {
  const { add } = useContext(ToastContext);
  return {
    success: (message: string) => add("success", message),
    error:   (message: string) => add("error",   message),
    warning: (message: string) => add("warning", message),
    info:    (message: string) => add("info",     message),
  };
}
