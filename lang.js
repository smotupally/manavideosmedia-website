/* Mana Videos Media — EN | తెలుగు UI toggle (2026-12-18).
   Loaded on every page via navfix.js. Translates UI chrome only (nav,
   header, footer, search, section headings, buttons, form labels);
   article headlines/body stay exactly as published. Choice persists
   in localStorage (mvLang); default English. */
(function () {
  if (window.__mvLang) return;
  window.__mvLang = true;

  var TE = {
    'Today': 'ఈరోజు', 'Home': 'హోమ్', 'News': 'వార్తలు', 'News ▾': 'వార్తలు ▾',
    'All Stories': 'అన్ని వార్తలు', 'Community News': 'కమ్యూనిటీ వార్తలు',
    'Politics': 'రాజకీయాలు', 'NRI Hub': 'ఎన్నారై హబ్',
    'Visa & Immigration': 'వీసా, ఇమిగ్రేషన్', 'Archive': 'పాత వార్తలు',
    'Channels': 'చానళ్లు', 'Services': 'సేవలు', 'Services ▾': 'సేవలు ▾',
    'Horoscope': 'జాతకం', 'Matrimony': 'వివాహం', 'About': 'మా గురించి',
    'Contact': 'సంప్రదించండి', 'Contact Us': 'మమ్మల్ని సంప్రదించండి',
    'Stories': 'వార్తలు', 'Search': 'వెతకండి', 'Close': 'మూసివేయండి',
    'Explore': 'చూడండి', 'Categories': 'విభాగాలు', 'Connect': 'కలవండి',
    'Instagram': 'ఇన్‌స్టాగ్రామ్', 'LATEST': 'తాజా వార్తలు',
    'USA Telugu News, Every Morning & Evening': 'అమెరికా తెలుగు వార్తలు, ప్రతి ఉదయం, సాయంత్రం',
    'USA Telugu News, Every Morning & Evening  •': 'అమెరికా తెలుగు వార్తలు, ప్రతి ఉదయం, సాయంత్రం •',
    'Helping our people grow every day with the knowledge we give — genuine, honest day-to-day info for the Telugu diaspora.':
      'మనం ఇచ్చే జ్ఞానంతో మనవాళ్లు ప్రతిరోజూ ఎదగాలి — అమెరికాలోని తెలుగువారి కోసం నిజమైన, నమ్మకమైన రోజువారీ సమాచారం.',
    'All rights reserved.': 'అన్ని హక్కులు మావే.',
    'Latest Stories': 'తాజా వార్తలు', 'Latest Reels': 'తాజా రీల్స్',
    'Our Channels': 'మన చానళ్లు', 'View all →': 'అన్నీ చూడండి →',
    'Follow →': 'ఫాలో అవ్వండి →', 'Read Latest Stories': 'తాజా వార్తలు చదవండి',
    'Follow on Instagram': 'ఇన్‌స్టాగ్రామ్‌లో ఫాలో అవ్వండి',
    'Explore Channels': 'చానళ్లు చూడండి', 'Get in Touch': 'మమ్మల్ని సంప్రదించండి',
    'Meet all our channels →': 'మన చానళ్లన్నీ చూడండి →',
    'Reach out →': 'మాట్లాడండి →', 'Related Stories': 'ఇంకా వార్తలు',
    'Share this story:': 'ఈ వార్తను షేర్ చేయండి:', 'Copy Link': 'లింక్ కాపీ చేయండి',
    'All': 'అన్నీ', 'Filter by date:': 'తేదీ ప్రకారం చూడండి:',
    'About Mana Videos Media': 'మన వీడియోస్ మీడియా గురించి',
    'Follow the News Where You Already Are': 'మీరు ఉన్నచోటే వార్తలు ఫాలో అవ్వండి',
    'Business Email': 'బిజినెస్ ఇమెయిల్', 'Instagram DM': 'ఇన్‌స్టాగ్రామ్ మెసేజ్',
    'Your Name': 'మీ పేరు', 'Your Email': 'మీ ఇమెయిల్', 'Topic': 'అంశం',
    'Message': 'మీ మాట', 'Send Message': 'పంపండి',
    "Today's Horoscope": 'ఈరోజు జాతకం', 'Rashi Compatibility': 'రాశి పొంతన',
    'Your Rashi': 'మీ రాశి', "Partner's Rashi": 'భాగస్వామి రాశి',
    'Check Compatibility': 'పొంతన చూడండి',
    'Mana Matrimony': 'మన వివాహం', 'Simple, Transparent Pricing': 'సులభమైన, స్పష్టమైన ధరలు',
    'Free': 'ఉచితం', 'Premium': 'ప్రీమియం', 'Elite': 'ఎలైట్',
    'Why Mana Matrimony?': 'మన వివాహం ఎందుకు?',
    'Create Your Free Profile': 'ఉచిత ప్రొఫైల్ పెట్టండి',
    'Create Free Profile': 'ఉచిత ప్రొఫైల్ పెట్టండి', 'View Plans': 'ప్లాన్లు చూడండి',
    'Get Started': 'మొదలుపెట్టండి', 'Choose Premium': 'ప్రీమియం తీసుకోండి',
    'Choose Elite': 'ఎలైట్ తీసుకోండి', 'Get Curated Matches': 'సరిపోయే సంబంధాలు చూడండి',
    'Contact Now': 'ఇప్పుడే సంప్రదించండి', 'Looking for': 'కావాల్సింది',
    'Your Name *': 'మీ పేరు *', 'Email *': 'ఇమెయిల్ *', 'Phone': 'ఫోన్',
    'Age Range': 'వయసు', 'Location': 'ఊరు', 'Profession': 'ఉద్యోగం',
    'About / Preferences': 'మీ గురించి / మీకు కావాల్సినవి',
    'Advertise': 'ప్రకటన ఇవ్వండి', '⟳ Refresh': '⟳ మళ్లీ చూడండి',
    'Telugu Diaspora News • USA': 'తెలుగువారి వార్తలు • అమెరికా',
    'Install': 'ఇన్‌స్టాల్ చేయండి'
  };
  var PLACEHOLDERS = {
    'Search all stories… try H-1B, recall, Dallas': 'వార్తలు వెతకండి… H-1B, recall, Dallas అని చూడండి',
    'Search stories… (try H-1B, Dallas)': 'వార్తలు వెతకండి… (H-1B, Dallas)',
    'Search the archive… (try H-1B, Dallas)': 'పాత వార్తలు వెతకండి… (H-1B, Dallas)',
    "Tell us what's on your mind…": 'మీ మనసులో ఉన్నది చెప్పండి…',
    'e.g. Ravi Kumar': 'ఉదా. రవి కుమార్', 'City, State': 'ఊరు, రాష్ట్రం',
    "Tell us about yourself and what you're looking for...": 'మీ గురించి, మీకు కావాల్సిన సంబంధం గురించి చెప్పండి...'
  };
  var ARIA = { 'Search all stories': 'అన్ని వార్తలు వెతకండి', 'Close': 'మూసివేయండి' };

  var lang = 'en';
  try { if (localStorage.getItem('mvLang') === 'te') lang = 'te'; } catch (e) {}

  var css = [
    '.mv-lang{display:inline-flex;flex:0 0 auto;margin-left:10px;border:1px solid #d4af37;',
    'border-radius:999px;overflow:hidden;font:600 13px "Noto Sans","Noto Sans Telugu",sans-serif}',
    '.mv-lang button{background:transparent;border:0;color:#d4af37;padding:7px 12px;cursor:pointer;',
    'font:inherit;letter-spacing:.4px}',
    '.mv-lang button[aria-pressed="true"]{background:#d4af37;color:#0a1628}',
    '@media (max-width:640px){.mv-lang{margin-left:6px}.mv-lang button{padding:7px 9px}}'
  ].join('');

  /* Chrome scope: never article body / card headlines. Root-page headings
     and known-label buttons are handled by exact-text match below. */
  var SCOPE = 'header,.topbar,.mainnav,footer,.kicker,.mv-search-panel,.mv-search-btn,' +
    '#mv-install,.section-head,.more,.share-label,.share-btn,.ticker-label,' +
    '.related-stories>h2,.related-stories>h3,label,.btn,button,a.more';
  var originals = new WeakMap();

  function translateNode(node) {
    var raw = node.nodeValue, key = raw.trim();
    if (!key) return;
    var rec = originals.get(node);
    if (!rec || (raw !== rec.orig && raw !== rec.rendered)) {
      rec = { orig: raw, rendered: raw }; originals.set(node, rec);
    }
    var orig = rec.orig, okey = orig.trim();
    if (lang === 'te' && TE[okey]) {
      rec.rendered = orig.replace(okey, TE[okey]); if (node.nodeValue !== rec.rendered) node.nodeValue = rec.rendered;
    } else if (lang === 'te' && /^(Loading stories|Searching \d+ stories|Search is unavailable|\d+\+? results? for|No stories found)/.test(okey)) {
      var t = okey
        .replace(/^Loading stories…$/, 'వార్తలు వస్తున్నాయి…')
        .replace(/^Searching (\d+) stories\. Type a keyword above\.$/, '$1 వార్తల్లో వెతుకుతున్నాం. పైన ఒక పదం రాయండి.')
        .replace(/^Search is unavailable right now\. Please try again shortly\.$/, 'వెతకడం ఇప్పుడు పనిచేయడం లేదు. కొంచెం సేపటి తర్వాత మళ్లీ చూడండి.')
        .replace(/^(\d+\+?) results? for (.+)$/, '$2 కోసం $1 ఫలితాలు')
        .replace(/^No stories found for (.+)\. Try a shorter keyword, like H-1B or Dallas\.$/,
          '$1 కోసం వార్తలు దొరకలేదు. H-1B లేదా Dallas లాంటి చిన్న పదం చూడండి.');
      rec.rendered = orig.replace(okey, t); if (node.nodeValue !== rec.rendered) node.nodeValue = rec.rendered;
    } else if (lang === 'en' && node.nodeValue !== orig) {
      rec.rendered = orig; node.nodeValue = orig;
    }
  }
  function applyTo(root) {
    var els = [];
    if (root.nodeType === 1) {
      if (root.matches && root.matches(SCOPE)) els.push(root);
      if (root.querySelectorAll) els = els.concat([].slice.call(root.querySelectorAll(SCOPE)));
    }
    /* Root-page (non-article) h1/h2 known headings */
    if (!/\/articles\//.test(location.pathname)) {
      els = els.concat([].slice.call(document.querySelectorAll('h1,h2')));
    }
    els.forEach(function (el) {
      if (el.closest && el.closest('.article-body,.card,.related-card')) return;
      var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      var n; while ((n = walker.nextNode())) translateNode(n);
    });
    document.querySelectorAll('[placeholder]').forEach(function (el) {
      if (!el.dataset.mvPh) el.dataset.mvPh = el.getAttribute('placeholder');
      var o = el.dataset.mvPh;
      el.setAttribute('placeholder', lang === 'te' && PLACEHOLDERS[o] ? PLACEHOLDERS[o] : o);
    });
    document.querySelectorAll('[aria-label]').forEach(function (el) {
      if (!el.dataset.mvAr) el.dataset.mvAr = el.getAttribute('aria-label');
      var o = el.dataset.mvAr;
      el.setAttribute('aria-label', lang === 'te' && ARIA[o] ? ARIA[o] : o);
    });
    document.documentElement.lang = lang === 'te' ? 'te' : 'en';
  }

  function setLang(next) {
    lang = next;
    try { localStorage.setItem('mvLang', next); } catch (e) {}
    document.querySelectorAll('.mv-lang button').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.lang === next));
    });
    applyTo(document.body);
  }

  function init() {
    var nav = document.querySelector('.mainnav');
    if (!nav) return;
    var container = nav.querySelector('.container') || nav;
    var style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);

    var wrap = document.createElement('span');
    wrap.className = 'mv-lang';
    wrap.setAttribute('role', 'group');
    wrap.setAttribute('aria-label', 'Language / భాష');
    wrap.innerHTML =
      '<button type="button" data-lang="en" aria-pressed="' + (lang === 'en') + '">EN</button>' +
      '<button type="button" data-lang="te" aria-pressed="' + (lang === 'te') + '">తెలుగు</button>';
    container.appendChild(wrap);
    wrap.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-lang]');
      if (b) setLang(b.dataset.lang);
    });

    applyTo(document.body);
    /* Search panel / install banner inject later — translate on arrival. */
    new MutationObserver(function (muts) {
      if (lang !== 'te') return;
      muts.forEach(function (m) {
        m.addedNodes.forEach(function (n) {
          if (n.nodeType === 1) applyTo(n);
          else if (n.nodeType === 3 && n.parentElement && n.parentElement.closest &&
                   !n.parentElement.closest('.mv-lang') &&
                   n.parentElement.closest(SCOPE) &&
                   !n.parentElement.closest('.article-body,.card,.related-card')) translateNode(n);
        });
        if (m.type === 'characterData') {
          var p = m.target.parentElement;
          if (p && p.closest && !p.closest('.mv-lang') && p.closest(SCOPE) &&
              !p.closest('.article-body,.card,.related-card')) translateNode(m.target);
        }
      });
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else { init(); }
})();
