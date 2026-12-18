/* Mana Videos Media — print stylesheet (2026-12-18).
   Loaded on every page via navfix.js, so all 321 articles get clean
   printing without individual edits. Screen rendering is untouched:
   every rule lives inside @media print, except the attribution block
   which is display:none on screen and shown only when printing. */
(function () {
  var style = document.createElement('style');
  style.textContent = [
    '.mv-print-attribution{display:none}',
    '@media print{',
    '@page{margin:18mm 16mm}',
    'html,body{background:#fff !important;color:#000 !important}',
    'body{font-size:12pt;line-height:1.55}',
    /* Hide site chrome and interactive elements */
    '.topbar,.brandbar,.mainnav,#news-ticker,.bottom-ticker,',
    '.share,.related-stories,.mv-top,#mv-install,.mv-skip,',
    '.mv-search-btn,.mv-search-panel,.mv-lang,.back-link,',
    '.reel-sidebar,.ad-slot,.cta-band,.read-progress,',
    '.ticker-close,footer,iframe,video,button{display:none !important}',
    /* Full-width black-on-white content */
    '.container,.article-page,.article-body,main,section{',
    'max-width:100% !important;width:auto !important;margin:0 !important;',
    'padding:0 !important;background:#fff !important;color:#000 !important;',
    'box-shadow:none !important;border:none !important}',
    'h1{font-size:22pt;line-height:1.25;color:#000 !important}',
    'h2{font-size:15pt;color:#000 !important}',
    'h3{font-size:13pt;color:#000 !important}',
    'p,li,.meta,.te-sub,.lead,.excerpt,.date{color:#000 !important}',
    '.pill{border:1px solid #000;color:#000 !important;background:#fff !important}',
    'a{color:#000 !important;text-decoration:underline}',
    /* Show external link destinations (not internal/mailto/tel) */
    'a[href^="http"]:not([href*="manavideosmedia.com"])::after{',
    'content:" (" attr(href) ")";font-size:9pt;word-break:break-all}',
    'img{max-width:100% !important;height:auto !important;',
    'page-break-inside:avoid;break-inside:avoid}',
    'h1,h2,h3{page-break-after:avoid;break-after:avoid}',
    'p,li{orphans:3;widows:3}',
    'blockquote,table,figure{page-break-inside:avoid;break-inside:avoid}',
    '.mv-print-attribution{display:block !important;margin-top:24pt;',
    'padding-top:10pt;border-top:1px solid #000;font-size:10pt;color:#000}',
    '}'
  ].join('\n');
  document.head.appendChild(style);

  function ready(fn) {
    if (document.readyState !== 'loading') fn();
    else document.addEventListener('DOMContentLoaded', fn);
  }
  ready(function () {
    /* Tag the unclassed "← More stories" footer link so print hides it */
    document.querySelectorAll('.article-page a[href$="stories.html"]').forEach(function (a) {
      if (/More stories/.test(a.textContent)) a.classList.add('back-link');
    });
    if (document.querySelector('.mv-print-attribution')) return;
    var url = location.href.split('#')[0];
    var block = document.createElement('div');
    block.className = 'mv-print-attribution';
    block.textContent = 'Mana Videos Media — ' + url;
    var host = document.querySelector('.article-page') ||
               document.querySelector('main') || document.body;
    host.appendChild(block);
  });
})();
