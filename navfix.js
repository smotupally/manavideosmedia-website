/* Mana Videos Media — menu + ticker fixes (2026-11-29).
   1) An open News/Services menu closes when tapping anywhere outside the
      nav, or on Escape.
   2) The bottom ticker (and the install banner) stay pinned to the visible
      screen bottom while scrolling on iPhone/iPad, where resizing browser
      chrome makes plain position:fixed bars ride up the page. */
(function () {
  function closeMenus() {
    document.querySelectorAll('input[name="mnav"]').forEach(function (i) { i.checked = false; });
  }
  document.addEventListener('click', function (e) {
    if (!e.target || !e.target.closest || !e.target.closest('.mainnav')) closeMenus();
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenus(); });

  var vv = window.visualViewport;
  if (!vv) return;
  function pin() {
    var delta = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
    var t = document.getElementById('news-ticker');
    if (t) t.style.bottom = delta + 'px';
    var b = document.getElementById('mv-install');
    if (b) b.style.bottom = (44 + delta) + 'px';
  }
  vv.addEventListener('resize', pin);
  vv.addEventListener('scroll', pin);
  window.addEventListener('load', pin);
  setTimeout(pin, 1600);
  setTimeout(pin, 4500);
  pin();
})();

/* Site-wide header search (2026-12-18): navfix.js is the one script every
   page (root + articles) already loads, so it pulls in search.js — the
   Search button + EN | తెలుగు toggle appear in the header everywhere
   without editing 320+ article files. Bump the ?v= when either changes. */
(function () {
  ['/track.js?v=20261221a', '/chrome.js?v=20261221b', '/a11y.js?v=20261219a', '/lang.js?v=20261221b', '/search.js?v=20261221d', '/related.js?v=20261221c', '/top.js?v=20261218a', '/share.js?v=20261221d', '/print.js?v=20261218a', '/saved.js?v=20261221d', '/fontsize.js?v=20261221c', '/recent.js?v=20261221c', '/listen.js?v=20261221d', '/theme.js?v=20261221c', '/article.js?v=20261221a', '/weather.js?v=20261221b', '/digest.js?v=20261221a'].forEach(function (src) {
    var s = document.createElement('script');
    s.src = src;
    s.defer = true;
    document.head.appendChild(s);
  });
})();
