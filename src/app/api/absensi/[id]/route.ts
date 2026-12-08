import { NextResponse } from "next/server";
import { canManageAttendance, getCurrentUser } from "@/lib/auth";
import { isUserEligibleForSession } from "@/lib/permissions";
import { readDb, writeDb, type AttendanceEntry } from "@/lib/db";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!canManageAttendance(user.role)) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  const { id } = await params;
  const db = await readDb();
  const idx = db.sessions.findIndex((s) => s.id === id);
  if (idx === -1) {
    return NextResponse.json({ error: "Sesi absensi tidak ditemukan." }, { status: 404 });
  }

  const body = await request.json();
  const session = db.sessions[idx];
  const wasOpen = session.isOpen;
  const addedEntries: AttendanceEntry[] = [];

  if (typeof body.isOpen === "boolean") {
    session.isOpen = body.isOpen;

    // Jika sesi ditutup, semua peserta yang sesuai scope namun belum absen otomatis dianggap Tidak Hadir (Alpa)
    if (wasOpen && body.isOpen === false) {
      const targetPengurus = db.pengurus.filter(
        (p) => p.statusAktif === "Aktif" && isUserEligibleForSession(session, p)
      );
      const recordedIds = new Set(
        db.entries.filter((e) => e.sessionId === session.id).map((e) => e.userId)
      );
      const nowIso = new Date().toISOString();

      for (const p of targetPengurus) {
        if (recordedIds.has(p.id)) continue;
        const entry: AttendanceEntry = {
          id: `att-auto-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
          sessionId: session.id,
          userId: p.id,
          npm: p.npm,
          npp: p.npp,
          nama: p.nama,
          bidang: p.bidang,
          jabatan: p.jabatan,
          status: "Alpa",
          lateMinutes: 0,
          note: "Tidak mengisi presensi (otomatis dianggap Tidak Hadir)",
          method: "Manual Admin",
          checkedInAt: nowIso,
          verifiedBy: `Otomatis (${user.nama})`,
        };
        db.entries.unshift(entry);
        addedEntries.push(entry);
      }
    }
  }

  if (typeof body.requireSignature === "boolean") {
    session.requireSignature = body.requireSignature;
  }

  if (body.regenerateToken) {
    session.tokenCode = `HMSI-${Math.random()
      .toString(36)
      .substring(2, 6)
      .toUpperCase()}`;
  }

  db.sessions[idx] = session;
  await writeDb(db);
  return NextResponse.json({
    ok: true,
    session,
    autoAlpaCount: addedEntries.length,
    addedEntries,
  });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "superadmin") {
    return NextResponse.json(
      { error: "Hanya Superadmin yang dapat menghapus sesi absensi." },
      { status: 403 }
    );
  }

  const { id } = await params;
  const db = await readDb();
  db.sessions = db.sessions.filter((s) => s.id !== id);
  db.entries = db.entries.filter((e) => e.sessionId !== id);
  await writeDb(db);

  return NextResponse.json({ ok: true });
}
