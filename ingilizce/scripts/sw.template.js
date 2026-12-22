/* Çevrimdışı çalışma: tüm uygulama dosyaları kurulumda önbelleğe alınır.
   Aynı alan adındaki turist rehberiyle karışmaması için yalnızca 'ing-' önbelleklerine dokunur. */
const CACHE = 'ing-__VERSION__';
const ASSETS = __ASSETS__;
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE)
    .then((c) => c.addAll(ASSETS.map((u) => new Request(u, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k.startsWith('ing-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  e.respondWith(caches.open(CACHE).then(async (c) => {
    if (e.request.mode === 'navigate') return (await c.match('./', { ignoreVary: true })) || fetch(e.request);
    return (await c.match(e.request, { ignoreSearch: true, ignoreVary: true })) || fetch(e.request);
  }));
});
