importScripts(
  "https://storage.googleapis.com/workbox-cdn/releases/6.5.4/workbox-sw.js"
);

workbox.core.setCacheNameDetails({ prefix: "storymap" });

// Dynamic manifest based on build
self.__WB_MANIFEST = self.__WB_MANIFEST || [
  { url: "/", revision: "1" },
  { url: "/index.html", revision: "1" },
  { url: "/src/main.js", revision: "1" },
  { url: "/src/style.css", revision: "1" },
  { url: "/manifest.json", revision: "1" },
  { url: "/icons/icon-192x192.png", revision: "1" },
  { url: "/icons/icon-512x512.png", revision: "1" },
];

// Precache and route
workbox.precaching.precacheAndRoute(self.__WB_MANIFEST);

// Cache asset statis
workbox.routing.registerRoute(
  ({ request }) =>
    request.destination === "style" ||
    request.destination === "script" ||
    request.destination === "image",
  new workbox.strategies.StaleWhileRevalidate({
    cacheName: "assets-cache",
  })
);

// Cache API calls
workbox.routing.registerRoute(
  ({ url }) => url.origin === "https://story-api.dicoding.dev",
  new workbox.strategies.NetworkFirst({
    cacheName: "api-cache",
    networkTimeoutSeconds: 5,
    plugins: [
      new workbox.expiration.ExpirationPlugin({
        maxEntries: 50,
        maxAgeSeconds: 24 * 60 * 60,
      }),
    ],
  })
);

// Cache HTML pages
workbox.routing.registerRoute(
  ({ request }) => request.destination === "document",
  new workbox.strategies.NetworkFirst({
    cacheName: "pages-cache",
    plugins: [
      new workbox.expiration.ExpirationPlugin({
        maxEntries: 10,
        maxAgeSeconds: 24 * 60 * 60, // 24 jam
      }),
    ],
  })
);

// Fallback offline page
workbox.routing.setCatchHandler(async ({ event }) => {
  if (event.request.destination === "document") {
    return caches.match("/index.html");
  }
  return Response.error();
});

// Push notification event
self.addEventListener("push", function (event) {
  console.log("Push event received:", event);
  
  let data = {};
  if (event.data) {
    try {
      data = event.data.json();
      console.log("Push data:", data);
    } catch (e) {
      console.warn("Failed to parse push data as JSON:", e);
      data = {
        title: "Notifikasi Baru",
        body: event.data.text() || "Ada pesan baru untuk Anda!",
      };
    }
  }

  const title = data.title || "Notifikasi Baru";
  const options = {
    body: data.body || "Ada pesan baru untuk Anda!",
    icon: "/icons/icon-192x192.png",
    badge: "/icons/icon-192x192.png",
    data: data.url || "/",
    requireInteraction: true,
    actions: [
      {
        action: "open",
        title: "Buka Aplikasi",
      },
      {
        action: "close",
        title: "Tutup",
      },
    ],
  };

  console.log("Showing notification:", title, options);

  event.waitUntil(
    self.registration.showNotification(title, options)
      .then(() => {
        console.log("Notification shown successfully");
      })
      .catch((error) => {
        console.error("Failed to show notification:", error);
      })
  );
});

self.addEventListener("notificationclick", function (event) {
  event.notification.close();

  if (event.action === "close") {
    return;
  }

  event.waitUntil(clients.openWindow(event.notification.data || "/"));
});

// Install event untuk precache
self.addEventListener("install", (event) => {
  console.log("Service Worker installing...");
  self.skipWaiting();
});

// Activate event untuk cleanup cache lama
self.addEventListener("activate", (event) => {
  console.log("Service Worker activating...");
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (
            cacheName !== "storymap-assets-cache" &&
            cacheName !== "storymap-api-cache" &&
            cacheName !== "storymap-pages-cache"
          ) {
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  self.clients.claim();
});
