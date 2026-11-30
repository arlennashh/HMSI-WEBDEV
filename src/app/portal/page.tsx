import React from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { DEFAULT_SITE_VISIBILITY, readDb, sanitizePengurus } from "@/lib/db";
import { PortalClient } from "@/components/PortalClient";

export const metadata: Metadata = {
  title: "Portal Absensi, CMS & Profil Pengurus",
  description:
    "Sistem absensi kegiatan/agenda/proker, profil pribadi pengurus, database pengurus, dan CMS konten HMSI USB YPKP Bandung.",
};

export const dynamic = "force-dynamic";

export default async function PortalPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const db = await readDb();
  const isCalon = user.role === "calon_pengurus";

  const scopedSessions = isCalon
    ? (db.sessions ?? []).filter(
        (s) => s.bidang === "SEMUA" || s.bidang === user.bidang
      )
    : db.sessions ?? [];

  const scopedEntries = isCalon
    ? (db.entries ?? []).filter((e) => e.userId === user.id)
    : db.entries ?? [];

  return (
    <PortalClient
      currentUser={user}
      initialPengurus={isCalon ? [user] : (db.pengurus ?? []).map(sanitizePengurus)}
      initialSessions={scopedSessions}
      initialEntries={scopedEntries}
      initialNews={isCalon ? [] : db.news ?? []}
      initialPrograms={isCalon ? [] : db.programs ?? []}
      initialGallery={isCalon ? [] : db.gallery ?? []}
      initialAspirations={isCalon ? [] : db.aspirations ?? []}
      initialRegistrations={isCalon ? [] : db.programRegistrations ?? []}
      initialFinanceLogs={isCalon ? [] : db.financeLogs ?? []}
      initialKasPayments={isCalon ? [] : db.kasPayments ?? []}
      initialDocuments={isCalon ? [] : db.documents ?? []}
      initialAgendas={isCalon ? [] : db.agendas ?? []}
      initialMerch={isCalon ? [] : db.merchItems ?? []}
      initialCertificates={isCalon ? [] : db.certificates ?? []}
      initialVisibility={db.siteVisibility ?? DEFAULT_SITE_VISIBILITY}
    />
  );
}
