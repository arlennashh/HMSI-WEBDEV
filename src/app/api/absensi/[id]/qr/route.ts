import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { canManageAttendance, getCurrentUser } from "@/lib/auth";
import { readDb } from "@/lib/db";
import { buildAttendanceQrPayload } from "@/lib/totp";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!canManageAttendance(user.role)) {
    return NextResponse.json(
      { error: "Hanya Superadmin atau Admin yang dapat menampilkan Barcode Presensi." },
      { status: 403 }
    );
  }

  const { id } = await params;
  const db = await readDb();
  const session = db.sessions.find((s) => s.id === id);
  if (!session) {
    return NextResponse.json({ error: "Sesi absensi tidak ditemukan." }, { status: 404 });
  }

  const qr = buildAttendanceQrPayload(session.id, session.secretKey);
  const qrDataUrl = await QRCode.toDataURL(qr.payload, {
    width: 340,
    margin: 2,
    color: { dark: "#2e1065", light: "#ffffff" },
  });

  return NextResponse.json({
    ok: true,
    sessionId: session.id,
    title: session.title,
    isOpen: session.isOpen,
    code: qr.code,
    payload: qr.payload,
    secondsRemaining: qr.secondsRemaining,
    qrDataUrl,
  });
}
