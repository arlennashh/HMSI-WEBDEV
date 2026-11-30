import crypto from "crypto";
import { cookies, headers } from "next/headers";
import { readDb, sanitizePengurus, type SafePengurus, type UserRole } from "@/lib/db";

const SESSION_COOKIE = "hmsi_session_v1";
const SESSION_SECRET =
  process.env.HMSI_SESSION_SECRET || "hmsi-usb-ypkp-bandung-2026-2027-secret-key";

// Riwayat sesi login aktif selama 1 minggu (7 hari) sejak aktivitas terakhir
export const SESSION_INACTIVITY_DAYS = 7;
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * SESSION_INACTIVITY_DAYS;
const SESSION_TTL_MS = SESSION_TTL_SECONDS * 1000;

interface TokenPayload {
  userId: string;
  role: UserRole;
  lastActiveAt: number;
  exp: number;
}

async function isHttpsRequest(): Promise<boolean> {
  try {
    const hdrs = await headers();
    const proto = hdrs.get("x-forwarded-proto") || "";
    if (proto.toLowerCase().includes("https")) return true;
    const origin = hdrs.get("origin") || hdrs.get("referer") || "";
    if (origin.startsWith("https://")) return true;
    return false;
  } catch {
    return false;
  }
}

function sign(data: string): string {
  return crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(data)
    .digest("base64url");
}

export function createSessionToken(userId: string, role: UserRole): string {
  const now = Date.now();
  const payload: TokenPayload = {
    userId,
    role,
    lastActiveAt: now,
    exp: now + SESSION_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf-8").toString("base64url");
  const signature = sign(encoded);
  return `${encoded}.${signature}`;
}

export function verifySessionToken(token: string): TokenPayload | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, signature] = parts;
  const expected = sign(encoded);

  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf-8")
    ) as TokenPayload;
    const now = Date.now();
    if (!payload.userId || !payload.exp || now > payload.exp) {
      return null;
    }
    if (payload.lastActiveAt && now - payload.lastActiveAt > SESSION_TTL_MS) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export async function setSessionCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  const secure = await isHttpsRequest();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  const secure = await isHttpsRequest();
  cookieStore.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: 0,
  });
  cookieStore.delete(SESSION_COOKIE);
}

export async function getCurrentUser(): Promise<SafePengurus | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const payload = verifySessionToken(token);
  if (!payload) return null;

  const db = await readDb();
  const user = db.pengurus.find((p) => p.id === payload.userId);
  if (!user || user.statusAktif !== "Aktif") return null;

  return sanitizePengurus(user);
}

/**
 * Sliding 7-day inactivity check:
 * - Jika pengguna membuka website sebelum 7 hari, perpanjang masa berlaku cookie 7 hari lagi.
 * - Jika sudah lewat 7 hari tidak dibuka, hapus cookie sehingga wajib login ulang.
 */
export async function touchSession(): Promise<SafePengurus | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const payload = verifySessionToken(token);
  if (!payload) {
    await clearSessionCookie();
    return null;
  }

  const db = await readDb();
  const user = db.pengurus.find((p) => p.id === payload.userId);
  if (!user || user.statusAktif !== "Aktif") {
    await clearSessionCookie();
    return null;
  }

  const refreshed = createSessionToken(user.id, user.role);
  await setSessionCookie(refreshed);
  return sanitizePengurus(user);
}

export function canManageAttendance(role: UserRole): boolean {
  return role === "superadmin" || role === "admin";
}

export function canManagePengurus(role: UserRole): boolean {
  return role === "superadmin";
}

export function isPengurusMember(role: UserRole): boolean {
  return role === "superadmin" || role === "admin" || role === "user";
}
