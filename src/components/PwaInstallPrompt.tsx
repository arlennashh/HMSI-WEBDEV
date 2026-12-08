"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  BellRing,
  Download,
  PlusSquare,
  Share,
  Smartphone,
  X,
} from "lucide-react";
import { usePwaNotifications } from "@/components/PwaNotificationProvider";
import { SmartImage } from "@/components/SmartImage";

const DISMISS_KEY = "hmsi_pwa_banner_dismissed_until";

export function PwaInstallPrompt() {
  const {
    platform,
    isStandalone,
    canInstallNative,
    triggerNativeInstall,
    iosGuideOpen,
    setIosGuideOpen,
  } = usePwaNotifications();

  const [dismissed, setDismissed] = useState(true);
  const [mounted, setMounted] = useState(false);
  const [readyToShow, setReadyToShow] = useState(false);

  useEffect(() => {
    setMounted(true);
    try {
      const until = Number(window.localStorage.getItem(DISMISS_KEY) || "0");
      if (!until || Date.now() > until) {
        setDismissed(false);
      }
    } catch {
      setDismissed(false);
    }

    const timer = window.setTimeout(() => setReadyToShow(true), 6000);
    const onScroll = () => {
      if (window.scrollY > 200) {
        setReadyToShow(true);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const handleDismiss = () => {
    setDismissed(true);
    try {
      // Hide banner for 7 days
      window.localStorage.setItem(
        DISMISS_KEY,
        String(Date.now() + 7 * 24 * 60 * 60 * 1000)
      );
    } catch {
      // ignore
    }
  };

  const showFloatingBanner =
    mounted &&
    readyToShow &&
    !isStandalone &&
    !dismissed &&
    (canInstallNative || platform === "ios");

  return (
    <>
      {showFloatingBanner && (
        <div className="fixed bottom-[88px] left-3 right-3 z-40 mx-auto max-w-md md:bottom-6 md:left-auto md:right-6">
          <div className="liquid-glass-strong flex items-center gap-3 rounded-2xl p-3.5 shadow-xl">
            <SmartImage
              src="/images/logo-hmsi.png"
              alt="HMSI"
              width={40}
              height={40}
              className="h-10 w-10 shrink-0 rounded-xl bg-white p-1 shadow-sm object-contain"
            />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-slate-900">
                Pasang Aplikasi HMSI
              </p>
              <p className="text-[11px] leading-snug text-slate-600">
                {platform === "ios"
                  ? "Tambahkan ke Layar Utama iPhone agar bisa terima notifikasi push."
                  : "Akses lebih cepat & terima notifikasi proker langsung di HP."}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={async () => {
                  if (platform === "ios") {
                    setIosGuideOpen(true);
                  } else {
                    const outcome = await triggerNativeInstall();
                    if (outcome === "accepted") handleDismiss();
                  }
                }}
                className="btn-purple-glass inline-flex min-h-[36px] items-center gap-1 rounded-full px-3.5 py-2 text-[11px] font-semibold"
              >
                <Download className="h-3 w-3" />
                Pasang
              </button>
              <button
                type="button"
                onClick={handleDismiss}
                aria-label="Tutup banner pasang aplikasi"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/75 text-slate-600 hover:bg-white hover:text-slate-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* iOS Safari Add to Home Screen Guide Modal */}
      {mounted &&
        iosGuideOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-sm"
            onClick={() => setIosGuideOpen(false)}
          >
            <div
              className="liquid-glass-strong w-full max-w-md rounded-3xl p-6 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-label="Panduan Pasang Aplikasi di iOS"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-violet-600 text-white">
                    <Smartphone className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900">
                      Pasang HMSI di iPhone / iPad
                    </h3>
                    <p className="text-xs text-slate-500">
                      Wajib di Safari iOS 16.4+ untuk mengaktifkan Notifikasi Push
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIosGuideOpen(false)}
                  aria-label="Tutup panduan"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white/75 text-slate-600 hover:bg-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <ol className="mt-5 space-y-3 text-xs text-slate-700">
                <li className="flex items-start gap-3 rounded-2xl bg-white/75 p-3 border border-white">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-violet-600 font-bold text-white">
                    1
                  </span>
                  <div className="leading-relaxed">
                    Ketuk ikon{" "}
                    <span className="inline-flex items-center gap-1 rounded-md bg-sky-100 px-1.5 py-0.5 font-semibold text-sky-800">
                      <Share className="h-3 w-3" /> Bagikan (Share)
                    </span>{" "}
                    di bagian bawah browser Safari.
                  </div>
                </li>
                <li className="flex items-start gap-3 rounded-2xl bg-white/75 p-3 border border-white">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-violet-600 font-bold text-white">
                    2
                  </span>
                  <div className="leading-relaxed">
                    Gulir ke bawah lalu pilih{" "}
                    <span className="inline-flex items-center gap-1 rounded-md bg-violet-100 px-1.5 py-0.5 font-semibold text-violet-900">
                      <PlusSquare className="h-3 w-3" /> Tambah ke Layar Utama
                    </span>{" "}
                    (<em>Add to Home Screen</em>) dan ketuk <strong>Tambah</strong>.
                  </div>
                </li>
                <li className="flex items-start gap-3 rounded-2xl bg-white/75 p-3 border border-white">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-violet-600 font-bold text-white">
                    3
                  </span>
                  <div className="leading-relaxed">
                    Buka aplikasi <strong>HMSI USB YPKP</strong> dari Layar Utama,
                    lalu ketuk ikon{" "}
                    <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-1.5 py-0.5 font-semibold text-emerald-800">
                      <BellRing className="h-3 w-3" /> Lonceng → Aktifkan
                    </span>{" "}
                    untuk menerima push notification.
                  </div>
                </li>
              </ol>

              <div className="mt-5 flex justify-end">
                <button
                  type="button"
                  onClick={() => setIosGuideOpen(false)}
                  className="btn-purple-glass rounded-full px-5 py-2 text-xs font-semibold"
                >
                  Mengerti
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
