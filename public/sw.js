/*
 * World of Stone service worker.
 * Keeps the showroom and catalogue usable on weak signal in the workshop.
 * - Pages (showroom, catalogue, products): network first, saved copy if the network is slow or gone.
 * - Next.js build files: cached for good (their names change with each deploy).
 * - Photos: saved copy first, refreshed in the background.
 * Never touches /api, /admin data calls or anything that isn't a plain GET, so quotes,
 * invoices and sign-in always go to the server.
 */
const VERSION = 'wos-v1';
const PAGES = `${VERSION}-pages`;
const STATIC = `${VERSION}-static`;
const PHOTOS = `${VERSION}-photos`;
const MAX_PHOTOS = 250;
const PAGE_TIMEOUT_MS = 3500;

const OFFLINE_PAGES = ['/showroom', '/catalog'];
const PAGE_PATHS = [/^\/showroom(\/|$)/, /^\/catalog(\/|$)/, /^\/product\//, /^\/projects(\/|$)/, /^\/$/];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(PAGES)
      .then((c) => c.addAll(OFFLINE_PAGES))
      .catch(() => {})
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

function isPhoto(url) {
  return url.hostname === 'imagedelivery.net' || url.pathname.startsWith('/_next/image') || /\.(png|jpe?g|webp|avif)$/i.test(url.pathname);
}

async function trimPhotos() {
  const cache = await caches.open(PHOTOS);
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - MAX_PHOTOS; i++) await cache.delete(keys[i]);
}

async function networkFirst(request) {
  const cache = await caches.open(PAGES);
  const network = fetch(request).then((res) => {
    if (res.ok) cache.put(request, res.clone());
    return res;
  });
  const timeout = new Promise((resolve) => setTimeout(() => resolve(null), PAGE_TIMEOUT_MS));
  try {
    const fast = await Promise.race([network, timeout]);
    if (fast) return fast;
    const saved = await cache.match(request, { ignoreSearch: true });
    return saved || (await network);
  } catch {
    const saved = await cache.match(request, { ignoreSearch: true });
    if (saved) return saved;
    const showroom = await cache.match('/showroom');
    if (showroom && new URL(request.url).pathname.startsWith('/showroom')) return showroom;
    return new Response('<h1>No signal</h1><p>This page has not been saved on this phone yet. Open the Showroom while you have signal to save it.</p>', { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
  }
}

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const saved = await cache.match(request);
  if (saved) return saved;
  const res = await fetch(request);
  if (res.ok) cache.put(request, res.clone());
  return res;
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(PHOTOS);
  const saved = await cache.match(request);
  const refresh = fetch(request)
    .then((res) => {
      if (res.ok || res.type === 'opaque') {
        cache.put(request, res.clone()).then(trimPhotos);
      }
      return res;
    })
    .catch(() => saved);
  return saved || refresh;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  if (url.origin === self.location.origin) {
    if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/admin') || url.pathname.startsWith('/quote/') || url.pathname.startsWith('/invoice/')) return;
    if (url.pathname.startsWith('/_next/static/')) return event.respondWith(cacheFirst(request, STATIC));
    if (isPhoto(url)) return event.respondWith(staleWhileRevalidate(request));
    if (request.mode === 'navigate' && PAGE_PATHS.some((re) => re.test(url.pathname))) return event.respondWith(networkFirst(request));
    return;
  }

  if (isPhoto(url)) event.respondWith(staleWhileRevalidate(request));
});

/** The showroom's "Save for no signal" button sends the pages and photos to keep. */
self.addEventListener('message', (event) => {
  const data = event.data || {};
  if (data.type !== 'SAVE_OFFLINE') return;
  const pages = (data.pages || []).filter((p) => typeof p === 'string' && p.startsWith('/'));
  const photos = (data.photos || []).filter((p) => typeof p === 'string').slice(0, MAX_PHOTOS);
  event.waitUntil(
    (async () => {
      const pageCache = await caches.open(PAGES);
      const photoCache = await caches.open(PHOTOS);
      let done = 0;
      const total = pages.length + photos.length;
      const report = () => event.source && event.source.postMessage({ type: 'SAVE_PROGRESS', done, total });
      for (const p of pages) {
        try {
          const res = await fetch(p, { credentials: 'same-origin' });
          if (res.ok) await pageCache.put(p, res);
        } catch {}
        done++;
        report();
      }
      for (const src of photos) {
        try {
          const url = new URL(src, self.location.origin);
          const sameOrigin = url.origin === self.location.origin;
          const res = await fetch(url.href, sameOrigin ? {} : { mode: 'no-cors' });
          if (res.ok || res.type === 'opaque') await photoCache.put(url.href, res);
        } catch {}
        done++;
        if (done % 5 === 0 || done === total) report();
      }
      if (event.source) event.source.postMessage({ type: 'SAVE_DONE', done, total });
    })(),
  );
});
