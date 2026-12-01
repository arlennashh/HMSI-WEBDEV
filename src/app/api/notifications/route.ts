import crypto from "crypto";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { readDb, writeDb, type SiteNotification } from "@/lib/db";
import {
  isNotificationVisibleToUser,
  type NotificationCategory,
  type NotificationTargetType,
} from "@/data/notifications";
import { sendPushToSubscribers } from "@/lib/push";

export const dynamic = "force-dynamic";

const ALLOWED_CATEGORIES: NotificationCategory[] = [
  "Pengumuman",
  "Proker",
  "Berita",
  "Rapat",
  "Sistem",
];

const ALLOWED_TARGET_TYPES: NotificationTargetType[] = [
  "all",
  "pengurus",
  "bidang",
  "role",
  "users",
];

const ROLE_LABELS: Record<string, string> = {
  superadmin: "Superadmin",
  admin: "Admin",
  user: "Pengurus",
  calon_pengurus: "Calon Pengurus",
};

function sanitizeUrl(raw: string): string {
  const trimmed = (raw || "").trim();
  if (!trimmed) return "/portal";
  if (trimmed.startsWith("/")) return trimmed;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return "/portal";
}

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      {
        authenticated: false,
        notifications: [],
        subscriberStats: { total: 0, android: 0, ios: 0, desktop: 0 },
      },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  }

  const { searchParams } = new URL(request.url);
  const scope = searchParams.get("scope");
  const isAdminOrAbove = user.role === "superadmin" || user.role === "admin";

  const db = await readDb();
  const sorted = [...(db.notifications ?? [])].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  const notifications =
    scope === "admin" && isAdminOrAbove
      ? sorted
      : sorted.filter((n) => isNotificationVisibleToUser(n, user));

  const loggedInSubs = (db.pushSubscriptions ?? []).filter((s) =>
    Boolean(s.userId)
  );
  const breakdown = {
    total: loggedInSubs.length,
    android: loggedInSubs.filter((s) => s.platform === "android").length,
    ios: loggedInSubs.filter((s) => s.platform === "ios").length,
    desktop: loggedInSubs.filter((s) => s.platform === "desktop").length,
  };

  return NextResponse.json(
    {
      authenticated: true,
      notifications,
      subscriberStats: isAdminOrAbove ? breakdown : undefined,
    },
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
      targetType?: NotificationTargetType;
      targetBidang?: string[];
      targetRoles?: string[];
      targetUserIds?: string[];
    };

    const title = typeof body.title === "string" ? body.title.trim().slice(0, 120) : "";
    const message = typeof body.body === "string" ? body.body.trim().slice(0, 400) : "";
    const category: NotificationCategory = ALLOWED_CATEGORIES.includes(
      body.category as NotificationCategory
    )
      ? (body.category as NotificationCategory)
      : "Pengumuman";
    const url = sanitizeUrl(body.url || "/portal");
    const shouldPush = body.sendPush !== false;

    const targetType: NotificationTargetType = ALLOWED_TARGET_TYPES.includes(
      body.targetType as NotificationTargetType
    )
      ? (body.targetType as NotificationTargetType)
      : "all";

    const targetBidang = Array.isArray(body.targetBidang)
      ? body.targetBidang.filter((x) => typeof x === "string" && x.trim())
      : [];
    const targetRoles = Array.isArray(body.targetRoles)
      ? body.targetRoles.filter((x) => typeof x === "string" && x.trim())
      : [];
    const targetUserIds = Array.isArray(body.targetUserIds)
      ? body.targetUserIds.filter((x) => typeof x === "string" && x.trim())
      : [];

    if (!title || !message) {
      return NextResponse.json(
        { error: "Judul dan isi pesan notifikasi wajib diisi." },
        { status: 400 }
      );
    }

    if (targetType === "bidang" && targetBidang.length === 0) {
      return NextResponse.json(
        { error: "Pilih minimal satu Bidang tujuan notifikasi." },
        { status: 400 }
      );
    }
    if (targetType === "role" && targetRoles.length === 0) {
      return NextResponse.json(
        { error: "Pilih minimal satu Role tujuan notifikasi." },
        { status: 400 }
      );
    }
    if (targetType === "users" && targetUserIds.length === 0) {
      return NextResponse.json(
        { error: "Pilih minimal satu pengguna tujuan notifikasi." },
        { status: 400 }
      );
    }

    const db = await readDb();
    const id = `notif-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`;

    // Resolve recipient user IDs & human-readable label
    let resolvedUserIds: Set<string> | null = null;
    let targetLabel = "Semua (Pengurus & Calon)";

    if (targetType === "pengurus") {
      resolvedUserIds = new Set(
        db.pengurus
          .filter((p) => p.role !== "calon_pengurus")
          .map((p) => p.id)
      );
      targetLabel = "Khusus Pengurus";
    } else if (targetType === "bidang") {
      resolvedUserIds = new Set(
        db.pengurus
          .filter((p) => targetBidang.includes(p.bidang))
          .map((p) => p.id)
      );
      targetLabel = `Bidang: ${targetBidang.join(", ")}`;
    } else if (targetType === "role") {
      resolvedUserIds = new Set(
        db.pengurus
          .filter((p) => targetRoles.includes(p.role))
          .map((p) => p.id)
      );
      targetLabel = `Role: ${targetRoles
        .map((r) => ROLE_LABELS[r] || r)
        .join(", ")}`;
    } else if (targetType === "users") {
      resolvedUserIds = new Set(targetUserIds);
      const matchedNames = db.pengurus
        .filter((p) => resolvedUserIds!.has(p.id))
        .map((p) => p.nama);
      targetLabel =
        matchedNames.length <= 2
          ? `Khusus: ${matchedNames.join(", ")}`
          : `Khusus: ${matchedNames.slice(0, 2).join(", ")} +${matchedNames.length - 2} lainnya`;
    }

    let pushResult = {
      sent: 0,
      failed: 0,
      removed: 0,
      total: 0,
    };
    if (shouldPush) {
      pushResult = await sendPushToSubscribers(
        {
          id,
          title,
          body: message,
          url,
          category,
          badgeCount: 1,
        },
        resolvedUserIds
      );
    }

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
      targetType,
      targetBidang: targetType === "bidang" ? targetBidang : undefined,
      targetRoles: targetType === "role" ? targetRoles : undefined,
      targetUserIds: targetType === "users" ? targetUserIds : undefined,
      targetLabel,
      dismissedBy: [],
    };

    latestDb.notifications = [notification, ...(latestDb.notifications ?? [])].slice(
      0,
      80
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

/**
 * PATCH: Allows any logged-in user to delete/dismiss notifications from their own inbox
 * without deleting the notification for other users or admin history.
 */
export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Silakan login terlebih dahulu." },
      { status: 401 }
    );
  }

  try {
    const body = (await request.json()) as {
      action?: "dismiss" | "dismiss_all";
      id?: string;
    };

    const db = await readDb();
    const list = db.notifications ?? [];

    if (body.action === "dismiss" && body.id) {
      let updated = false;
      db.notifications = list.map((n) => {
        if (n.id !== body.id) return n;
        updated = true;
        const dismissed = Array.isArray(n.dismissedBy) ? n.dismissedBy : [];
        if (dismissed.includes(user.id)) return n;
        return { ...n, dismissedBy: [...dismissed, user.id] };
      });
      if (updated) await writeDb(db);
      return NextResponse.json({ ok: true, id: body.id });
    }

    if (body.action === "dismiss_all") {
      db.notifications = list.map((n) => {
        if (!isNotificationVisibleToUser(n, user)) return n;
        const dismissed = Array.isArray(n.dismissedBy) ? n.dismissedBy : [];
        if (dismissed.includes(user.id)) return n;
        return { ...n, dismissedBy: [...dismissed, user.id] };
      });
      await writeDb(db);
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json(
      { error: "Aksi tidak valid." },
      { status: 400 }
    );
  } catch {
    return NextResponse.json(
      { error: "Gagal menghapus notifikasi." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "superadmin" && user.role !== "admin")) {
    return NextResponse.json(
      { error: "Hanya Admin atau Superadmin yang dapat menghapus notifikasi secara permanen." },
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
