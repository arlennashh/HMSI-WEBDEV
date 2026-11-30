export type NotificationCategory =
  | "Pengumuman"
  | "Proker"
  | "Berita"
  | "Rapat"
  | "Sistem";

export interface SiteNotification {
  id: string;
  title: string;
  body: string;
  category: NotificationCategory;
  url: string;
  createdBy: string;
  createdAt: string;
  pushedCount?: number;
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

export const INITIAL_NOTIFICATIONS: SiteNotification[] = [
  {
    id: "notif-welcome-pwa",
    title: "Website HMSI Kini Mendukung Mode Aplikasi & Notifikasi",
    body: "Pasang website HMSI USB YPKP ke Layar Utama Android/iOS dan aktifkan notifikasi agar tidak ketinggalan info proker, rapat, dan pengumuman terbaru.",
    category: "Sistem",
    url: "/",
    createdBy: "Tim WebDev HMSI",
    createdAt: "2026-03-01T08:00:00.000Z",
    pushedCount: 0,
  },
  {
    id: "notif-proker-2026",
    title: "Pendaftaran Program Kerja HMSI 2026–2027 Dibuka",
    body: "Cek jadwal pelatihan, workshop kompetensi Sistem Informasi, dan agenda bidang kerja di halaman Program Kerja.",
    category: "Proker",
    url: "/proker",
    createdBy: "Bidang PSDM",
    createdAt: "2026-03-05T09:30:00.000Z",
    pushedCount: 0,
  },
];
