const CACHE_NAME = "hmsi-pwa-v1";
const OFFLINE_URL = "/offline";
const PRECACHE_ASSETS = [
  OFFLINE_URL,
  "/images/logo-hmsi.png",
  "/images/hero-hmsi.jpg",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_ASSETS))
      .catch(() => undefined)
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;

  // Navigation requests: network-first with /offline fallback
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req).catch(async () => {
        const cache = await caches.open(CACHE_NAME);
        const offline = await cache.match(OFFLINE_URL);
        return offline || new Response("Anda sedang offline.", { status: 503 });
      })
    );
    return;
  }

  // Static images/icons/fonts: cache-first with background refresh
  if (
    url.pathname.startsWith("/images/") ||
    url.pathname.startsWith("/uploads/") ||
    req.destination === "image" ||
    req.destination === "font"
  ) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(req);
        const networkPromise = fetch(req)
          .then((res) => {
            if (res && res.status === 200) {
              cache.put(req, res.clone());
            }
            return res;
          })
          .catch(() => cached);
        return cached || networkPromise;
      })
    );
  }
});

// Web Push Notification handler (Android, iOS 16.4+ PWA, Desktop)
self.addEventListener("push", (event) => {
  let payload = {
    title: "HMSI USB YPKP Bandung",
    body: "Ada pengumuman baru dari HMSI.",
    url: "/",
    icon: "/images/logo-hmsi.png",
    badge: "/images/logo-hmsi.png",
    id: `hmsi-${Date.now()}`,
    badgeCount: 1,
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      payload = { ...payload, ...parsed };
    } catch {
      payload.body = event.data.text() || payload.body;
    }
  }

  const showPromise = self.registration.showNotification(payload.title, {
    body: payload.body,
    icon: payload.icon || "/images/logo-hmsi.png",
    badge: payload.badge || "/images/logo-hmsi.png",
    tag: payload.id || "hmsi-notification",
    renotify: true,
    vibrate: [120, 60, 120],
    data: {
      url: payload.url || "/",
      id: payload.id,
    },
  });

  const badgePromise =
    self.navigator && typeof self.navigator.setAppBadge === "function"
      ? self.navigator
          .setAppBadge(Number(payload.badgeCount) || 1)
          .catch(() => undefined)
      : Promise.resolve();

  event.waitUntil(Promise.all([showPromise, badgePromise]));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl =
    (event.notification &&
      event.notification.data &&
      event.notification.data.url) ||
    "/";

  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clientList) => {
        for (const client of clientList) {
          if ("focus" in client) {
            client.navigate(targetUrl).catch(() => undefined);
            return client.focus();
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow(targetUrl);
        }
        return undefined;
      })
  );
});
