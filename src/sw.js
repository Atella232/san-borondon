// San Borondón: guarda el juego entero en el móvil para jugar sin conexión.
// Solo toca cachés con su propio prefijo: el dominio lo comparten otros juegos.
const PREFIX = 'sanborondon-';
const VERSION = '__VERSION__';
const CACHE = PREFIX + VERSION;
const FILES = ['index.html', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // ?v= evita que una copia vieja de la red se cuele en la versión nueva.
    await Promise.all(FILES.map(async (f) => {
      const res = await fetch(f + '?v=' + VERSION, { cache: 'reload' });
      if (!res.ok) throw new Error(f + ' ' + res.status);
      await cache.put(new URL(f, self.registration.scope).href, res);
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) {
      if (k.startsWith(PREFIX) && k !== CACHE) await caches.delete(k);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || !url.href.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const isPage = req.mode === 'navigate';
    const key = isPage ? new URL('index.html', self.registration.scope).href : url.origin + url.pathname;
    const hit = await cache.match(key);
    return hit || fetch(req);
  })());
});
