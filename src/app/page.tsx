import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  MapPin,
  MessageSquarePlus,
  Sparkles,
  ChevronRight,
  CheckCircle2,
  Layers,
  ShoppingBag,
  EyeOff,
} from "lucide-react";
import { siteConfig } from "@/data/site";
import { bidangList } from "@/data/bidang";
import { DEFAULT_SITE_VISIBILITY, readDb } from "@/lib/db";
import { SectionHeader } from "@/components/SectionHeader";
import { BidangIcon } from "@/components/BidangIcon";
import { MacWindowHeader } from "@/components/MacWindowHeader";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const db = await readDb();
  const vis = db.siteVisibility ?? DEFAULT_SITE_VISIBILITY;
  const featuredPrograms = vis.hideProker ? [] : db.programs.slice(0, 3);
  const featuredMerch = vis.hideMerch ? [] : (db.merchItems ?? []).slice(0, 3);
  const latestNews = vis.hideBerita ? [] : db.news.slice(0, 3);
  const anyInfoHidden =
    vis.hideTentang || vis.hideBidang || vis.hideProker || vis.hideBerita || vis.hideGaleri;

  const visibleStats = siteConfig.stats.filter((s) => {
    if (vis.hideTentang && (s.label === "Pengurus" || s.label === "Dies Natalis")) return false;
    if (vis.hideBidang && s.label === "Bidang Kerja") return false;
    if (vis.hideProker && s.label === "Program Kerja") return false;
    return true;
  });

  return (
    <div className="overflow-x-clip">
      {/* HERO SECTION */}
      <section className="relative">
        <div className="pointer-events-none absolute inset-0 bg-tech-grid opacity-45" />

        <div className="relative mx-auto max-w-7xl px-4 pb-16 pt-10 sm:px-6 sm:pb-24 sm:pt-14 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            {/* Left Copy */}
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full liquid-glass px-4 py-1.5 text-xs font-mono font-semibold text-violet-900">
                <Sparkles className="h-3.5 w-3.5 text-violet-600" />
                <span>
                  {siteConfig.shortCampus} · {siteConfig.cabinet}
                </span>
              </div>

              <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-[3.35rem] lg:leading-[1.08]">
                Himpunan Mahasiswa{" "}
                <span className="text-gradient-purple">Sistem Informasi</span>
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
                {anyInfoHidden
                  ? `Portal resmi Himpunan Mahasiswa Sistem Informasi ${siteConfig.campus}. Sebagian informasi organisasi sedang disesuaikan selama masa kegiatan berlangsung.`
                  : `${siteConfig.tagline} Pusat informasi kegiatan, arahan 5 bidang kerja GBHPK, publikasi, serta kanal aspirasi mahasiswa Sistem Informasi ${siteConfig.campus}.`}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                {!vis.hideBidang && (
                  <Link
                    href="/bidang"
                    className="btn-purple-glass inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold"
                  >
                    Jelajahi 5 Bidang Kerja
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                )}
                {!vis.hideAspirasi && (
                  <Link
                    href="/aspirasi"
                    className={`${
                      vis.hideBidang
                        ? "btn-purple-glass"
                        : "liquid-glass liquid-hover text-slate-800 hover:text-violet-800"
                    } inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold`}
                  >
                    <MessageSquarePlus
                      className={`h-4 w-4 ${vis.hideBidang ? "text-white" : "text-violet-600"}`}
                    />
                    Sampaikan Aspirasi
                  </Link>
                )}
                {vis.hideBidang && vis.hideAspirasi && (
                  <Link
                    href="/login"
                    prefetch={false}
                    className="btn-purple-glass inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold"
                  >
                    Portal Pengurus
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                )}
              </div>

              {/* Micro-highlights */}
              {!vis.hideBidang && !vis.hideTentang && (
                <div className="mt-9 flex flex-wrap items-center gap-2.5 text-xs font-medium text-slate-600">
                  {[
                    "5 Bidang Kerja Resmi",
                    "Berlandaskan PD/PRT & GBHPK",
                    "Progresif & Inklusif",
                  ].map((badge) => (
                    <span
                      key={badge}
                      className="inline-flex items-center gap-1.5 rounded-full liquid-glass-subtle px-3 py-1"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-violet-600" />
                      {badge}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Right macOS Liquid Glass Showcase Window */}
            <div className="lg:col-span-6">
              <div className="liquid-glass-strong overflow-hidden rounded-3xl">
                <MacWindowHeader
                  title="hmsi.usbypkp.ac.id — portal"
                  rightSlot={
                    <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold text-emerald-700">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      LIVE
                    </span>
                  }
                />

                <div className="p-3">
                  <div className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-violet-100/40 ring-1 ring-white/80">
                    <img
                      src="/images/hero-hmsi.jpg"
                      alt="Kolaborasi mahasiswa Himpunan Mahasiswa Sistem Informasi USB YPKP Bandung"
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-violet-950/60 via-transparent to-transparent" />

                    {/* Floating Liquid Glass HUD inside window */}
                    <div className="absolute bottom-3.5 left-3.5 right-3.5 flex items-end justify-between gap-3">
                      <div className="rounded-2xl border border-white/30 bg-violet-950/75 px-4 py-2.5 text-white shadow-lg">
                        <p className="font-mono text-[10px] uppercase tracking-wider text-violet-200">
                          {vis.hideProker
                            ? `Portal Resmi · ${siteConfig.shortCampus}`
                            : "Agenda Terdekat · PSDM"}
                        </p>
                        <p className="mt-0.5 text-sm font-semibold">
                          {vis.hideProker
                            ? `${siteConfig.fullName} ${siteConfig.cabinet}`
                            : "Pelatihan & Workshop Kompetensi SI 2026"}
                        </p>
                      </div>
                      {!vis.hideProker && (
                        <Link
                          href="/proker"
                          className="hidden sm:inline-flex shrink-0 items-center gap-1 rounded-full border border-white/70 bg-white/92 px-3.5 py-2 text-xs font-semibold text-violet-900 transition-colors hover:bg-white"
                        >
                          Detail
                          <ChevronRight className="h-3.5 w-3.5" />
                        </Link>
                      )}
                    </div>
                  </div>

                  {/* macOS Bottom Status Pill */}
                  <div className="mt-3 flex items-center justify-between rounded-2xl bg-white/55 px-4 py-2.5 text-xs border border-white/75">
                    <div className="flex items-center gap-2 font-mono text-slate-600">
                      <span className="h-2 w-2 rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-500" />
                      <span>
                        {vis.hideBidang
                          ? `hmsi // periode_${siteConfig.period}`
                          : `gbhpk // periode_${siteConfig.period}`}
                      </span>
                    </div>
                    <span className="font-semibold text-violet-800">
                      {siteConfig.shortCampus}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* NOTICE BANNER WHEN MODE KADERISASI / HIDE IS ACTIVE */}
          {anyInfoHidden && (
            <div className="mt-10 flex items-start gap-3.5 rounded-3xl liquid-glass-tinted p-5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-violet-700 text-white">
                <EyeOff className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-violet-950">
                  Mode Penyesuaian Informasi Aktif
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-700 sm:text-sm">
                  {vis.hiddenMessage}
                </p>
              </div>
            </div>
          )}

          {/* LIQUID GLASS STATS STRIP */}
          {visibleStats.length > 0 && (
            <div className="mt-14 grid grid-cols-2 gap-4 lg:grid-cols-4">
              {visibleStats.map((stat) => (
                <div
                  key={stat.label}
                  className="liquid-glass liquid-hover rounded-2xl p-5"
                >
                  <p className="text-3xl font-extrabold tracking-tight text-gradient-purple">
                    {stat.value}
                  </p>
                  <p className="mt-1 text-sm font-bold text-slate-900">
                    {stat.label}
                  </p>
                  <p className="mt-0.5 font-mono text-xs text-slate-500">
                    {stat.detail}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ABOUT & CORE VALUES PREVIEW */}
      {!vis.hideTentang && (
        <section className="cv-section mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-5">
              <SectionHeader
                eyebrow="Arahan Umum GBHPK"
                title="Pelopor pergerakan Mahasiswa Sistem Informasi yang progresif dan inklusif"
                description={siteConfig.vision}
              />
              <div className="mt-6">
                <Link
                  href="/tentang"
                  className="inline-flex items-center gap-1.5 rounded-full liquid-glass px-4 py-2 text-sm font-semibold text-violet-800 liquid-hover"
                >
                  Pelajari Profil & Struktur Pimpinan
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
              {siteConfig.coreValues.map((val) => (
                <div
                  key={val.code}
                  className="liquid-glass liquid-hover rounded-2xl p-6"
                >
                  <span className="inline-flex rounded-full bg-gradient-to-r from-violet-600/15 to-fuchsia-500/15 px-2.5 py-0.5 font-mono text-xs font-bold text-violet-800">
                    {val.code}
                  </span>
                  <h3 className="mt-3 text-base font-bold text-slate-900">
                    {val.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {val.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 5 BIDANG KERJA GRID */}
      {!vis.hideBidang && (
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <SectionHeader
              eyebrow="Struktur Kepengurusan & Bidang Kerja"
              title="Pimpinan BPH & lima bidang penggerak HMSI"
              description="Jajaran Badan Pengurus Harian bersama lima bidang kerja resmi mengimplementasikan GBHPK periode 2026–2027 secara sinergis."
            />
            <Link
              href="/bidang"
              className="liquid-glass liquid-hover inline-flex shrink-0 items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-violet-900"
            >
              <Layers className="h-4 w-4 text-violet-600" />
              Lihat Detail 5 Bidang
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {bidangList.map((bidang) => (
              <Link
                key={bidang.id}
                href={`/bidang?fokus=${bidang.id}`}
                className="group liquid-glass liquid-hover flex flex-col justify-between rounded-3xl p-6"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-purple-800 text-white shadow-md shadow-violet-700/25">
                      <BidangIcon name={bidang.icon} className="h-5 w-5" />
                    </div>
                    <span className="rounded-full bg-white/75 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-violet-700 border border-white">
                      {bidang.code}
                    </span>
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-slate-900 group-hover:text-violet-800">
                    {bidang.abbreviation}
                  </h3>
                  <p className="mt-1 text-xs font-semibold text-violet-700">
                    {bidang.name}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-slate-600">
                    {bidang.tagline}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-violet-200/45 pt-4 text-xs font-medium text-slate-500">
                  <span>
                    {bidang.subBidang.length > 0
                      ? `${bidang.subBidang.length} Sub Bidang`
                      : "Program Sosial Langsung"}
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-violet-700">
                    Detail GBHPK
                    <ChevronRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* FEATURED PROGRAMS */}
      {!vis.hideProker && featuredPrograms.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <SectionHeader
              eyebrow="Program Kerja & Event"
              title="Agenda unggulan periode 2026–2027"
              description="Ikuti pelatihan kompetensi, kegiatan sosial Jumsih, seminar kolaborasi alumni, hingga proyek kreatif dari seluruh bidang HMSI."
            />
            <Link
              href="/proker"
              className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-violet-800 hover:text-violet-950"
            >
              Semua Program Kerja
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            {featuredPrograms.map((program) => (
              <article
                key={program.id}
                className="group liquid-glass liquid-hover flex flex-col overflow-hidden rounded-3xl"
              >
                <div className="relative aspect-[16/10] overflow-hidden bg-violet-100/40">
                  <img
                    src={program.image}
                    alt={program.title}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <span
                    className={`absolute left-3.5 top-3.5 rounded-full px-3 py-1 font-mono text-[11px] font-semibold border border-white/30 ${
                      program.status === "Akan Datang"
                        ? "bg-violet-700/85 text-white"
                        : program.status === "Berjalan"
                        ? "bg-emerald-600/85 text-white"
                        : "bg-slate-900/75 text-slate-100"
                    }`}
                  >
                    {program.status}
                  </span>
                </div>

                <div className="flex flex-1 flex-col p-6">
                  <div className="flex items-center gap-2 font-mono text-xs text-violet-700">
                    <span className="font-semibold">Bidang {program.bidang}</span>
                    <span className="text-slate-300">•</span>
                    <span className="text-slate-500">{program.category}</span>
                  </div>
                  <h3 className="mt-2.5 text-lg font-bold leading-snug text-slate-900">
                    {program.title}
                  </h3>
                  <p className="mt-2.5 flex-1 text-sm leading-relaxed text-slate-600">
                    {program.summary}
                  </p>

                  <div className="mt-5 space-y-1.5 border-t border-violet-200/45 pt-4 text-xs text-slate-600">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-3.5 w-3.5 text-violet-600" />
                      <span>{program.date}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 text-violet-600" />
                      <span>{program.location}</span>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* LATEST NEWS */}
      {!vis.hideBerita && latestNews.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <SectionHeader
              eyebrow="Berita & Informasi · MEDINKOM"
              title="Kabar terbaru, kegiatan bidang, dan wawasan SI"
              description="Publikasi resmi kegiatan himpunan, perkembangan program kerja 5 bidang, serta artikel seputar dunia Sistem Informasi."
            />
            <Link
              href="/berita"
              className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-violet-800 hover:text-violet-950"
            >
              Baca Semua Berita
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            {latestNews.map((article) => (
              <Link
                key={article.slug}
                href={`/berita/${article.slug}`}
                className="group liquid-glass liquid-hover flex flex-col overflow-hidden rounded-3xl"
              >
                <div className="aspect-[16/10] overflow-hidden bg-violet-100/40">
                  <img
                    src={article.image}
                    alt={article.title}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="flex flex-1 flex-col p-6">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="rounded-full bg-violet-600/12 px-2.5 py-0.5 font-mono font-semibold text-violet-800">
                      {article.category}
                    </span>
                    <span className="text-slate-500">{article.date}</span>
                  </div>
                  <h3 className="mt-3 text-base font-bold leading-snug text-slate-900 group-hover:text-violet-800">
                    {article.title}
                  </h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600 line-clamp-3">
                    {article.excerpt}
                  </p>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-violet-700">
                    Baca selengkapnya
                    <ChevronRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* PUBLIC BEKRAF MERCHANDISE SHOWCASE (OPEN FOR ALL STUDENTS & PUBLIC) */}
      {featuredMerch.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <SectionHeader
              eyebrow="Etalase Publik · Bidang BEKRAF"
              title="Merchandise & Pre-Order Resmi HMSI"
              description="Terbuka untuk seluruh mahasiswa Sistem Informasi, mahasiswa umum, dan alumni tanpa perlu login."
            />
            <Link
              href="/merch"
              className="liquid-glass liquid-hover inline-flex shrink-0 items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-violet-900"
            >
              <ShoppingBag className="h-4 w-4 text-violet-600" />
              Lihat Semua & Pesan
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
            {featuredMerch.map((item) => (
              <Link
                key={item.id}
                href="/merch"
                className="group liquid-glass liquid-hover flex flex-col overflow-hidden rounded-3xl"
              >
                <div className="relative aspect-[16/10] overflow-hidden bg-violet-100/40">
                  <img
                    src={item.image}
                    alt={item.name}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <span className="absolute left-3.5 top-3.5 rounded-full border border-white/30 bg-violet-700/90 px-3 py-1 font-mono text-[11px] font-semibold text-white">
                    {item.status}
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-semibold text-violet-700">
                      {item.category}
                    </span>
                    <span className="font-mono text-sm font-extrabold text-slate-900">
                      {new Intl.NumberFormat("id-ID", {
                        style: "currency",
                        currency: "IDR",
                        maximumFractionDigits: 0,
                      }).format(item.price)}
                    </span>
                  </div>
                  <h3 className="mt-2 text-base font-bold text-slate-900 group-hover:text-violet-800 line-clamp-1">
                    {item.name}
                  </h3>
                  <p className="mt-1.5 flex-1 text-xs leading-relaxed text-slate-600 line-clamp-2">
                    {item.description}
                  </p>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-violet-700">
                    Pesan Sekarang
                    <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* LIQUID GLASS PURPLE CTA */}
      {(!vis.hideAspirasi || !vis.hideKontak) && (
        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="liquid-glass-purple relative overflow-hidden rounded-3xl px-6 py-12 text-white sm:px-12 sm:py-16">
            <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-fuchsia-400/25 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 left-12 h-72 w-72 rounded-full bg-indigo-400/25 blur-3xl" />

            <div className="relative grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
              <div className="lg:col-span-8">
                <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/15 px-3.5 py-1 font-mono text-xs text-violet-100 backdrop-blur-md">
                  Suara Mahasiswa · HMSI {siteConfig.shortCampus}
                </span>
                <h2 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">
                  Punya aspirasi akademik, saran kegiatan, atau ingin berkolaborasi dengan HMSI?
                </h2>
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-violet-100/90 sm:text-base">
                  Sampaikan masukan secara terbuka maupun anonim melalui kanal resmi HMSI
                  Universitas Sangga Buana YPKP Bandung.
                </p>
              </div>
              <div className="flex flex-wrap gap-3 lg:col-span-4 lg:justify-end">
                {!vis.hideAspirasi && (
                  <Link
                    href="/aspirasi"
                    className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-semibold text-violet-900 shadow-lg transition-colors hover:bg-violet-50"
                  >
                    Buka Kotak Aspirasi
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                )}
                {!vis.hideKontak && (
                  <Link
                    href="/kontak"
                    className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/15 px-5 py-3 text-sm font-semibold text-white backdrop-blur-md transition-colors hover:bg-white/25"
                  >
                    Hubungi HUMAS
                  </Link>
                )}
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
