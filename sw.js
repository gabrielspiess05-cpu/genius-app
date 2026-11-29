/* GENIUS Service Worker
 * Hält die App und alle Inhalte offline bereit.
 * Wird beim Bauen erzeugt: Die Platzhalter werden durch Versionsnummer und Dateiliste ersetzt.
 *
 * Wichtig: Eine neue Version aktiviert sich NICHT von selbst. Die App fragt zuerst,
 * legt eine interne Sicherung an und schickt dann die Nachricht SKIP_WAITING.
 */
const VERSION = '0.3.0-928d240501';
const CACHE = 'genius-' + VERSION;
const PRECACHE = [
  "./",
  "./app.css",
  "./app.js",
  "./apple-touch-icon.png",
  "./favicon.svg",
  "./icon-192.png",
  "./icon-512.png",
  "./index.html",
  "./inhalte.json",
  "./manifest.webmanifest",
  "./maskable-512.png"
];

self.addEventListener('install', (event) => {
  // cache: 'reload' umgeht den normalen Browser-Zwischenspeicher, damit immer die neuen Dateien kommen.
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(PRECACHE.map((u) => new Request(u, { cache: 'reload' })))),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k.startsWith('genius-') && k !== CACHE).map((k) => caches.delete(k)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      if (req.mode === 'navigate') {
        const shell = await cache.match(new URL('./index.html', self.registration.scope).href);
        if (shell) return shell;
        return fetch(req);
      }
      const hit = await cache.match(req, { ignoreSearch: true });
      if (hit) return hit;
      return fetch(req);
    })(),
  );
});
