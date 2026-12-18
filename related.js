/* Related stories for articles that lack a static .related-stories block
   (roundups + older articles). Uses search-index.json, reuses the existing
   related-card CSS, heading translated by lang.js dictionary. */
(function () {
  if (!/^\/articles\//.test(location.pathname)) return;
  if (document.querySelector('.related-stories')) return;
  var self = location.pathname.replace(/\.html$/, '');
  var title = (document.querySelector('h1') || {}).textContent || '';
  var pill = (document.querySelector('.pill') || {}).textContent || '';
  var stop = {the:1,and:1,for:1,with:1,from:1,that:1,this:1,will:1,has:1,have:1,are:1,was:1,were:1,after:1,over:1,into:1,news:1,roundup:1,telugu:1,usa:1,india:1,indian:1,2026:1};
  function words(s){var o={};(s||'').toLowerCase().replace(/[^a-z0-9\s-]/g,' ').split(/\s+/).forEach(function(w){if(w.length>2&&!stop[w])o[w]=1;});return o;}
  var tw = words(title);
  fetch('/search-index.json').then(function(r){return r.json();}).then(function(idx){
    var items = Array.isArray(idx) ? idx : (idx.items || idx.articles || []);
    var scored = items.filter(function(it){return it.u && it.u.replace(/\.html$/,'') !== self;}).map(function(it){
      var s = 0;
      if (pill && it.c && it.c.trim() === pill.trim()) s += 5;
      var iw = words(it.t);
      Object.keys(tw).forEach(function(w){ if (iw[w]) s += 3; });
      // keyword body overlap, lighter
      var kw = (it.k || '').toLowerCase();
      Object.keys(tw).forEach(function(w){ if (kw.indexOf(w) > -1) s += 0.5; });
      return {it: it, s: s};
    }).sort(function(a,b){ return b.s - a.s || (b.it.d||'').localeCompare(a.it.d||''); });
    var picked = scored.slice(0, 4);
    if (!picked.length) return;
    function esc(s){return String(s||'').replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
    var sec = document.createElement('div');
    sec.className = 'related-stories';
    sec.innerHTML = '<h3>Related Stories</h3><div class="related-grid">' + picked.map(function(p){
      return '<a href="' + esc(p.it.u) + '" class="related-card"><span class="related-cat">' + esc(p.it.c) +
        '</span><span class="related-title">' + esc(p.it.t) + '</span><span class="related-date">' + esc(p.it.d) + '</span></a>';
    }).join('') + '</div>';
    var anchor = document.querySelector('.article-body') || document.querySelector('article') || document.querySelector('main');
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(sec, anchor.nextSibling);
    else document.body.appendChild(sec);
    // If Telugu mode is on, lang.js MutationObserver translates the heading.
  }).catch(function(){});
})();
