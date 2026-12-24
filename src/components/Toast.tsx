"use client";

import { useEffect } from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";

export type ToastVariant = "success" | "error" | "info";

export interface ToastMessage {
  id: number;
  variant: ToastVariant;
  title: string;
  description?: string;
}

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(onDismiss, toast.variant === "error" ? 6000 : 4000);
    return () => window.clearTimeout(timer);
  }, [toast, onDismiss]);

  if (!toast) return null;

  const styles: Record<
    ToastVariant,
    { container: string; icon: typeof CheckCircle2; iconColor: string }
  > = {
    success: {
      container: "border-emerald-200 bg-white text-slate-900 shadow-lg shadow-emerald-950/10",
      icon: CheckCircle2,
      iconColor: "text-emerald-600",
    },
    error: {
      container: "border-rose-200 bg-white text-slate-900 shadow-lg shadow-rose-950/10",
      icon: AlertCircle,
      iconColor: "text-rose-600",
    },
    info: {
      container: "border-slate-200 bg-white text-slate-900 shadow-lg shadow-slate-950/10",
      icon: Info,
      iconColor: "text-blue-600",
    },
  };

  const current = styles[toast.variant];
  const Icon = current.icon;

  return (
    <div
      className="fixed right-4 bottom-20 left-4 z-50 flex justify-center sm:left-auto sm:justify-end lg:bottom-5"
      role="status"
      aria-live="polite"
    >
      <div
        className={`flex w-full max-w-sm items-start gap-3 rounded-2xl border px-4 py-3.5 transition-all ${current.container}`}
      >
        <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${current.iconColor}`} />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold leading-snug">{toast.title}</p>
          {toast.description && (
            <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
              {toast.description}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={onDismiss}
          className="rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          aria-label="Tutup notifikasi"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
