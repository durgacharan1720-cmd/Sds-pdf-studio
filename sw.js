const SHELL_CACHE = 'sds-pdf-studio-shell-v8.0-r24';
const CDN_CACHE = 'sds-pdf-studio-cdn-v8.0-r24';
const SHELL_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];
const CDN_PRECACHE_URLS = [
  'https://cdn.tailwindcss.com/3.4.17',
  'https://unpkg.com/lucide@0.460.0/dist/umd/lucide.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js',
  'https://unpkg.com/pdf-lib@1.17.1/dist/pdf-lib.min.js',
  'https://unpkg.com/@pdf-lib/fontkit@1.1.1/dist/fontkit.umd.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js'
];
const CDN_HOSTS = new Set([
  'cdn.tailwindcss.com',
  'unpkg.com',
  'cdnjs.cloudflare.com',
  'cdn.jsdelivr.net',
  'fonts.googleapis.com',
  'fonts.gstatic.com'
]);

self.addEventListener('install', (event) => {
  event.waitUntil(
    Promise.all([
      caches.open(SHELL_CACHE)
        .then((cache) => cache.addAll(SHELL_ASSETS).catch(() => cache.addAll(['./', './index.html', './manifest.json']))),
      caches.open(CDN_CACHE).then((cache) =>
        Promise.allSettled(
          CDN_PRECACHE_URLS.map((u) =>
            fetch(new Request(u, { mode: 'cors' }))
              .then((res) => { if (res && res.ok && res.status === 200) return cache.put(u, res); })
              .catch(() => {})
          )
        )
      )
    ]).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  const keep = new Set([SHELL_CACHE, CDN_CACHE]);
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => !keep.has(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  // 1. Network-first (no-store) for same-origin HTML navigations so GitHub Pages updates appear immediately on iPadOS Safari
  if (url.origin === self.location.origin && (req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html'))) {
    event.respondWith(
      fetch(req, { cache: 'no-store' }).then((res) => {
        if (res && res.ok && res.status === 200) {
          const clone = res.clone();
          const cacheKey = url.searchParams.has('fresh') ? './index.html' : req;
          event.waitUntil(caches.open(SHELL_CACHE).then((c) => c.put(cacheKey, clone)).catch(() => {}));
        }
        return res;
      }).catch(() => caches.match(req).then((m) => m || caches.match('./index.html')))
    );
    return;
  }

  // 2. Cache-first + background refresh (waitUntil) for CDN scripts so Tailwind, Lucide, pdf.js, pdf-lib, fontkit, JSZip work 100% offline
  if (CDN_HOSTS.has(url.hostname)) {
    event.respondWith(
      caches.open(CDN_CACHE).then((cache) =>
        cache.match(req).then((cached) => {
          const fetched = fetch(req).then((res) => {
            if (res && res.ok && res.status === 200) {
              return cache.put(req, res.clone()).catch(() => {}).then(() => res);
            }
            return res;
          }).catch(() => cached || Response.error());
          if (cached) {
            event.waitUntil(fetched);
            return cached;
          }
          return fetched;
        })
      )
    );
    return;
  }

  // 3. Same-origin static assets: stale-while-revalidate with event.waitUntil
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.open(SHELL_CACHE).then((cache) =>
        cache.match(req).then((cached) => {
          const fetched = fetch(req).then((res) => {
            if (res && res.status === 200 && res.type === 'basic') {
              return cache.put(req, res.clone()).catch(() => {}).then(() => res);
            }
            return res;
          }).catch(() => cached || Response.error());
          if (cached) {
            event.waitUntil(fetched);
            return cached;
          }
          return fetched;
        })
      )
    );
  }
});