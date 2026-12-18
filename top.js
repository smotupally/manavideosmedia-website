/* Mana Videos Media — back-to-top button (2026-12-18).
   Loaded on every page via navfix.js. Replaces the inline button some
   root pages create, so articles get one too and no page gets two. */
(function () {
  if (window.__mvTop) return;
  window.__mvTop = true;

  function init() {
    document.querySelectorAll('.back-to-top').forEach(function (el) { el.remove(); });

    var style = document.createElement('style');
    style.textContent = [
      '.mv-top{position:fixed;right:18px;bottom:calc(60px + env(safe-area-inset-bottom,0px));',
      'width:48px;height:48px;min-width:48px;min-height:48px;border-radius:50%;',
      'background:#0a1628;color:#d4af37;border:2px solid #d4af37;cursor:pointer;',
      'font-size:22px;line-height:1;display:flex;align-items:center;justify-content:center;',
      'box-shadow:0 4px 14px rgba(0,0,0,.35);z-index:9990;',
      'opacity:0;visibility:hidden;transform:translateY(8px);pointer-events:none;',
      'transition:opacity .25s ease,transform .25s ease,visibility .25s}',
      '.mv-top.show{opacity:1;visibility:visible;transform:none;pointer-events:auto}',
      '.mv-top:hover{background:#d4af37;color:#0a1628}',
      '@media (prefers-reduced-motion: reduce){.mv-top{transition:none;transform:none}}'
    ].join('');
    document.head.appendChild(style);

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'mv-top';
    btn.id = 'mv-back-to-top';
    btn.textContent = '↑';
    btn.setAttribute('aria-hidden', 'true');
    /* Initial label follows the saved language; data-mv-ar lets lang.js
       translate it on every later EN | తెలుగు toggle. */
    var te = false;
    try { te = localStorage.getItem('mvLang') === 'te'; } catch (e) {}
    btn.dataset.mvAr = 'Back to top';
    btn.setAttribute('aria-label', te ? 'పైకి వెళ్లండి' : 'Back to top');
    document.body.appendChild(btn);

    var ticking = false;
    function update() {
      ticking = false;
      var show = window.scrollY > 600;
      btn.classList.toggle('show', show);
      btn.setAttribute('aria-hidden', String(!show));
      btn.tabIndex = show ? 0 : -1;
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    update();

    btn.addEventListener('click', function () {
      var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
      btn.blur();
    });
  }

  if (document.body) init();
  else document.addEventListener('DOMContentLoaded', init);
})();
