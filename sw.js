// Mana Videos Media service worker (shell refreshed 2026-12-18).
// Minimal and safe: cache-first (with background refresh) for the static
// shell, network-first with cache fallback for pages. Cross-origin
// requests — Instagram embeds, Google Fonts, analytics — are never
// intercepted, and nothing here touches the hourly sync.
var CACHE = 'mvm-shell-v6';
var SHELL = [
  '/',
  '/index.html',
  '/styles.css?v=20261129a',
  '/navfix.js',
  '/chrome.js?v=20261221a',
  '/a11y.js?v=20261219a',
  '/lang.js?v=20261221a',
  '/search.js?v=20261221a',
  '/related.js?v=20261221a',
  '/top.js?v=20261218a',
  '/share.js?v=20261218a',
  '/print.js?v=20261218a',
  '/saved.js?v=20261218a',
  '/fontsize.js?v=20261218a',
  '/recent.js?v=20261221a',
  '/install.js',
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
    /\.(css|js)$/.test(url.pathname);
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
