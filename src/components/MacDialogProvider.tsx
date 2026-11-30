"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Info, ShieldAlert, X } from "lucide-react";

export type DialogTone = "purple" | "warning" | "danger";

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: DialogTone;
}

export interface NotifyOptions {
  title: string;
  message: string;
  tone?: "success" | "error" | "info";
}

interface ToastItem extends NotifyOptions {
  id: string;
}

interface MacDialogContextValue {
  confirmAction: (options: ConfirmOptions) => Promise<boolean>;
  notify: (options: NotifyOptions) => void;
}

const MacDialogContext = createContext<MacDialogContextValue | null>(null);

export function useMacDialog(): MacDialogContextValue {
  const ctx = useContext(MacDialogContext);
  if (!ctx) {
    throw new Error("useMacDialog must be used inside MacDialogProvider");
  }
  return ctx;
}

export function MacDialogProvider({ children }: { children: React.ReactNode }) {
  const [pending, setPending] = useState<{
    options: ConfirmOptions;
    resolve: (value: boolean) => void;
  } | null>(null);

  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const confirmAction = useCallback((options: ConfirmOptions) => {
    return new Promise<boolean>((resolve) => {
      setPending({ options, resolve });
    });
  }, []);

  const closeDialog = useCallback(
    (result: boolean) => {
      if (!pending) return;
      pending.resolve(result);
      setPending(null);
    },
    [pending]
  );

  useEffect(() => {
    if (!pending) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeDialog(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pending, closeDialog]);

  const notify = useCallback((options: NotifyOptions) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [{ ...options, id }, ...prev].slice(0, 4));
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const tone = pending?.options.tone ?? "purple";

  return (
    <MacDialogContext.Provider value={{ confirmAction, notify }}>
      {children}

      {/* macOS Top-Right Liquid Glass Notification Center Banners */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed right-3 top-12 z-[70] flex w-[calc(100vw-1.5rem)] max-w-sm flex-col gap-2.5 sm:right-5 sm:top-14"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className="pointer-events-auto liquid-glass-strong page-enter flex items-start gap-3 rounded-2xl p-3.5 shadow-2xl"
          >
            <div
              className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-white shadow-sm ${
                t.tone === "error"
                  ? "bg-gradient-to-br from-rose-500 to-rose-700"
                  : t.tone === "info"
                  ? "bg-gradient-to-br from-violet-600 to-indigo-700"
                  : "bg-gradient-to-br from-emerald-500 to-emerald-700"
              }`}
            >
              {t.tone === "error" ? (
                <AlertTriangle className="h-4 w-4" />
              ) : t.tone === "info" ? (
                <Info className="h-4 w-4" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-slate-900 truncate">{t.title}</p>
                <span className="font-mono text-[10px] text-slate-400 shrink-0">
                  baru saja
                </span>
              </div>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                {t.message}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setToasts((prev) => prev.filter((item) => item.id !== t.id))}
              aria-label="Tutup notifikasi"
              className="rounded-full p-1 text-slate-400 hover:bg-white/80 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>

      {/* macOS Liquid Glass Alert Confirmation Popup */}
      {pending && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-violet-950/40 p-4 backdrop-blur-md"
          onClick={() => closeDialog(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="mac-confirm-title"
        >
          <div
            className="liquid-glass-strong page-enter w-full max-w-sm overflow-hidden rounded-[28px] p-6 text-center shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* App Icon Badge */}
            <div
              className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl text-white shadow-lg ${
                tone === "danger"
                  ? "bg-gradient-to-br from-rose-500 to-rose-700 shadow-rose-500/30"
                  : tone === "warning"
                  ? "bg-gradient-to-br from-amber-500 to-orange-600 shadow-amber-500/30"
                  : "bg-gradient-to-br from-violet-600 to-purple-900 shadow-violet-700/35"
              }`}
            >
              {tone === "danger" ? (
                <ShieldAlert className="h-7 w-7" />
              ) : tone === "warning" ? (
                <AlertTriangle className="h-7 w-7" />
              ) : (
                <img
                  src="/images/logo-hmsi.png"
                  alt="HMSI"
                  className="logo-surface h-10 w-10 rounded-full bg-white p-0.5 object-contain"
                />
              )}
            </div>

            <h3
              id="mac-confirm-title"
              className="mt-4 text-base font-extrabold tracking-tight text-slate-900"
            >
              {pending.options.title}
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              {pending.options.message}
            </p>

            {/* macOS Stacked/Split Pill Action Buttons */}
            <div className="mt-6 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => closeDialog(false)}
                className="liquid-glass-subtle rounded-full px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-white transition-colors"
              >
                {pending.options.cancelLabel || "Batal"}
              </button>
              <button
                type="button"
                onClick={() => closeDialog(true)}
                className={`rounded-full px-4 py-2.5 text-xs font-semibold text-white shadow-md transition-colors ${
                  tone === "danger"
                    ? "bg-gradient-to-r from-rose-500 to-rose-700 hover:brightness-105"
                    : tone === "warning"
                    ? "bg-gradient-to-r from-amber-500 to-orange-600 hover:brightness-105"
                    : "btn-purple-glass"
                }`}
              >
                {pending.options.confirmLabel || "Ya, Lanjutkan"}
              </button>
            </div>
          </div>
        </div>
      )}
    </MacDialogContext.Provider>
  );
}
