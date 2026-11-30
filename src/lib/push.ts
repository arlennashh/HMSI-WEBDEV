import * as webpush from "web-push";
import { readDb, writeDb, type VapidKeyPair } from "@/lib/db";

const DEFAULT_VAPID_SUBJECT =
  process.env.VAPID_SUBJECT || "mailto:hmsi@usbypkp.ac.id";

export async function getOrCreateVapidKeys(): Promise<VapidKeyPair> {
  const envPublic = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim();
  const envPrivate = process.env.VAPID_PRIVATE_KEY?.trim();
  if (envPublic && envPrivate) {
    return { publicKey: envPublic, privateKey: envPrivate };
  }

  const db = await readDb();
  if (db.vapidKeys?.publicKey && db.vapidKeys?.privateKey) {
    return db.vapidKeys;
  }

  const generated = webpush.generateVAPIDKeys();
  const pair: VapidKeyPair = {
    publicKey: generated.publicKey,
    privateKey: generated.privateKey,
  };
  db.vapidKeys = pair;
  await writeDb(db);
  return pair;
}

export interface PushBroadcastPayload {
  id: string;
  title: string;
  body: string;
  url: string;
  category?: string;
  badgeCount?: number;
}

export interface PushBroadcastResult {
  sent: number;
  failed: number;
  removed: number;
  total: number;
}

/**
 * Send Web Push only to logged-in subscribers.
 * If `targetUserIds` is provided (non-null), only subscribers whose `userId`
 * is in `targetUserIds` receive the push.
 */
export async function sendPushToSubscribers(
  payload: PushBroadcastPayload,
  targetUserIds: Set<string> | null = null
): Promise<PushBroadcastResult> {
  const db = await readDb();
  const allSubscribers = db.pushSubscriptions ?? [];

  // Notifications are strictly for logged-in users
  const eligible = allSubscribers.filter((sub) => {
    if (!sub.userId) return false;
    if (targetUserIds && !targetUserIds.has(sub.userId)) return false;
    return true;
  });

  if (eligible.length === 0) {
    return { sent: 0, failed: 0, removed: 0, total: 0 };
  }

  const keys = await getOrCreateVapidKeys();
  webpush.setVapidDetails(DEFAULT_VAPID_SUBJECT, keys.publicKey, keys.privateKey);

  const bodyStr = JSON.stringify({
    id: payload.id,
    title: payload.title,
    body: payload.body,
    url: payload.url || "/portal",
    category: payload.category || "Pengumuman",
    badgeCount: payload.badgeCount ?? 1,
    icon: "/images/logo-hmsi.png",
    badge: "/images/logo-hmsi.png",
  });

  const staleEndpoints = new Set<string>();
  let sent = 0;
  let failed = 0;

  await Promise.allSettled(
    eligible.map(async (sub) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: sub.keys,
          },
          bodyStr,
          { TTL: 60 * 60 * 24 }
        );
        sent += 1;
      } catch (err: unknown) {
        failed += 1;
        const statusCode =
          typeof err === "object" && err !== null && "statusCode" in err
            ? Number((err as { statusCode?: number }).statusCode)
            : 0;
        if (statusCode === 404 || statusCode === 410) {
          staleEndpoints.add(sub.endpoint);
        }
      }
    })
  );

  if (staleEndpoints.size > 0) {
    db.pushSubscriptions = allSubscribers.filter(
      (s) => !staleEndpoints.has(s.endpoint)
    );
    await writeDb(db);
  }

  return {
    sent,
    failed,
    removed: staleEndpoints.size,
    total: eligible.length,
  };
}
