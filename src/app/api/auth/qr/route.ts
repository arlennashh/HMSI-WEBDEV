import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { canManagePengurus, createSessionToken, getCurrentUser, setSessionCookie } from "@/lib/auth";
import { readDb, sanitizePengurus } from "@/lib/db";
import {
  buildLoginQrPayload,
  parseLoginQrPayload,
  verifyRotatingCode,
} from "@/lib/totp";

// GET: Generate 30-second rotating Login QR for current user (or target userId by Superadmin)
export async function GET(request: Request) {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const requestedUserId = searchParams.get("userId");

  const db = await readDb();
  let targetId = currentUser.id;
  if (requestedUserId && requestedUserId !== currentUser.id) {
    if (!canManagePengurus(currentUser.role)) {
      return NextResponse.json(
        { error: "Hanya Superadmin yang dapat membuat Barcode Login pengurus lain." },
        { status: 403 }
      );
    }
    targetId = requestedUserId;
  }

  const record = db.pengurus.find((p) => p.id === targetId);
  if (!record) {
    return NextResponse.json({ error: "Pengurus tidak ditemukan." }, { status: 404 });
  }

  const qr = buildLoginQrPayload(record.id, record.qrSecret);
  const qrDataUrl = await QRCode.toDataURL(qr.payload, {
    width: 320,
    margin: 2,
    color: { dark: "#2e1065", light: "#ffffff" },
  });

  return NextResponse.json({
    ok: true,
    user: {
      id: record.id,
      nama: record.nama,
      npm: record.npm,
      npp: record.npp,
      role: record.role,
    },
    code: qr.code,
    payload: qr.payload,
    secondsRemaining: qr.secondsRemaining,
    qrDataUrl,
  });
}

// POST: Authenticate using scanned 30-second rotating Login QR payload or identifier + 6-digit code
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const rawPayload = String(body?.qrPayload || "").trim();
    const identifier = String(body?.identifier || "").trim().toLowerCase();
    const code = String(body?.code || "").trim();

    const db = await readDb();
    let target = undefined;
    let submittedCode = code;

    if (rawPayload) {
      const parsed = parseLoginQrPayload(rawPayload);
      if (!parsed) {
        return NextResponse.json(
          { error: "Format Barcode Login tidak valid." },
          { status: 400 }
        );
      }
      target = db.pengurus.find((p) => p.id === parsed.userId);
      submittedCode = parsed.code;
    } else if (identifier && code) {
      target = db.pengurus.find(
        (p) =>
          (p.npm !== "-" && p.npm.toLowerCase() === identifier) ||
          p.npp.toLowerCase() === identifier ||
          (p.email.trim() !== "" && p.email.toLowerCase() === identifier)
      );
    }

    if (!target) {
      return NextResponse.json(
        { error: "Akun pengurus untuk Barcode Login tidak ditemukan." },
        { status: 404 }
      );
    }

    if (target.statusAktif !== "Aktif") {
      return NextResponse.json(
        { error: "Akun pengurus ini sedang nonaktif." },
        { status: 403 }
      );
    }

    const valid = verifyRotatingCode(
      `login:${target.id}:${target.qrSecret}`,
      submittedCode,
      Date.now(),
      1
    );

    if (!valid) {
      return NextResponse.json(
        { error: "Barcode / kode login sudah kedaluwarsa (berubah tiap 30 detik) atau tidak valid." },
        { status: 401 }
      );
    }

    const token = createSessionToken(target.id, target.role);
    await setSessionCookie(token);

    return NextResponse.json({
      ok: true,
      user: sanitizePengurus(target),
    });
  } catch {
    return NextResponse.json(
      { error: "Gagal memverifikasi Barcode Login." },
      { status: 500 }
    );
  }
}
