/*
 * Service worker — caching strategy
 *
 *  Request                          Strategy                 Why
 *  -------------------------------  -----------------------  -------------------------------------------
 *  /api/*  (BFF, auth)              network only             personal data must never be served stale
 *  RSC / prefetch requests          network only             tied to the current session
 *  /_next/static/*                  cache first              file names are content-hashed (immutable)
 *  images (icons, worker photos)    stale-while-revalidate   fast on slow networks, refreshed quietly
 *  page navigations                 network first            fresh when online; public pages kept for offline
 *  anything else offline            /offline.html
 *
 * Bump VERSION to drop old caches on the next visit.
 */
const VERSION = 'v1';
const STATIC_CACHE = `static-${VERSION}`;
const PAGE_CACHE = `pages-${VERSION}`;
const IMAGE_CACHE = `images-${VERSION}`;
const PRECACHE = ['/offline.html', '/icons/icon-192.png', '/icons/icon-512.png', '/manifest.webmanifest'];
/** Only pages that look the same for everyone are kept for offline use (no personal pages on shared phones). */
const PUBLIC_PAGE = /^\/($|search|workers\/)/;
const MAX_IMAGES = 80;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(STATIC_CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => !k.endsWith(VERSION)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;

  if (sameOrigin && url.pathname.startsWith('/api/')) return; // network only
  if (req.headers.get('RSC') || req.headers.get('Next-Router-Prefetch')) return; // network only

  if (sameOrigin && url.pathname.startsWith('/_next/static/')) {
    event.respondWith(cacheFirst(req, STATIC_CACHE));
    return;
  }
  if (req.destination === 'image') {
    event.respondWith(staleWhileRevalidate(req, IMAGE_CACHE));
    return;
  }
  if (req.mode === 'navigate') {
    event.respondWith(networkFirstPage(req, url));
  }
});

async function cacheFirst(req, cacheName) {
  const cached = await caches.match(req);
  if (cached) return cached;
  const res = await fetch(req);
  if (res.ok) (await caches.open(cacheName)).put(req, res.clone());
  return res;
}

async function staleWhileRevalidate(req, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(req);
  const network = fetch(req)
    .then(async (res) => {
      if (res.ok || res.type === 'opaque') {
        await cache.put(req, res.clone());
        const keys = await cache.keys();
        if (keys.length > MAX_IMAGES) await cache.delete(keys[0]);
      }
      return res;
    })
    .catch(() => cached);
  return cached || network;
}

async function networkFirstPage(req, url) {
  try {
    const res = await fetch(req);
    if (res.ok && PUBLIC_PAGE.test(url.pathname)) (await caches.open(PAGE_CACHE)).put(req, res.clone());
    return res;
  } catch {
    return (await caches.match(req)) || (await caches.match('/offline.html'));
  }
}
