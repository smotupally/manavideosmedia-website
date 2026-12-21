/* Mana Videos Media — listen to article (2026-12-21).
   Browser speechSynthesis only: no backend, no cost. Reads the
   headline, Telugu subheadline (Telugu voice when available) and
   article body. Hidden entirely when speechSynthesis is missing. */
(function () {
  if (window.__mvListen) return;
  window.__mvListen = true;
  if (!('speechSynthesis' in window) || !window.SpeechSynthesisUtterance) return;
  if (!/\/articles\//.test(location.pathname)) return;

  function lang() {
    try { return localStorage.getItem('mvLang') === 'te' ? 'te' : 'en'; }
    catch (e) { return 'en'; }
  }
  var T = {
    en: { listen: 'Listen to this story', pause: 'Pause', resume: 'Resume',
      stop: 'Stop', speed: 'Speed' },
    te: { listen: 'ఈ వార్త వినండి', pause: 'ఆపండి', resume: 'కొనసాగించండి',
      stop: 'ముగించండి', speed: 'వేగం' }
  };
  function t() { return T[lang()]; }

  function clean(el) {
    if (!el) return '';
    var c = el.cloneNode(true);
    c.querySelectorAll('script,style,aside,.ad-slot,.share-buttons,.mv-listen')
      .forEach(function (n) { n.remove(); });
    return (c.textContent || '').replace(/\s+/g, ' ').trim();
  }
  function chunks(text) {
    var out = [], parts = text.match(/[^.!?]+[.!?]+|\S[^.!?]*$/g) || [text];
    var cur = '';
    parts.forEach(function (p) {
      p = p.trim();
      if (!p) return;
      if ((cur + ' ' + p).length > 220 && cur) { out.push(cur); cur = p; }
      else cur = cur ? cur + ' ' + p : p;
      while (cur.length > 260) { out.push(cur.slice(0, 260)); cur = cur.slice(260); }
    });
    if (cur) out.push(cur);
    return out;
  }
  function pickVoice(code) {
    var vs = speechSynthesis.getVoices() || [];
    var pref = code.toLowerCase();
    return vs.find(function (v) { return v.lang && v.lang.toLowerCase() === pref; }) ||
      vs.find(function (v) { return v.lang && v.lang.toLowerCase().indexOf(pref.slice(0, 2)) === 0; }) || null;
  }

  var css = [
    '.mv-listen{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:14px 0}',
    '.mv-listen button{min-height:44px;padding:8px 16px;border-radius:999px;',
    'border:1px solid #d4af37;background:transparent;color:var(--gold-light);',
    'font:600 14px "Noto Sans","Noto Sans Telugu",sans-serif;cursor:pointer}',
    '.mv-listen button[aria-pressed="true"]{background:#d4af37;color:#0a1628}',
    '.mv-listen select{min-height:44px;border-radius:999px;border:1px solid #d4af37;',
    'background:var(--card);color:var(--gold-light);padding:8px 10px;font:600 14px sans-serif}',
    '.mv-listen button:focus-visible,.mv-listen select:focus-visible{outline:3px solid var(--gold-light);outline-offset:2px}',
    '@media print{.mv-listen{display:none}}'
  ].join('');
  var style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  function build() {
    var body = document.querySelector('.article-body');
    var h1 = document.querySelector('h1');
    if (!body || !h1 || document.querySelector('.mv-listen')) return;
    var bar = document.createElement('div');
    bar.className = 'mv-listen';
    bar.innerHTML =
      '<button type="button" class="mv-listen-play" aria-pressed="false"></button>' +
      '<button type="button" class="mv-listen-stop" hidden></button>' +
      '<label><span class="mv-listen-speed-label"></span> ' +
      '<select class="mv-listen-rate" aria-label="Speed">' +
      '<option value="0.9">0.9x</option><option value="1" selected>1x</option>' +
      '<option value="1.1">1.1x</option><option value="1.25">1.25x</option>' +
      '</select></label>';
    // Above the share row, NOT inside the article flex layout
    // (body+sidebar) where the bar gets squeezed on phones.
    var share = document.querySelector('.share-buttons');
    if (share && share.parentNode) share.parentNode.insertBefore(bar, share);
    else body.parentNode.insertBefore(bar, body);
    var playBtn = bar.querySelector('.mv-listen-play');
    var stopBtn = bar.querySelector('.mv-listen-stop');
    var rateSel = bar.querySelector('.mv-listen-rate');
    function labels() {
      var speaking = speechSynthesis.speaking && !speechSynthesis.paused;
      playBtn.textContent = speaking ? t().pause
        : (speechSynthesis.paused ? t().resume : t().listen);
      playBtn.setAttribute('aria-pressed', speaking ? 'true' : 'false');
      stopBtn.textContent = t().stop;
      stopBtn.hidden = !(speechSynthesis.speaking || speechSynthesis.paused);
      bar.querySelector('.mv-listen-speed-label').textContent = t().speed;
    }
    function speak() {
      speechSynthesis.cancel();
      var rate = parseFloat(rateSel.value) || 1;
      var queue = [];
      var teSub = clean(document.querySelector('.te-sub'));
      if (teSub && /[\u0C00-\u0C7F]/.test(teSub)) queue.push({ text: teSub, code: 'te-IN' });
      chunks(clean(h1)).forEach(function (c) { queue.push({ text: c, code: 'en-US' }); });
      var bodyText = clean(body).replace(/Follow @manavideos_media.*$/, '').trim();
      chunks(bodyText).forEach(function (c) { queue.push({ text: c, code: 'en-US' }); });
      queue.forEach(function (item, i) {
        var u = new SpeechSynthesisUtterance(item.text);
        u.lang = item.code;
        u.rate = rate;
        var v = pickVoice(item.code);
        if (v) u.voice = v;
        if (i === queue.length - 1) u.onend = labels;
        u.onerror = labels;
        speechSynthesis.speak(u);
      });
      setTimeout(labels, 60);
    }
    playBtn.addEventListener('click', function () {
      if (window.mvTrack && !speechSynthesis.speaking) mvTrack('listen-play');
      if (speechSynthesis.speaking && !speechSynthesis.paused) speechSynthesis.pause();
      else if (speechSynthesis.paused) speechSynthesis.resume();
      else speak();
      setTimeout(labels, 60);
    });
    stopBtn.addEventListener('click', function () {
      speechSynthesis.cancel();
      setTimeout(labels, 60);
    });
    rateSel.addEventListener('change', function () {
      if (speechSynthesis.speaking || speechSynthesis.paused) speak();
    });
    window.addEventListener('beforeunload', function () { speechSynthesis.cancel(); });
    labels();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})();
