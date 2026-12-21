/* Mana Videos Media — dark/light theme + lite mode (2026-12-21).
   Site brand default is dark navy. Brand dark is ALWAYS the default;
   light only on explicit toggle tap, persisted (mvThemeChoice). Lite mode
   (mvLite) hides images/embeds/ticker for slow connections.
   The early inline script in <head> sets data-theme/.mv-lite
   before first paint; this file only adds the toggles. */
(function () {
  if (window.__mvTheme) return;
  window.__mvTheme = true;
  function lang() {
    try { return localStorage.getItem('mvLang') === 'te' ? 'te' : 'en'; }
    catch (e) { return 'en'; }
  }
  var T = {
    en: { dark: 'Dark mode', light: 'Light mode', lite: 'Lite mode (text only)' },
    te: { dark: 'డార్క్ మోడ్', light: 'లైట్ మోడ్', lite: 'లైట్ మోడ్ (వచనం మాత్రమే)' }
  };
  var css = [
    '.mv-theme-btn{min-height:36px;min-width:36px;padding:4px 8px;border-radius:999px;',
    'border:1px solid var(--border);background:transparent;color:var(--muted);',
    'font:600 13px "Noto Sans","Noto Sans Telugu",sans-serif;cursor:pointer;margin-left:6px}',
    '.mv-theme-btn[aria-pressed="true"]{background:var(--gold);color:#0a1628;border-color:var(--gold)}',
    '.mv-theme-btn:focus-visible{outline:3px solid var(--gold);outline-offset:2px}',
    /* Lite: text-first. Hide media, embeds, ticker, animations. */
    'html.mv-lite img,html.mv-lite iframe,html.mv-lite video,',
    'html.mv-lite .article-image,html.mv-lite #news-ticker,',
    'html.mv-lite .ad-slot,html.mv-lite .mv-weather{display:none!important}',
    'html.mv-lite *,html.mv-lite *::before,html.mv-lite *::after{animation:none!important;transition:none!important}',
    'html.mv-lite body{font-size:17px}',
    '@media (max-width:768px){.mv-theme-btn{min-width:30px;min-height:32px;padding:2px 5px;font-size:12px;margin-left:4px}}',
    '@media print{.mv-theme-btn{display:none}}'
  ].join('');
  var style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  function theme() { return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'; }
  function lite() { return document.documentElement.classList.contains('mv-lite'); }

  function init() {
    var host = document.querySelector('.topbar .container');
    if (!host || document.querySelector('.mv-theme-btn')) return;
    var t = T[lang()];
    var themeBtn = document.createElement('button');
    themeBtn.type = 'button';
    themeBtn.className = 'mv-theme-btn mv-theme-toggle';
    var liteBtn = document.createElement('button');
    liteBtn.type = 'button';
    liteBtn.className = 'mv-theme-btn mv-lite-toggle';
    liteBtn.textContent = 'Lite';
    function paint() {
      var dark = theme() === 'dark';
      themeBtn.textContent = dark ? '☀' : '☾';
      themeBtn.setAttribute('aria-label', dark ? t.light : t.dark);
      themeBtn.setAttribute('aria-pressed', String(dark));
      liteBtn.setAttribute('aria-label', t.lite);
      liteBtn.setAttribute('aria-pressed', String(lite()));
    }
    themeBtn.addEventListener('click', function () {
      var next = theme() === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem('mvThemeChoice', next); } catch (e) {}
      if (window.mvTrack) mvTrack('theme-toggle', { to: next });
      paint();
    });
    liteBtn.addEventListener('click', function () {
      var on = !lite();
      document.documentElement.classList.toggle('mv-lite', on);
      try { localStorage.setItem('mvLite', on ? '1' : '0'); } catch (e) {}
      if (window.mvTrack) mvTrack('lite-toggle', { on: on });
      paint();
    });
    paint();
    host.appendChild(themeBtn);
    host.appendChild(liteBtn);
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else { init(); }
})();
