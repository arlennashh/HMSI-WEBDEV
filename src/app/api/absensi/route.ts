import crypto from "crypto";
import { NextResponse } from "next/server";
import { canManageAttendance, getCurrentUser } from "@/lib/auth";
import { canUserViewSession, isUserEligibleForSession } from "@/lib/permissions";
import {
  readDb,
  writeDb,
  type AttendanceScope,
  type AttendanceSession,
  type SiteNotification,
} from "@/lib/db";
import type {
  NotificationCategory,
  NotificationTargetType,
} from "@/data/notifications";
import { sendPushToSubscribers } from "@/lib/push";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Silakan login terlebih dahulu." }, { status: 401 });
  }

  const db = await readDb();
  const visibleSessions = db.sessions.filter((s) => canUserViewSession(s, user));
  const visibleIds = new Set(visibleSessions.map((s) => s.id));

  if (user.role === "calon_pengurus") {
    return NextResponse.json({
      sessions: visibleSessions,
      entries: db.entries.filter(
        (e) => e.userId === user.id && visibleIds.has(e.sessionId)
      ),
    });
  }

  return NextResponse.json({
    sessions: visibleSessions,
    entries: db.entries.filter((e) => visibleIds.has(e.sessionId)),
  });
}

function isSessionUpcoming(date: string, endTime: string): boolean {
  const end = endTime || "23:59";
  const endMs = new Date(`${date}T${end}:00+07:00`).getTime();
  if (Number.isNaN(endMs)) return true;
  return endMs >= Date.now();
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!canManageAttendance(user.role)) {
    return NextResponse.json(
      { error: "Hanya Superadmin atau Admin pelaksana yang dapat membuat sesi absensi." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const title = String(body?.title || "").trim();
    const type = (body?.type || "Agenda") as AttendanceSession["type"];
    const bidang = (body?.bidang || "SEMUA") as AttendanceScope;
    const date = String(body?.date || new Date().toISOString().slice(0, 10));
    const startTime = String(body?.startTime || "09:00").trim();
    const lateAfter = String(body?.lateAfter || "09:15").trim();
    const endTime = String(body?.endTime || "12:00").trim();
    const location = String(body?.location || "Student Center Lt. 3 USB YPKP Bandung").trim();
    const sendNotification = body?.sendNotification !== false;
    const requireSignature = Boolean(body?.requireSignature);
    const customToken = String(body?.tokenCode || "")
      .trim()
      .toUpperCase()
      .replace(/\s+/g, "-");

    if (!title) {
      return NextResponse.json(
        { error: "Nama kegiatan/agenda/proker wajib diisi." },
        { status: 400 }
      );
    }

    const tokenCode =
      customToken ||
      `HMSI-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

    const session: AttendanceSession = {
      id: `ses-${Date.now()}`,
      title,
      type,
      bidang,
      date,
      startTime,
      lateAfter,
      endTime,
      timeRange: `${startTime} – ${endTime} WIB`,
      location,
      tokenCode,
      secretKey: crypto.randomBytes(16).toString("hex"),
      isOpen: true,
      requireSignature,
      createdBy: user.id,
      createdByName: user.nama,
      createdAt: new Date().toISOString(),
    };

    const db = await readDb();
    db.sessions.unshift(session);
    await writeDb(db);

    // Kirim notifikasi otomatis (In-App + Web Push) untuk sesi yang akan datang sesuai audience!
    let notificationResult: {
      triggered: boolean;
      targetLabel: string;
      pushSent: number;
      pushTotal: number;
    } = {
      triggered: false,
      targetLabel: "",
      pushSent: 0,
      pushTotal: 0,
    };

    if (sendNotification && isSessionUpcoming(date, endTime)) {
      let targetType: NotificationTargetType = "all";
      let targetBidang: string[] | undefined;
      let targetRoles: string[] | undefined;
      let targetLabel = "Semua (Pengurus & Calon)";

      if (bidang === "PENGURUS") {
        targetType = "pengurus";
        targetLabel = "Khusus Pengurus";
      } else if (bidang === "CALON") {
        targetType = "role";
        targetRoles = ["calon_pengurus"];
        targetLabel = "Khusus Calon Pengurus";
      } else if (bidang !== "SEMUA") {
        targetType = "bidang";
        targetBidang = [bidang];
        targetLabel = `Bidang: ${bidang}`;
      }

      const eligibleIds = new Set(
        db.pengurus
          .filter((p) => p.statusAktif === "Aktif" && isUserEligibleForSession(session, p))
          .map((p) => p.id)
      );

      const notifId = `notif-ses-${Date.now()}-${crypto.randomBytes(2).toString("hex")}`;
      const notifCategory: NotificationCategory =
        type === "Rapat" ? "Rapat" : type === "Proker" ? "Proker" : "Pengumuman";
      const notifTitle = `Absensi ${type}: ${title}`.slice(0, 120);
      const notifBody = `Jadwal ${date} (${session.timeRange}) di ${location}. Batas terlambat ${lateAfter} WIB.`.slice(
        0,
        400
      );

      const pushResult = await sendPushToSubscribers(
        {
          id: notifId,
          title: notifTitle,
          body: notifBody,
          url: "/portal",
          category: notifCategory,
          badgeCount: 1,
        },
        bidang === "SEMUA" ? null : eligibleIds
      );

      const latestDb = await readDb();
      const autoNotif: SiteNotification = {
        id: notifId,
        title: notifTitle,
        body: notifBody,
        category: notifCategory,
        url: "/portal",
        createdBy: user.nama,
        createdAt: new Date().toISOString(),
        pushedCount: pushResult.sent,
        targetType,
        targetBidang,
        targetRoles,
        targetLabel,
        dismissedBy: [],
      };
      latestDb.notifications = [autoNotif, ...(latestDb.notifications ?? [])].slice(0, 80);
      await writeDb(latestDb);

      notificationResult = {
        triggered: true,
        targetLabel,
        pushSent: pushResult.sent,
        pushTotal: pushResult.total,
      };
    }

    return NextResponse.json(
      { ok: true, session, notificationResult },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Gagal membuat sesi absensi kegiatan." },
      { status: 500 }
    );
  }
}
