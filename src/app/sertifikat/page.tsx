import React from "react";
import type { Metadata } from "next";
import { siteConfig } from "@/data/site";
import { readDb } from "@/lib/db";
import { PageHero } from "@/components/PageHero";
import { CertificateVerifyClient } from "@/components/CertificateVerifyClient";
import { HiddenPageNotice } from "@/components/HiddenPageNotice";

export const metadata: Metadata = {
  title: "Verifikasi Keaslian Sertifikat",
  description: `Cek keaslian sertifikat resmi kegiatan, seminar, workshop, dan kepengurusan ${siteConfig.fullName} ${siteConfig.shortCampus}.`,
  alternates: { canonical: "/sertifikat" },
  openGraph: {
    title: `Verifikasi Keaslian Sertifikat | ${siteConfig.name} ${siteConfig.shortCampus}`,
    description: `Cek keaslian sertifikat resmi kegiatan, seminar, workshop, dan kepengurusan ${siteConfig.fullName} ${siteConfig.shortCampus}.`,
    url: "/sertifikat",
  },
};

export const dynamic = "force-dynamic";

export default async function SertifikatPage() {
  const db = await readDb();
  if (db.siteVisibility?.hideSertifikat) {
    return (
      <HiddenPageNotice
        sectionName="Verifikasi Sertifikat"
        message={db.siteVisibility.hiddenMessage}
      />
    );
  }

  return (
    <div>
      <PageHero
        eyebrow="Sistem Validasi Digital · HMSI USB YPKP"
        title="Verifikasi Keaslian"
        highlight="Sertifikat HMSI"
        description="Pastikan keaslian sertifikat seminar, workshop, kaderisasi PROTEKSI, maupun kepengurusan HMSI Universitas Sangga Buana YPKP Bandung secara online."
      />

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <CertificateVerifyClient totalIssued={(db.certificates ?? []).length} />
      </section>
    </div>
  );
}
