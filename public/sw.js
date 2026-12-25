// FINALIDO zero-dependency Service Worker (v6 Bilingual AR/EN UI Switcher & Exam Schedule)
// Network-first for HTML, JSON, and brand logos; cache-first / SWR for hashed assets.
const CACHE_NAME = 'finalido-v24';
const APP_SHELL = [
  '/',
  '/index.html',
  '/manifest.json',
  '/logo-icon.png',
  '/logo-full.jpeg',
];

const MASCOT_ASSETS = [
  '/mascot/lido-sleep.png',
  '/mascot/lido-thinking.png',
  '/mascot/lido-notice.png',
  '/mascot/lido-wow.png',
  '/mascot/lido-alert.png',
  '/mascot/lido-clap.png',
  '/mascot/lido-peak.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        Promise.allSettled([
          ...APP_SHELL.map((url) => cache.add(url).catch(() => {})),
          ...MASCOT_ASSETS.map((url) => cache.add(url).catch(() => {})),
        ])
      )
      .catch(() => {})
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname === '/sw.js') return;

  const accept = request.headers.get('accept') || '';
  const isHTML = request.mode === 'navigate' || accept.includes('text/html');
  const isJSON = url.pathname.endsWith('.json');
  const isBrandAsset =
    url.pathname === '/logo-icon.png' ||
    url.pathname === '/logo-nav.png' ||
    url.pathname === '/logo-full.jpeg';

  // Network-first for HTML, curriculum/manifest JSON, and brand logo assets
  if (isHTML || isJSON || isBrandAsset) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.status === 200) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() =>
          caches.match(request).then((cached) => cached || (isHTML ? caches.match('/index.html') : undefined))
        )
    );
    return;
  }

  // Cache-first with background refresh (stale-while-revalidate) for static assets
  event.respondWith(
    caches.match(request).then((cached) => {
      const fetchPromise = fetch(request)
        .then((response) => {
          if (response && response.status === 200) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => cached);
      return cached || fetchPromise;
    })
  );
});
