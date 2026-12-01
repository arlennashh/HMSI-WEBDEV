import crypto from "crypto";
import { NextResponse } from "next/server";
import { canManageAttendance, getCurrentUser } from "@/lib/auth";
import { canUserViewSession } from "@/lib/permissions";
import {
  readDb,
  writeDb,
  type AttendanceScope,
  type AttendanceSession,
} from "@/lib/db";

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
      createdBy: user.id,
      createdByName: user.nama,
      createdAt: new Date().toISOString(),
    };

    const db = await readDb();
    db.sessions.unshift(session);
    await writeDb(db);

    return NextResponse.json({ ok: true, session }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Gagal membuat sesi absensi kegiatan." },
      { status: 500 }
    );
  }
}
