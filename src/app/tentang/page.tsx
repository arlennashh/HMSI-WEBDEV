import React from "react";
import { SmartImage } from "@/components/SmartImage";
import type { Metadata } from "next";
import Link from "next/link";
import {
  CheckCircle2,
  ArrowRight,
  Compass,
  Target,
  Award,
  CalendarHeart,
  History,
} from "lucide-react";
import { siteConfig, bphMembers } from "@/data/site";
import { readDb } from "@/lib/db";
import { HmsiLogo } from "@/components/Logo";
import { SectionHeader } from "@/components/SectionHeader";
import { PageHero } from "@/components/PageHero";
import { HiddenPageNotice } from "@/components/HiddenPageNotice";

export const metadata: Metadata = {
  title: "Tentang Kami",
  description: `Profil organisasi ${siteConfig.fullName} ${siteConfig.shortCampus}.`,
  alternates: { canonical: "/tentang" },
  openGraph: {
    title: `Tentang Kami | ${siteConfig.name} ${siteConfig.shortCampus}`,
    description: `Profil organisasi ${siteConfig.fullName} ${siteConfig.shortCampus}.`,
    url: "/tentang",
  },
};

export const dynamic = "force-dynamic";

export default async function TentangPage() {
  const db = await readDb();
  if (db.siteVisibility?.hideTentang) {
    return (
      <HiddenPageNotice
        sectionName="Tentang HMSI"
        message={db.siteVisibility.hiddenMessage}
      />
    );
  }
  const avatarByName = new Map<string, string>();
  for (const p of db.pengurus) {
    if (p.avatarUrl) {
      avatarByName.set(p.nama.trim().toLowerCase(), p.avatarUrl);
    }
  }
  return (
    <div>
      <PageHero
        eyebrow={`Profil Organisasi · ${siteConfig.faculty} ${siteConfig.shortCampus}`}
        title="Mengenal"
        highlight={siteConfig.fullName}
        description={siteConfig.description}
      />

      {/* Tentang & Dies Natalis */}
      <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="liquid-glass-strong rounded-3xl p-7 sm:p-8 lg:col-span-8 space-y-4">
            <span className="font-mono text-xs font-semibold uppercase tracking-widest text-violet-700">
              Tentang HMSI USB YPKP Bandung
            </span>
            <h2 className="text-2xl font-bold text-slate-900">
              Wadah Aspirasi, Pengembangan Potensi & Solidaritas Mahasiswa SI
            </h2>
            {siteConfig.aboutParagraphs.map((para, idx) => (
              <p key={idx} className="text-sm leading-relaxed text-slate-600 sm:text-base">
                {para}
              </p>
            ))}
          </div>

          <div className="liquid-glass-purple relative overflow-hidden rounded-3xl p-7 text-white lg:col-span-4 flex flex-col justify-between">
            <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-fuchsia-400/25 blur-2xl" />
            <div className="relative">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/30 bg-white/20 backdrop-blur-md">
                <CalendarHeart className="h-5 w-5 text-white" />
              </div>
              <p className="mt-5 font-mono text-xs font-semibold uppercase tracking-widest text-violet-200">
                Dies Natalis HMSI
              </p>
              <p className="mt-2 text-3xl font-extrabold tracking-tight">
                {siteConfig.foundedDate}
              </p>
              <p className="mt-3 text-sm leading-relaxed text-violet-100/90">
                {siteConfig.history.diesNatalisText}
              </p>
            </div>
            <div className="relative mt-6 rounded-2xl border border-white/20 bg-white/10 px-4 py-3 font-mono text-[11px] text-violet-100">
              SK Pengurus: {siteConfig.skNumber}
            </div>
          </div>
        </div>
      </section>

      {/* Visi & Misi Resmi */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="liquid-glass rounded-3xl p-8 lg:col-span-5">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-purple-800 text-white shadow-md shadow-violet-700/20">
              <Compass className="h-5 w-5" />
            </div>
            <p className="mt-5 font-mono text-xs font-semibold uppercase tracking-widest text-violet-700">
              Visi HMSI
            </p>
            <h2 className="mt-2 text-2xl font-bold text-slate-900">
              Progresif, Inklusif & Berdampak Nyata
            </h2>
            <p className="mt-4 text-base leading-relaxed text-slate-700">
              “{siteConfig.vision}”
            </p>
          </div>

          <div className="liquid-glass-strong rounded-3xl p-8 lg:col-span-7">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-purple-800 text-white shadow-md shadow-violet-700/20">
              <Target className="h-5 w-5" />
            </div>
            <p className="mt-5 font-mono text-xs font-semibold uppercase tracking-widest text-violet-700">
              Misi HMSI
            </p>
            <h2 className="mt-2 text-2xl font-bold text-slate-900">
              Tiga Misi Utama Organisasi
            </h2>
            <ul className="mt-5 space-y-4">
              {siteConfig.missions.map((mission, idx) => (
                <li key={idx} className="flex items-start gap-3.5">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-600 to-purple-700 font-mono text-[11px] font-bold text-white shadow-xs">
                    0{idx + 1}
                  </span>
                  <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
                    {mission}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Sejarah Pemekaran & Estafet Kepemimpinan */}
      <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="liquid-glass-strong rounded-3xl p-6 sm:p-10">
          <div className="flex items-center gap-2.5 font-mono text-xs font-semibold uppercase tracking-widest text-violet-700">
            <History className="h-4 w-4" />
            Sejarah Berdirinya HMSI USB YPKP
          </div>
          <h2 className="mt-2 text-2xl font-bold text-slate-900">
            Dari HIMASISTIF menuju Pemekaran HMSI (19 Februari 2022)
          </h2>
          <p className="mt-3 max-w-4xl text-sm leading-relaxed text-slate-600 sm:text-base">
            {siteConfig.history.intro}
          </p>

          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="liquid-glass-subtle rounded-2xl p-5 lg:col-span-6">
              <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-violet-800">
                4 Alasan Pemekaran
              </h3>
              <ul className="mt-3 space-y-2.5">
                {siteConfig.history.reasons.map((reason, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-violet-600" />
                    <span>{reason}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="liquid-glass-subtle rounded-2xl p-5 lg:col-span-6">
              <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-violet-800">
                Ketua / Walikota HMSI dari Masa ke Masa
              </h3>
              <div className="mt-3 space-y-2">
                {siteConfig.history.hmsiLeaders.map((leader) => (
                  <div
                    key={leader.period}
                    className="flex items-center justify-between gap-2 rounded-xl bg-white/75 px-3.5 py-2 text-xs border border-white"
                  >
                    <span className="font-bold text-slate-900">{leader.name}</span>
                    <span className="font-mono font-semibold text-violet-700">
                      {leader.period}
                    </span>
                  </div>
                ))}
              </div>
              <details className="mt-4 text-xs text-slate-600">
                <summary className="cursor-pointer font-semibold text-violet-800 hover:underline">
                  Lihat Arsip Ketua HIMASISTIF (2008–2022)
                </summary>
                <ul className="mt-2.5 grid grid-cols-1 gap-1 sm:grid-cols-2 text-[11px] text-slate-600">
                  {siteConfig.history.himasistifLeaders.map((name) => (
                    <li key={name}>• {name}</li>
                  ))}
                </ul>
              </details>
            </div>
          </div>
        </div>
      </section>

      {/* Filosofi Lambang Resmi HMSI */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="liquid-glass-strong rounded-3xl p-6 sm:p-10">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <div className="liquid-glass flex flex-col items-center justify-center rounded-3xl bg-tech-lines p-8 text-center">
                <HmsiLogo className="h-36 w-36 drop-shadow-xl" />
                <p className="mt-5 text-lg font-bold text-slate-900">
                  Lambang Resmi HMSI
                </p>
                <p className="mt-1 font-mono text-xs font-semibold text-violet-700">
                  {siteConfig.shortCampus}
                </p>
              </div>
            </div>

            <div className="lg:col-span-8">
              <SectionHeader
                eyebrow="Filosofi Lambang Resmi"
                title="Makna 8 Elemen Lambang HMSI USB YPKP Bandung"
                description="Setiap bentuk dan warna pada lambang HMSI mencerminkan nilai Tri Dharma Perguruan Tinggi, kesetaraan, ketulusan, dan kejayaan himpunan."
              />
              <div className="mt-6 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                {siteConfig.logoPhilosophy.map((item) => (
                  <div
                    key={item.element}
                    className="liquid-glass-subtle rounded-2xl p-4"
                  >
                    <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-violet-600" />
                      {item.element}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600 sm:text-sm">
                      {item.meaning}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pimpinan & Pengurus Inti 2026-2027 */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <SectionHeader
            eyebrow={`Struktur Kepengurusan Inti · ${siteConfig.period}`}
            title="Walikota Mahasiswa & Badan Pengurus Harian"
            description={`Berdasarkan SK Pengangkatan Pengurus ${siteConfig.skNumber}, jajaran pimpinan inti mengoordinasikan 5 Bidang Kerja HMSI.`}
          />
          <Link
            href="/bidang"
            className="liquid-glass liquid-hover inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold text-violet-800"
          >
            Lihat 5 Bidang Kerja
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2">
          {bphMembers.map((member) => {
            const avatarUrl = avatarByName.get(member.name.trim().toLowerCase());
            const initials = member.name
              .split(" ")
              .slice(0, 2)
              .map((n) => n[0])
              .join("");
            return (
              <div
                key={member.name}
                className="liquid-glass liquid-hover rounded-3xl p-6"
              >
                <div className="flex items-center gap-4">
                  {avatarUrl ? (
                    <SmartImage
                      src={avatarUrl}
                      alt={member.name}
                      width={48}
                      height={48}
                      className="h-12 w-12 shrink-0 rounded-2xl object-cover shadow-md ring-2 ring-white/80"
                    />
                  ) : (
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-purple-900 font-mono text-sm font-bold text-white shadow-md shadow-violet-800/25">
                      {initials}
                    </div>
                  )}
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      {member.name}
                    </h3>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-violet-700">
                        {member.role}
                      </span>
                      <span className="rounded-full border border-white bg-white/80 px-2 py-0.5 font-mono text-[11px] text-slate-600">
                        {member.batch}
                      </span>
                    </div>
                  </div>
                </div>
                <p className="mt-4 flex items-start gap-2 border-t border-violet-200/45 pt-3.5 text-xs leading-relaxed text-slate-600">
                  <Award className="mt-0.5 h-3.5 w-3.5 shrink-0 text-violet-600" />
                  <span>{member.focus}</span>
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
