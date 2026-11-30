"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  Bell,
  BellOff,
  BellRing,
  CheckCheck,
  Download,
  Loader2,
  Smartphone,
  Trash2,
  X,
  ArrowUpRight,
} from "lucide-react";
import { usePwaNotifications } from "@/components/PwaNotificationProvider";
import { useMacDialog } from "@/components/MacDialogProvider";

function formatRelativeTime(iso: string): string {
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return "";
  const diffSec = Math.floor((Date.now() - ts) / 1000);
  if (diffSec < 60) return "Baru saja";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} menit lalu`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} jam lalu`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay} hari lalu`;
  return new Date(ts).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

const CATEGORY_COLORS: Record<string, string> = {
  Pengumuman: "bg-violet-100 text-violet-800",
  Proker: "bg-emerald-100 text-emerald-800",
  Berita: "bg-sky-100 text-sky-800",
  Rapat: "bg-amber-100 text-amber-800",
  Sistem: "bg-slate-200 text-slate-700",
};

export function NotificationBell() {
  const { notify } = useMacDialog();
  const {
    isAuthenticated,
    notifications,
    unreadCount,
    readIds,
    markAsRead,
    markAllRead,
    dismissNotification,
    dismissAllNotifications,
    platform,
    isStandalone,
    canInstallNative,
    triggerNativeInstall,
    setIosGuideOpen,
    isPushSupported,
    isSubscribed,
    pushBusy,
    subscribePush,
    unsubscribePush,
  } = usePwaNotifications();

  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // Only show notifications for logged-in users
  if (!isAuthenticated) return null;

  const handleTogglePush = async () => {
    if (isSubscribed) {
      const res = await unsubscribePush();
      notify({
        title: res.ok ? "Push Dinonaktifkan" : "Gagal",
        message: res.message,
        tone: res.ok ? "info" : "error",
      });
    } else {
      const res = await subscribePush();
      if (platform === "ios" && !isStandalone) {
        setOpen(false);
      }
      notify({
        title: res.ok ? "Push Notifikasi Aktif" : "Info Notifikasi",
        message: res.message,
        tone: res.ok ? "success" : "info",
      });
    }
  };

  const handleInstallClick = async () => {
    if (platform === "ios") {
      setOpen(false);
      setIosGuideOpen(true);
      return;
    }
    const result = await triggerNativeInstall();
    if (result === "accepted") {
      setOpen(false);
      notify({
        title: "Aplikasi Dipasang",
        message: "HMSI USB YPKP sedang ditambahkan ke layar utama perangkat kamu.",
        tone: "success",
      });
    } else if (result === "unavailable") {
      notify({
        title: "Cara Pasang Aplikasi",
        message:
          "Buka menu browser (⋮ di Chrome Android / ikon Install di address bar) lalu pilih 'Tambahkan ke Layar Utama' atau 'Install App'.",
        tone: "info",
      });
    }
  };

  const readSet = new Set(readIds);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Pusat Notifikasi HMSI"
        title="Pusat Notifikasi & Push"
        className="relative liquid-glass-subtle flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-700 hover:text-violet-700 transition-colors"
      >
        {isSubscribed ? (
          <BellRing className="h-4 w-4 text-violet-700" />
        ) : (
          <Bell className="h-4 w-4" />
        )}
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-600 px-1 font-mono text-[10px] font-bold text-white shadow">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {mounted &&
        open &&
        createPortal(
          <div
            className="fixed inset-0 z-[90] flex items-start justify-end bg-slate-950/25 p-3 pt-20 backdrop-blur-[2px] sm:p-5 sm:pt-24"
            onClick={() => setOpen(false)}
          >
            <div
              className="liquid-glass-strong flex max-h-[80vh] w-full max-w-md flex-col overflow-hidden rounded-3xl shadow-2xl"
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-label="Pusat Notifikasi HMSI"
            >
              {/* Header */}
              <div className="flex items-center justify-between gap-2 border-b border-white/60 px-5 py-4">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-violet-600 text-white">
                    <Bell className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-sm font-bold text-slate-900">
                      Notifikasi Saya
                    </h2>
                    <p className="truncate text-[11px] text-slate-500">
                      {unreadCount > 0
                        ? `${unreadCount} belum dibaca`
                        : notifications.length > 0
                        ? "Semua sudah dibaca"
                        : "Tidak ada notifikasi"}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={markAllRead}
                      title="Tandai semua dibaca"
                      className="inline-flex items-center gap-1 rounded-full bg-white/75 px-2.5 py-1 text-[11px] font-semibold text-violet-700 hover:bg-white"
                    >
                      <CheckCheck className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Baca</span>
                    </button>
                  )}
                  {notifications.length > 0 && (
                    <button
                      type="button"
                      onClick={dismissAllNotifications}
                      title="Hapus semua notifikasi dari daftar saya"
                      className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-100"
                    >
                      <Trash2 className="h-3 w-3" />
                      <span className="hidden sm:inline">Hapus Semua</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label="Tutup"
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-white/70 text-slate-600 hover:bg-white hover:text-slate-900"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Push & Install Controls */}
              <div className="space-y-2 border-b border-white/60 bg-violet-50/45 px-5 py-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900">
                      Notifikasi Push (Android / iOS)
                    </p>
                    <p className="text-[11px] text-slate-600">
                      {isSubscribed
                        ? "Aktif — pengumuman masuk langsung ke perangkat ini."
                        : platform === "ios" && !isStandalone
                        ? "Pasang ke Layar Utama Safari dulu untuk mengaktifkan."
                        : "Terima info proker, rapat & berita secara real-time."}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleTogglePush}
                    disabled={
                      pushBusy ||
                      (!isPushSupported && !(platform === "ios" && !isStandalone))
                    }
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition disabled:opacity-50 ${
                      isSubscribed
                        ? "bg-white text-rose-600 border border-rose-200 hover:bg-rose-50"
                        : "btn-purple-glass"
                    }`}
                  >
                    {pushBusy ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : isSubscribed ? (
                      <BellOff className="h-3.5 w-3.5" />
                    ) : (
                      <BellRing className="h-3.5 w-3.5" />
                    )}
                    {isSubscribed ? "Matikan" : "Aktifkan"}
                  </button>
                </div>

                {!isStandalone &&
                  (canInstallNative ||
                    platform === "ios" ||
                    platform === "android") && (
                    <button
                      type="button"
                      onClick={handleInstallClick}
                      className="flex w-full items-center justify-between rounded-2xl border border-violet-200/80 bg-white/80 px-3.5 py-2 text-left text-xs font-semibold text-violet-900 hover:bg-white transition"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Smartphone className="h-4 w-4 text-violet-600" />
                        {platform === "ios"
                          ? "Pasang ke Layar Utama iPhone / iPad"
                          : "Pasang Aplikasi HMSI (PWA)"}
                      </span>
                      <Download className="h-3.5 w-3.5 text-violet-600" />
                    </button>
                  )}
              </div>

              {/* Notifications List */}
              <div className="flex-1 overflow-y-auto divide-y divide-white/50">
                {notifications.length === 0 ? (
                  <div className="px-6 py-12 text-center text-xs text-slate-500">
                    Tidak ada notifikasi untuk akun kamu saat ini.
                  </div>
                ) : (
                  notifications.map((item) => {
                    const isRead = readSet.has(item.id);
                    const catClass =
                      CATEGORY_COLORS[item.category] ||
                      "bg-slate-200 text-slate-700";
                    const isExternal = /^https?:\/\//i.test(item.url || "");
                    const bodyContent = (
                      <>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${catClass}`}
                          >
                            {item.category}
                          </span>
                          {item.targetType && item.targetType !== "all" && item.targetLabel && (
                            <span className="rounded-full bg-fuchsia-100 px-2 py-0.5 text-[10px] font-semibold text-fuchsia-800">
                              {item.targetLabel}
                            </span>
                          )}
                          <span className="font-mono text-[10px] text-slate-400">
                            {formatRelativeTime(item.createdAt)}
                          </span>
                        </div>
                        <p className="mt-1 text-xs font-bold text-slate-900 leading-snug">
                          {item.title}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-600 leading-relaxed">
                          {item.body}
                        </p>
                        <p className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-semibold text-violet-700">
                          Oleh {item.createdBy}
                          <ArrowUpRight className="h-3 w-3" />
                        </p>
                      </>
                    );

                    return (
                      <div
                        key={item.id}
                        className={`group flex items-start gap-2.5 px-5 py-3.5 transition hover:bg-white/60 ${
                          isRead ? "opacity-80" : "bg-violet-50/40"
                        }`}
                      >
                        <span
                          className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                            isRead ? "bg-slate-300" : "bg-violet-600"
                          }`}
                        />
                        {isExternal ? (
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => {
                              markAsRead(item.id);
                              setOpen(false);
                            }}
                            className="min-w-0 flex-1"
                          >
                            {bodyContent}
                          </a>
                        ) : (
                          <Link
                            href={item.url || "/portal"}
                            onClick={() => {
                              markAsRead(item.id);
                              setOpen(false);
                            }}
                            className="min-w-0 flex-1"
                          >
                            {bodyContent}
                          </Link>
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            dismissNotification(item.id);
                          }}
                          aria-label="Hapus notifikasi ini"
                          title="Hapus dari daftar saya"
                          className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/70 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
