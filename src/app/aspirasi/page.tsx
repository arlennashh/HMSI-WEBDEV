import React from "react";
import type { Metadata } from "next";
import { siteConfig } from "@/data/site";
import { readDb } from "@/lib/db";
import { AspirationClient } from "@/components/AspirationClient";
import { PageHero } from "@/components/PageHero";
import { HiddenPageNotice } from "@/components/HiddenPageNotice";

export const metadata: Metadata = {
  title: "Kotak Aspirasi",
  description: `Portal aspirasi mahasiswa dan transparansi tindak lanjut ${siteConfig.fullName}.`,
  alternates: { canonical: "/aspirasi" },
  openGraph: {
    title: `Kotak Aspirasi | ${siteConfig.name} ${siteConfig.shortCampus}`,
    description: `Portal aspirasi mahasiswa dan transparansi tindak lanjut ${siteConfig.fullName}.`,
    url: "/aspirasi",
  },
};

export const dynamic = "force-dynamic";

export default async function AspirasiPage() {
  const db = await readDb();
  if (db.siteVisibility?.hideAspirasi) {
    return (
      <HiddenPageNotice
        sectionName="Kotak Aspirasi"
        message={db.siteVisibility.hiddenMessage}
      />
    );
  }
  const visibleAspirations = db.aspirations.filter((a) => a.isVisible);

  return (
    <div>
      <PageHero
        eyebrow={`Kanal Aspirasi Mahasiswa · HMSI ${siteConfig.shortCampus}`}
        title="Kotak Aspirasi"
        highlight="Digital HMSI"
        description="Sampaikan keluhan akademik, saran fasilitas kampus, atau ide program kerja secara terbuka maupun anonim. Setiap suara menjadi dasar peningkatan kualitas layanan HMSI."
      />

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <AspirationClient initialAspirations={visibleAspirations} />
      </section>
    </div>
  );
}
