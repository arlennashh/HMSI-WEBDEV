import crypto from "crypto";

export const ROTATION_SECONDS = 30;

const TOTP_MASTER_SECRET =
  process.env.HMSI_TOTP_SECRET || "hmsi-usb-ypkp-totp-rotating-barcode-2026";

export function getCurrentTimeSlot(nowMs = Date.now()): number {
  return Math.floor(nowMs / (ROTATION_SECONDS * 1000));
}

export function getSecondsRemaining(nowMs = Date.now()): number {
  const elapsedInSlot = Math.floor((nowMs / 1000) % ROTATION_SECONDS);
  return ROTATION_SECONDS - elapsedInSlot;
}

export function generateRotatingCode(secretKey: string, slot: number): string {
  const hmac = crypto
    .createHmac("sha256", `${TOTP_MASTER_SECRET}:${secretKey}`)
    .update(String(slot))
    .digest();

  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);

  return String(binary % 1_000_000).padStart(6, "0");
}

export function verifyRotatingCode(
  secretKey: string,
  submittedCode: string,
  nowMs = Date.now(),
  allowedDriftSlots = 1
): boolean {
  const normalized = submittedCode.replace(/\s+/g, "").trim();
  if (!/^\d{6}$/.test(normalized)) return false;

  const currentSlot = getCurrentTimeSlot(nowMs);
  for (let drift = -allowedDriftSlots; drift <= 0; drift++) {
    const expected = generateRotatingCode(secretKey, currentSlot + drift);
    if (expected === normalized) return true;
  }
  return false;
}

export function buildAttendanceQrPayload(
  sessionId: string,
  secretKey: string,
  nowMs = Date.now()
) {
  const slot = getCurrentTimeSlot(nowMs);
  const code = generateRotatingCode(secretKey, slot);
  return {
    slot,
    code,
    secondsRemaining: getSecondsRemaining(nowMs),
    payload: `HMSI-ATT|${sessionId}|${slot}|${code}`,
  };
}

export function parseAttendanceQrPayload(raw: string): {
  sessionId?: string;
  code: string;
} | null {
  const trimmed = raw.trim();
  if (trimmed.startsWith("HMSI-ATT|")) {
    const parts = trimmed.split("|");
    if (parts.length >= 4) {
      return { sessionId: parts[1], code: parts[3] };
    }
  }
  const digits = trimmed.replace(/\s+/g, "");
  if (/^\d{6}$/.test(digits)) {
    return { code: digits };
  }
  return null;
}

export function buildLoginQrPayload(
  userId: string,
  userSecret: string,
  nowMs = Date.now()
) {
  const slot = getCurrentTimeSlot(nowMs);
  const code = generateRotatingCode(`login:${userId}:${userSecret}`, slot);
  return {
    slot,
    code,
    secondsRemaining: getSecondsRemaining(nowMs),
    payload: `HMSI-LOGIN|${userId}|${slot}|${code}`,
  };
}

export function parseLoginQrPayload(raw: string): {
  userId: string;
  code: string;
} | null {
  const trimmed = raw.trim();
  if (!trimmed.startsWith("HMSI-LOGIN|")) return null;
  const parts = trimmed.split("|");
  if (parts.length < 4) return null;
  return { userId: parts[1], code: parts[3] };
}
