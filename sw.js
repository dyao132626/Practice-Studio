// Armonía — Full Offline Service Worker (PWA)
// Pre-caches the entire app shell, local Verovio WASM, Chopin .krn scores,
// and all 74 Pas de Deux clean-scan PNGs so the app works 100% offline.

const CACHE_NAME = 'armonia-offline-v4';

const CORE_ASSETS = [
  './',
  './index.html',
  './styles.css?v=32',
  './favicon.svg',
  './apple-touch-icon.png',
  './manifest.webmanifest',
  './vendor/verovio-toolkit-wasm.js',
  './js/app.js?v=40',
  './js/pieces.js?v=34',
  './js/kernSlicer.js?v=2',
  './js/meiSlicer.js?v=1',
  './js/metronome.js?v=2',
  './js/storage.js?v=4',
  './js/cloudSync.js?v=4',
  './js/cloudConfig.js?v=4',
  './data/op10_no1.krn',
  './data/op25_no11.krn',
  './data/fur_elise.mei',
  './data/pas_de_deux/manifest.json',
];

// All 74 Pas de Deux measure PNGs (cached in background during install)
const PAS_IMAGES = Array.from({ length: 74 }, (_, i) => {
  const num = String(i + 1).padStart(2, '0');
  return `./data/pas_de_deux/m${num}.png?v=4`;
});

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      // Cache critical app shell & Verovio WASM first
      await cache.addAll(CORE_ASSETS);
      // Cache all 74 Pas de Deux measure PNGs in small parallel batches
      const batchSize = 10;
      for (let i = 0; i < PAS_IMAGES.length; i += batchSize) {
        const slice = PAS_IMAGES.slice(i, i + batchSize);
        await Promise.allSettled(slice.map((url) => cache.add(url)));
      }
    }).then(() => self.skipWaiting())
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
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Never intercept Supabase API calls — let them go straight to network
  if (url.hostname.endsWith('.supabase.co')) return;

  // Cache-first for same-origin app assets & scores (instant offline load!)
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(req, { ignoreSearch: false }).then((cached) => {
        if (cached) return cached;
        return caches.match(req, { ignoreSearch: true }).then((looseCached) => {
          if (looseCached && !navigator.onLine) return looseCached;
          return fetch(req).then((resp) => {
            if (resp && resp.ok) {
              const copy = resp.clone();
              caches.open(CACHE_NAME).then((c) => c.put(req, copy));
            }
            return resp;
          }).catch(() => looseCached || caches.match('./index.html'));
        });
      })
    );
    return;
  }

  // Stale-while-revalidate for Google Fonts so typography works offline once visited
  if (url.hostname.includes('fonts.googleapis.com') || url.hostname.includes('fonts.gstatic.com')) {
    event.respondWith(
      caches.match(req).then((cached) => {
        const net = fetch(req).then((resp) => {
          if (resp && resp.ok) {
            const copy = resp.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy));
          }
          return resp;
        }).catch(() => cached);
        return cached || net;
      })
    );
  }
});
