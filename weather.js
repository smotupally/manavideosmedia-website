/* Mana Videos Media — homepage weather strip (2026-12-21).
   Open-Meteo (free, no key): Houston/Dallas/Chicago/Hyderabad.
   Cached 30 min in localStorage; hides gracefully on failure.
   CSP connect-src allows api.open-meteo.com (see _headers). */
(function () {
  if (window.__mvWeather) return;
  window.__mvWeather = true;
  if (!/^\/(index\.html)?$/.test(location.pathname)) return;
  function lang() {
    try { return localStorage.getItem('mvLang') === 'te' ? 'te' : 'en'; }
    catch (e) { return 'en'; }
  }
  var CITIES = [
    { en: 'Houston', te: 'హ్యూస్టన్', lat: 29.76, lon: -95.37, unit: 'F' },
    { en: 'Dallas', te: 'డల్లాస్', lat: 32.78, lon: -96.80, unit: 'F' },
    { en: 'Chicago', te: 'చికాగో', lat: 41.88, lon: -87.63, unit: 'F' },
    { en: 'Hyderabad', te: 'హైదరాబాద్', lat: 17.39, lon: 78.49, unit: 'C' }
  ];
  /* WMO weather codes -> short label */
  function cond(code, te) {
    var m = [
      [0, 'Clear', 'స్పష్టం'], [1, 'Mostly clear', 'దాదాపు స్పష్టం'],
      [2, 'Partly cloudy', 'పాక్షిక మేఘాలు'], [3, 'Cloudy', 'మేఘాలు'],
      [45, 'Fog', 'పొగమంచు'], [48, 'Fog', 'పొగమంచు'],
      [51, 'Drizzle', 'చినుకులు'], [53, 'Drizzle', 'చినుకులు'], [55, 'Drizzle', 'చినుకులు'],
      [61, 'Rain', 'వర్షం'], [63, 'Rain', 'వర్షం'], [65, 'Heavy rain', 'భారీ వర్షం'],
      [71, 'Snow', 'మంచు'], [73, 'Snow', 'మంచు'], [75, 'Heavy snow', 'భారీ మంచు'],
      [80, 'Showers', 'జల్లులు'], [81, 'Showers', 'జల్లులు'], [82, 'Heavy showers', 'భారీ జల్లులు'],
      [95, 'Thunderstorm', 'ఉరుముల వర్షం'], [96, 'Thunderstorm', 'ఉరుముల వర్షం'],
      [99, 'Thunderstorm', 'ఉరుముల వర్షం']
    ];
    for (var i = 0; i < m.length; i++) {
      if (m[i][0] === code) return te ? m[i][2] : m[i][1];
    }
    return te ? 'వాతావరణం' : 'Weather';
  }
  var css = [
    '.mv-weather{display:flex;gap:8px;overflow-x:auto;max-width:1140px;margin:0 auto;padding:10px 18px;min-height:58px;',
    'scrollbar-width:none}.mv-weather::-webkit-scrollbar{display:none}',
    '.mv-weather a{flex:1 0 auto;min-width:128px;border:1px solid var(--border);',
    'background:var(--card);border-radius:10px;padding:8px 12px;color:var(--text);',
    'text-decoration:none;line-height:1.35}',
    '.mv-weather .city{font-size:13px;color:var(--muted);display:block}',
    '.mv-weather .temp{font-size:19px;font-weight:800}',
    '.mv-weather .cond{font-size:13px;color:var(--gold-light)}',
    '@media print{.mv-weather{display:none}}'
  ].join('');
  var style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  function render(strip, data) {
    var te = lang() === 'te';
    strip.innerHTML = '';
    CITIES.forEach(function (c, i) {
      var cur = data[i] && data[i].current;
      if (!cur) return;
      var temp = cur.temperature_2m;
      if (c.unit === 'C') temp = (temp - 32) * 5 / 9;
      var a = document.createElement('a');
      a.href = 'https://www.google.com/search?q=weather+' + encodeURIComponent(c.en);
      a.target = '_blank'; a.rel = 'noopener';
      a.addEventListener('click', function () {
        if (window.mvTrack) mvTrack('weather-tap', { city: c.en });
      });
      a.innerHTML = '<span class="city"></span><span class="temp"></span> ' +
        '<span class="cond"></span>';
      a.querySelector('.city').textContent = te ? c.te : c.en;
      a.querySelector('.temp').textContent =
        Math.round(temp) + '°' + c.unit;
      a.querySelector('.cond').textContent = cond(cur.weather_code, te);
      strip.appendChild(a);
    });
    if (!strip.children.length) strip.remove();
  }

  function init() {
    var main = document.querySelector('main');
    if (!main || document.querySelector('.mv-weather')) return;
    var strip = document.createElement('div');
    strip.className = 'mv-weather';
    strip.setAttribute('aria-label', lang() === 'te' ? 'వాతావరణం' : 'Weather');
    main.insertBefore(strip, main.firstChild);
    var cached = null;
    try { cached = JSON.parse(localStorage.getItem('mvWeather') || 'null'); } catch (e) {}
    if (cached && Date.now() - cached.at < 30 * 60 * 1000 && cached.data) {
      render(strip, cached.data);
      return;
    }
    var url = 'https://api.open-meteo.com/v1/forecast?latitude=' +
      CITIES.map(function (c) { return c.lat; }).join(',') +
      '&longitude=' + CITIES.map(function (c) { return c.lon; }).join(',') +
      '&current=temperature_2m,weather_code&temperature_unit=fahrenheit';
    fetch(url).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    }).then(function (data) {
      if (!Array.isArray(data)) data = [data];
      try {
        localStorage.setItem('mvWeather', JSON.stringify({ at: Date.now(), data: data }));
      } catch (e) {}
      render(strip, data);
    }).catch(function () {
      if (cached && cached.data) render(strip, cached.data);
      else strip.remove();
    });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else { init(); }
})();
