import React from "react";
import type { Metadata } from "next";
import { siteConfig } from "@/data/site";
import { readDb } from "@/lib/db";
import { BidangExplorer } from "@/components/BidangExplorer";
import { PageHero } from "@/components/PageHero";
import { HiddenPageNotice } from "@/components/HiddenPageNotice";

export const metadata: Metadata = {
  title: "Bidang Kerja & Sub Bidang",
  description: `Struktur bidang kerja ${siteConfig.fullName} ${siteConfig.shortCampus}.`,
  alternates: { canonical: "/bidang" },
  openGraph: {
    title: `Bidang Kerja & Sub Bidang | ${siteConfig.name} ${siteConfig.shortCampus}`,
    description: `Struktur bidang kerja ${siteConfig.fullName} ${siteConfig.shortCampus}.`,
    url: "/bidang",
  },
};

export const dynamic = "force-dynamic";

export default async function BidangPage({
  searchParams,
}: {
  searchParams: Promise<{ fokus?: string }>;
}) {
  const params = await searchParams;
  const db = await readDb();
  if (db.siteVisibility?.hideBidang) {
    return (
      <HiddenPageNotice
        sectionName="Bidang Kerja & Struktur"
        message={db.siteVisibility.hiddenMessage}
      />
    );
  }
  const avatarMap: Record<string, string> = {};
  for (const p of db.pengurus) {
    if (p.avatarUrl) {
      if (p.npp && p.npp !== "-") avatarMap[p.npp] = p.avatarUrl;
      avatarMap[p.nama.trim().toLowerCase()] = p.avatarUrl;
    }
  }

  return (
    <div>
      <PageHero
        eyebrow={`GBHPK ${siteConfig.period} · 5 Bidang Kerja`}
        title="Bidang Kerja &"
        highlight="Sub Bidang HMSI"
        description={`Sesuai Garis Besar Haluan Program Kerja (GBHPK) HMSI ${siteConfig.shortCampus}, kepengurusan diimplementasikan ke dalam lima bidang: PSDM, BKS, HUMAS, BEKRAF, dan MEDINKOM. Pilih bidang pada sidebar untuk meninjau tugas, sub bidang, dan parameter keberhasilannya.`}
      />

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <BidangExplorer initialId={params.fokus} avatarMap={avatarMap} />
      </section>
    </div>
  );
}
