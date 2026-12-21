/* Mana Videos service worker — offline shell, always fresh when online */
var CACHE = "manavideos-v8";
var SHELL = [
  "/", "/watch", "/kids", "/learn", "/play", "/studio",
  "/kathalu", "/history", "/music", "/kitchen", "/beauty", "/automotive", "/devops", "/dj", "/horoscope", "/calendar",
  "/styles.css", "/app.js", "/data.js", "/sd.js",
  "/kids-audio.js", "/phrase-audio.js", "/twister-audio.js", "/proverb-audio.js", "/family-audio.js", "/words-audio.js",
  "/favicon.svg", "/icon-192.png", "/icon-512.png", "/manifest.json"
];
self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(CACHE)
      .then(function (c) { return c.addAll(SHELL); })
      .then(function () { return self.skipWaiting(); })
  );
});
self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});
self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return; /* Instagram embeds: network only */
  e.respondWith(
    fetch(req).then(function (res) {
      var copy = res.clone();
      caches.open(CACHE).then(function (c) { c.put(req, copy); });
      return res;
    }).catch(function () {
      return caches.match(req, { ignoreSearch: true }).then(function (hit) {
        return hit || caches.match("/");
      });
    })
  );
});
