"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Wifi,
  WifiOff,
  Battery,
  BatteryCharging,
  BatteryLow,
  BatteryMedium,
  BatteryFull,
  Sparkles,
  Search,
  SlidersHorizontal,
  KeyRound,
  Info,
  Layers,
  Moon,
  Sun,
  Zap,
} from "lucide-react";
import { useTheme } from "@/components/ThemeProvider";
import { useVisibility } from "@/components/VisibilityProvider";

const routeLabels: Record<string, string> = {
  "/": "Beranda",
  "/tentang": "Tentang HMSI",
  "/bidang": "5 Bidang Kerja",
  "/proker": "Program Kerja",
  "/berita": "Berita & Publikasi",
  "/galeri": "Galeri Kegiatan",
  "/aspirasi": "Kotak Aspirasi",
  "/merch": "Merchandise BEKRAF",
  "/sertifikat": "Verifikasi Sertifikat",
  "/kontak": "Kontak & MoU",
  "/login": "Login Pengurus",
  "/portal": "Portal Absensi & CMS",
};

interface BatteryManagerLike extends EventTarget {
  charging: boolean;
  level: number;
}

interface NetworkInfoLike extends EventTarget {
  effectiveType?: string;
  type?: string;
}

const MacClock = React.memo(function MacClock() {
  const [clock, setClock] = useState<string>("");

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    let timer: ReturnType<typeof setInterval> | null = null;
    const fmt = new Intl.DateTimeFormat("id-ID", {
      weekday: "short",
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });

    const updateClock = () => setClock(fmt.format(new Date()));

    const syncTicker = () => {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
      if (mq.matches && !document.hidden) {
        updateClock();
        timer = setInterval(updateClock, 1000);
      }
    };

    syncTicker();
    mq.addEventListener("change", syncTicker);
    document.addEventListener("visibilitychange", syncTicker);
    return () => {
      if (timer) clearInterval(timer);
      mq.removeEventListener("change", syncTicker);
      document.removeEventListener("visibilitychange", syncTicker);
    };
  }, []);

  return (
    <span className="font-mono text-[11px] font-semibold text-slate-800 min-w-[132px] text-right tabular-nums">
      {clock || "--:--:--"}
    </span>
  );
});

