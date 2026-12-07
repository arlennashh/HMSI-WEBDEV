import React from "react";
import type { Metadata } from "next";
import { siteConfig } from "@/data/site";
import { readDb } from "@/lib/db";
import { PageHero } from "@/components/PageHero";
import { MerchClient } from "@/components/MerchClient";
import { HiddenPageNotice } from "@/components/HiddenPageNotice";

export const metadata: Metadata = {
  title: "Merchandise & Pre-Order BEKRAF",
  description: `Etalase resmi Kemeja SI, PDH HMSI, dan merchandise kreatif Bidang BEKRAF ${siteConfig.fullName} ${siteConfig.shortCampus}.`,
  alternates: { canonical: "/merch" },
  openGraph: {
    title: `Merchandise & Pre-Order BEKRAF | ${siteConfig.name} ${siteConfig.shortCampus}`,
    description: `Etalase resmi Kemeja SI, PDH HMSI, dan merchandise kreatif Bidang BEKRAF ${siteConfig.fullName} ${siteConfig.shortCampus}.`,
    url: "/merch",
  },
};

export const dynamic = "force-dynamic";

export default async function MerchPage() {
  const db = await readDb();
  if (db.siteVisibility?.hideMerch) {
    return (
      <HiddenPageNotice
        sectionName="Merchandise BEKRAF"
        message={db.siteVisibility.hiddenMessage}
      />
    );
  }

  return (
    <div>
      <PageHero
        eyebrow="Terbuka untuk Mahasiswa Umum & Publik · Bidang BEKRAF"
        title="Merchandise &"
        highlight="Pre-Order Resmi"
        description="Etalase terbuka untuk seluruh mahasiswa Sistem Informasi, mahasiswa umum, alumni, maupun publik tanpa perlu login. Pesan Kemeja SI, PDH, lanyard, dan produk kreatif resmi HMSI USB YPKP Bandung langsung via WhatsApp BEKRAF."
      />

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <MerchClient initialItems={db.merchItems ?? []} />
      </section>
    </div>
  );
}
