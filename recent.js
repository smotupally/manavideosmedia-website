/* Recently viewed / Continue reading (2026-12-21).
   Client-side only: article views are kept in localStorage
   (mvRecent, max 12, newest first). A strip renders on the homepage
   and Saved page; hidden when empty. Clear + per-item remove. */
(function () {
  if (window.__mvRecent) return;
  window.__mvRecent = true;
  var KEY = 'mvRecent';
  function load() {
    try { return JSON.parse(localStorage.getItem(KEY) || '[]'); }
    catch (e) { return []; }
  }
  function save(list) {
    try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, 12))); }
    catch (e) {}
  }
  function esc(s) {
    return String(s || '').replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* Record article views. */
  if (/^\/articles\//.test(location.pathname)) {
    var h1 = document.querySelector('h1');
    if (h1 && h1.textContent.trim()) {
      var url = location.pathname.replace(/\.html$/, '');
      var list = load().filter(function (x) { return x.u !== url; });
      var meta = document.querySelector('.meta');
      var date = meta ? (meta.textContent.match(/\d{4}-\d{2}-\d{2}|\d{2}\/\d{2}\/\d{4}/) || [''])[0] : '';
      list.unshift({ u: url, t: h1.textContent.trim(), d: date });
      save(list);
    }
    return;
  }

  var isHome = location.pathname === '/' || location.pathname === '/index.html' ||
    location.pathname === '/index';
  var isSaved = /^\/(saved|saved\.html)$/.test(location.pathname);
  if (!isHome && !isSaved) return;
  var items = load();
  if (!items.length) return;

  var css = [
    '.mv-recent{padding:26px 0 6px}',
    '.mv-recent-head{display:flex;align-items:center;justify-content:space-between;gap:12px}',
    '.mv-recent-head h2{margin:0}',
    '.mv-recent-clear{background:transparent;border:1px solid var(--border);color:var(--muted);',
    'border-radius:999px;padding:7px 14px;min-height:40px;font:600 13px "Noto Sans",sans-serif;cursor:pointer}',
    '.mv-recent-clear:hover{border-color:#d4af37;color:#d4af37}',
    '.mv-recent-row{display:flex;gap:12px;overflow-x:auto;padding:14px 2px 18px;',
    '-webkit-overflow-scrolling:touch;scrollbar-width:thin}',
    '.mv-recent-card{position:relative;flex:0 0 240px;max-width:78vw;background:var(--card);',
    'border:1px solid var(--border);border-radius:10px;padding:14px 34px 14px 14px}',
    '.mv-recent-card a{color:var(--text);text-decoration:none;font:600 15px/1.45 "Noto Sans","Noto Sans Telugu",sans-serif;display:block}',
    '.mv-recent-card a:hover{color:#d4af37}',
    '.mv-recent-date{display:block;color:#d4af37;font:400 12.5px "Noto Sans",sans-serif;margin-top:6px}',
    '.mv-recent-x{position:absolute;top:6px;right:6px;width:32px;height:32px;border:0;',
    'background:transparent;color:var(--muted);font-size:18px;cursor:pointer;border-radius:50%}',
    '.mv-recent-x:hover{color:#fff;background:var(--border)}'
  ].join('');
  var style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  function render() {
    items = load();
    var old = document.querySelector('.mv-recent');
    if (!items.length) { if (old) old.remove(); return; }
    var sec = old || document.createElement('section');
    sec.className = 'mv-recent section';
    sec.innerHTML =
      '<div class="container">' +
      '<div class="mv-recent-head"><h2>Continue Reading</h2>' +
      '<button type="button" class="mv-recent-clear">Clear</button></div>' +
      '<div class="mv-recent-row">' +
      items.slice(0, 8).map(function (x) {
        return '<div class="mv-recent-card">' +
          '<button type="button" class="mv-recent-x" data-u="' + esc(x.u) +
          '" aria-label="Remove from recently viewed">&times;</button>' +
          '<a href="' + esc(x.u) + '">' + esc(x.t) + '</a>' +
          (x.d ? '<span class="mv-recent-date">' + esc(x.d) + '</span>' : '') +
          '</div>';
      }).join('') +
      '</div></div>';
    if (!old) {
      var anchor = null;
      if (isHome) {
        var heads = document.querySelectorAll('.section-head h2');
        for (var i = 0; i < heads.length; i++) {
          if (/Latest Stories|తాజా వార్తలు/.test(heads[i].textContent)) {
            anchor = heads[i].closest('section'); break;
          }
        }
      } else {
        anchor = document.querySelector('.saved-page');
        if (anchor) { anchor.parentNode.insertBefore(sec, anchor.nextSibling); anchor = null; }
      }
      if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(sec, anchor);
      else if (isHome) {
        var main = document.querySelector('main');
        if (main) main.insertBefore(sec, main.firstChild);
      }
    }
    sec.querySelector('.mv-recent-clear').addEventListener('click', function () {
      save([]); render();
    });
    sec.querySelectorAll('.mv-recent-x').forEach(function (b) {
      b.addEventListener('click', function () {
        save(load().filter(function (x) { return x.u !== b.dataset.u; }));
        render();
      });
    });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', render);
  } else { render(); }
})();
