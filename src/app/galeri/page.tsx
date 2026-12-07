import React from "react";
import type { Metadata } from "next";
import { siteConfig } from "@/data/site";
import { readDb } from "@/lib/db";
import { GalleryClient } from "@/components/GalleryClient";
import { PageHero } from "@/components/PageHero";
import { HiddenPageNotice } from "@/components/HiddenPageNotice";

export const metadata: Metadata = {
  title: "Galeri Dokumentasi",
  description: `Arsip dokumentasi foto kegiatan, seminar, workshop, dan kompetisi ${siteConfig.fullName}.`,
  alternates: { canonical: "/galeri" },
  openGraph: {
    title: `Galeri Dokumentasi | ${siteConfig.name} ${siteConfig.shortCampus}`,
    description: `Arsip dokumentasi foto kegiatan, seminar, workshop, dan kompetisi ${siteConfig.fullName}.`,
    url: "/galeri",
  },
};

export const dynamic = "force-dynamic";

export default async function GaleriPage() {
  const db = await readDb();
  if (db.siteVisibility?.hideGaleri) {
    return (
      <HiddenPageNotice
        sectionName="Galeri Kegiatan"
        message={db.siteVisibility.hiddenMessage}
      />
    );
  }

  return (
    <div>
      <PageHero
        eyebrow="Arsip Visual · Bidang MEDINKOM HMSI"
        title="Galeri Dokumentasi"
        highlight="Kegiatan"
        description="Rekam jejak momen kolaborasi, pelatihan teknis, seminar, dan aksi sosial mahasiswa Sistem Informasi. Klik foto untuk membuka pratinjau jendela Lightbox."
      />

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <GalleryClient initialItems={db.gallery} />
      </section>
    </div>
  );
}
