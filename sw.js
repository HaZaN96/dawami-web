// Keeps دوامي working offline once it has been opened. Pages always come fresh from the network
// when there is one (so a new version shows up at once) and from the cache when there is not.
// Everything else (scripts, fonts, icons) has its version in its file name, so it is cache-first.
const CACHE = 'dawami-v2';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil((async () => {
  // Drop caches from earlier versions of this worker.
  for (const name of await caches.keys()) if (name !== CACHE) await caches.delete(name);
  await self.clients.claim();
})()));

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    event.respondWith(
      // no-store: skip the browser's own 10-minute copy of the page too.
      fetch(new Request(req.url, { cache: 'no-store', credentials: 'same-origin' }))
        .then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); return res; })
        .catch(() => caches.match(req).then((hit) => hit || caches.match('./'))),
    );
    return;
  }
  event.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    })),
  );
});
