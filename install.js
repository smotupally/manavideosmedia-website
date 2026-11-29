/* Mana Videos Media — "Add to Home Screen" install banner.
   Android/Chrome: uses the beforeinstallprompt event (one-tap install).
   iPhone Safari: shows the Share -> Add to Home Screen steps (iOS has no prompt).
   Hidden when the site is already installed, and for 14 days after dismissal. */
(function () {
  var DISMISS_KEY = 'mvInstallDismissedAt';
  var DISMISS_MS = 14 * 864e5;

  function dismissedRecently() {
    try {
      var t = parseInt(localStorage.getItem(DISMISS_KEY) || '0', 10);
      return !!t && (Date.now() - t) < DISMISS_MS;
    } catch (e) { return false; }
  }
  function isStandalone() {
    return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
           window.navigator.standalone === true;
  }
  if (isStandalone() || dismissedRecently()) return;

  var deferredPrompt = null;
  var shown = false;

  var CSS =
    '#mv-install{position:fixed;left:0;right:0;bottom:44px;z-index:9998;background:#0a1628;color:#fff;' +
    'display:none;align-items:center;gap:10px;padding:10px 14px;box-shadow:0 -2px 12px rgba(0,0,0,.35)}' +
    '#mv-install .mv-t{flex:1;font-size:14px;line-height:1.35}' +
    '#mv-install .mv-t b{color:#d4af37}' +
    '#mv-install button{cursor:pointer;border:none;font-family:inherit}' +
    '#mv-install .mv-btn{background:#d4af37;color:#0a1628;font-weight:700;font-size:14px;' +
    'padding:9px 16px;border-radius:8px;white-space:nowrap}' +
    '#mv-install .mv-x{background:none;color:#fff;font-size:18px;padding:4px 8px;line-height:1}';

  function show(mode) {
    if (shown || isStandalone() || dismissedRecently() || !document.body) return;
    shown = true;
    var style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);
    var bar = document.createElement('div');
    bar.id = 'mv-install';
    if (mode === 'ios') {
      bar.innerHTML = '<div class="mv-t"><b>Mana Videos</b> — add to your Home Screen: tap <b>Share</b>, then <b>Add to Home Screen</b></div>' +
                      '<button class="mv-x" aria-label="Close">✕</button>';
    } else {
      bar.innerHTML = '<div class="mv-t"><b>Mana Videos</b> — get the app: news on your Home Screen</div>' +
                      '<button class="mv-btn">Install</button><button class="mv-x" aria-label="Close">✕</button>';
    }
    document.body.appendChild(bar);
    bar.style.display = 'flex';
    bar.querySelector('.mv-x').addEventListener('click', function () {
      try { localStorage.setItem(DISMISS_KEY, String(Date.now())); } catch (e) {}
      bar.remove();
    });
    var btn = bar.querySelector('.mv-btn');
    if (btn) btn.addEventListener('click', function () {
      if (!deferredPrompt) { bar.remove(); return; }
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then(function () { deferredPrompt = null; bar.remove(); });
    });
  }

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredPrompt = e;
    show('prompt');
  });
  window.addEventListener('appinstalled', function () {
    var bar = document.getElementById('mv-install');
    if (bar) bar.remove();
  });

  var ua = window.navigator.userAgent || '';
  var isIOS = /iphone|ipad|ipod/i.test(ua) ||
              (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var isSafari = /safari/i.test(ua) && !/crios|fxios|edgios|opios/i.test(ua);
  if (isIOS && isSafari) {
    var start = function () { setTimeout(function () { show('ios'); }, 1200); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();
  }
})();
