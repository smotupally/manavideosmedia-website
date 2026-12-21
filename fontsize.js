/* Mana Videos Media — article text-size toggle A- / A+ (2026-12-18).
   Loaded via navfix.js on every page; renders only on article pages
   (where .article-body exists, with a fallback for the oldest articles).
   Steps 90%–130% scale the article body only; choice persists in
   localStorage (mvFontScale). Labels follow the EN | తెలుగు toggle. */
(function () {
  if (window.__mvFontSize) return;
  window.__mvFontSize = true;
  var KEY = 'mvFontScale';
  var STEPS = [90, 100, 110, 120, 130];

  function lang() {
    try { return localStorage.getItem('mvLang') === 'te' ? 'te' : 'en'; }
    catch (e) { return 'en'; }
  }
  var T = {
    en: { label: 'Text size', smaller: 'Decrease text size',
      bigger: 'Increase text size', reset: 'Reset text size' },
    te: { label: 'అక్షరాల పరిమాణం', smaller: 'అక్షరాలు చిన్నవి చేయండి',
      bigger: 'అక్షరాలు పెద్దవి చేయండి', reset: 'అక్షరాల పరిమాణం మామూలు చేయండి' }
  };
  function t() { return T[lang()]; }

  function load() {
    try {
      var v = parseInt(localStorage.getItem(KEY), 10);
      return STEPS.indexOf(v) >= 0 ? v : 100;
    } catch (e) { return 100; }
  }
  function store(v) {
    try { localStorage.setItem(KEY, String(v)); } catch (e) {}
  }

  var css = [
    '.mv-fontsize{display:inline-flex;align-items:center;gap:0;margin-left:12px;',
    'border:1px solid #d4af37;border-radius:999px;overflow:hidden;vertical-align:middle}',
    '.mv-fontsize button{min-width:44px;min-height:44px;padding:7px 12px;border:0;',
    'background:transparent;color:var(--gold-light);cursor:pointer;',
    'font:700 15px "Noto Sans","Noto Sans Telugu",sans-serif;line-height:1}',
    '.mv-fontsize button[data-step="1"]{font-size:19px}',
    '.mv-fontsize button[disabled]{opacity:.35;cursor:default}',
    '.mv-fontsize button:not([disabled]):hover{background:rgba(212,175,55,.18)}',
    '.mv-fontsize button:focus-visible{outline:3px solid var(--gold-light);outline-offset:-3px}',
    '.mv-fontsize .mv-fontsize-pct{min-width:48px;text-align:center;color:var(--gold-light);',
    'font:600 13px "Noto Sans","Noto Sans Telugu",sans-serif}',
    /* Body-only scaling; headings inside the body scale in em so the
       hierarchy holds at every step without touching page chrome. */
    '.article-body{font-size:calc(16px * var(--mv-font-scale,1))}',
    '.mv-font-body>p{font-size:calc(16px * var(--mv-font-scale,1))}',
    '.article-body h2{font-size:1.45em}.article-body h3{font-size:1.2em}',
    '.article-body li,.article-body blockquote{font-size:1em}',
    '@media print{.mv-fontsize{display:none!important}}'
  ].join('');
  var style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  var scale = load();
  function apply() {
    document.documentElement.style.setProperty('--mv-font-scale', String(scale / 100));
    document.documentElement.setAttribute('data-mv-font', String(scale));
  }
  apply();

  function build() {
    var body = document.querySelector('.article-body');
    if (!body) {
      /* Oldest articles predate .article-body: scale their direct
         paragraphs only, leaving headline/share/related untouched. */
      var art = document.querySelector('article');
      if (art && document.querySelector('.share-top')) {
        art.classList.add('mv-font-body');
        body = art;
      } else return; /* not an article page — nothing to scale */
    }
    if (document.querySelector('.mv-fontsize')) return;

    var wrap = document.createElement('span');
    wrap.className = 'mv-fontsize';
    wrap.setAttribute('role', 'group');

    var minus = document.createElement('button');
    minus.type = 'button';
    minus.dataset.step = '-1';
    minus.textContent = 'A−';

    var pct = document.createElement('span');
    pct.className = 'mv-fontsize-pct';
    pct.setAttribute('aria-live', 'polite');

    var plus = document.createElement('button');
    plus.type = 'button';
    plus.dataset.step = '1';
    plus.textContent = 'A+';

    wrap.appendChild(minus);
    wrap.appendChild(pct);
    wrap.appendChild(plus);

    function render() {
      var i = STEPS.indexOf(scale);
      minus.disabled = i <= 0;
      plus.disabled = i >= STEPS.length - 1;
      pct.textContent = scale + '%';
      wrap.setAttribute('aria-label', t().label);
      minus.setAttribute('aria-label', t().smaller);
      minus.title = t().smaller;
      plus.setAttribute('aria-label', t().bigger);
      plus.title = t().bigger;
    }
    function step(dir) {
      var i = STEPS.indexOf(scale) + dir;
      if (i < 0 || i >= STEPS.length) return;
      scale = STEPS[i];
      store(scale);
      apply();
      render();
    }
    minus.addEventListener('click', function () { step(-1); });
    plus.addEventListener('click', function () { step(1); });
    pct.addEventListener('click', function () {
      scale = 100; store(scale); apply(); render();
    });
    pct.title = t().reset;
    render();

    /* Sit in the top share row when present (same line as Share/Save),
       otherwise directly above the article body. */
    var row = document.querySelector('.share-top .share-buttons') ||
              document.querySelector('.share-top');
    if (row) row.appendChild(wrap);
    else body.parentNode.insertBefore(wrap, body);

    new MutationObserver(render)
      .observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    window.addEventListener('storage', function (e) {
      if (e.key === KEY) { scale = load(); apply(); render(); }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', build);
  } else {
    build();
  }
})();
