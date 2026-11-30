"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { isHrefHidden, useVisibility } from "@/components/VisibilityProvider";
import {
  Search,
  Home,
  Info,
  Layers,
  CalendarDays,
  Newspaper,
  Images,
  MessageSquarePlus,
  Mail,
  KeyRound,
  QrCode,
  ArrowRight,
} from "lucide-react";

interface SpotlightItem {
  title: string;
  subtitle: string;
  href: string;
  category: string;
  icon: React.ComponentType<{ className?: string }>;
}

const SPOTLIGHT_ITEMS: SpotlightItem[] = [
  { title: "Beranda", subtitle: "Halaman utama HMSI USB YPKP Bandung", href: "/", category: "Halaman", icon: Home },
  { title: "Tentang HMSI", subtitle: "Sejarah pemekaran, Dies Natalis 19 Feb 2022, Visi Misi & Filosofi Logo", href: "/tentang", category: "Halaman", icon: Info },
  { title: "BPH (Pimpinan Inti HMSI)", subtitle: "Walikota Mahasiswa, Wakil, Sekretaris Umum & Bendahara Umum", href: "/bidang?fokus=bph", category: "Bidang", icon: Layers },
  { title: "5 Bidang Kerja (GBHPK)", subtitle: "BPH, PSDM, BKS, HUMAS, BEKRAF, dan MEDINKOM", href: "/bidang", category: "Halaman", icon: Layers },
  { title: "Bidang PSDM", subtitle: "Pengembangan Sumber Daya Manusia — Kaderisasi, Pendidikan, Rumah Tangga", href: "/bidang?fokus=psdm", category: "Bidang", icon: Layers },
  { title: "Bidang BKS", subtitle: "Kepedulian Sosial — SI Berbagi, Jumsih, Baksos", href: "/bidang?fokus=bks", category: "Bidang", icon: Layers },
  { title: "Bidang HUMAS", subtitle: "Hubungan Masyarakat — Internal & Eksternal", href: "/bidang?fokus=humas", category: "Bidang", icon: Layers },
  { title: "Bidang BEKRAF", subtitle: "Ekonomi Kreatif — Kemeja SI, PDH SI, Wirausaha", href: "/bidang?fokus=bekraf", category: "Bidang", icon: Layers },
  { title: "Bidang MEDINKOM", subtitle: "Media Informasi & Komunikasi — Desain & Informasi MoU", href: "/bidang?fokus=medinkom", category: "Bidang", icon: Layers },
  { title: "Program Kerja & Event", subtitle: "18 Program Kerja resmi HMSI periode 2026–2027", href: "/proker", category: "Halaman", icon: CalendarDays },
  { title: "Berita & Artikel SI", subtitle: "Publikasi kegiatan, prestasi, dan SI Info", href: "/berita", category: "Halaman", icon: Newspaper },
  { title: "Galeri Dokumentasi", subtitle: "SI Berbagi, OFATEK, PROTEKSI, Studi Banding", href: "/galeri", category: "Halaman", icon: Images },
  { title: "Merchandise & PO BEKRAF", subtitle: "Kemeja SI, PDH HMSI, Lanyard & Pre-Order WhatsApp", href: "/merch", category: "Layanan", icon: Images },
  { title: "Verifikasi Sertifikat HMSI", subtitle: "Cek keaslian nomor sertifikat kegiatan & kepengurusan", href: "/sertifikat", category: "Layanan", icon: Info },
  { title: "Kotak Aspirasi Digital", subtitle: "Kirim aspirasi mahasiswa secara terbuka atau anonim", href: "/aspirasi", category: "Layanan", icon: MessageSquarePlus },
  { title: "Kontak & Media Partner", subtitle: "Sekretariat Student Center Lt. 3 & pengajuan MoU", href: "/kontak", category: "Layanan", icon: Mail },
  { title: "Login Pengurus & Barcode", subtitle: "Masuk dengan NPM, NPP, atau Barcode 30 detik", href: "/login", category: "Portal", icon: KeyRound },
  { title: "Portal Absensi, CMS & Profil", subtitle: "Scan Barcode absensi 30s, Database 38 Pengurus, Kelola Konten", href: "/portal", category: "Portal", icon: QrCode },
];

export function MacSpotlight() {
  const router = useRouter();
  const { visibility } = useVisibility();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedIdx, setSelectedIdx] = useState(0);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
      if (e.key === "Escape") {
        setOpen(false);
      }
    };
    const onCustomOpen = () => setOpen(true);

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("hmsi-open-spotlight", onCustomOpen);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("hmsi-open-spotlight", onCustomOpen);
    };
  }, []);

  const filtered = useMemo(() => {
    const allowed = SPOTLIGHT_ITEMS.filter(
      (item) => !isHrefHidden(item.href, visibility)
    );
    const q = query.trim().toLowerCase();
    if (!q) return allowed.slice(0, 8);
    return allowed.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
    );
  }, [query, visibility]);

  useEffect(() => {
    setSelectedIdx(0);
  }, [query, open]);

  const go = (href: string) => {
    setOpen(false);
    setQuery("");
    router.push(href);
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[75] flex items-start justify-center bg-violet-950/35 px-4 pt-20 sm:pt-28 backdrop-blur-md"
      onClick={() => setOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Pencarian Cepat HMSI"
    >
      <div
        className="liquid-glass-strong page-enter w-full max-w-xl overflow-hidden rounded-3xl shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-violet-200/50 px-5 py-4">
          <Search className="h-5 w-5 shrink-0 text-violet-700" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setSelectedIdx((prev) => (prev + 1) % Math.max(1, filtered.length));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setSelectedIdx(
                  (prev) =>
                    (prev - 1 + Math.max(1, filtered.length)) %
                    Math.max(1, filtered.length)
                );
              } else if (e.key === "Enter" && filtered[selectedIdx]) {
                e.preventDefault();
                go(filtered[selectedIdx].href);
              }
            }}
            placeholder="Cari cepat halaman, bidang, proker, berita, atau portal..."
            className="w-full bg-transparent text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none sm:text-base"
          />
          <kbd className="hidden sm:inline-block rounded-lg border border-white bg-white/80 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-500">
            ESC
          </kbd>
        </div>

        <div className="max-h-80 overflow-y-auto p-2.5">
          {filtered.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500">
              Tidak ada hasil pencarian untuk &ldquo;{query}&rdquo;
            </p>
          ) : (
            filtered.map((item, idx) => {
              const Icon = item.icon;
              const active = idx === selectedIdx;
              return (
                <button
                  key={item.href + item.title}
                  type="button"
                  onMouseEnter={() => setSelectedIdx(idx)}
                  onClick={() => go(item.href)}
                  className={`flex w-full items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 text-left transition-all ${
                    active
                      ? "btn-purple-glass"
                      : "text-slate-800 hover:bg-white/70"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                        active
                          ? "bg-white/20 text-white"
                          : "bg-violet-100/90 text-violet-700"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold">{item.title}</p>
                      <p
                        className={`truncate text-[11px] ${
                          active ? "text-violet-100" : "text-slate-500"
                        }`}
                      >
                        {item.subtitle}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span
                      className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold ${
                        active
                          ? "bg-white/20 text-white"
                          : "bg-violet-50 text-violet-700"
                      }`}
                    >
                      {item.category}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 opacity-75" />
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between border-t border-violet-200/40 bg-white/40 px-4 py-2 font-mono text-[10px] text-slate-500">
          <span>↑↓ Navigasi · Enter Buka</span>
          <span>Pencarian Cepat HMSI · Ctrl+K</span>
        </div>
      </div>
    </div>
  );
}
