/* Mana Videos Media — Umami click events (2026-12-21).
   Guarded helper: no-op when Umami is absent/blocked. Event props
   carry no personal data (no queries, titles, or URLs). */
(function () {
  if (window.mvTrack) return;
  window.mvTrack = function (name, props) {
    try {
      if (window.umami && typeof window.umami.track === 'function') {
        window.umami.track(name, props || {});
      }
    } catch (e) {}
  };
})();
