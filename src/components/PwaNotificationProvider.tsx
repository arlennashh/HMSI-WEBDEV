"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { usePathname } from "next/navigation";
import type { DevicePlatform, SiteNotification } from "@/data/notifications";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

interface PwaNotificationContextValue {
  isAuthenticated: boolean;
  notifications: SiteNotification[];
  unreadCount: number;
  readIds: string[];
  markAsRead: (id: string) => void;
  markAllRead: () => void;
  dismissNotification: (id: string) => Promise<void>;
  dismissAllNotifications: () => Promise<void>;
  refreshNotifications: () => Promise<void>;

  platform: DevicePlatform;
  isStandalone: boolean;
  canInstallNative: boolean;
  triggerNativeInstall: () => Promise<"accepted" | "dismissed" | "unavailable">;
  iosGuideOpen: boolean;
  setIosGuideOpen: (open: boolean) => void;

  isPushSupported: boolean;
  pushPermission: NotificationPermission | "unsupported";
  isSubscribed: boolean;
  pushBusy: boolean;
  subscribePush: () => Promise<{ ok: boolean; message: string }>;
  unsubscribePush: () => Promise<{ ok: boolean; message: string }>;
}

const READ_STORAGE_KEY = "hmsi_read_notif_ids_v1";
const HEARTBEAT_INTERVAL_MS = 60_000;

const PwaNotificationContext =
  createContext<PwaNotificationContextValue | null>(null);

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function detectClientPlatform(): DevicePlatform {
  if (typeof navigator === "undefined") return "desktop";
  const ua = navigator.userAgent.toLowerCase();
  if (/iphone|ipad|ipod/.test(ua)) return "ios";
  if (
    /macintosh/.test(ua) &&
    typeof navigator.maxTouchPoints === "number" &&
    navigator.maxTouchPoints > 1
  ) {
    return "ios";
  }
  if (/android/.test(ua)) return "android";
  return "desktop";
}

function detectStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const mq = window.matchMedia?.("(display-mode: standalone)")?.matches;
  const iosStandalone = Boolean(
    (navigator as Navigator & { standalone?: boolean }).standalone
  );
  return Boolean(mq || iosStandalone);
}

