/* Mana Videos Media — accessibility pass (2026-12-18).
   Loaded on every page via navfix.js (the one script root + article
   pages already include), so no article files need individual edits.
   Adds: skip-to-content link, main landmark target, aria-current on
   the active nav item, keyboard-operable mobile menu labels with
   aria-expanded, decorative-image hiding, form-control labels from
   placeholders, and heading-order fixes for known chrome blocks. */
(function () {
  function ready(fn) {
    if (document.readyState !== 'loading') fn();
    else document.addEventListener('DOMContentLoaded', fn);
  }

  /* Accessibility CSS ships here (not styles.css) so it reaches all
     320 article pages via navfix.js without a 331-file version bump. */
  var style = document.createElement('style');
  style.textContent = "/* ---------- Accessibility pass (2026-12-18) ---------- */\n/* Skip link: hidden until keyboard focus */\n.mv-skip { position: absolute; left: 12px; top: -60px; z-index: 10001;\n  background: var(--gold); color: #0a1628; font-weight: 700;\n  padding: 12px 18px; border-radius: 0 0 10px 10px; transition: top .15s ease; }\n.mv-skip:focus { top: 0; color: #0a1628; }\n/* Visible keyboard focus everywhere (inputs previously removed it) */\n:focus-visible { outline: 3px solid var(--gold); outline-offset: 2px; }\n.field input:focus, .field select:focus, .field textarea:focus,\n.search-wrap input[type=\"search\"]:focus { outline: 3px solid var(--gold); outline-offset: 1px; }\nmain:focus { outline: none; }\n/* Contrast (WCAG AA): gold wordmark on red was 2.8:1, share buttons\n   white-on-green 2.0:1 / white-on-blue 4.2:1 */\n.brandbar .logo .gold { color: #f6dc8f; }\n.share-btn.whatsapp { background: #0f7a3d; }\n.share-btn.facebook { background: #145dbf; }\n/* Tap targets >= 44px on interactive chrome */\n.topbar .social a { display: inline-block; padding: 12px 4px; margin-left: 10px; }\n.navlinks a, .mainnav .navlinks a { min-height: 44px; display: inline-flex; align-items: center; }\n.mnav-label { min-height: 44px; }\n.foot-grid a, .foot-links a { display: inline-block; padding: 10px 2px; }\n.filter-btn { min-height: 44px; }\n.share-btn { min-height: 44px; display: inline-flex; align-items: center; }\n.btn { min-height: 44px; }\ninput, select, textarea { min-height: 44px; }\ninput[type=\"checkbox\"], input[type=\"radio\"] { min-height: 0; width: 20px; height: 20px; }\n/* Heading-order fix keeps footer/contact title styling */\n.foot-grid h2.mv-hfix { color: #fff; font-size: 15px; margin-bottom: 12px;\n  text-transform: uppercase; letter-spacing: 1px; }\n.contact-card h2.mv-hfix { color: var(--gold); font-size: 15px;\n  text-transform: uppercase; letter-spacing: 1px; margin-bottom: 8px; }\n/* Reduced motion: no smooth scroll, ticker, fade-ins or transforms */\n@media (prefers-reduced-motion: reduce) {\n  html { scroll-behavior: auto; }\n  *, *::before, *::after {\n    animation-duration: 0.01ms !important;\n    animation-iteration-count: 1 !important;\n    transition-duration: 0.01ms !important;\n  }\n  .fade-in { opacity: 1; transform: none; }\n  .card:hover, .chan:hover { transform: none; }\n  .ticker-scroll, .ticker-track { animation: none !important; }\n}\n/* Mobile nav single-row fix (2026-12-18 user screenshot): the 44px\n   tap-target rule above (.mainnav .navlinks a, display:inline-flex)\n   outranked styles.css hiding the desktop News/Services link on\n   mobile, so BOTH the link and the .mnav-label showed, stacked in\n   two rows, and the EN/Telugu + search + saved controls squeezed\n   the scrollable links to ~140px (CHANNELS cut off). Hide the\n   desktop link again, keep one 44px row, compact controls; the\n   language toggle moves to the topbar on phones (lang.js). */\n@media (max-width: 768px), (hover: none) {\n  .navlinks .has-dropdown > a { display: none !important; }\n}\n@media (max-width: 768px) {\n  .topbar .container { flex-wrap: nowrap; gap: 8px; padding: 0 10px; }\n  .topbar .date { white-space: nowrap !important; overflow: hidden;\n    text-overflow: ellipsis; flex: 1 1 auto; min-width: 0;\n    max-width: none !important; font-size: 11.5px; }\n  .topbar .social { display: none; }\n  .mainnav .container { flex-wrap: nowrap; gap: 4px; padding: 0 8px; }\n  .mainnav .navlinks { flex: 1 1 auto; min-width: 0; flex-wrap: nowrap;\n    overflow-x: auto; scrollbar-width: none; padding: 0; }\n  .mainnav .navlinks::-webkit-scrollbar { display: none; }\n  .mainnav .navlinks > li { flex: 0 0 auto; }\n  .mainnav .navlinks a, .mainnav .navlinks .mnav-label {\n    padding: 11px 9px; font-size: 13px; letter-spacing: 0.3px;\n    min-height: 44px; display: inline-flex; align-items: center;\n    white-space: nowrap; }\n  .mv-lang { margin-left: 0; }\n  .mv-lang button { min-height: 34px !important; padding: 5px 8px !important; font-size: 12px; }\n  .mv-search-btn, .mv-saved-link { margin-left: 0 !important;\n    min-width: 38px; min-height: 38px !important;\n    padding: 6px 8px !important; justify-content: center; }\n}\n/* Section-head 360px overflow fix (2026-12-19 smoke test): long\n   bilingual h2 (e.g. Visa & Immigration + Telugu) would not shrink\n   inside the flex row, pushing View all links to x=375 at a 360px\n   viewport. Let the heading shrink/wrap; keep the link intact. */\n.section-head { min-width: 0; }\n.section-head h2 { min-width: 0; flex-wrap: wrap; }\n.section-head .more { flex: 0 0 auto; }\n@media (max-width: 480px) {\n  .section-head { gap: 8px; }\n  .section-head h2 { font-size: 19px; gap: 7px; }\n  .section-head h2::before { height: 21px; }\n  .section-head .more { font-size: 13px; }\n}";
  document.head.appendChild(style);

  ready(function () {
    /* Skip link + main target */
    var main = document.querySelector('main');
    if (main && !document.querySelector('.mv-skip')) {
      if (!main.id) main.id = 'main-content';
      main.setAttribute('tabindex', '-1');
      var skip = document.createElement('a');
      skip.className = 'mv-skip';
      skip.href = '#' + main.id;
      skip.textContent = 'Skip to content';
      document.body.insertBefore(skip, document.body.firstChild);
    }

    /* Decorative brand logo (background image span) */
    document.querySelectorAll('.brand-logo-img').forEach(function (el) {
      el.setAttribute('aria-hidden', 'true');
    });

    /* Empty-alt images inside links are decorative (headline is the
       link text) — hide them from assistive tech explicitly. */
    document.querySelectorAll('a img[alt=""]').forEach(function (img) {
      img.setAttribute('aria-hidden', 'true');
    });

    /* aria-current for the nav item matching this page */
    var path = location.pathname.replace(/\/$/, '') || '/';
    document.querySelectorAll('.mainnav .navlinks a[href]').forEach(function (a) {
      var href = a.getAttribute('href').split('?')[0].replace(/\.html$/, '').replace(/^\//, '');
      var here = path.replace(/\.html$/, '').replace(/^\//, '');
      if (href && (href === here || (here === '' && href === 'index') ||
          (here === 'index' && href === ''))) {
        a.setAttribute('aria-current', 'page');
      }
    });

    /* Mobile menu labels: keyboard operable + expanded state.
       The underlying radios stay the state mechanism (JS-free tap
       path untouched); labels gain button semantics for keyboard/AT. */
    document.querySelectorAll('.mnav-label[for]').forEach(function (label) {
      var radio = document.getElementById(label.getAttribute('for'));
      var panel = document.querySelector(
        '.mnav-panel-' + label.getAttribute('for').replace('mnav-', ''));
      if (panel && !panel.id) panel.id = label.getAttribute('for') + '-panel';
      label.setAttribute('tabindex', '0');
      label.setAttribute('role', 'button');
      label.setAttribute('aria-expanded', 'false');
      if (panel) label.setAttribute('aria-controls', panel.id);
      label.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (radio) { radio.checked = !radio.checked; sync(); }
        }
      });
      function sync() {
        label.setAttribute('aria-expanded',
          String(!!(radio && radio.checked)));
      }
      if (radio) radio.addEventListener('change', sync);
      label.addEventListener('click', function () { setTimeout(sync, 0); });
    });
    /* Radios themselves are not tab stops (labels are); keep them out
       of the tab order so focus never lands on an invisible control. */
    document.querySelectorAll('.mnav-check').forEach(function (r) {
      r.setAttribute('tabindex', '-1');
      r.setAttribute('aria-hidden', 'true');
    });

    /* Dropdown parents announce a submenu */
    document.querySelectorAll('.has-dropdown > a').forEach(function (a) {
      a.setAttribute('aria-haspopup', 'true');
    });

    /* Form controls without a label: name them from placeholder/name */
    document.querySelectorAll('input, select, textarea').forEach(function (el) {
      var type = (el.getAttribute('type') || '').toLowerCase();
      if (['hidden', 'submit', 'button', 'radio', 'checkbox'].indexOf(type) > -1) return;
      if (el.getAttribute('aria-label') || el.getAttribute('aria-labelledby')) return;
      if (el.id && document.querySelector('label[for="' + el.id + '"]')) return;
      if (el.closest('label')) return;
      var name = el.getAttribute('placeholder') || el.getAttribute('name') ||
                 el.getAttribute('title');
      if (name) el.setAttribute('aria-label', name.replace(/…|\.\.\./g, '').trim());
    });

    /* Heading order: footer column titles (h4 after h1/h2) and contact
       cards (h3 straight after h1) become h2, keeping their classes. */
    document.querySelectorAll('.foot-grid h4, .contact-card h3').forEach(function (h) {
      var h2 = document.createElement('h2');
      h2.className = h.className + ' mv-hfix';
      h2.innerHTML = h.innerHTML;
      h.replaceWith(h2);
    });
  });
})();
