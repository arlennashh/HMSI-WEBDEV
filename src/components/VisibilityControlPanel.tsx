"use client";

import React, { useState } from "react";
import {
  Eye,
  EyeOff,
  Loader2,
  RotateCcw,
  Save,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import {
  DEFAULT_SITE_VISIBILITY,
  type SiteVisibilityConfig,
} from "@/data/visibility";
import { useVisibility } from "@/components/VisibilityProvider";

interface VisibilityControlPanelProps {
  initialVisibility: SiteVisibilityConfig;
  onNotice: (type: "ok" | "err", text: string) => void;
}

type BoolKey =
  | "hideTentang"
  | "hideBidang"
  | "hideProker"
  | "hideBerita"
  | "hideGaleri"
  | "hideMerch"
  | "hideSertifikat"
  | "hideAspirasi"
  | "hideKontak";

const TOGGLE_ITEMS: {
  key: BoolKey;
  title: string;
  route: string;
  desc: string;
  recommendedForMaba?: boolean;
}[] = [
  {
    key: "hideTentang",
    title: "Tentang HMSI (Sejarah, Visi Misi, Logo)",
    route: "/tentang",
    desc: "Menyembunyikan sejarah pemekaran, Dies Natalis, filosofi lambang, visi misi, daftar pimpinan, dan ringkasannya di beranda.",
    recommendedForMaba: true,
  },
  {
    key: "hideBidang",
    title: "5 Bidang Kerja & Struktur GBHPK",
    route: "/bidang",
    desc: "Menyembunyikan struktur BPH, PSDM, BKS, HUMAS, BEKRAF, MEDINKOM, sub bidang, dan nama-nama pengurus.",
    recommendedForMaba: true,
  },
  {
    key: "hideProker",
    title: "Program Kerja & Kalender Agenda",
    route: "/proker",
    desc: "Menyembunyikan daftar 18 program kerja, agenda kalender, dan pratinjau agenda di beranda serta API publik.",
    recommendedForMaba: true,
  },
  {
    key: "hideBerita",
    title: "Berita & Publikasi MEDINKOM",
    route: "/berita",
    desc: "Menyembunyikan daftar artikel, halaman detail berita, dan blok kabar terbaru di beranda.",
    recommendedForMaba: true,
  },
  {
    key: "hideGaleri",
    title: "Galeri Dokumentasi Kegiatan",
    route: "/galeri",
    desc: "Menyembunyikan arsip foto kegiatan seperti OFATEK, PROTEKSI, SI Berbagi, dan studi banding.",
    recommendedForMaba: true,
  },
  {
    key: "hideMerch",
    title: "Etalase Merchandise BEKRAF",
    route: "/merch",
    desc: "Menyembunyikan katalog Kemeja SI, PDH, lanyard, dan etalase merchandise di beranda.",
  },
  {
    key: "hideSertifikat",
    title: "Verifikasi Sertifikat Digital",
    route: "/sertifikat",
    desc: "Menyembunyikan halaman pengecekan keaslian nomor sertifikat kegiatan.",
  },
  {
    key: "hideAspirasi",
    title: "Kotak Aspirasi Digital",
    route: "/aspirasi",
    desc: "Menyembunyikan halaman aspirasi mahasiswa beserta tombol pintas aspirasi di navbar dan dock.",
  },
  {
    key: "hideKontak",
    title: "Kontak & Informasi Sekretariat",
    route: "/kontak",
    desc: "Menyembunyikan halaman kontak, alamat sekretariat, dan detail kontak di footer.",
  },
];

export function VisibilityControlPanel({
  initialVisibility,
  onNotice,
}: VisibilityControlPanelProps) {
  const { setVisibilityLocal } = useVisibility();
  const [config, setConfig] = useState<SiteVisibilityConfig>({
    ...DEFAULT_SITE_VISIBILITY,
    ...initialVisibility,
  });
  const [saving, setSaving] = useState(false);

  const hiddenCount = TOGGLE_ITEMS.filter((item) => config[item.key]).length;

  const persistConfig = async (
    next: SiteVisibilityConfig,
    successMessage: string
  ) => {
    setSaving(true);
    try {
      const res = await fetch("/api/visibility", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(next),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotice("err", data?.error || "Gagal menyimpan pengaturan visibilitas.");
        return;
      }
      const saved: SiteVisibilityConfig = data.visibility ?? next;
      setConfig(saved);
      setVisibilityLocal(saved);
      window.dispatchEvent(
        new CustomEvent("hmsi-visibility-change", { detail: saved })
      );
      onNotice("ok", successMessage);
    } catch {
      onNotice("err", "Koneksi gagal saat menyimpan pengaturan visibilitas.");
    } finally {
      setSaving(false);
    }
  };

  const toggleKey = (key: BoolKey) => {
    setConfig((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const applyMabaPreset = () => {
    const next: SiteVisibilityConfig = {
      ...config,
      hideTentang: true,
      hideBidang: true,
      hideProker: true,
      hideBerita: true,
      hideGaleri: true,
    };
    void persistConfig(
      next,
      "Mode Kaderisasi MABA aktif! Tentang, 5 Bidang, Proker, Berita, dan Galeri kini disembunyikan dari publik."
    );
  };

  const showAllPreset = () => {
    const next: SiteVisibilityConfig = {
      ...config,
      hideTentang: false,
      hideBidang: false,
      hideProker: false,
      hideBerita: false,
      hideGaleri: false,
      hideMerch: false,
      hideSertifikat: false,
      hideAspirasi: false,
      hideKontak: false,
    };
    void persistConfig(
      next,
      "Mode Normal aktif! Seluruh halaman website HMSI kini ditampilkan kembali."
    );
  };

  return (
    <div className="space-y-6">
      {/* Header & Status Summary */}
      <div className="liquid-glass-tinted rounded-3xl p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-purple-900 text-white shadow-md">
              {hiddenCount > 0 ? (
                <EyeOff className="h-5 w-5" />
              ) : (
                <Eye className="h-5 w-5" />
              )}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-extrabold text-slate-900 sm:text-lg">
                  Kontrol Tampilan Website & Mode Kaderisasi MABA
                </h2>
                <span
                  className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold ${
                    hiddenCount > 0
                      ? "bg-amber-100 text-amber-800 border border-amber-200"
                      : "bg-emerald-100 text-emerald-800 border border-emerald-200"
                  }`}
                >
                  {hiddenCount > 0
                    ? `${hiddenCount} Bagian Disembunyikan`
                    : "Semua Halaman Terbuka"}
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">
                Sembunyikan halaman, menu navigasi, pencarian cepat (Ctrl+K), pratinjau beranda,
                hingga respons API agar mahasiswa baru mencari tahu langsung mengenai HMSI tanpa
                mencontek dari website.
              </p>
              {config.updatedBy && config.updatedAt && (
                <p className="mt-1.5 font-mono text-[11px] text-slate-500">
                  Terakhir diatur oleh {config.updatedBy} ·{" "}
                  {new Intl.DateTimeFormat("id-ID", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  }).format(new Date(config.updatedAt))}{" "}
                  WIB
                </p>
              )}
            </div>
          </div>

          {/* 1-Click Presets */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              disabled={saving}
              onClick={applyMabaPreset}
              className="btn-purple-glass inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold disabled:opacity-60"
            >
              <ShieldAlert className="h-4 w-4" />
              Aktifkan Mode Kaderisasi MABA
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={showAllPreset}
              className="liquid-glass inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-semibold text-slate-700 hover:text-violet-800 disabled:opacity-60"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Tampilkan Semua
            </button>
          </div>
        </div>
      </div>

      {/* Individual Granular Toggles */}
      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
        {TOGGLE_ITEMS.map((item) => {
          const isHidden = config[item.key];
          return (
            <div
              key={item.key}
              className={`rounded-2xl p-4 transition-colors ${
                isHidden
                  ? "border border-amber-300/70 bg-amber-50/75"
                  : "liquid-glass"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-bold text-slate-900">
                      {item.title}
                    </p>
                    {item.recommendedForMaba && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-violet-600/12 px-2 py-0.5 font-mono text-[10px] font-semibold text-violet-800">
                        <Sparkles className="h-2.5 w-2.5" />
                        Info MABA
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 font-mono text-[11px] text-violet-700">
                    {item.route}
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    {item.desc}
                  </p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={isHidden}
                  aria-label={`Sembunyikan ${item.title}`}
                  onClick={() => toggleKey(item.key)}
                  className={`relative mt-0.5 inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
                    isHidden ? "bg-amber-600" : "bg-slate-300"
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                      isHidden ? "translate-x-6" : "translate-x-1"
                    }`}
                  />
                </button>
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-slate-200/60 pt-2.5 text-[11px] font-semibold">
                <span className={isHidden ? "text-amber-800" : "text-emerald-700"}>
                  {isHidden ? "Status: Disembunyikan dari Publik" : "Status: Tampil Normal"}
                </span>
                <button
                  type="button"
                  onClick={() => toggleKey(item.key)}
                  className="text-violet-700 hover:underline"
                >
                  {isHidden ? "Tampilkan" : "Sembunyikan"}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Custom Message & Save Bar */}
      <div className="liquid-glass rounded-3xl p-5 sm:p-6 space-y-4">
        <div>
          <label
            htmlFor="hidden-page-msg"
            className="block text-xs font-bold uppercase tracking-wider text-violet-900"
          >
            Pesan Saat Halaman Disembunyikan
          </label>
          <p className="mt-1 text-xs text-slate-600">
            Pesan ini ditampilkan jika pengunjung atau MABA membuka langsung URL halaman yang sedang dikunci.
          </p>
          <textarea
            id="hidden-page-msg"
            rows={3}
            maxLength={400}
            value={config.hiddenMessage}
            onChange={(e) =>
              setConfig((prev) => ({ ...prev, hiddenMessage: e.target.value }))
            }
            className="macos-input mt-2.5 w-full rounded-2xl px-4 py-3 text-sm text-slate-900"
            placeholder="Contoh: Informasi ini sedang disembunyikan selama rangkaian PROTEKSI 2026..."
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-500">
            Perubahan tersimpan permanen di database (Upstash Redis) dan langsung berlaku di seluruh perangkat.
          </p>
          <button
            type="button"
            disabled={saving}
            onClick={() =>
              void persistConfig(
                config,
                "Pengaturan visibilitas halaman berhasil disimpan dan langsung aktif!"
              )
            }
            className="btn-purple-glass inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-xs font-bold disabled:opacity-60"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Menyimpan...
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                Simpan Pengaturan Visibilitas
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
