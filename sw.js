// Service Worker für den Offline-Betrieb.
// Online wird immer die aktuelle Fassung geladen und nebenbei gespeichert;
// ohne Internet kommt die zuletzt gespeicherte Fassung zum Einsatz.
const CACHE = 'bw-skiller-academy';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  // Videos lädt der Browser stückweise (Range-Anfragen); Safari spielt sie nur so ab – nicht dazwischengehen.
  if (request.destination === 'video' || request.headers.has('range') || /\.mp4$/.test(new URL(request.url).pathname)) return;
  e.respondWith(
    // 'no-cache' fragt jedes Mal beim Server nach, ob es eine neuere Fassung gibt.
    // Sonst liefert der Browser bis zu zehn Minuten lang alte Dateien aus seinem Zwischenspeicher.
    fetch(request.url, { cache: 'no-cache', credentials: 'same-origin' })
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(async () => (await caches.match(request, { ignoreSearch: true })) ?? Response.error()),
  );
});
