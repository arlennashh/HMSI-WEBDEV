import React from "react";
import type { Metadata } from "next";
import { siteConfig } from "@/data/site";
import { ContactClient } from "@/components/ContactClient";
import { PageHero } from "@/components/PageHero";
import { HiddenPageNotice } from "@/components/HiddenPageNotice";
import { readDb } from "@/lib/db";

export const metadata: Metadata = {
  title: "Kontak & Kerja Sama",
  description: `Informasi sekretariat, media sosial, dan pengajuan kerja sama ${siteConfig.fullName}.`,
  alternates: { canonical: "/kontak" },
  openGraph: {
    title: `Kontak & Kerja Sama | ${siteConfig.name} ${siteConfig.shortCampus}`,
    description: `Informasi sekretariat, media sosial, dan pengajuan kerja sama ${siteConfig.fullName}.`,
    url: "/kontak",
  },
};

export const dynamic = "force-dynamic";

export default async function KontakPage() {
  const db = await readDb();
  if (db.siteVisibility?.hideKontak) {
    return (
      <HiddenPageNotice
        sectionName="Kontak & Sekretariat"
        message={db.siteVisibility.hiddenMessage}
      />
    );
  }
  return (
    <div>
      <PageHero
        eyebrow={`Bidang HUMAS & MEDINKOM · ${siteConfig.shortCampus}`}
        title="Kontak &"
        highlight="Kerja Sama HMSI"
        description="Ingin menjalin kolaborasi media partner, sponsorship, nota kesepahaman (MoU), studi banding lintas kampus, atau memiliki pertanyaan umum? Hubungi kami melalui kanal resmi di bawah ini."
      />

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <ContactClient />
      </section>
    </div>
  );
}
