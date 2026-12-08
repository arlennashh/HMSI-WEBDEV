import crypto from "crypto";
import { NextResponse } from "next/server";
import { canManageAttendance, getCurrentUser } from "@/lib/auth";
import { isUserEligibleForSession } from "@/lib/permissions";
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

const SIG_GRANT_TTL_MS = 3 * 60 * 1000; // 3 minutes to draw signature comfortably
const SIG_PNG_PREFIX = "data:image/png;base64,";
const MAX_SIG_DATA_URL_LEN = 65_000;

function createSignatureGrant(
  userId: string,
  sessionId: string,
  secretKey: string,
  method: CheckInMethod
): string {
  const exp = Date.now() + SIG_GRANT_TTL_MS;
  const data = `${userId}|${sessionId}|${method}|${exp}`;
  const hmac = crypto
    .createHmac("sha256", `hmsi-sig-grant:${secretKey}`)
    .update(data)
    .digest("hex")
    .slice(0, 32);
  return `${exp}.${Buffer.from(method, "utf-8").toString("base64url")}.${hmac}`;
}

function verifySignatureGrant(
  grant: string,
  userId: string,
  sessionId: string,
  secretKey: string
): CheckInMethod | null {
  const parts = grant.split(".");
  if (parts.length !== 3) return null;
  const exp = Number(parts[0]);
  if (!Number.isFinite(exp) || Date.now() > exp) return null;
  let method: CheckInMethod;
  try {
    method = Buffer.from(parts[1], "base64url").toString("utf-8") as CheckInMethod;
  } catch {
    return null;
  }
  const data = `${userId}|${sessionId}|${method}|${exp}`;
  const expected = crypto
    .createHmac("sha256", `hmsi-sig-grant:${secretKey}`)
    .update(data)
    .digest("hex")
    .slice(0, 32);
  if (expected.length !== parts[2].length) return null;
  const ok = crypto.timingSafeEqual(
    Buffer.from(expected, "utf-8"),
    Buffer.from(parts[2], "utf-8")
  );
  return ok ? method : null;
}

function sanitizeSignatureDataUrl(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (!trimmed.startsWith(SIG_PNG_PREFIX)) return undefined;
  if (trimmed.length > MAX_SIG_DATA_URL_LEN || trimmed.length < 120) return undefined;
  const b64 = trimmed.slice(SIG_PNG_PREFIX.length);
  if (!/^[A-Za-z0-9+/=]+$/.test(b64)) return undefined;
  return trimmed;
}

function computeLateMinutes(dateStr: string, lateAfter: string, now: Date): number {
  if (!dateStr || !lateAfter) return 0;
  const [hh, mm] = lateAfter.split(":").map((n) => parseInt(n, 10));
  if (Number.isNaN(hh) || Number.isNaN(mm)) return 0;

  const [y, m, d] = dateStr.split("-").map((n) => parseInt(n, 10));
  if (!y || !m || !d) return 0;

  // Compare in WIB (UTC+7) deterministically across local & Vercel UTC servers
  const isoWib = `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(
    d
  ).padStart(2, "0")}T${String(hh).padStart(2, "0")}:${String(mm).padStart(
    2,
    "0"
  )}:00+07:00`;
  const deadlineMs = Date.parse(isoWib);
  if (Number.isNaN(deadlineMs)) return 0;
  const diffMs = now.getTime() - deadlineMs;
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
        (p) => p.statusAktif === "Aktif" && isUserEligibleForSession(session, p)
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
    const rawSignatureGrant = String(body?.signatureGrant || "").trim();
    const signatureDataUrl = sanitizeSignatureDataUrl(body?.signatureDataUrl);

    if (body?.signatureDataUrl && !signatureDataUrl) {
      return NextResponse.json(
        { error: "Format gambar tanda tangan digital tidak valid." },
        { status: 400 }
      );
    }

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
      // Fast-path: user already passed QR/code check and is now submitting their live signature
      const grantedMethod =
        session && rawSignatureGrant
          ? verifySignatureGrant(rawSignatureGrant, user.id, session.id, session.secretKey)
          : null;

      if (grantedMethod) {
        if (!session?.isOpen) {
          return NextResponse.json(
            { error: "Sesi presensi kegiatan ini sudah ditutup." },
            { status: 400 }
          );
        }
        method = grantedMethod;
      } else {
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
          const validTotp = verifyRotatingCode(
            session.secretKey,
            submittedCode,
            Date.now(),
            signatureDataUrl ? 3 : 1
          );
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

    if (!isAdminAction && !isUserEligibleForSession(session, subject)) {
      return NextResponse.json(
        {
          error:
            "Sesi absensi ini khusus untuk peserta bidang/kelompok terkait.",
        },
        { status: 403 }
      );
    }

    // Enforce live digital signature when session.requireSignature is active on self check-in
    if (session.requireSignature && !isAdminAction && !signatureDataUrl) {
      const signatureGrant = createSignatureGrant(
        user.id,
        session.id,
        session.secretKey,
        method
      );
      return NextResponse.json(
        {
          error: "Sesi presensi ini mewajibkan Tanda Tangan Digital langsung di layar.",
          requireSignature: true,
          sessionId: session.id,
          sessionTitle: session.title,
          signatureGrant,
        },
        { status: 428 }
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
      verifiedBy: isAdminAction
        ? user.nama
        : signatureDataUrl
        ? "Barcode 30s + TTD Digital"
        : "Barcode 30s Verified",
      signatureDataUrl:
        signatureDataUrl ??
        (existingIdx >= 0 ? db.entries[existingIdx].signatureDataUrl : undefined),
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
