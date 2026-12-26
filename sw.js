/**
 * Service Worker — Doc, Make It Wild! (v0.7.0 / dmiw-v0.7.0)
 * Network-first with offline cache fallback for same-origin static assets.
 * Bypasses non-GET, cross-origin, version.json, /auth/, and /rest/ requests.
 */

const CACHE_NAME = 'dmiw-v0.7.0';
const CACHE_PREFIX = 'dmiw-';

const PRECACHE_URLS = [
  './',
  './index.html',
  './donate-qr.jpg',
  './manifest.webmanifest',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './src/core/paper-base.css',
  './src/core/paper-base.css?v=0.7.0',
  './src/paper.css',
  './src/paper.css?v=0.7.0',
  './src/main.js',
  './src/main.js?v=0.7.0',
  './src/dialogue.js',
  './src/character-gen.js',
  './src/consult-svg.js',
  './src/supply-svg.js',
  './src/treatment-svg.js',
  './src/laser-svg.js',
  './src/mask-svg.js',
  './src/whiten-svg.js',
  './src/lift-svg.js',
  './src/hair-svg.js',
  './src/brow-svg.js',
  './src/lip-svg.js',
  './src/engine.js',
  './src/save.js',
  './src/cloud-config.js',
  './src/cloud-save.js',
  './src/cloud-ui.js',
  './src/raid-online.js',
  './src/raid-engine.js',
  './src/raid-svg.js',
  './src/raid-ui.js',
  './src/analytics.js',
  './src/data-store.js',
  './src/clinic-svg.js',
  './src/face-svg.js',
  './src/person-svg.js',
  './src/visitors.js',
  './src/tap-guard.js',
  './src/coach.js',
  './src/minigames.js',
  './src/ui-icons.js',
  './src/audio.js',
  './src/notices.js',
  './src/guide.js',
  './src/goals.js',
  './src/ui.js',
  './data/buildings.json',
  './data/treatments.json',
  './data/supplies.json',
  './data/clients.json',
  './data/archetypes.json',
  './data/consult-topics.json',
  './data/staff.json',
  './data/reviews.json',
  './data/goals.json',
  './data/achievements.json',
  './data/extras.json',
  './data/raids.json',
  './data/whatsNew.json',
];

function isBypassRequest(request, url) {
  if (!request || request.method !== 'GET') return true;
  if (!url || url.origin !== self.location.origin) return true;
  const path = url.pathname.toLowerCase();
  if (path.endsWith('/version.json') || path === 'version.json') return true;
  if (path.includes('/auth/') || path.includes('/rest/')) return true;
  return false;
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await Promise.allSettled(
        PRECACHE_URLS.map(async (relUrl) => {
          try {
            const req = new Request(relUrl, { cache: 'reload' });
            const res = await fetch(req);
            if (res && res.ok) await cache.put(relUrl, res.clone());
          } catch {}
        })
      );
    }).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys
        .filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME)
        .map((k) => caches.delete(k))
    )).then(() => self.clients.claim()).catch(() => {})
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }
  if (isBypassRequest(request, url)) return;

  event.respondWith((async () => {
    try {
      const networkRes = await fetch(request);
      if (networkRes && networkRes.ok && networkRes.type === 'basic') {
        const clone = networkRes.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(request, clone)).catch(() => {});
      }
      return networkRes;
    } catch {
      const cached = await caches.match(request);
      if (cached) return cached;
      return caches.match('./index.html');
    }
  })());
});
