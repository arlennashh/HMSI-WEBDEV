import { NextResponse } from "next/server";
import { canManageAttendance, getCurrentUser } from "@/lib/auth";
import {
  readDb,
  writeDb,
  type AttendanceEntry,
  type AttendanceStatus,
  type CheckInMethod,
} from "@/lib/db";
import { parseAttendanceQrPayload, verifyRotatingCode } from "@/lib/totp";

const VALID_STATUS: AttendanceStatus[] = [
  "Hadir",
  "Terlambat",
  "Izin",
  "Sakit",
  "Dispensasi",
  "Alpa",
];

function computeLateMinutes(dateStr: string, lateAfter: string, now: Date): number {
  if (!dateStr || !lateAfter) return 0;
  const [hh, mm] = lateAfter.split(":").map((n) => parseInt(n, 10));
  if (Number.isNaN(hh) || Number.isNaN(mm)) return 0;

  const [y, m, d] = dateStr.split("-").map((n) => parseInt(n, 10));
  if (!y || !m || !d) return 0;

  // Compare in local server time (WIB on local campus deployment)
  const deadline = new Date(y, m - 1, d, hh, mm, 0, 0);
  const diffMs = now.getTime() - deadline.getTime();
  if (diffMs <= 0) return 0;
  return Math.floor(diffMs / 60000);
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Silakan login untuk mengisi absensi." },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    const db = await readDb();

    // Bulk mark all absent pengurus as "Alpa" (Admin / Superadmin only)
    if (body?.action === "mark_alpa_bulk") {
      if (!canManageAttendance(user.role)) {
        return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
      }
      const sessionId = String(body?.sessionId || "");
      const session = db.sessions.find((s) => s.id === sessionId);
      if (!session) {
        return NextResponse.json({ error: "Sesi tidak ditemukan." }, { status: 404 });
      }

      const targetPengurus = db.pengurus.filter(
        (p) =>
          p.statusAktif === "Aktif" &&
          (!session.excludeCalon || p.role !== "calon_pengurus") &&
          (session.bidang === "SEMUA" || p.bidang === session.bidang)
      );

      const alreadyRecordedIds = new Set(
        db.entries.filter((e) => e.sessionId === session.id).map((e) => e.userId)
      );

      const added: AttendanceEntry[] = [];
      const nowIso = new Date().toISOString();

      for (const p of targetPengurus) {
        if (alreadyRecordedIds.has(p.id)) continue;
        const entry: AttendanceEntry = {
          id: `att-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
          sessionId: session.id,
          userId: p.id,
          npm: p.npm,
          npp: p.npp,
          nama: p.nama,
          bidang: p.bidang,
          jabatan: p.jabatan,
          status: "Alpa",
          lateMinutes: 0,
          note: "Tidak hadir tanpa keterangan (ditandai otomatis)",
          method: "Manual Admin",
          checkedInAt: nowIso,
          verifiedBy: user.nama,
        };
        db.entries.unshift(entry);
        added.push(entry);
      }

      await writeDb(db);
      return NextResponse.json({
        ok: true,
        addedCount: added.length,
        entries: added,
      });
    }

    const rawQr = String(body?.qrPayload || "").trim();
    const rawCode = String(body?.tokenCode || "").trim();
    const explicitSessionId = String(body?.sessionId || "").trim();
    const requestedStatus = (body?.status || "Hadir") as AttendanceStatus;
    const note = String(body?.note || "").trim();
    const targetUserId = body?.targetUserId ? String(body.targetUserId) : user.id;

    if (!VALID_STATUS.includes(requestedStatus)) {
      return NextResponse.json({ error: "Status kehadiran tidak valid." }, { status: 400 });
    }

    const isAdminAction = targetUserId !== user.id;
    if (isAdminAction && !canManageAttendance(user.role)) {
      return NextResponse.json(
        { error: "Hanya Admin/Superadmin yang dapat mencatat absensi pengurus lain." },
        { status: 403 }
      );
    }

    let session = explicitSessionId
      ? db.sessions.find((s) => s.id === explicitSessionId)
      : undefined;
    let method: CheckInMethod = isAdminAction ? "Manual Admin" : "Kode 6 Digit";

    if (!isAdminAction) {
      const parsedQr = rawQr ? parseAttendanceQrPayload(rawQr) : null;
      const submittedCode = parsedQr?.code || rawCode.replace(/\s+/g, "");

      if (parsedQr?.sessionId) {
        session = db.sessions.find((s) => s.id === parsedQr.sessionId);
        method = "Barcode/QR";
      }

      // If no sessionId yet, match 6-digit rotating code across open sessions
      if (!session && /^\d{6}$/.test(submittedCode)) {
        session = db.sessions.find(
          (s) => s.isOpen && verifyRotatingCode(s.secretKey, submittedCode, Date.now(), 1)
        );
      }

      // Fallback: match static tokenCode if status is Izin/Sakit/Dispensasi
      if (!session && rawCode) {
        session = db.sessions.find(
          (s) => s.tokenCode.toUpperCase() === rawCode.toUpperCase()
        );
      }

      if (!session) {
        return NextResponse.json(
          {
            error:
              "Barcode / kode 6 digit tidak ditemukan atau sudah kedaluwarsa (berubah tiap 30 detik).",
          },
          { status: 404 }
        );
      }

      if (!session.isOpen) {
        return NextResponse.json(
          { error: "Sesi presensi kegiatan ini sudah ditutup." },
          { status: 400 }
        );
      }

      // For Hadir / Terlambat self check-in, enforce valid 30-second rotating barcode/code!
      if (requestedStatus === "Hadir" || requestedStatus === "Terlambat") {
        const validTotp = verifyRotatingCode(session.secretKey, submittedCode, Date.now(), 1);
        if (!validTotp) {
          return NextResponse.json(
            {
              error:
                "Kode/Barcode presensi tidak valid atau sudah berganti (rotasi 30 detik). Silakan scan ulang barcode terbaru di layar panitia.",
            },
            { status: 401 }
          );
        }
      }
    }

    if (!session) {
      return NextResponse.json(
        { error: "Sesi absensi tidak ditemukan." },
        { status: 404 }
      );
    }

    const subject =
      db.pengurus.find((p) => p.id === targetUserId) ??
      db.pengurus.find((p) => p.id === user.id);

    if (!subject) {
      return NextResponse.json({ error: "Data pengurus tidak ditemukan." }, { status: 404 });
    }

    if (session.excludeCalon && subject.role === "calon_pengurus") {
      return NextResponse.json(
        {
          error:
            "Sesi ini khusus pengurus internal (Tanpa MABA) dan tidak dapat diakses oleh Calon Pengurus.",
        },
        { status: 403 }
      );
    }

    const now = new Date();
    let finalStatus: AttendanceStatus = requestedStatus;
    let lateMinutes = 0;

    if (!isAdminAction && requestedStatus === "Hadir") {
      const calcLate = computeLateMinutes(session.date, session.lateAfter, now);
      if (calcLate > 0) {
        finalStatus = "Terlambat";
        lateMinutes = calcLate;
      }
    }

    const defaultNoteMap: Record<AttendanceStatus, string> = {
      Hadir: "Hadir tepat waktu",
      Terlambat:
        lateMinutes > 0
          ? `Terlambat ${lateMinutes} menit dari batas ${session.lateAfter} WIB`
          : "Hadir terlambat",
      Izin: "Izin tidak hadir",
      Sakit: "Sakit / istirahat pemulihan",
      Dispensasi: "Dispensasi akademik / delegasi resmi",
      Alpa: "Tanpa keterangan",
    };

    const existingIdx = db.entries.findIndex(
      (e) => e.sessionId === session.id && e.userId === subject.id
    );

    const entry: AttendanceEntry = {
      id: existingIdx >= 0 ? db.entries[existingIdx].id : `att-${Date.now()}`,
      sessionId: session.id,
      userId: subject.id,
      npm: subject.npm,
      npp: subject.npp,
      nama: subject.nama,
      bidang: subject.bidang,
      jabatan: subject.jabatan,
      status: finalStatus,
      lateMinutes,
      note: note || defaultNoteMap[finalStatus],
      method,
      checkedInAt: now.toISOString(),
      verifiedBy: isAdminAction ? user.nama : "Barcode 30s Verified",
    };

    if (existingIdx >= 0) {
      db.entries[existingIdx] = entry;
    } else {
      db.entries.unshift(entry);
    }

    await writeDb(db);
    return NextResponse.json({ ok: true, entry, session }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Gagal mencatat absensi." },
      { status: 500 }
    );
  }
}
