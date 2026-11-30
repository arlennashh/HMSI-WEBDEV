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

export async function sendPushToAllSubscribers(
  payload: PushBroadcastPayload
): Promise<PushBroadcastResult> {
  const db = await readDb();
  const subscribers = db.pushSubscriptions ?? [];
  if (subscribers.length === 0) {
    return { sent: 0, failed: 0, removed: 0, total: 0 };
  }

  const keys = await getOrCreateVapidKeys();
  webpush.setVapidDetails(DEFAULT_VAPID_SUBJECT, keys.publicKey, keys.privateKey);

  const bodyStr = JSON.stringify({
    id: payload.id,
    title: payload.title,
    body: payload.body,
    url: payload.url || "/",
    category: payload.category || "Pengumuman",
    badgeCount: payload.badgeCount ?? 1,
    icon: "/images/logo-hmsi.png",
    badge: "/images/logo-hmsi.png",
  });

  const staleEndpoints = new Set<string>();
  let sent = 0;
  let failed = 0;

  await Promise.allSettled(
    subscribers.map(async (sub) => {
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
    db.pushSubscriptions = subscribers.filter(
      (s) => !staleEndpoints.has(s.endpoint)
    );
    await writeDb(db);
  }

  return {
    sent,
    failed,
    removed: staleEndpoints.size,
    total: subscribers.length,
  };
}
