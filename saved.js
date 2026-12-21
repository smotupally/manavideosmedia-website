/* Mana Videos Media — save/bookmark articles (2026-12-18).
   Bookmark button on articles (in the share rows) and on story cards;
   a Saved link with count in the header; the reading list lives in
   localStorage (mvSaved) — no account, nothing leaves the browser.
   /saved renders the list with remove + clear-all. Loaded via
   navfix.js on every page; labels follow the EN | తెలుగు toggle. */
(function () {
  if (window.__mvSaved) return;
  window.__mvSaved = true;
  var KEY = 'mvSaved';

  function lang() {
    try { return localStorage.getItem('mvLang') === 'te' ? 'te' : 'en'; }
    catch (e) { return 'en'; }
  }
  var T = {
    en: { save: 'Save', saved: 'Saved', saveAria: 'Save this story',
      unsaveAria: 'Remove from saved stories', savedLink: 'Saved stories',
      all: 'All', empty: 'No saved stories yet. Tap Save on any story and it will wait for you here.',
      clear: 'Clear all', remove: 'Remove',
      note: 'Saved on this device only — no account needed. Saved stories are kept for offline reading.', offline: 'Offline available' },
    te: { save: 'సేవ్ చేయండి', saved: 'సేవ్ అయింది', saveAria: 'ఈ వార్తను సేవ్ చేయండి',
      unsaveAria: 'సేవ్ చేసిన వాటి నుంచి తీసేయండి', savedLink: 'సేవ్ చేసిన వార్తలు',
      all: 'అన్నీ', empty: 'ఇంకా సేవ్ చేసిన వార్తలు లేవు. ఏ వార్తకైనా సేవ్ నొక్కితే అది ఇక్కడ ఉంటుంది.',
      clear: 'అన్నీ తీసేయండి', remove: 'తీసేయండి',
      note: 'ఈ ఫోన్/కంప్యూటర్‌లోనే ఉంటుంది — అకౌంట్ అక్కర్లేదు. సేవ్ చేసిన వార్తలు ఆఫ్‌లైన్‌లో కూడా చదవచ్చు.', offline: 'ఆఫ్‌లైన్‌లో ఉంది' }
  };
  function t() { return T[lang()]; }

  function load() {
    try {
      var a = JSON.parse(localStorage.getItem(KEY) || '[]');
      return Array.isArray(a) ? a.filter(function (x) { return x && x.url && x.title; }) : [];
    } catch (e) { return []; }
  }
  function store(a) {
    try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) {}
  }
  // Offline saved reading (2026-12-21): tell the service worker to
  // cache saved articles (newest 50) in its saved cache; unsaving
  // removes them. No-op when no SW controls the page yet.
  function syncOffline() {
    if (!('serviceWorker' in navigator)) return;
    var urls = load().slice(0, 50).map(function (x) { return norm(x.url); });
    navigator.serviceWorker.ready.then(function (reg) {
      var target = navigator.serviceWorker.controller || reg.active;
      if (target) target.postMessage({ type: 'MV_CACHE_SAVED', urls: urls });
    }).catch(function () {});
  }
  function norm(url) {
    try {
      var u = new URL(url, location.origin);
      return u.pathname.replace(/\.html$/, '');
    } catch (e) { return url; }
  }
  function isSaved(url) {
    var n = norm(url);
    return load().some(function (x) { return norm(x.url) === n; });
  }
  /* Auto-tags (2026-12-21): category + topic matching on title/url.
     Existing mvSaved entries without tags are tagged on the fly. */
  function tagsFor(item) {
    var tags = [];
    var cat = (item.cat || '').toLowerCase();
    if (/visa|వీసా/.test(cat)) tags.push('Visa');
    else if (/politic|రాజకీయ/.test(cat)) tags.push('Politics');
    else if (/nri|ఎన్నారై/.test(cat)) tags.push('NRI Hub');
    else if (/community|కమ్యూనిటీ/.test(cat)) tags.push('Community');
    var hay = (item.title + ' ' + item.url).toLowerCase();
    if (/h-1b|h1b/.test(hay)) tags.push('H-1B');
    if (/(?<![a-z])opt(?![a-z])|stem opt/.test(hay)) tags.push('OPT');
    if (/houston/.test(hay)) tags.push('Houston');
    return tags;
  }
  function toggle(item) {
    var a = load(), n = norm(item.url);
    var i = a.findIndex(function (x) { return norm(x.url) === n; });
    if (i >= 0) { a.splice(i, 1); if (window.mvTrack) mvTrack('unsave'); }
    else { a.unshift({ url: n, title: item.title, date: item.date || '',
      cat: item.cat || '', tags: tagsFor(item), savedAt: Date.now() });
      if (window.mvTrack) mvTrack('save'); }
    store(a.slice(0, 200));
    syncOffline();
    refresh();
  }

  var css = [
    '.mv-save-btn{display:inline-flex;align-items:center;gap:6px;min-height:44px;',
    'padding:8px 14px;border-radius:999px;border:1px solid #d4af37;background:transparent;',
    'color:var(--gold-light);font:600 14px "Noto Sans","Noto Sans Telugu",sans-serif;cursor:pointer}',
    '.mv-save-btn svg{width:16px;height:16px;flex:0 0 auto}',
    '.mv-save-btn[aria-pressed="true"]{background:#d4af37;color:#0a1628}',
    '.mv-save-btn:focus-visible,.mv-saved-link:focus-visible{outline:3px solid var(--gold-light);outline-offset:2px}',
    '.card .mv-save-btn{margin-top:10px}',
    '.mv-saved-link{display:inline-flex;align-items:center;gap:6px;min-height:44px;',
    'margin-left:10px;padding:7px 12px;border:1px solid #d4af37;border-radius:999px;',
    'color:var(--gold-light);font:600 14px "Noto Sans","Noto Sans Telugu",sans-serif;text-decoration:none}',
    '.mv-saved-link svg{width:16px;height:16px}',
    '.mv-saved-count{background:#d4af37;color:#0a1628;border-radius:999px;',
    'min-width:22px;text-align:center;padding:1px 6px;font-size:12.5px;font-weight:800}',
    '@media (max-width:640px){.mv-saved-link{padding:7px 9px;margin-left:6px}',
    '.mv-saved-link .mv-saved-label{display:none}}',
    '.mv-saved-list{list-style:none;margin:0;padding:0}',
    '.mv-saved-item{display:flex;gap:12px;align-items:center;justify-content:space-between;',
    'border-top:1px solid var(--border);padding:14px 6px}',
    '.mv-saved-item a{color:var(--text);font-weight:600;line-height:1.45;text-decoration:none}',
    '.mv-saved-item a:hover{color:var(--gold-light)}',
    '.mv-saved-meta{display:block;color:#d4af37;font-size:13px;margin-top:3px;font-weight:400}',
    '.mv-saved-remove{flex:0 0 auto;min-height:44px;padding:8px 14px;border-radius:999px;',
    'border:1px solid var(--border);background:transparent;color:var(--muted);cursor:pointer;',
    'font:600 14px "Noto Sans","Noto Sans Telugu",sans-serif}',
    '.mv-saved-tags{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 14px}',
    '.mv-saved-tag{min-height:40px;padding:7px 13px;border-radius:999px;border:1px solid var(--border);background:transparent;color:var(--text);cursor:pointer;font:600 13px "Noto Sans","Noto Sans Telugu",sans-serif}',
    '.mv-saved-tag[aria-pressed="true"]{background:#d4af37;border-color:#d4af37;color:#0a1628}',
    '.mv-saved-clear{min-height:44px;padding:8px 16px;border-radius:999px;margin-top:18px;',
    'border:1px solid #d4af37;background:transparent;color:var(--gold-light);cursor:pointer;',
    'font:600 14px "Noto Sans","Noto Sans Telugu",sans-serif}'
  ].join('');

  var ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
    'stroke-width="2.2" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M6 3h12v18l-6-4.5L6 21z"></path></svg>';

  function makeBtn(item, extraClass) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'mv-save-btn' + (extraClass ? ' ' + extraClass : '');
    b.dataset.mvUrl = norm(item.url);
    b.innerHTML = ICON + '<span></span>';
    b.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation(); toggle(item);
    });
    paintBtn(b);
    return b;
  }
  function paintBtn(b) {
    var on = isSaved(b.dataset.mvUrl);
    b.setAttribute('aria-pressed', String(on));
    b.setAttribute('aria-label', on ? t().unsaveAria : t().saveAria);
    var sp = b.querySelector('span'), txt = on ? t().saved : t().save;
    if (sp.textContent !== txt) sp.textContent = txt;
  }

  function headerLink() {
    var nav = document.querySelector('.mainnav');
    if (!nav || nav.querySelector('.mv-saved-link')) return;
    var container = nav.querySelector('.container') || nav;
    var a = document.createElement('a');
    a.className = 'mv-saved-link';
    a.href = '/saved';
    a.innerHTML = ICON + '<span class="mv-saved-label"></span>' +
      '<span class="mv-saved-count" hidden></span>';
    container.appendChild(a);
  }
  function paintHeader() {
    var a = document.querySelector('.mv-saved-link');
    if (!a) return;
    var n = load().length;
    var lbl = a.querySelector('.mv-saved-label');
    if (lbl.textContent !== t().savedLink) lbl.textContent = t().savedLink;
    var aria = t().savedLink + (n ? ' (' + n + ')' : '');
    if (a.getAttribute('aria-label') !== aria) a.setAttribute('aria-label', aria);
    var c = a.querySelector('.mv-saved-count');
    c.hidden = n === 0;
    c.textContent = String(n);
  }

  function articleButtons() {
    if (!/\/articles\//.test(location.pathname)) return;
    var h1 = document.querySelector('.article-page h1, article h1, h1');
    if (!h1) return;
    var meta = document.querySelector('.article-page .meta span, .meta span');
    var pill = document.querySelector('.article-page .pill, .pill');
    var item = { url: location.pathname, title: h1.textContent.trim(),
      date: meta ? meta.textContent.trim() : '',
      cat: pill ? pill.textContent.trim() : '' };
    document.querySelectorAll('.share-buttons').forEach(function (row) {
      if (!row.querySelector('.mv-save-btn')) row.appendChild(makeBtn(item));
    });
  }

  function cardButtons() {
    document.querySelectorAll('.card').forEach(function (card) {
      if (card.querySelector('.mv-save-btn')) return;
      var link = card.querySelector('h3 a[href*="articles/"], h2 a[href*="articles/"]');
      if (!link) return;
      var meta = card.querySelector('.meta span');
      var pill = card.querySelector('.pill');
      var item = { url: link.getAttribute('href'), title: link.textContent.trim(),
        date: meta ? meta.textContent.trim() : '',
        cat: pill ? pill.textContent.trim() : '' };
      (card.querySelector('.body') || card).appendChild(makeBtn(item));
    });
  }

  var lastSig = '', activeTag = '';
  function renderSavedPage() {
    var host = document.getElementById('mv-saved-list');
    if (!host) return;
    var sig = lang() + '|' + activeTag + '|' + load().map(function (x) { return x.url; }).join(',');
    if (sig === lastSig && host.childNodes.length) return;
    lastSig = sig;
    var items = load();
    host.innerHTML = '';
    var note = document.getElementById('mv-saved-note');
    if (note && note.textContent !== t().note) note.textContent = t().note;
    if (!items.length) {
      var p = document.createElement('p');
      p.className = 'mv-saved-empty';
      p.textContent = t().empty;
      host.appendChild(p);
      return;
    }
    var counts = {};
    items.forEach(function (x) {
      (x.tags || tagsFor(x)).forEach(function (tg) { counts[tg] = (counts[tg] || 0) + 1; });
    });
    var tagNames = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; });
    if (tagNames.length) {
      var bar = document.createElement('div');
      bar.className = 'mv-saved-tags';
      ['' ].concat(tagNames).forEach(function (tg) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'mv-saved-tag';
        b.setAttribute('aria-pressed', String(activeTag === tg));
        b.textContent = tg ? tg + ' (' + counts[tg] + ')' : t().all + ' (' + items.length + ')';
        b.addEventListener('click', function () { activeTag = tg; lastSig = ''; renderSavedPage(); });
        bar.appendChild(b);
      });
      host.appendChild(bar);
    }
    var shown = activeTag ? items.filter(function (x) {
      return (x.tags || tagsFor(x)).indexOf(activeTag) !== -1; }) : items;
    var ul = document.createElement('ul');
    ul.className = 'mv-saved-list';
    shown.forEach(function (x) {
      var li = document.createElement('li');
      li.className = 'mv-saved-item';
      var a = document.createElement('a');
      a.href = x.url;
      a.textContent = x.title;
      var meta = document.createElement('span');
      meta.className = 'mv-saved-meta';
      meta.textContent = [x.cat, x.date].concat(x.tags || tagsFor(x)).filter(Boolean).join(' • ');
      a.appendChild(meta);
      if ('caches' in window) {
        caches.match(x.url).then(function (hit) {
          if (!hit) return;
          var badge = document.createElement('span');
          badge.className = 'mv-saved-meta mv-offline-badge';
          badge.textContent = '✓ ' + t().offline;
          a.appendChild(badge);
        }).catch(function () {});
      }
      var rm = document.createElement('button');
      rm.type = 'button';
      rm.className = 'mv-saved-remove';
      rm.textContent = t().remove;
      rm.setAttribute('aria-label', t().remove + ': ' + x.title);
      rm.addEventListener('click', function () { toggle(x); });
      li.appendChild(a); li.appendChild(rm);
      ul.appendChild(li);
    });
    host.appendChild(ul);
    var clear = document.createElement('button');
    clear.type = 'button';
    clear.className = 'mv-saved-clear';
    clear.textContent = t().clear;
    clear.addEventListener('click', function () { store([]); syncOffline(); refresh(); });
    host.appendChild(clear);
  }

  function refresh() {
    document.querySelectorAll('.mv-save-btn').forEach(paintBtn);
    paintHeader();
    renderSavedPage();
  }

  function run() {
    var style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);
    headerLink();
    articleButtons();
    cardButtons();
    syncOffline();
    refresh();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
  else run();
  /* Labels follow the EN | తెలుగు toggle; other tabs stay in sync. */
  new MutationObserver(refresh)
    .observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  window.addEventListener('storage', function (e) { if (e.key === KEY) refresh(); });
})();
