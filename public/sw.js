const CACHE_NAME = 'social-os-v4';
const SHELL_ASSETS = [
  '/app',
  '/styles/tokens.css',
  '/js/app.js',
  '/js/voice.js',
  '/js/qr-util.js',
  '/js/splash-ttt.js',
  '/manifest.json',
  '/assets/photos/patiala-pauwa.jpg',
  '/assets/photos/hk-corridor.jpg',
  '/assets/hero-bar.svg',
  '/assets/cocktail.svg',
  '/assets/momos.svg',
  '/assets/snacks.svg',
  '/assets/venue.svg',
  '/assets/icon-512.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (url.pathname.startsWith('/api/events')) return;

  // Network-first for API state with cache fallback for dead-zone venue basements
  if (url.pathname === '/api/state') {
    event.respondWith(
      fetch(event.request)
        .then((res) => {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(event.request, clone));
          return res;
        })
        .catch(() => caches.match(event.request))
    );
    return;
  }

  // Every other API call is live data (waitlist tracker, happenings, mutations): never serve from cache.
  if (url.pathname.startsWith('/api/')) return;

  // Cache-first for static assets so menu browsing has zero lag
  if (event.request.method === 'GET') {
    event.respondWith(
      caches.match(event.request).then((cached) => {
        const net = fetch(event.request)
          .then((res) => {
            if (res.ok) {
              const clone = res.clone();
              caches.open(CACHE_NAME).then((c) => c.put(event.request, clone));
            }
            return res;
          })
          .catch(() => cached);
        return cached || net;
      })
    );
  }
});
