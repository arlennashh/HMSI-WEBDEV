"use client";

import React, { useEffect, useMemo, useState } from "react";
import { SmartImage } from "@/components/SmartImage";
import { createPortal } from "react-dom";
import { Calendar, MapPin, X, ChevronLeft, ChevronRight, Maximize2 } from "lucide-react";
import { galleryItems as fallbackGallery, type GalleryCategory, type GalleryItem } from "@/data/gallery";
import { MacWindowHeader } from "@/components/MacWindowHeader";
import { LiquidSegmentedControl } from "@/components/LiquidSegmentedControl";

const categoryOptions: readonly { value: GalleryCategory; label: string }[] = [
  { value: "Semua", label: "Semua" },
  { value: "PSDM & Akademik", label: "PSDM & Akademik" },
  { value: "BKS & Sosial", label: "BKS & Sosial" },
  { value: "HUMAS & Eksternal", label: "HUMAS & Eksternal" },
  { value: "BEKRAF & Kreatif", label: "BEKRAF & Kreatif" },
  { value: "MEDINKOM & Media", label: "MEDINKOM & Media" },
];

interface GalleryClientProps {
  initialItems?: GalleryItem[];
}

export function GalleryClient({ initialItems }: GalleryClientProps) {
  const galleryItems = initialItems ?? fallbackGallery;
  const [category, setCategory] = useState<GalleryCategory>("Semua");
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (lightboxIdx === null) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxIdx(null);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [lightboxIdx]);

  const filtered = useMemo(() => {
    if (category === "Semua") return galleryItems;
    return galleryItems.filter((item) => item.category === category);
  }, [category, galleryItems]);

  const activeItem = lightboxIdx !== null ? filtered[lightboxIdx] : null;

  const goPrev = () => {
    if (lightboxIdx === null) return;
    setLightboxIdx((lightboxIdx - 1 + filtered.length) % filtered.length);
  };

  const goNext = () => {
    if (lightboxIdx === null) return;
    setLightboxIdx((lightboxIdx + 1) % filtered.length);
  };

  return (
    <div>
      {/* Proportional Animated Liquid Glass Category Filter */}
      <LiquidSegmentedControl
        options={categoryOptions}
        value={category}
        onChange={(cat) => {
          setCategory(cat);
          setLightboxIdx(null);
        }}
        ariaLabel="Filter Kategori Galeri"
      />

      {/* Bento Liquid Glass Grid */}
      <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((item, idx) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setLightboxIdx(idx)}
            className={`group liquid-glass liquid-hover relative overflow-hidden rounded-3xl p-2 text-left ${
              item.span === "wide" && category === "Semua" ? "sm:col-span-2" : ""
            }`}
          >
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-violet-100/40">
              <SmartImage
                src={item.image}
                alt={item.title}
                fill
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                className="object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-violet-950/85 via-violet-950/20 to-transparent" />

              <div className="absolute right-3.5 top-3.5 flex h-9 w-9 items-center justify-center rounded-full border border-white/35 bg-violet-950/45 text-white opacity-0 transition-opacity group-hover:opacity-100">
                <Maximize2 className="h-4 w-4" />
              </div>

              <div className="absolute bottom-0 left-0 right-0 p-5 text-white">
                <span className="inline-block rounded-full border border-white/25 bg-violet-600/85 px-3 py-0.5 font-mono text-[11px] font-semibold">
                  {item.category}
                </span>
                <h3 className="mt-2 text-base font-bold leading-snug sm:text-lg">
                  {item.title}
                </h3>
                <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-violet-100/90">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3 w-3 text-violet-300" />
                    {item.date}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3 w-3 text-violet-300" />
                    {item.location}
                  </span>
                </div>
              </div>
            </div>
          </button>
        ))}
      </div>

      {/* Centered Viewport Preview Dark Liquid Glass Lightbox */}
      {mounted &&
        activeItem &&
        createPortal(
          <div
            className="fixed inset-0 z-[95] flex items-center justify-center bg-violet-950/70 p-4 sm:p-6 backdrop-blur-md"
            onClick={() => setLightboxIdx(null)}
            role="dialog"
            aria-modal="true"
            aria-label={activeItem.title}
          >
            <div
              className="relative flex max-h-[min(88dvh,820px)] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-white/20 bg-slate-950/92 text-white shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="shrink-0">
                <MacWindowHeader
                  title={`Pratinjau — ${activeItem.title}`}
                  dark
                  rightSlot={
                    <button
                      type="button"
                      onClick={() => setLightboxIdx(null)}
                      aria-label="Tutup lightbox"
                      className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-white hover:bg-violet-600 transition-colors"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  }
                />
              </div>

              <div className="flex-1 overflow-y-auto overscroll-contain">
                <div className="relative aspect-[16/9] w-full bg-slate-900">
                  <SmartImage
                    src={activeItem.image}
                    alt={activeItem.title}
                    fill
                    sizes="(max-width: 1024px) 100vw, 900px"
                    className="object-cover"
                  />
                  {filtered.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={goPrev}
                        aria-label="Foto sebelumnya"
                        className="absolute left-4 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-slate-950/65 text-white hover:bg-violet-600 transition-colors"
                      >
                        <ChevronLeft className="h-5 w-5" />
                      </button>
                      <button
                        type="button"
                        onClick={goNext}
                        aria-label="Foto berikutnya"
                        className="absolute right-4 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-slate-950/65 text-white hover:bg-violet-600 transition-colors"
                      >
                        <ChevronRight className="h-5 w-5" />
                      </button>
                    </>
                  )}
                </div>

                <div className="p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-full border border-violet-400/35 bg-violet-500/25 px-3 py-0.5 font-mono text-xs text-violet-200">
                      {activeItem.category}
                    </span>
                    <span className="font-mono text-xs text-slate-300">
                      {(lightboxIdx ?? 0) + 1} / {filtered.length}
                    </span>
                  </div>
                  <h3 className="mt-3 text-xl font-bold text-white">{activeItem.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">
                    {activeItem.caption}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-300">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-violet-400" />
                      {activeItem.date}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-violet-400" />
                      {activeItem.location}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
