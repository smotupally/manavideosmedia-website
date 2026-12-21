/* Mana Videos Media — TL;DR key points + image lightbox (2026-12-21).
   TL;DR is EXTRACTIVE only: bullets/sentences already in the
   article body, never generated facts. Hidden if <2 solid points. */
(function () {
  if (window.__mvArticle) return;
  window.__mvArticle = true;
  if (!/\/articles\//.test(location.pathname)) return;
  function lang() {
    try { return localStorage.getItem('mvLang') === 'te' ? 'te' : 'en'; }
    catch (e) { return 'en'; }
  }
  var T = {
    en: { key: 'Key Points', close: 'Close image', zoom: 'Tap to view full size' },
    te: { key: 'ముఖ్యాంశాలు', close: 'చిత్రం మూసివేయండి', zoom: 'పెద్దదిగా చూడటానికి నొక్కండి' }
  };
  var css = [
    '.mv-tldr{border:1px solid var(--gold);border-left:4px solid var(--gold);',
    'background:var(--card);border-radius:10px;padding:14px 18px;margin:16px 0}',
    '.mv-tldr h2{font-size:16px;margin:0 0 8px;color:var(--gold-light)}',
    '.mv-tldr ul{margin:0;padding-left:20px}.mv-tldr li{margin:4px 0;line-height:1.55}',
    '.article-image img,.article-body img{cursor:zoom-in}',
    '.mv-lightbox{position:fixed;inset:0;background:rgba(0,0,0,.92);z-index:10000;',
    'display:flex;flex-direction:column;align-items:center;justify-content:center;padding:20px}',
    '.mv-lightbox img{max-width:100%;max-height:82vh;object-fit:contain;border-radius:8px}',
    '.mv-lightbox figcaption{color:#e8ecf3;margin-top:12px;text-align:center;max-width:720px}',
    '.mv-lightbox-close{position:absolute;top:14px;right:14px;width:48px;height:48px;',
    'border-radius:50%;border:1px solid var(--gold);background:rgba(0,0,0,.6);color:#fff;',
    'font-size:22px;cursor:pointer}',
    '.mv-lightbox-close:focus-visible{outline:3px solid var(--gold);outline-offset:2px}',
    '@media print{.mv-tldr{border-color:#999}.mv-lightbox{display:none}}'
  ].join('');
  var style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  function clean(s) { return (s || '').replace(/\s+/g, ' ').trim(); }
  function trunc(s, n) {
    if (s.length <= n) return s;
    var cut = s.slice(0, n).rsplit ? s.slice(0, n) : s.slice(0, n);
    var i = cut.lastIndexOf(' ');
    return (i > 60 ? cut.slice(0, i) : cut) + '…';
  }
  function points(body, h1) {
    var out = [], seen = {};
    function add(s) {
      s = clean(s).replace(/^•\s*/, '');
      if (s.length < 35) return;
      var k = s.slice(0, 60).toLowerCase();
      if (seen[k] || (h1 && k === h1.slice(0, 60).toLowerCase())) return;
      if (/^follow @|share this|source:/i.test(s)) return;
      seen[k] = true;
      out.push(trunc(s, 190));
    }
    /* Roundups: the • story bullets are the key points. */
    body.querySelectorAll('p').forEach(function (p) {
      if (out.length >= 3) return;
      var strong = p.querySelector('strong');
      if (strong && clean(strong.textContent) === '•') add(p.textContent);
    });
    if (out.length >= 2) return out.slice(0, 3);
    /* Otherwise: first solid sentence of the first paragraphs. */
    out = []; seen = {};
    body.querySelectorAll('p').forEach(function (p) {
      if (out.length >= 3) return;
      if (p.closest('.ad-slot,.share')) return;
      var txt = clean(p.textContent);
      var m = txt.match(/^[^.!?]{35,}[.!?]/);
      add(m ? m[0] : txt);
    });
    return out;
  }

  function buildTldr() {
    var body = document.querySelector('.article-body');
    var page = document.querySelector('.article-page .container') ||
               document.querySelector('article .container');
    if (!body || !page || document.querySelector('.mv-tldr')) return;
    var h1 = clean((document.querySelector('h1') || {}).textContent);
    var pts = points(body, h1);
    if (pts.length < 2) return;
    var box = document.createElement('aside');
    box.className = 'mv-tldr';
    box.setAttribute('aria-label', T[lang()].key);
    var h = document.createElement('h2');
    h.textContent = T[lang()].key;
    var ul = document.createElement('ul');
    pts.forEach(function (p) {
      var li = document.createElement('li');
      li.textContent = p;
      ul.appendChild(li);
    });
    box.appendChild(h); box.appendChild(ul);
    var anchor = page.querySelector('.share-top') || page.querySelector('.article-image') || body;
    anchor.parentNode.insertBefore(box, anchor);
  }

  function buildLightbox() {
    var imgs = document.querySelectorAll('.article-image img, .article-body img');
    imgs.forEach(function (img) {
      if (img.closest('a') || img.classList.contains('brand-logo-img')) return;
      img.setAttribute('tabindex', '0');
      img.setAttribute('role', 'button');
      img.setAttribute('aria-label', (img.alt ? img.alt + ' — ' : '') + T[lang()].zoom);
      function open() {
        var last = document.activeElement;
        var fig = document.createElement('figure');
        fig.className = 'mv-lightbox';
        fig.setAttribute('role', 'dialog');
        fig.setAttribute('aria-modal', 'true');
        var big = document.createElement('img');
        big.src = img.currentSrc || img.src;
        big.alt = img.alt || '';
        var cap = document.createElement('figcaption');
        var capEl = img.closest('figure') &&
          img.closest('figure').querySelector('figcaption');
        cap.textContent = capEl ? clean(capEl.textContent) : (img.alt || '');
        var close = document.createElement('button');
        close.type = 'button';
        close.className = 'mv-lightbox-close';
        close.textContent = '✕';
        close.setAttribute('aria-label', T[lang()].close);
        fig.appendChild(big);
        if (cap.textContent) fig.appendChild(cap);
        fig.appendChild(close);
        function shut() {
          fig.remove();
          document.removeEventListener('keydown', onKey);
          if (last && last.focus) last.focus();
        }
        function onKey(e) { if (e.key === 'Escape') shut(); }
        close.addEventListener('click', shut);
        fig.addEventListener('click', function (e) { if (e.target === fig) shut(); });
        document.addEventListener('keydown', onKey);
        document.body.appendChild(fig);
        close.focus();
      }
      img.addEventListener('click', open);
      img.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); }
      });
    });
  }

  function init() { buildTldr(); buildLightbox(); }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else { init(); }
})();
