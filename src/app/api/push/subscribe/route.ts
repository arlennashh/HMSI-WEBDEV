import crypto from "crypto";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { readDb, writeDb, type PushSubscriptionRecord } from "@/lib/db";
import type { DevicePlatform } from "@/data/notifications";

export const dynamic = "force-dynamic";

function detectPlatform(rawPlatform: unknown, ua: string): DevicePlatform {
  if (
    rawPlatform === "android" ||
    rawPlatform === "ios" ||
    rawPlatform === "desktop" ||
    rawPlatform === "other"
  ) {
    return rawPlatform;
  }
  const lower = ua.toLowerCase();
  if (/iphone|ipad|ipod/.test(lower)) return "ios";
  if (/android/.test(lower)) return "android";
  if (/windows|macintosh|linux|cros/.test(lower)) return "desktop";
  return "other";
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Silakan login terlebih dahulu untuk mengaktifkan notifikasi." },
      { status: 401 }
    );
  }

  try {
    const body = (await request.json()) as {
      subscription?: {
        endpoint?: string;
        keys?: { p256dh?: string; auth?: string };
      };
      platform?: DevicePlatform;
    };

    const sub = body.subscription;
    const endpoint = typeof sub?.endpoint === "string" ? sub.endpoint.trim() : "";
    const p256dh = typeof sub?.keys?.p256dh === "string" ? sub.keys.p256dh.trim() : "";
    const auth = typeof sub?.keys?.auth === "string" ? sub.keys.auth.trim() : "";

    if (!endpoint || !/^https:\/\//i.test(endpoint) || !p256dh || !auth) {
      return NextResponse.json(
        { error: "Data langganan push notification tidak valid." },
        { status: 400 }
      );
    }

    const userAgent = request.headers.get("user-agent") || "";
    const platform = detectPlatform(body.platform, userAgent);
    const now = new Date().toISOString();

    const db = await readDb();
    const list = db.pushSubscriptions ?? [];
    const existingIdx = list.findIndex((item) => item.endpoint === endpoint);

    const record: PushSubscriptionRecord = {
      id:
        existingIdx >= 0
          ? list[existingIdx].id
          : `sub-${crypto.randomBytes(6).toString("hex")}`,
      endpoint,
      keys: { p256dh, auth },
      platform,
      userAgent: userAgent.slice(0, 220),
      userId: user.id,
      createdAt: existingIdx >= 0 ? list[existingIdx].createdAt : now,
      updatedAt: now,
    };

    if (existingIdx >= 0) {
      list[existingIdx] = record;
    } else {
      list.push(record);
    }

    db.pushSubscriptions = list;
    await writeDb(db);

    return NextResponse.json(
      { ok: true, subscribed: true, totalSubscribers: list.filter((s) => Boolean(s.userId)).length },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Gagal menyimpan langganan push notification." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Silakan login terlebih dahulu." },
      { status: 401 }
    );
  }

  try {
    const body = (await request.json().catch(() => ({}))) as {
      endpoint?: string;
    };
    const endpoint = typeof body.endpoint === "string" ? body.endpoint.trim() : "";
    if (!endpoint) {
      return NextResponse.json(
        { error: "Endpoint langganan tidak ditemukan." },
        { status: 400 }
      );
    }

    const db = await readDb();
    const before = db.pushSubscriptions ?? [];
    db.pushSubscriptions = before.filter((item) => item.endpoint !== endpoint);
    await writeDb(db);

    return NextResponse.json({
      ok: true,
      subscribed: false,
      totalSubscribers: db.pushSubscriptions.filter((s) => Boolean(s.userId)).length,
    });
  } catch {
    return NextResponse.json(
      { error: "Gagal menonaktifkan langganan push notification." },
      { status: 500 }
    );
  }
}
