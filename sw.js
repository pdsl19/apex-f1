const CACHE_VERSION = 'apex-f1-v30';

const PRECACHE_ASSETS = [
  './',
  './index.html',
  './grid.html',
  './race.html',
  './calendar.html',
  './standings.html',
  './telemetry.html',
  './circuit.html',
  './driver.html',
  './team.html',
  './css/fonts.css',
  './css/tokens.css',
  './css/base.css',
  './css/layout.css',
  './css/components.css',
  './js/intro-guard.js',
  './js/pwa.js',
  './js/home-page.js',
  './js/grid-page.js',
  './js/calendar-page.js',
  './js/standings-page.js',
  './js/telemetry-page.js',
  './js/circuit-page.js',
  './js/circuit-winners.js',
  './js/driver-page.js',
  './js/team-page.js',
  './js/api/client.js',
  './js/api/jolpica.js',
  './js/api/openf1.js',
  './js/ui/offline-banner.js',
  './js/api/tracks.js',
  './js/data/circuits.js',
  './js/data/teams.js',
  './js/motion/animations.js',
  './js/ui/a11y.js',
  './js/ui/assets.js',
  './js/race-page.js',
  './js/ui/flags.js',
  './js/ui/favorites.js',
  './js/ui/preferences.js',
  './js/ui/track-dominance.js',
  './js/ui/championship-simulator.js',
  './js/ui/calendar.js',
  './js/ui/championship-chart.js',
  './js/ui/command-palette.js',
  './js/ui/formatters.js',
  './js/ui/hero.js',
  './js/ui/ics.js',
  './js/ui/speed-trace.js',
  './js/ui/standings.js',
  './js/ui/states.js',
  './js/ui/telemetry.js',
  './js/vendor/chart.umd.min.js',
  './js/vendor/gsap.min.js',
  './js/vendor/ScrollTrigger.min.js',
  './js/vendor/lenis.min.js',
  './manifest.webmanifest',
'./assets/icon-192.png',
'./assets/icon-512.png',
'./404.html',
'./js/config.js',];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_VERSION)
      .then((cache) => cache.addAll(PRECACHE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((key) => key !== CACHE_VERSION).map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Deixa pedidos externos (Jolpica, OpenF1, GitHub GeoJSON) para o cliente SWR
  if (url.origin !== self.location.origin) return;

  const isStaticMedia =
    url.pathname.includes('/assets/') ||
    url.pathname.endsWith('.woff2') ||
    url.pathname.endsWith('.png') ||
    url.pathname.endsWith('.svg');

  if (isStaticMedia) {
    event.respondWith(
      caches.match(request).then((cached) => {
        const networkPromise = fetch(request)
          .then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy));
            }
            return res;
          })
          .catch(() => cached);

        return cached || networkPromise;
      })
    );
    return;
  }

  // Network-first para HTML, CSS e JS: garante sempre codigo atualizado com fallback offline
  event.respondWith(
    fetch(request)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy));
        }
        return res;
      })
      .catch(() =>
        caches.match(request, { ignoreSearch: request.mode === 'navigate' }).then((cached) => {
          if (cached) return cached;
          if (request.mode === 'navigate') return caches.match('./index.html');
          return new Response('', { status: 503, statusText: 'Offline' });
        })
      )
  );
});