export function PwaNotificationProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [notifications, setNotifications] = useState<SiteNotification[]>([]);
  const [readIds, setReadIds] = useState<string[]>([]);
  const [platform, setPlatform] = useState<DevicePlatform>("desktop");
  const [isStandalone, setIsStandalone] = useState(false);
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [iosGuideOpen, setIosGuideOpen] = useState(false);

  const [isPushSupported, setIsPushSupported] = useState(false);
  const [pushPermission, setPushPermission] = useState<
    NotificationPermission | "unsupported"
  >("unsupported");
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [pushBusy, setPushBusy] = useState(false);

  const lastPingRef = useRef<{ at: number; path: string }>({ at: 0, path: "" });

  // Load read IDs from localStorage
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(READ_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setReadIds(parsed.filter((x) => typeof x === "string"));
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const refreshNotifications = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (!res.ok) return;
      const json = await res.json();
      if (json.authenticated === false) {
        setIsAuthenticated(false);
        setNotifications([]);
        return;
      }
      setIsAuthenticated(true);
      if (Array.isArray(json.notifications)) {
        setNotifications(json.notifications);
      }
    } catch {
      // ignore network error when offline
    }
  }, []);

  const syncAuthAndNotifications = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      const json = res.ok ? await res.json() : { user: null };
      const loggedIn = Boolean(json?.user);
      setIsAuthenticated(loggedIn);
      if (loggedIn) {
        await refreshNotifications();
      } else {
        setNotifications([]);
      }
    } catch {
      // ignore
    }
  }, [refreshNotifications]);

  // Register Service Worker, detect platform & install prompt, check push & auth state
  useEffect(() => {
    setPlatform(detectClientPlatform());
    setIsStandalone(detectStandalone());
    syncAuthAndNotifications();

    const onBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onAppInstalled = () => {
      setDeferredPrompt(null);
      setIsStandalone(true);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    window.addEventListener("appinstalled", onAppInstalled);

    const hasSw = "serviceWorker" in navigator;
    const hasPush = "PushManager" in window && "Notification" in window;
    setIsPushSupported(hasSw && hasPush);
    if ("Notification" in window) {
      setPushPermission(Notification.permission);
    }

    if (hasSw) {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/" })
        .then(async (reg) => {
          if (hasPush) {
            const existing = await reg.pushManager.getSubscription();
            setIsSubscribed(Boolean(existing));
          }
        })
        .catch(() => undefined);
    }

    const onRefreshEvent = () => {
      refreshNotifications();
    };
    const onAuthChange = () => {
      syncAuthAndNotifications();
    };

    window.addEventListener("hmsi-notifications-refresh", onRefreshEvent);
    window.addEventListener("hmsi-auth-change", onAuthChange);

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
      window.removeEventListener("appinstalled", onAppInstalled);
      window.removeEventListener("hmsi-notifications-refresh", onRefreshEvent);
      window.removeEventListener("hmsi-auth-change", onAuthChange);
    };
  }, [refreshNotifications, syncAuthAndNotifications]);

  // Ultra-lightweight Presence Heartbeat (ONLY for logged-in users, ONLY when tab is visible, throttled 60s)
  useEffect(() => {
    if (!isAuthenticated) return;

    const sendHeartbeat = (forcePathChange = false) => {
      if (typeof document !== "undefined" && document.visibilityState !== "visible") {
        return;
      }
      const now = Date.now();
      const currentPath = pathname || "/";
      const minGap = forcePathChange && lastPingRef.current.path !== currentPath
        ? 15_000
        : HEARTBEAT_INTERVAL_MS - 5_000;
      if (now - lastPingRef.current.at < minGap) return;

      lastPingRef.current = { at: now, path: currentPath };
      fetch("/api/presence", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path: currentPath, platform }),
        keepalive: true,
      }).catch(() => undefined);
    };

    sendHeartbeat(true);
    const timer = window.setInterval(() => sendHeartbeat(false), HEARTBEAT_INTERVAL_MS);
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        sendHeartbeat(false);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [isAuthenticated, pathname, platform]);

  const unreadCount = useMemo(() => {
    if (!isAuthenticated) return 0;
    const readSet = new Set(readIds);
    return notifications.filter((n) => !readSet.has(n.id)).length;
  }, [isAuthenticated, notifications, readIds]);

  // Sync App Badge count on supported Android/iOS/Desktop PWAs
  useEffect(() => {
    const nav = navigator as Navigator & {
      setAppBadge?: (count?: number) => Promise<void>;
      clearAppBadge?: () => Promise<void>;
    };
    if (unreadCount > 0 && typeof nav.setAppBadge === "function") {
      nav.setAppBadge(unreadCount).catch(() => undefined);
    } else if (unreadCount === 0 && typeof nav.clearAppBadge === "function") {
      nav.clearAppBadge().catch(() => undefined);
    }
  }, [unreadCount]);

  const persistReadIds = useCallback((next: string[]) => {
    const trimmed = next.slice(-120);
    setReadIds(trimmed);
    try {
      window.localStorage.setItem(READ_STORAGE_KEY, JSON.stringify(trimmed));
    } catch {
      // ignore
    }
  }, []);

  const markAsRead = useCallback((id: string) => {
    setReadIds((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id].slice(-120);
      try {
        window.localStorage.setItem(READ_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const markAllRead = useCallback(() => {
    const allIds = Array.from(
      new Set([...readIds, ...notifications.map((n) => n.id)])
    );
    persistReadIds(allIds);
  }, [notifications, persistReadIds, readIds]);

  const dismissNotification = useCallback(async (id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    try {
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "dismiss", id }),
      });
    } catch {
      // ignore
    }
  }, []);

  const dismissAllNotifications = useCallback(async () => {
    setNotifications([]);
    try {
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "dismiss_all" }),
      });
    } catch {
      // ignore
    }
  }, []);

  const triggerNativeInstall = useCallback(async (): Promise<
    "accepted" | "dismissed" | "unavailable"
  > => {
    if (!deferredPrompt) return "unavailable";
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === "accepted") {
      setDeferredPrompt(null);
    }
    return choice.outcome;
  }, [deferredPrompt]);

  const subscribePush = useCallback(async () => {
    if (!isAuthenticated) {
      return {
        ok: false,
        message: "Silakan login terlebih dahulu untuk mengaktifkan notifikasi.",
      };
    }

    if (platform === "ios" && !isStandalone) {
      setIosGuideOpen(true);
      return {
        ok: false,
        message:
          "Di iOS (iPhone/iPad), pasang dulu website HMSI ke Layar Utama (Add to Home Screen) agar Push Notification bisa diaktifkan.",
      };
    }

    if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
      return {
        ok: false,
        message: "Browser perangkat ini belum mendukung Web Push Notification.",
      };
    }

    setPushBusy(true);
    try {
      const perm = await Notification.requestPermission();
      setPushPermission(perm);
      if (perm !== "granted") {
        return {
          ok: false,
          message:
            "Izin notifikasi ditolak. Aktifkan izin notifikasi di pengaturan browser untuk menerima pengumuman.",
        };
      }

      const keyRes = await fetch("/api/push/public-key", { cache: "no-store" });
      const keyJson = await keyRes.json();
      if (!keyRes.ok || !keyJson.publicKey) {
        throw new Error(keyJson.error || "Gagal mengambil kunci VAPID.");
      }

      const reg = await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(
            keyJson.publicKey
          ) as BufferSource,
        });
      }

      const saveRes = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subscription: sub.toJSON(),
          platform,
        }),
      });
      const saveJson = await saveRes.json();
      if (!saveRes.ok) {
        throw new Error(saveJson.error || "Gagal menyimpan langganan.");
      }

      setIsSubscribed(true);
      return {
        ok: true,
        message:
          "Notifikasi push aktif! Kamu akan menerima pengumuman khusus akun kamu di perangkat ini.",
      };
    } catch (err) {
      return {
        ok: false,
        message:
          err instanceof Error
            ? err.message
            : "Gagal mengaktifkan push notification.",
      };
    } finally {
      setPushBusy(false);
    }
  }, [isAuthenticated, isStandalone, platform]);

  const unsubscribePush = useCallback(async () => {
    setPushBusy(true);
    try {
      if ("serviceWorker" in navigator) {
        const reg = await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.getSubscription();
        if (sub) {
          const endpoint = sub.endpoint;
          await sub.unsubscribe();
          await fetch("/api/push/subscribe", {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ endpoint }),
          });
        }
      }
      setIsSubscribed(false);
      return {
        ok: true,
        message: "Notifikasi push di perangkat ini telah dinonaktifkan.",
      };
    } catch {
      return {
        ok: false,
        message: "Gagal menonaktifkan notifikasi push.",
      };
    } finally {
      setPushBusy(false);
    }
  }, []);

  const value = useMemo<PwaNotificationContextValue>(
    () => ({
      isAuthenticated,
      notifications,
      unreadCount,
      readIds,
      markAsRead,
      markAllRead,
      dismissNotification,
      dismissAllNotifications,
      refreshNotifications,
      platform,
      isStandalone,
      canInstallNative: Boolean(deferredPrompt),
      triggerNativeInstall,
      iosGuideOpen,
      setIosGuideOpen,
      isPushSupported,
      pushPermission,
      isSubscribed,
      pushBusy,
      subscribePush,
      unsubscribePush,
    }),
    [
      isAuthenticated,
      notifications,
      unreadCount,
      readIds,
      markAsRead,
      markAllRead,
      dismissNotification,
      dismissAllNotifications,
      refreshNotifications,
      platform,
      isStandalone,
      deferredPrompt,
      triggerNativeInstall,
      iosGuideOpen,
      isPushSupported,
      pushPermission,
      isSubscribed,
      pushBusy,
      subscribePush,
      unsubscribePush,
    ]
  );

  return (
    <PwaNotificationContext.Provider value={value}>
      {children}
    </PwaNotificationContext.Provider>
  );
}

export function usePwaNotifications() {
  const ctx = useContext(PwaNotificationContext);
  if (!ctx) {
    throw new Error(
      "usePwaNotifications must be used within PwaNotificationProvider"
    );
  }
  return ctx;
}
