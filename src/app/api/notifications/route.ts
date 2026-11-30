import crypto from "crypto";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { readDb, writeDb, type SiteNotification } from "@/lib/db";
import type { NotificationCategory } from "@/data/notifications";
import { sendPushToAllSubscribers } from "@/lib/push";

export const dynamic = "force-dynamic";

const ALLOWED_CATEGORIES: NotificationCategory[] = [
  "Pengumuman",
  "Proker",
  "Berita",
  "Rapat",
  "Sistem",
];

function sanitizeUrl(raw: string): string {
  const trimmed = (raw || "").trim();
  if (!trimmed) return "/";
  if (trimmed.startsWith("/")) return trimmed;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return "/";
}

export async function GET() {
  const db = await readDb();
  const notifications = [...(db.notifications ?? [])].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  const subs = db.pushSubscriptions ?? [];
  const breakdown = {
    total: subs.length,
    android: subs.filter((s) => s.platform === "android").length,
    ios: subs.filter((s) => s.platform === "ios").length,
    desktop: subs.filter((s) => s.platform === "desktop").length,
  };

  return NextResponse.json(
    { notifications, subscriberStats: breakdown },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "superadmin" && user.role !== "admin")) {
    return NextResponse.json(
      { error: "Hanya Admin atau Superadmin yang dapat mengirim notifikasi broadcast." },
      { status: 403 }
    );
  }

  try {
    const body = (await request.json()) as {
      title?: string;
      body?: string;
      category?: NotificationCategory;
      url?: string;
      sendPush?: boolean;
    };

    const title = typeof body.title === "string" ? body.title.trim().slice(0, 120) : "";
    const message = typeof body.body === "string" ? body.body.trim().slice(0, 400) : "";
    const category: NotificationCategory = ALLOWED_CATEGORIES.includes(
      body.category as NotificationCategory
    )
      ? (body.category as NotificationCategory)
      : "Pengumuman";
    const url = sanitizeUrl(body.url || "/");
    const shouldPush = body.sendPush !== false;

    if (!title || !message) {
      return NextResponse.json(
        { error: "Judul dan isi pesan notifikasi wajib diisi." },
        { status: 400 }
      );
    }

    const db = await readDb();
    const id = `notif-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`;

    let pushResult = { sent: 0, failed: 0, removed: 0, total: (db.pushSubscriptions ?? []).length };
    if (shouldPush && (db.pushSubscriptions ?? []).length > 0) {
      pushResult = await sendPushToAllSubscribers({
        id,
        title,
        body: message,
        url,
        category,
        badgeCount: 1,
      });
    }

    // Re-read in case sendPushToAllSubscribers pruned stale subscriptions
    const latestDb = await readDb();
    const notification: SiteNotification = {
      id,
      title,
      body: message,
      category,
      url,
      createdBy: user.nama,
      createdAt: new Date().toISOString(),
      pushedCount: pushResult.sent,
    };

    latestDb.notifications = [notification, ...(latestDb.notifications ?? [])].slice(
      0,
      60
    );
    await writeDb(latestDb);

    return NextResponse.json(
      {
        ok: true,
        notification,
        pushResult,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Gagal mengirim notifikasi." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "superadmin" && user.role !== "admin")) {
    return NextResponse.json(
      { error: "Hanya Admin atau Superadmin yang dapat menghapus notifikasi." },
      { status: 403 }
    );
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id")?.trim();
  if (!id) {
    return NextResponse.json(
      { error: "ID notifikasi wajib disertakan." },
      { status: 400 }
    );
  }

  const db = await readDb();
  db.notifications = (db.notifications ?? []).filter((n) => n.id !== id);
  await writeDb(db);

  return NextResponse.json({ ok: true, id });
}
