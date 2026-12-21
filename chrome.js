/* Mana Videos Media — shared page chrome (2026-12-18 consolidation).
   Date topbar, dropdown menus, mobile-menu label toggle, news ticker,
   reading progress + scroll fade-in, service-worker registration.
   Previously copy-pasted inline into every root page (and date/dropdown
   into every article). Loaded via navfix.js on every page; guards make
   it a no-op where an old inline copy already ran (existing articles),
   so nothing double-wires. Back-to-top lives in top.js only. */
(function () {
  if (window.__mvChrome) return;
  window.__mvChrome = true;

(function () {
  var teDays = ['ఆదివారం','సోమవారం','మంగళవారం','బుధవారం','గురువారం','శుక్రవారం','శనివారం'];
  var now = new Date();
  var opts = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
  var dateStr = now.toLocaleDateString('en-US', opts) + ' | ' + teDays[now.getDay()];
  document.querySelectorAll('.topbar .date').forEach(function (el) {
    el.textContent = dateStr;
  });
})();

// Dropdown: hover on desktop, tap on mobile
(function() {
  var isMobile = function() { return window.innerWidth <= 768 || window.matchMedia('(hover: none)').matches; };
  
  document.querySelectorAll('.has-dropdown').forEach(function(item) {
    var dropdown = item.querySelector('.dropdown');
    var link = item.querySelector(':scope > a');
    if (!dropdown || !link) return;
    if (link.getAttribute('aria-haspopup') === 'true') return; // inline copy already wired (articles)
    
    // Make it clear this is tappable
    link.style.cursor = 'pointer';
    link.setAttribute('aria-haspopup', 'true');
    
    // Desktop hover
    var hideTimer = null;
    function showDropdown() {
      if (!isMobile()) {
        clearTimeout(hideTimer);
        var rect = item.getBoundingClientRect();
        dropdown.style.position = 'fixed';
        dropdown.style.top = rect.bottom + 'px';
        dropdown.style.left = rect.left + 'px';
        dropdown.style.display = 'block';
      }
    }
    function hideDropdown() {
      if (!isMobile()) {
        clearTimeout(hideTimer);
        hideTimer = setTimeout(function() { dropdown.style.display = 'none'; }, 200);
      }
    }
    item.addEventListener('mouseenter', showDropdown);
    item.addEventListener('mouseleave', hideDropdown);
    
    // Mobile: tap toggles (use touchstart for instant iOS response + click fallback)
    var lastTouchToggle = 0;
    function toggleDropdown(e) {
      if (!isMobile()) return;
      e.preventDefault();
      e.stopPropagation();
      if (e.type === 'click' && Date.now() - lastTouchToggle < 700) return;
      if (e.type === 'touchstart') lastTouchToggle = Date.now();
      
      var isOpen = dropdown.classList.contains('mobile-open');
      document.querySelectorAll('.has-dropdown .dropdown').forEach(function(d) {
        d.style.removeProperty('display');
        d.classList.remove('mobile-open');
      });
      if (!isOpen) {
        // Mobile/tablet: fixed overlay panel under the item, clamped so
        // the 220px panel never overflows the right edge of the screen.
        // position:fixed (not absolute) is required: .navlinks is a
        // horizontal scroll box (overflow-x:auto), which clips an
        // absolutely-positioned panel below the nav to invisibility.
        var liRect = item.getBoundingClientRect();
        var panelLeft = Math.max(8, Math.min(liRect.left, window.innerWidth - 236));
        dropdown.style.position = 'fixed';
        dropdown.style.top = liRect.bottom + 'px';
        dropdown.style.left = panelLeft + 'px';
        dropdown.style.setProperty('display', 'block', 'important');
        dropdown.classList.add('mobile-open');
      }
    }
    link.addEventListener('touchstart', toggleDropdown, {passive: false});
    link.addEventListener('click', toggleDropdown);
  });
  
  // Close on tap elsewhere
  document.addEventListener('touchstart', function(e) {
    if (isMobile() && !e.target.closest('.has-dropdown')) {
      document.querySelectorAll('.has-dropdown .dropdown').forEach(function(d) {
        d.style.removeProperty('display');
        d.classList.remove('mobile-open');
      });
    }
  }, {passive: true});
  document.addEventListener('click', function(e) {
    if (isMobile() && !e.target.closest('.has-dropdown')) {
      document.querySelectorAll('.has-dropdown .dropdown').forEach(function(d) {
        d.style.removeProperty('display');
        d.classList.remove('mobile-open');
      });
    }
  });
})();

// Mobile menu: tapping the open menu's label again closes it.
(function(){document.querySelectorAll('.mnav-label').forEach(function(l){if(l.dataset.mvMnav)return;l.dataset.mvMnav='1';l.addEventListener('click',function(e){var i=document.getElementById(l.getAttribute('for'));if(i&&i.checked){e.preventDefault();i.checked=false;}});});})();

(function() {
  function startTicker() {
    var content = document.querySelector('#news-ticker .ticker-content');
    if (!content) { setTimeout(startTicker, 500); return; }
    var pos = 0;
    var width = content.scrollWidth;
    if (width < 100) { setTimeout(startTicker, 500); return; }
    var paused = false;
    var ticker = document.getElementById('news-ticker');
    if (ticker) {
      ticker.addEventListener('mouseenter', function() { paused = true; });
      ticker.addEventListener('mouseleave', function() { paused = false; });
    }
    setInterval(function() {
      if (paused) return;
      pos -= 2;
      if (-pos >= width / 2) { pos = 0; }
      content.style.transform = 'translateX(' + pos + 'px)';
    }, 16);
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startTicker);
  } else {
    startTicker();
  }
})();

  // Reading progress + fade-in: only the pages that always had them.
  if (/^\/(index|about|archive|contact|stories)?(\.html)?$/.test(window.location.pathname)) {
  (function() {
    // 1. Reading progress bar
    var progress = document.createElement('div');
    progress.className = 'read-progress';
    document.body.appendChild(progress);
    window.addEventListener('scroll', function() {
      var h = document.documentElement;
      var pct = (h.scrollTop / (h.scrollHeight - h.clientHeight)) * 100;
      progress.style.width = pct + '%';
    });

    // 2. Scroll fade-in
    var observer = new IntersectionObserver(function(entries) {
      entries.forEach(function(e) {
        if (e.isIntersecting) e.target.classList.add('visible');
      });
    }, { threshold: 0.1 });
    document.querySelectorAll('.card, .hero, section h2').forEach(function(el) {
      el.classList.add('fade-in');
      observer.observe(el);
    });
  })();
  }

// Category landing pages (2026-12-18): existing articles still carry
// stories.html?cat=... nav links; point them at /visa, /community,
// /politics, /nri-hub without editing 321 article files.
(function () {
  var map = { community: '/community', politics: '/politics',
              nri: '/nri-hub', visa: '/visa' };
  document.querySelectorAll('a[href*="?cat="]').forEach(function (a) {
    var m = /[?&]cat=(community|politics|nri|visa)\b/.exec(a.getAttribute('href') || '');
    if (m) a.setAttribute('href', map[m[1]]);
  });
})();

// Footer Explore links (2026-12-21): Visa Help, Reels, Events and
// Corrections added at runtime so all pages get them without a
// 337-file sweep. Generated pages already carry them statically.
(function () {
  var foot = document.querySelector('footer');
  if (!foot) return;
  var heads = foot.querySelectorAll('h2,h4');
  for (var i = 0; i < heads.length; i++) {
    if (/Explore|చూడండి/.test(heads[i].textContent)) {
      var ul = heads[i].parentNode.querySelector('ul');
      if (ul) {
        [['/reels', 'Reels'], ['/events', 'Events'],
         ['/visa-help', 'Visa Help'], ['/corrections', 'Corrections']]
        .forEach(function (pair) {
          if (foot.querySelector('a[href="' + pair[0] + '"]')) return;
          var li = document.createElement('li');
          li.innerHTML = '<a href="' + pair[0] + '">' + pair[1] + '</a>';
          ul.appendChild(li);
        });
      }
      break;
    }
  }
})();

if ('serviceWorker' in navigator) { window.addEventListener('load', function () { navigator.serviceWorker.register('/sw.js').catch(function () {}); }); }
})();