export function MacMenuBar() {
  const pathname = usePathname();
  const { dark, toggleDark, lowSpecMode, setLowSpecMode } = useTheme();
  const { visibility } = useVisibility();
  const [batteryLevel, setBatteryLevel] = useState<number | null>(null);
  const [batteryCharging, setBatteryCharging] = useState<boolean>(false);
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [netLabel, setNetLabel] = useState<string>("Online");

  const [appleMenuOpen, setAppleMenuOpen] = useState(false);
  const [controlCenterOpen, setControlCenterOpen] = useState(false);
  const [highGlass, setHighGlass] = useState(true);

  useEffect(() => {
    let batteryRef: BatteryManagerLike | null = null;
    const syncBattery = () => {
      if (!batteryRef) return;
      setBatteryLevel(Math.round(batteryRef.level * 100));
      setBatteryCharging(Boolean(batteryRef.charging));
    };

    const nav = navigator as Navigator & {
      getBattery?: () => Promise<BatteryManagerLike>;
    };

    if (typeof nav.getBattery === "function") {
      nav
        .getBattery()
        .then((bat) => {
          batteryRef = bat;
          syncBattery();
          bat.addEventListener("levelchange", syncBattery);
          bat.addEventListener("chargingchange", syncBattery);
        })
        .catch(() => setBatteryLevel(null));
    }

    return () => {
      if (batteryRef) {
        batteryRef.removeEventListener("levelchange", syncBattery);
        batteryRef.removeEventListener("chargingchange", syncBattery);
      }
    };
  }, []);

  useEffect(() => {
    const nav = navigator as Navigator & {
      connection?: NetworkInfoLike;
      mozConnection?: NetworkInfoLike;
      webkitConnection?: NetworkInfoLike;
    };
    const conn = nav.connection || nav.mozConnection || nav.webkitConnection;

    const syncNetwork = () => {
      const online = navigator.onLine;
      setIsOnline(online);
      if (!online) {
        setNetLabel("Offline");
        return;
      }
      if (conn) {
        if (conn.type === "wifi") setNetLabel("Wi-Fi");
        else if (conn.type === "ethernet") setNetLabel("Ethernet");
        else if (conn.effectiveType) setNetLabel(conn.effectiveType.toUpperCase());
        else setNetLabel("Online");
      } else {
        setNetLabel("Online");
      }
    };

    syncNetwork();
    window.addEventListener("online", syncNetwork);
    window.addEventListener("offline", syncNetwork);
    conn?.addEventListener?.("change", syncNetwork);

    return () => {
      window.removeEventListener("online", syncNetwork);
      window.removeEventListener("offline", syncNetwork);
      conn?.removeEventListener?.("change", syncNetwork);
    };
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("subtle-glass", !highGlass);
  }, [highGlass]);

  const currentLabel =
    routeLabels[pathname] ??
    (pathname.startsWith("/berita/") ? "Detail Artikel" : "HMSI Web");

  const renderBatteryIcon = () => {
    if (batteryCharging) return <BatteryCharging className="h-3.5 w-3.5 text-emerald-500" />;
    if (batteryLevel === null) return <Battery className="h-3.5 w-3.5 text-slate-500" />;
    if (batteryLevel <= 20) return <BatteryLow className="h-3.5 w-3.5 text-rose-500" />;
    if (batteryLevel <= 65) return <BatteryMedium className="h-3.5 w-3.5 text-amber-500" />;
    return <BatteryFull className="h-3.5 w-3.5 text-emerald-500" />;
  };

  const closeAll = () => {
    setAppleMenuOpen(false);
    setControlCenterOpen(false);
  };

  const openSpotlight = () => {
    closeAll();
    window.dispatchEvent(new Event("hmsi-open-spotlight"));
  };

  return (
    <>
      {/* Click-outside backdrop so menus close cleanly without hover-glitch */}
      {(appleMenuOpen || controlCenterOpen) && (
        <div
          className="fixed inset-0 z-[68]"
          onClick={closeAll}
          aria-hidden="true"
        />
      )}

      <div className="macos-menubar relative z-[60] hidden md:flex h-8 w-full items-center justify-between px-5 lg:px-8 text-[11px] font-medium select-none">
        {/* Left: Menu HMSI + Active Route */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setAppleMenuOpen((prev) => !prev);
              setControlCenterOpen(false);
            }}
            title="Menu Utama HMSI"
            className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 font-bold text-violet-950 transition-colors ${
              appleMenuOpen ? "bg-violet-600/15" : "hover:bg-white/60"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5 text-violet-600" />
            <span>HMSI</span>
          </button>

          <span className="text-slate-300">|</span>
          <span className="font-semibold text-slate-900">{currentLabel}</span>
        </div>

        {/* Right: Pencarian Cepat, Tema, Jaringan, Baterai, Pengaturan Cepat, Jam */}
        <div className="flex items-center gap-3 text-slate-700">
          <button
            type="button"
            onClick={openSpotlight}
            className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-slate-600 hover:bg-white/65 hover:text-violet-800 transition-colors"
            title="Pencarian Cepat (Ctrl+K)"
            aria-label="Buka Pencarian Cepat"
          >
            <Search className="h-3.5 w-3.5" />
            <span className="hidden lg:inline font-mono text-[10px]">Ctrl+K</span>
          </button>

          <button
            type="button"
            onClick={(e) => toggleDark(e)}
            className="rounded-md p-1 text-slate-700 hover:bg-white/65 hover:text-violet-800 transition-colors"
            title={dark ? "Beralih ke Mode Terang" : "Beralih ke Mode Gelap"}
            aria-label="Ubah Tema Terang/Gelap"
          >
            {dark ? <Sun className="h-3.5 w-3.5 text-amber-400" /> : <Moon className="h-3.5 w-3.5" />}
          </button>

          <span
            className={`inline-flex items-center gap-1 font-mono text-[10px] font-semibold ${
              isOnline ? "text-slate-700" : "text-rose-500"
            }`}
            title={isOnline ? `Terhubung (${netLabel})` : "Perangkat Offline"}
          >
            {isOnline ? (
              <Wifi className="h-3.5 w-3.5 text-violet-600" />
            ) : (
              <WifiOff className="h-3.5 w-3.5 text-rose-500" />
            )}
            <span>{netLabel}</span>
          </span>

          {batteryLevel !== null && (
            <span
              className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-slate-700"
              title={
                batteryCharging
                  ? `Mengisi daya (${batteryLevel}%)`
                  : `Baterai perangkat ${batteryLevel}%`
              }
            >
              {renderBatteryIcon()}
              <span>{batteryLevel}%</span>
            </span>
          )}

          <button
            type="button"
            onClick={() => {
              setControlCenterOpen((prev) => !prev);
              setAppleMenuOpen(false);
            }}
            className={`rounded-md p-1 transition-colors ${
              controlCenterOpen
                ? "bg-violet-600 text-white"
                : "text-slate-700 hover:bg-white/65 hover:text-violet-800"
            }`}
            title="Pengaturan Cepat & Tampilan"
            aria-label="Buka Pengaturan Cepat"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
          </button>

          <MacClock />
        </div>
      </div>

      {/* Fixed Menu HMSI Dropdown */}
      {appleMenuOpen && (
        <div
          style={{ position: "fixed", left: "1.25rem", top: "2.5rem" }}
          className="liquid-glass-strong page-enter z-[72] w-60 max-w-[calc(100vw-2.5rem)] rounded-2xl p-2 shadow-2xl"
        >
          <div className="px-3 py-2 border-b border-violet-200/50">
            <p className="text-xs font-bold text-slate-900">HMSI USB YPKP · 2026–2027</p>
            <p className="font-mono text-[10px] text-slate-500">
              Fakultas Teknik · Bandung
            </p>
          </div>
          {!visibility.hideTentang && (
            <Link
              href="/tentang"
              onClick={closeAll}
              className="mt-1 flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 hover:bg-violet-600 hover:text-white transition-colors"
            >
              <Info className="h-3.5 w-3.5" />
              Tentang HMSI USB YPKP
            </Link>
          )}
          {!visibility.hideBidang && (
            <Link
              href="/bidang"
              onClick={closeAll}
              className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 hover:bg-violet-600 hover:text-white transition-colors"
            >
              <Layers className="h-3.5 w-3.5" />
              Struktur BPH & 5 Bidang
            </Link>
          )}
          {!visibility.hideMerch && (
            <Link
              href="/merch"
              onClick={closeAll}
              className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 hover:bg-violet-600 hover:text-white transition-colors"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Merchandise BEKRAF
            </Link>
          )}
          {!visibility.hideSertifikat && (
            <Link
              href="/sertifikat"
              onClick={closeAll}
              className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 hover:bg-violet-600 hover:text-white transition-colors"
            >
              <Info className="h-3.5 w-3.5" />
              Cek Keaslian Sertifikat
            </Link>
          )}
          <button
            type="button"
            onClick={openSpotlight}
            className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium text-slate-700 hover:bg-violet-600 hover:text-white transition-colors"
          >
            <span className="inline-flex items-center gap-2">
              <Search className="h-3.5 w-3.5" />
              Pencarian Cepat
            </span>
            <span className="font-mono text-[10px] opacity-75">Ctrl+K</span>
          </button>
          <Link
            href="/portal"
            onClick={closeAll}
            className="mt-1 border-t border-violet-200/40 pt-2 flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-violet-800 hover:bg-violet-600 hover:text-white transition-colors"
          >
            <KeyRound className="h-3.5 w-3.5" />
            Portal Pengurus & Absensi
          </Link>
        </div>
      )}

      {/* Fixed Quick Settings Panel (Anchored neatly at top-right, NEVER clipped) */}
      {controlCenterOpen && (
        <div
          style={{ position: "fixed", right: "1.25rem", top: "2.5rem" }}
          className="liquid-glass-strong page-enter z-[72] w-72 max-w-[calc(100vw-2.5rem)] rounded-3xl p-4 shadow-2xl space-y-3"
        >
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-violet-800">
              Pengaturan Cepat
            </span>
            <span className="rounded-full bg-violet-600/12 px-2 py-0.5 font-mono text-[10px] font-semibold text-violet-800">
              HMSI Web
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="liquid-glass-subtle rounded-2xl p-3">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-violet-700 text-white">
                  {isOnline ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-slate-900">Jaringan</p>
                  <p className="truncate font-mono text-[10px] text-slate-500">{netLabel}</p>
                </div>
              </div>
            </div>

            <div className="liquid-glass-subtle rounded-2xl p-3">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white">
                  <BatteryCharging className="h-3.5 w-3.5" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-slate-900">Baterai</p>
                  <p className="truncate font-mono text-[10px] text-slate-500">
                    {batteryLevel !== null ? `${batteryLevel}%` : "Perangkat"}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Dark Mode Quick Tile */}
          <button
            type="button"
            onClick={(e) => toggleDark(e)}
            className={`flex w-full items-center justify-between rounded-2xl p-3 text-left transition-all ${
              dark ? "btn-purple-glass" : "liquid-glass-subtle hover:bg-white/80"
            }`}
          >
            <span className="inline-flex items-center gap-2.5 text-xs font-bold">
              {dark ? (
                <Moon className="h-4 w-4 text-violet-200" />
              ) : (
                <Sun className="h-4 w-4 text-amber-500" />
              )}
              {dark ? "Mode Gelap Aktif" : "Mode Terang Aktif"}
            </span>
            <span className="font-mono text-[10px] opacity-80">
              {dark ? "Dark" : "Light"}
            </span>
          </button>

          {/* Performance & Visual Toggles */}
          <div className="liquid-glass-subtle rounded-2xl p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-800">
                Efek Liquid Glass
              </span>
              <button
                type="button"
                onClick={() => setHighGlass((prev) => !prev)}
                className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                  highGlass ? "bg-violet-700" : "bg-slate-400"
                }`}
              >
                <span
                  className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                    highGlass ? "translate-x-4.5" : "translate-x-1"
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-800">
                <Zap className="h-3.5 w-3.5 text-amber-500" />
                Mode Ringan (Low-Spec)
              </span>
              <button
                type="button"
                onClick={() => setLowSpecMode(!lowSpecMode)}
                className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                  lowSpecMode ? "bg-emerald-600" : "bg-slate-400"
                }`}
              >
                <span
                  className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                    lowSpecMode ? "translate-x-4.5" : "translate-x-1"
                  }`}
                />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
