/**
 * Service Worker: macht die App offline startbar und zeigt Mitteilungen.
 * Version und Dateiliste setzt der Build ein (siehe vite.config.ts).
 */
const VERSION = "545bf51e39c3";
const DATEIEN = ["./","./assets/index-CRft8lC6.js","./assets/index-D4MRG9Sz.css","./assets/red-hat-display-latin-wght-normal-7omAvEil.woff2","./assets/red-hat-text-latin-wght-normal-BZZwJ5Oq.woff2","./icons/apple-touch-icon.png","./icons/icon-192.png","./icons/icon-512.png","./icons/icon.svg","./icons/maskable-512.png","./manifest.webmanifest"];
const SPEICHER = `ziele-app-${VERSION}`;

self.addEventListener('install', (e) => {
  // Entweder liegt alles bereit oder die neue Version wird gar nicht erst aktiv.
  e.waitUntil(caches.open(SPEICHER).then((c) => c.addAll(DATEIEN.map((d) => new Request(d, { cache: 'reload' })))));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((namen) => Promise.all(namen.filter((n) => n.startsWith('ziele-app-') && n !== SPEICHER).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (e) => {
  if (e.data === 'uebernimm') void self.skipWaiting();
});

self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  e.respondWith(
    (async () => {
      const c = await caches.open(SPEICHER);
      const treffer = await c.match(request.mode === 'navigate' ? './' : request, { ignoreSearch: true });
      return treffer ?? fetch(request);
    })(),
  );
});

// Vorbereitet für echte Push-Mitteilungen. Dafür braucht es einen Server, den es noch nicht gibt.
self.addEventListener('push', (e) => {
  const n = (() => {
    try {
      return e.data?.json() ?? {};
    } catch {
      return {};
    }
  })();
  e.waitUntil(self.registration.showNotification(String(n.titel ?? 'Ziele'), { body: String(n.text ?? ''), tag: String(n.id ?? 'ziele'), icon: './icons/icon-192.png', data: { id: n.id ?? null } }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const id = e.notification.data?.id;
  e.waitUntil(
    (async () => {
      const fenster = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const offen = fenster[0];
      if (offen) {
        offen.postMessage({ oeffne: id });
        return offen.focus();
      }
      return self.clients.openWindow(id ? `./#ziel=${encodeURIComponent(id)}` : './');
    })(),
  );
});
