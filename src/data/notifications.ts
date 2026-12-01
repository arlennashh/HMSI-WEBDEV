export type NotificationCategory =
  | "Pengumuman"
  | "Proker"
  | "Berita"
  | "Rapat"
  | "Sistem";

export type NotificationTargetType =
  | "all"
  | "pengurus"
  | "bidang"
  | "role"
  | "users";

export interface SiteNotification {
  id: string;
  title: string;
  body: string;
  category: NotificationCategory;
  url: string;
  createdBy: string;
  createdAt: string;
  pushedCount?: number;
  targetType?: NotificationTargetType;
  targetBidang?: string[];
  targetRoles?: string[];
  targetUserIds?: string[];
  targetLabel?: string;
  dismissedBy?: string[];
}

export type DevicePlatform = "android" | "ios" | "desktop" | "other";

export interface PushSubscriptionRecord {
  id: string;
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
  platform: DevicePlatform;
  userAgent?: string;
  userId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface VapidKeyPair {
  publicKey: string;
  privateKey: string;
}

export function isNotificationTargetedToUser(
  notif: SiteNotification,
  user: { id: string; bidang: string; role: string }
): boolean {
  const targetType = notif.targetType ?? "all";
  if (targetType === "all") return true;
  if (targetType === "pengurus") {
    return user.role !== "calon_pengurus";
  }
  if (targetType === "bidang") {
    return Array.isArray(notif.targetBidang) && notif.targetBidang.includes(user.bidang);
  }
  if (targetType === "role") {
    return Array.isArray(notif.targetRoles) && notif.targetRoles.includes(user.role);
  }
  if (targetType === "users") {
    return Array.isArray(notif.targetUserIds) && notif.targetUserIds.includes(user.id);
  }
  return true;
}

export function isNotificationVisibleToUser(
  notif: SiteNotification,
  user: { id: string; bidang: string; role: string }
): boolean {
  if (Array.isArray(notif.dismissedBy) && notif.dismissedBy.includes(user.id)) {
    return false;
  }
  return isNotificationTargetedToUser(notif, user);
}

export const INITIAL_NOTIFICATIONS: SiteNotification[] = [
  {
    id: "notif-welcome-pwa",
    title: "Website HMSI Kini Mendukung Mode Aplikasi & Notifikasi",
    body: "Pasang website HMSI USB YPKP ke Layar Utama Android/iOS dan aktifkan notifikasi agar tidak ketinggalan info proker, rapat, dan pengumuman terbaru.",
    category: "Sistem",
    url: "/portal",
    createdBy: "Tim WebDev HMSI",
    createdAt: "2026-03-01T08:00:00.000Z",
    pushedCount: 0,
    targetType: "all",
    targetLabel: "Semua Pengurus",
    dismissedBy: [],
  },
];
