/* Mana Videos Media — WhatsApp daily digest share (2026-12-21).
   Homepage + Today page: composes today's top stories (real
   headlines + links from /search-index.json) into a neat WhatsApp
   message via wa.me, with copy-to-clipboard fallback. */
(function () {
  if (window.__mvDigest) return;
  window.__mvDigest = true;
  var path = location.pathname.replace(/\.html$/, '');
  if (path !== '/' && path !== '/index' && path !== '/today') return;
  function lang() {
    try { return localStorage.getItem('mvLang') === 'te' ? 'te' : 'en'; }
    catch (e) { return 'en'; }
  }
  var T = {
    en: { share: "Share today's digest on WhatsApp", copy: 'Copy digest',
      copied: 'Copied!', head: "Mana Videos Media — today's top stories" },
    te: { share: 'ఈ రోజు వార్తలను WhatsApp లో పంచుకోండి', copy: 'డైజెస్ట్ కాపీ చేయండి',
      copied: 'కాపీ అయింది!', head: 'మన వీడియోస్ మీడియా — ఈ రోజు ముఖ్య వార్తలు' }
  };
  var css = [
    '.mv-digest{display:flex;flex-wrap:wrap;gap:10px;align-items:center;',
    'max-width:1140px;margin:6px auto 0;padding:10px 18px}',
    '.mv-digest a,.mv-digest button{display:inline-flex;align-items:center;gap:8px;',
    'min-height:44px;padding:9px 16px;border-radius:999px;cursor:pointer;text-decoration:none;',
    'font:600 14px "Noto Sans","Noto Sans Telugu",sans-serif}',
    '.mv-digest .mv-digest-wa{background:#1faa55;color:#fff;border:1px solid #1faa55}',
    '.mv-digest .mv-digest-copy{background:transparent;color:var(--gold-light);',
    'border:1px solid #d4af37}',
    '@media print{.mv-digest{display:none}}'
  ].join('');

  function chicagoToday() {
    try {
      return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago',
        year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    } catch (e) { return new Date().toISOString().slice(0, 10); }
  }
  function buildMessage(articles) {
    var today = chicagoToday();
    var todays = articles.filter(function (a) { return a.d === today; });
    var picks = (todays.length ? todays : articles).slice(0, 5);
    var lines = ['*' + T[lang()].head + '*', ''];
    picks.forEach(function (a, i) {
      lines.push((i + 1) + '. ' + a.t);
      lines.push('https://manavideosmedia.com' + a.u);
    });
    lines.push('', 'USA Telugu News, every morning & evening: https://manavideosmedia.com');
    return lines.join('\n');
  }
  function init() {
    var main = document.querySelector('main');
    if (!main || document.querySelector('.mv-digest')) return;
    var style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);
    var box = document.createElement('div');
    box.className = 'mv-digest';
    var wa = document.createElement('a');
    wa.className = 'mv-digest-wa';
    wa.target = '_blank'; wa.rel = 'noopener';
    wa.href = 'https://wa.me/?text=' + encodeURIComponent('https://manavideosmedia.com');
    var copy = document.createElement('button');
    copy.type = 'button';
    copy.className = 'mv-digest-copy';
    function paint() {
      wa.textContent = T[lang()].share;
      if (!copy.dataset.done) copy.textContent = T[lang()].copy;
    }
    paint();
    box.appendChild(wa); box.appendChild(copy);
    /* Homepage: above Latest Stories. Today: right under the heading. */
    var anchor = null;
    main.querySelectorAll('h2').forEach(function (h) {
      if (!anchor && /Latest Stories/.test(h.textContent)) anchor = h;
    });
    if (anchor && anchor.parentNode) {
      var head = anchor.closest('.section-head') || anchor;
      head.parentNode.insertBefore(box, head);
    } else {
      var h1 = main.querySelector('h1');
      if (h1 && h1.parentNode) h1.parentNode.insertBefore(box, h1.nextSibling);
      else main.insertBefore(box, main.firstChild);
    }
    var message = '';
    fetch('/search-index.json', { credentials: 'same-origin' })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (data) {
        message = buildMessage(data.articles || data);
        wa.href = 'https://wa.me/?text=' + encodeURIComponent(message);
      })
      .catch(function () { box.remove(); });
    wa.addEventListener('click', function () {
      if (window.mvTrack) mvTrack('share', { method: 'whatsapp-digest' });
    });
    copy.addEventListener('click', function () {
      if (!message) return;
      function done() {
        copy.dataset.done = '1';
        copy.textContent = T[lang()].copied;
        setTimeout(function () { delete copy.dataset.done; paint(); }, 2000);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(message).then(done).catch(function () {});
      } else {
        var ta = document.createElement('textarea');
        ta.value = message;
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); done(); } catch (e) {}
        ta.remove();
      }
      if (window.mvTrack) mvTrack('share', { method: 'digest-copy' });
    });
    new MutationObserver(paint)
      .observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
