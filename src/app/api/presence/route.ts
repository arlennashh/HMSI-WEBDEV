import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { readDb } from "@/lib/db";
import { readPresenceMap, recordUserPresence } from "@/lib/presence";
import type { DevicePlatform } from "@/data/notifications";

export const dynamic = "force-dynamic";

const ONLINE_WINDOW_MS = 3 * 60 * 1000; // <= 3 menit = Online
const RECENT_WINDOW_MS = 15 * 60 * 1000; // <= 15 menit = Baru saja aktif

function detectPlatform(raw: unknown, ua: string): DevicePlatform {
  if (raw === "android" || raw === "ios" || raw === "desktop" || raw === "other") {
    return raw;
  }
  const lower = ua.toLowerCase();
  if (/iphone|ipad|ipod/.test(lower)) return "ios";
  if (/android/.test(lower)) return "android";
  if (/windows|macintosh|linux|cros/.test(lower)) return "desktop";
  return "other";
}

/**
 * POST /api/presence: Lightweight heartbeat from logged-in users.
 */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ ok: false }, { status: 200 });
  }

  try {
    const body = (await request.json().catch(() => ({}))) as {
      path?: string;
      platform?: DevicePlatform;
    };
    const path =
      typeof body.path === "string" && body.path.startsWith("/")
        ? body.path.slice(0, 80)
        : "/";
    const platform = detectPlatform(
      body.platform,
      request.headers.get("user-agent") || ""
    );

    await recordUserPresence(user.id, path, platform);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 200 });
  }
}

/**
 * GET /api/presence: Superadmin-only active users list.
 */
export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "superadmin") {
    return NextResponse.json(
      { error: "Hanya Superadmin yang dapat memantau pengguna aktif." },
      { status: 403 }
    );
  }

  const [presenceMap, db] = await Promise.all([
    readPresenceMap(true),
    readDb(),
  ]);

  const now = Date.now();
  const pengurusById = new Map(db.pengurus.map((p) => [p.id, p]));

  const users = Object.values(presenceMap)
    .map((rec) => {
      const p = pengurusById.get(rec.userId);
      if (!p) return null;
      const lastSeenMs = new Date(rec.lastSeenAt).getTime();
      const diffMs = Math.max(0, now - lastSeenMs);
      const status: "online" | "recent" | "today" =
        diffMs <= ONLINE_WINDOW_MS
          ? "online"
          : diffMs <= RECENT_WINDOW_MS
          ? "recent"
          : "today";

      return {
        userId: p.id,
        nama: p.nama,
        npm: p.npm,
        role: p.role,
        bidang: p.bidang,
        jabatan: p.jabatan,
        avatarUrl: p.avatarUrl || "",
        path: rec.path,
        platform: rec.platform,
        lastSeenAt: rec.lastSeenAt,
        status,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null)
    .sort(
      (a, b) =>
        new Date(b.lastSeenAt).getTime() - new Date(a.lastSeenAt).getTime()
    );

  const summary = {
    online: users.filter((u) => u.status === "online").length,
    recent: users.filter((u) => u.status === "recent").length,
    today: users.length,
  };

  return NextResponse.json(
    { users, summary, serverTime: new Date(now).toISOString() },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}
