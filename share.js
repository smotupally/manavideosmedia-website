/* Mana Videos Media — reading time + native share (2026-12-18).
   Articles already ship static share rows (WhatsApp/X/Facebook/Copy,
   top + bottom) and a meta reading time, but that time was hardcoded
   (2 min statics / 3 min roundups). This recomputes it from the actual
   article body, keeps it correct in EN/తెలుగు, and adds a native
   Share button where the device supports it (mobile). Loaded via
   navfix.js on every page; no-ops off article pages. */
(function () {
  if (window.__mvShare) return;
  window.__mvShare = true;

  function isArticle() {
    return /\/articles\//.test(location.pathname) &&
      document.querySelector('.article-body');
  }
  function lang() {
    try { return localStorage.getItem('mvLang') === 'te' ? 'te' : 'en'; }
    catch (e) { return 'en'; }
  }

  function readingMinutes() {
    var body = document.querySelector('.article-body');
    if (!body) return null;
    var clone = body.cloneNode(true);
    clone.querySelectorAll('.ad-slot, script, style, aside').forEach(function (n) { n.remove(); });
    var words = (clone.textContent || '').trim().split(/\s+/).filter(Boolean).length;
    return Math.max(1, Math.round(words / 200));
  }

  var mins = null;
  function renderReadingTime() {
    if (mins === null) mins = readingMinutes();
    if (!mins) return;
    var te = lang() === 'te';
    var label = te ? mins + ' నిమిషాల చదువు' : mins + ' min read';
    document.querySelectorAll('.meta span').forEach(function (s) {
      if (/^\d+\s+(min read|నిమిషాల చదువు)$/.test(s.textContent.trim())) {
        if (s.textContent !== label) s.textContent = label;
        s.setAttribute('data-mv-readtime', String(mins));
      }
    });
  }

  function addNativeShare() {
    if (!navigator.share) return;
    document.querySelectorAll('.share-buttons').forEach(function (row) {
      if (row.querySelector('[data-share="native"]')) return;
      var b = document.createElement('button');
      b.className = 'share-btn native';
      b.setAttribute('data-share', 'native');
      b.setAttribute('aria-label', lang() === 'te' ? 'షేర్ చేయండి' : 'Share');
      b.textContent = lang() === 'te' ? 'షేర్' : 'Share';
      b.style.cssText = 'background:#0a1628;color:#f6dc8f;border:1px solid #d4af37;min-height:44px;display:inline-flex;align-items:center;';
      b.addEventListener('click', function () {
        if (window.mvTrack) mvTrack('share', { method: 'native' });
        navigator.share({ title: document.title, url: location.href }).catch(function () {});
      });
      row.appendChild(b);
    });
  }

  function ensureShareRow() {
    if (document.querySelector('.share-buttons')) return;
    var body = document.querySelector('.article-body');
    if (!body) return;
    var url = encodeURIComponent(location.href), title = encodeURIComponent(document.title);
    var wrap = document.createElement('div');
    wrap.className = 'share';
    wrap.innerHTML = '<div class="share-buttons"><span class="share-label">Share this story:</span>' +
      '<a class="share-btn whatsapp" target="_blank" rel="noopener" aria-label="Share on WhatsApp" href="https://wa.me/?text=' + title + '%20' + url + '">WhatsApp</a>' +
      '<a class="share-btn x" target="_blank" rel="noopener" aria-label="Share on X" href="https://twitter.com/intent/tweet?text=' + title + '&url=' + url + '">X</a>' +
      '<a class="share-btn facebook" target="_blank" rel="noopener" aria-label="Share on Facebook" href="https://www.facebook.com/sharer/sharer.php?u=' + url + '">Facebook</a></div>';
    body.parentNode.insertBefore(wrap, body.nextSibling);
  }

  function run() {
    document.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('.share-btn');
      if (b && window.mvTrack) {
        mvTrack('share', { method: (b.className.match(/whatsapp|x|facebook|copy/) || ['link'])[0] });
      }
    });
    if (!isArticle()) return;
    ensureShareRow();
    renderReadingTime();
    addNativeShare();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
  else run();
  /* Re-render the reading-time label when the EN/తెలుగు toggle flips. */
  new MutationObserver(function () { renderReadingTime(); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
})();
