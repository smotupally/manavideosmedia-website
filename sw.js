// Mana Videos Media service worker (shell refreshed 2026-12-18).
// Minimal and safe: cache-first (with background refresh) for the static
// shell, network-first with cache fallback for pages. Cross-origin
// requests — Instagram embeds, Google Fonts, analytics — are never
// intercepted, and nothing here touches the hourly sync.
var CACHE = 'mvm-shell-v11';
var SAVED_CACHE = 'mvm-saved-v1'; // offline saved articles (cap 50, set by saved.js)
var SHELL = [
  '/',
  '/index.html',
  '/styles.css?v=20261223a',
  '/navfix.js',
  '/track.js?v=20261221a',
  '/chrome.js?v=20261221b',
  '/a11y.js?v=20261219a',
  '/lang.js?v=20261221b',
  '/search.js?v=20261221d',
  '/related.js?v=20261221c',
  '/top.js?v=20261218a',
  '/share.js?v=20261221d',
  '/print.js?v=20261218a',
  '/saved.js?v=20261221d',
  '/fontsize.js?v=20261221c',
  '/recent.js?v=20261221c',
  '/listen.js?v=20261221d',
  '/theme.js?v=20261221c',
  '/article.js?v=20261221a',
  '/weather.js?v=20261221b',
  '/digest.js?v=20261221a',
  '/saved.html',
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
        return (k === CACHE || k === SAVED_CACHE) ? null : caches.delete(k);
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

// Offline saved reading (2026-12-21): saved.js posts the saved
// article URLs (newest 50); cache exactly those, drop unsaved ones.
self.addEventListener('message', function (e) {
  if (!e.data || e.data.type !== 'MV_CACHE_SAVED') return;
  var urls = (e.data.urls || []).slice(0, 50);
  e.waitUntil(caches.open(SAVED_CACHE).then(function (c) {
    return c.keys().then(function (keys) {
      var keep = {};
      urls.forEach(function (u) { keep[new URL(u, self.location.origin).href] = true; });
      var deletions = keys.filter(function (req) { return !keep[req.url]; })
        .map(function (req) { return c.delete(req); });
      var additions = urls.map(function (u) {
        return c.match(u).then(function (hit) {
          if (hit) return null;
          return fetch(u).then(function (res) {
            if (res && res.ok) return c.put(u, res.clone());
          }).catch(function () {});
        });
      });
      return Promise.all(deletions.concat(additions));
    });
  }));
});
