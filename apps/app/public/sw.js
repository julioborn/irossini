// Service worker de la PWA del socio.
// Fase 1: cache básico de app shell (offline-friendly mínimo) + recepción de Web Push.

const CACHE_NAME = "irossini-socio-v1";
const APP_SHELL = ["/", "/manifest.webmanifest", "/icons/icon-192.png", "/icons/icon-512.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

// Network-first para navegación/API, cache-first para el resto del app shell.
self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  if (request.mode === "navigate" || request.url.includes("/api/")) {
    event.respondWith(fetch(request).catch(() => caches.match("/")));
    return;
  }

  // Cache-first SOLO para lo que está precacheado (APP_SHELL) -- todo lo
  // demás (chunks de Next con hash, fuentes, etc.) pasa directo a la red sin
  // interceptar, para que un fetch fallido ahí no termine en un "network
  // error response" sin catch para la página.
  const esAppShell = APP_SHELL.some((ruta) => request.url.endsWith(ruta));
  if (!esAppShell) return;

  event.respondWith(
    caches.match(request).then((cached) => cached || fetch(request))
  );
});

// ── Web Push (VAPID) ────────────────────────────────────────────────
self.addEventListener("push", (event) => {
  if (!event.data) return;
  const payload = event.data.json();

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-192.png",
      data: payload.data || {},
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = event.notification.data?.url || "/";
  event.waitUntil(self.clients.openWindow(url));
});
