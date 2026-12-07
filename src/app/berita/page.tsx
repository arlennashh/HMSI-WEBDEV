import React from "react";
import type { Metadata } from "next";
import { siteConfig } from "@/data/site";
import { readDb } from "@/lib/db";
import { NewsClient } from "@/components/NewsClient";
import { PageHero } from "@/components/PageHero";
import { HiddenPageNotice } from "@/components/HiddenPageNotice";

export const metadata: Metadata = {
  title: "Berita & Artikel SI",
  description: `Berita kegiatan, prestasi mahasiswa, pengumuman, dan kajian teknologi ${siteConfig.fullName}.`,
  alternates: { canonical: "/berita" },
  openGraph: {
    title: `Berita & Artikel SI | ${siteConfig.name} ${siteConfig.shortCampus}`,
    description: `Berita kegiatan, prestasi mahasiswa, pengumuman, dan kajian teknologi ${siteConfig.fullName}.`,
    url: "/berita",
  },
};

export const dynamic = "force-dynamic";

export default async function BeritaPage() {
  const db = await readDb();
  if (db.siteVisibility?.hideBerita) {
    return (
      <HiddenPageNotice
        sectionName="Berita & Publikasi"
        message={db.siteVisibility.hiddenMessage}
      />
    );
  }

  return (
    <div>
      <PageHero
        eyebrow="Publikasi & Jurnalistik · Bidang MEDINKOM HMSI"
        title="Berita, Prestasi &"
        highlight="Wawasan SI"
        description="Ikuti perkembangan kegiatan himpunan, pencapaian mahasiswa Sistem Informasi, serta artikel seputar rekayasa sistem, data, dan produk digital."
      />

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <NewsClient initialArticles={db.news} />
      </section>
    </div>
  );
}
