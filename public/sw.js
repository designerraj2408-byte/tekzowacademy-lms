/*
 * Tekzow Academy service worker.
 *
 * Deliberately conservative because the app shows private learner data:
 *  - Pages (HTML) are never cached. Navigations go to the network; if the
 *    device is offline, the pre-cached /offline page is shown instead.
 *  - Only Next.js build assets (/_next/static, content-hashed and immutable),
 *    icons and fonts are cached, so repeat visits load faster.
 *  - API routes, auth, server actions, Supabase and YouTube are untouched.
 * Bump VERSION to drop old caches after changing this file.
 */
const VERSION = "v2";
const STATIC_CACHE = `tekzow-static-${VERSION}`;
const OFFLINE_CACHE = `tekzow-offline-${VERSION}`;
const OFFLINE_URL = "/offline";
const PRECACHE = [OFFLINE_URL, "/brand/illustrations/offline.webp", "/icons/icon-192.png", "/icons/icon-512.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(OFFLINE_CACHE)
      .then((cache) => cache.addAll(PRECACHE.map((url) => new Request(url, { cache: "reload" }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith("tekzow-") && k !== STATIC_CACHE && k !== OFFLINE_CACHE)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

function isStaticAsset(url) {
  return (
    url.origin === self.location.origin &&
    (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/") || url.pathname === "/favicon.ico")
  );
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);

  // Page navigations: network only, offline page as fallback. Never cached.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => (await caches.match(OFFLINE_URL)) || Response.error()),
    );
    return;
  }

  // Offline illustration: served from the offline cache when the network fails.
  if (url.origin === self.location.origin && url.pathname === "/brand/illustrations/offline.webp") {
    event.respondWith(fetch(request).catch(async () => (await caches.match(request)) || Response.error()));
    return;
  }

  // Immutable build assets: cache first.
  if (isStaticAsset(url)) {
    event.respondWith(
      caches.open(STATIC_CACHE).then(async (cache) => {
        const hit = await cache.match(request);
        if (hit) return hit;
        const res = await fetch(request);
        if (res.ok && res.type === "basic") cache.put(request, res.clone());
        return res;
      }),
    );
  }
  // Everything else: default browser behaviour.
});
