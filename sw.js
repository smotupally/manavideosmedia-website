// Mana Videos Media service worker (2026-11-28).
// Minimal and safe: cache-first (with background refresh) for the static
// shell, network-first with cache fallback for pages. Cross-origin
// requests — Instagram embeds, Google Fonts, analytics — are never
// intercepted, and nothing here touches the hourly sync.
var CACHE = 'mvm-shell-v1';
var SHELL = [
  '/',
  '/index.html',
  '/styles.css?v=20261128a',
  '/manifest.json',
  '/apple-touch-icon.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) { return c.addAll(SHELL); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        return k === CACHE ? null : caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // embeds/fonts/analytics pass through
  var isShell = url.pathname === '/' || url.pathname === '/index.html' ||
    url.pathname.indexOf('/styles.css') === 0;
  if (isShell) {
    // Cache-first, refreshed in the background for the next visit.
    e.respondWith(caches.match(req).then(function (hit) {
      var net = fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); });
        return res;
      }).catch(function () { return hit; });
      return hit || net;
    }));
  } else {
    // Pages: network-first so news is never stale; cache is offline fallback.
    e.respondWith(fetch(req).then(function (res) {
      var copy = res.clone();
      caches.open(CACHE).then(function (c) { c.put(req, copy); });
      return res;
    }).catch(function () { return caches.match(req); }));
  }
});
