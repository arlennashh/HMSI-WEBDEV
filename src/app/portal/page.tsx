import React from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import {
  DEFAULT_HERO_MEDIA,
  DEFAULT_SITE_VISIBILITY,
  readDb,
  sanitizePengurus,
} from "@/lib/db";
import { canUserViewSession } from "@/lib/permissions";
import { PortalClient } from "@/components/PortalClient";

export const metadata: Metadata = {
  title: "Portal Absensi, CMS & Profil Pengurus",
  description:
    "Sistem absensi kegiatan/agenda/proker, profil pribadi pengurus, database pengurus, dan CMS konten HMSI USB YPKP Bandung.",
  robots: {
    index: false,
    follow: false,
  },
};

export const dynamic = "force-dynamic";

export default async function PortalPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const db = await readDb();
  const isCalon = user.role === "calon_pengurus";

  const scopedSessions = (db.sessions ?? []).filter((s) =>
    canUserViewSession(s, user)
  );
  const visibleSessionIds = new Set(scopedSessions.map((s) => s.id));

  const scopedEntries = isCalon
    ? (db.entries ?? []).filter(
        (e) => e.userId === user.id && visibleSessionIds.has(e.sessionId)
      )
    : (db.entries ?? []).filter((e) => visibleSessionIds.has(e.sessionId));

  const subs = db.pushSubscriptions ?? [];
  const subscriberStats = {
    total: subs.length,
    android: subs.filter((s) => s.platform === "android").length,
    ios: subs.filter((s) => s.platform === "ios").length,
    desktop: subs.filter((s) => s.platform === "desktop").length,
  };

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
      initialHeroMedia={db.heroMedia ?? DEFAULT_HERO_MEDIA}
      initialNotifications={isCalon ? [] : db.notifications ?? []}
      initialSubscriberStats={subscriberStats}
    />
  );
}
