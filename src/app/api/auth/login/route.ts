import { NextResponse } from "next/server";
import { readDb, sanitizePengurus, verifyPassword } from "@/lib/db";
import { createSessionToken, setSessionCookie } from "@/lib/auth";

// In-memory rate limiter untuk melindungi endpoint login dari brute-force
const MAX_ATTEMPTS = 10;
const WINDOW_MS = 10 * 60 * 1000; // 10 menit
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

function getRateKey(request: Request, identifier: string): string {
  const forwarded = request.headers.get("x-forwarded-for") || "";
  const ip = forwarded.split(",")[0]?.trim() || "local";
  return `${ip}:${identifier}`;
}

function checkRateLimit(key: string): { allowed: boolean; retryMinutes: number } {
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (!entry || now > entry.resetAt) {
    return { allowed: true, retryMinutes: 0 };
  }
  if (entry.count >= MAX_ATTEMPTS) {
    const retryMinutes = Math.max(1, Math.ceil((entry.resetAt - now) / 60000));
    return { allowed: false, retryMinutes };
  }
  return { allowed: true, retryMinutes: 0 };
}

function recordFailure(key: string) {
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (!entry || now > entry.resetAt) {
    loginAttempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Format permintaan tidak valid." },
        { status: 400 }
      );
    }

    const rawIdentifier = typeof body.identifier === "string" ? body.identifier : "";
    const rawPassword = typeof body.password === "string" ? body.password : "";
    const identifier = rawIdentifier.replace(/[\u0000-\u001F\u007F]/g, "").trim().toLowerCase();
    const password = rawPassword;

    if (!identifier || !password) {
      return NextResponse.json(
        { error: "NPM/NPP dan kata sandi wajib diisi." },
        { status: 400 }
      );
    }

    if (identifier.length > 120 || password.length > 128) {
      return NextResponse.json(
        { error: "Panjang NPM/NPP atau kata sandi melebihi batas wajar." },
        { status: 400 }
      );
    }

    const rateKey = getRateKey(request, identifier);
    const rate = checkRateLimit(rateKey);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: `Terlalu banyak percobaan login gagal. Coba lagi dalam ${rate.retryMinutes} menit.`,
        },
        { status: 429 }
      );
    }

    const db = await readDb();
    const found = db.pengurus.find(
      (p) =>
        (p.npm !== "-" && p.npm.toLowerCase() === identifier) ||
        (p.npp !== "-" && p.npp.toLowerCase() === identifier) ||
        (p.email.trim() !== "" && p.email.toLowerCase() === identifier)
    );

    if (!found || !verifyPassword(password, found.passwordHash)) {
      recordFailure(rateKey);
      return NextResponse.json(
        { error: "NPM/NPP atau kata sandi tidak sesuai." },
        { status: 401 }
      );
    }

    if (found.statusAktif !== "Aktif") {
      return NextResponse.json(
        { error: "Akun ini sedang nonaktif. Hubungi Superadmin HMSI." },
        { status: 403 }
      );
    }

    loginAttempts.delete(rateKey);
    const token = createSessionToken(found.id, found.role);
    await setSessionCookie(token);

    return NextResponse.json({
      ok: true,
      user: sanitizePengurus(found),
    });
  } catch {
    return NextResponse.json(
      { error: "Terjadi kesalahan saat memproses login." },
      { status: 500 }
    );
  }
}
