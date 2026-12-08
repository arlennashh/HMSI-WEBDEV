import React from "react";
import type { Metadata } from "next";
import { siteConfig } from "@/data/site";
import { readDb } from "@/lib/db";
import { ProgramsClient } from "@/components/ProgramsClient";
import { AgendaCalendar } from "@/components/AgendaCalendar";
import { PageHero } from "@/components/PageHero";
import { HiddenPageNotice } from "@/components/HiddenPageNotice";

export const metadata: Metadata = {
  title: "Program Kerja & Event",
  description: `Daftar program kerja, kalender agenda, kompetisi, workshop, dan seminar ${siteConfig.fullName}.`,
  alternates: { canonical: "/proker" },
  openGraph: {
    title: `Program Kerja & Event | ${siteConfig.name} ${siteConfig.shortCampus}`,
    description: `Daftar program kerja, kalender agenda, kompetisi, workshop, dan seminar ${siteConfig.fullName}.`,
    url: "/proker",
  },
};

export const dynamic = "force-dynamic";

export default async function ProkerPage({
  searchParams,
}: {
  searchParams: Promise<{ program?: string; bidang?: string }>;
}) {
  const params = await searchParams;
  const db = await readDb();
  if (db.siteVisibility?.hideProker) {
    return (
      <HiddenPageNotice
        sectionName="Program Kerja & Agenda"
        message={db.siteVisibility.hiddenMessage}
      />
    );
  }

  return (
    <div>
      <PageHero
        eyebrow={`Agenda & Inisiatif · ${siteConfig.period}`}
        title="Program Kerja &"
        highlight="Event HMSI"
        description={`Jelajahi agenda mendatang, kalender bulanan kegiatan, pelatihan yang sedang berjalan, serta arsip program kerja terlaksana dari seluruh bidang kerja HMSI ${siteConfig.shortCampus}.`}
      />

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-12">
        <ProgramsClient
          initialPrograms={db.programs}
          initialProgramId={params.program}
          initialBidang={params.bidang}
        />
        <AgendaCalendar agendas={db.agendas ?? []} />
      </section>
    </div>
  );
}
