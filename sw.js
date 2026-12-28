const SHELL_CACHE = 'sds-pdf-studio-shell-v9.7-f-tested';
const MODULES_CACHE = 'sds-pdf-studio-modules-v9.7-f-tested';
const CDN_CACHE = 'sds-pdf-studio-cdn-v9.7-f-tested';

// Tier 1: Cold-boot core shell ONLY (lazy module chunks are cached on-demand in Tier 2)
const SHELL_ASSETS = [
  './',
  './index.html',
  './commands.json?v=v9.7-f-tested',
  './core/cmd-bus.js?v=v9.7-f-tested',
  './core/store.js?v=v9.7-f-tested',
  './core/cdn-loader.js?v=v9.7-f-tested',
  './core/export-pipe.js?v=v9.7-f-tested',
  './core/module-loader.js?v=v9.7-f-tested',
  './core/ipad-pwa.js?v=v9.7-f-tested',
  './core/sds-core.js?v=v9.7-f-tested'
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
  'cdn.sheetjs.com',
  'fonts.googleapis.com',
  'fonts.gstatic.com'
]);

self.addEventListener('install', (event) => {
  event.waitUntil(
    Promise.all([
      caches.open(SHELL_CACHE)
        .then((cache) => Promise.allSettled(SHELL_ASSETS.map((u) => cache.add(u)))),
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
  const keep = new Set([SHELL_CACHE, MODULES_CACHE, CDN_CACHE]);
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

  // 1. Network-first for HTML navigation & index.html
  if (req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('/index.html')) {
    event.respondWith(
      fetch(req, { cache: 'no-store' })
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(SHELL_CACHE).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(req).then((r) => r || caches.match('./index.html')))
    );
    return;
  }

  // 2. Tier 2 stale-while-revalidate for local core/, modules/ lazy chunks, and commands.json
  if (url.origin === self.location.origin && (url.pathname.includes('/core/') || url.pathname.includes('/modules/') || url.pathname.endsWith('/commands.json'))) {
    const targetCache = url.pathname.includes('/modules/') ? MODULES_CACHE : SHELL_CACHE;
    event.respondWith(
      caches.open(targetCache).then((cache) =>
        cache.match(req).then((cached) => {
          const net = fetch(req, { cache: 'no-cache' }).then((res) => {
            if (res && res.ok) cache.put(req, res.clone()).catch(() => {});
            return res;
          }).catch(() => cached || new Response('Offline', { status: 503, statusText: 'Service Unavailable' }));
          return cached || net;
        })
      )
    );
    return;
  }

  // 3. Cache-first for version-pinned CDN libraries
  if (CDN_HOSTS.has(url.hostname)) {
    event.respondWith(
      caches.open(CDN_CACHE).then((cache) =>
        cache.match(req).then((cached) => {
          if (cached) return cached;
          return fetch(req).then((res) => {
            if (res && ((res.ok && res.status === 200) || res.type === 'opaque')) {
              cache.put(req, res.clone()).catch(() => {});
            }
            return res;
          });
        })
      )
    );
    return;
  }

  // 4. Default cache fallback for same-origin static assets
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(req).then((cached) => cached || fetch(req))
    );
  }
});
