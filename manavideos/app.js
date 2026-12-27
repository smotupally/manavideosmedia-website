/* Mana Videos — manavideos.com | plain JS, no build step, free static hosting */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  var PLAY_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.8v16.4c0 .9 1 1.5 1.8 1L21 13a1.2 1.2 0 0 0 0-2L7.8 2.9C7 2.4 6 3 6 3.8z"/></svg>';
  var SHARE_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 16.1c-.8 0-1.5.3-2 .8L8.9 12.7a3.3 3.3 0 0 0 0-1.4l7-4.1c.6.5 1.3.8 2.1.8a3.1 3.1 0 1 0-3.1-3.1c0 .3 0 .5.1.8l-7 4.1a3.1 3.1 0 1 0 0 4.4l7.1 4.2c-.1.2-.1.5-.1.7a3.1 3.1 0 1 0 3-3z"/></svg>';

  function profileUrl(handle) { return "https://www.instagram.com/" + handle + "/"; }
  function embedUrl(reel) { return "https://www.instagram.com/reel/" + reel + "/embed"; }
  function channelById(id) {
    return (window.MV_CHANNELS || []).filter(function (c) { return c.id === id; })[0];
  }

  /* mark active nav */
  var page = document.body.getAttribute("data-page") || "";
  $$("[data-nav]").forEach(function (a) {
    if (a.getAttribute("data-nav") === page) a.classList.add("active");
  });

  /* prefetch watch feed on intent/idle */
    var prefetchedWatch = false;
    var prefetchWatch = function () {
      if (prefetchedWatch || document.body.getAttribute("data-page") === "watch") return;
      prefetchedWatch = true;
      ["/watch", "/data.js"].forEach(function (href) {
        var l = document.createElement("link");
        l.rel = "prefetch"; l.href = href; document.head.appendChild(l);
      });
    };
    document.addEventListener("mouseover", function (e) {
      if (e.target.closest && e.target.closest('a[href^="/watch"]')) prefetchWatch();
    }, { passive: true });
    document.addEventListener("touchstart", function (e) {
      if (e.target.closest && e.target.closest('a[href^="/watch"]')) prefetchWatch();
    }, { passive: true });
    if ("requestIdleCallback" in window) requestIdleCallback(prefetchWatch, { timeout: 4000 });

    /* breadcrumbs + back-to-top */
  if (page && page !== "home" && page !== "watch") {
    var NAMES = { kids: "Kids Zone", learn: "Learn", play: "Play & Create",
      studio: "Studio", calendar: "2027 Telugu Calendar" };
    var crumbName = NAMES[page];
    if (page === "channel") {
      var chId2 = document.body.getAttribute("data-channel");
      var ch2 = (window.MV_CHANNELS || []).filter(function (c) { return c.id === chId2; })[0];
      crumbName = ch2 ? ch2.name : "Channel";
    }
    if (crumbName) {
      var nav = document.createElement("nav");
      nav.className = "breadcrumbs wrap";
      nav.setAttribute("aria-label", "Breadcrumb");
      nav.innerHTML = '<a href="/">Home</a> <span aria-hidden="true">›</span> ' +
        (page === "channel" ? '<a href="/watch">Watch</a> <span aria-hidden="true">›</span> ' : "") +
        '<span aria-current="page">' + esc(crumbName) + "</span>";
      var header = document.querySelector("header.site");
      if (header && header.parentNode) header.parentNode.insertBefore(nav, header.nextSibling);
    }
  }
  if (page !== "watch") {
    var topBtn = document.createElement("button");
    topBtn.id = "back-top"; topBtn.type = "button";
    topBtn.setAttribute("aria-label", "Back to top");
    topBtn.textContent = "↑";
    document.body.appendChild(topBtn);
    window.addEventListener("scroll", function () {
      topBtn.classList.toggle("show", window.scrollY > 700);
    }, { passive: true });
    topBtn.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }
  var nfSearch = document.getElementById("nf-search");
  if (nfSearch) nfSearch.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && nfSearch.value.trim()) {
      location.href = "/?q=" + encodeURIComponent(nfSearch.value.trim());
    }
  });

  /* ================= HOME ================= */
  function videoCard(ch, v) {
    var cover = ch.id === "music"
      ? '<img class="thumb-img" loading="lazy" decoding="async" fetchpriority="low" alt="" src="https://www.instagram.com/p/' +
        v.reel + '/media/?size=l" onerror="this.remove()">'
      : "";
    return '<a class="vcard" href="/watch?channel=' + ch.id + "&v=" + v.reel + '">' +
      '<div class="thumb" style="--thumb:' + ch.color + '">' + cover +
      '<div class="tt te">' + esc(v.title) + "</div>" +
      '<span class="play">' + PLAY_SVG + "</span></div>" +
      '<div class="meta"><div class="t te">' + esc(v.title) + "</div>" +
      '<div class="c">@' + esc(ch.handle) + "</div></div></a>";
  }
  function previewCard(ch) {
    return '<a class="vcard" href="' + profileUrl(ch.handle) + '" target="_blank" rel="noopener">' +
      '<div class="thumb" style="--thumb:' + ch.color + '">' +
      '<div class="tt">' + esc(ch.name) + '<br><span class="te">' + esc(ch.telugu) + "</span></div>" +
      '<span class="play">' + PLAY_SVG + "</span></div>" +
      '<div class="meta"><span class="badge">Preview</span>' +
      '<div class="t" style="margin-top:6px">Watch on Instagram</div>' +
      '<div class="c">@' + esc(ch.handle) + "</div></div></a>";
  }

  if (page === "home") {
    var rows = $("#channel-rows");
    if (rows) {
      rows.innerHTML = window.MV_CHANNELS.map(function (ch) {
        var cards = ch.videos.length
          ? ch.videos.map(function (v) { return videoCard(ch, v); }).join("")
          : previewCard(ch) + previewCard(ch);
        return '<section class="block" aria-label="' + esc(ch.name) + ' videos">' +
          '<div class="sec-head"><h2>' + esc(ch.name) + '</h2><span class="te">' + esc(ch.telugu) + "</span>" +
          '<span style="color:var(--muted)">' + esc(ch.tagline) + "</span>" +
          '<a class="more" href="/' + ch.id + '">manavideos.com/' + ch.id + ' →</a></div>' +
          '<div class="row-scroll">' + cards + "</div></section>";
      }).join("");
    }

    /* ---- homepage utility strip: live India/USA time + next festival ---- */
    var util=$("#utility-strip");
    if(util){
      var FEST=[["2027-01-03","Saphala Ekadasi"],["2027-01-14","Bhogi"],
        ["2027-01-15","Makara Sankranti"],["2027-04-07","Ugadi"],
        ["2027-04-15","Sri Rama Navami"],["2027-09-04","Vinayaka Chavithi"],
        ["2027-10-09","Dasara"],["2027-10-29","Deepavali"]];
      var paintUtil=function(){
        var now=new Date();
        var fmt=function(tz){return new Intl.DateTimeFormat("en-US",
          {hour:"numeric",minute:"2-digit",hour12:true,timeZone:tz,weekday:"short"}).format(now);};
        var today=new Date();today.setHours(0,0,0,0);
        var next=FEST.filter(function(f){return new Date(f[0]+"T00:00:00")>=today;})[0];
        var festTxt="";
        if(next){
          var days=Math.round((new Date(next[0]+"T00:00:00")-today)/86400000);
          festTxt='<span class="util-sep">·</span><span>Next festival: <strong>'+next[1]+
            "</strong> "+(days===0?"today":days===1?"tomorrow":"in "+days+" days")+"</span>";
        }
        var abbr=function(tz){
          if(tz==="Asia/Kolkata")return "IST";
          var p=new Intl.DateTimeFormat("en-US",{timeZone:tz,timeZoneName:"short"})
            .formatToParts(now).filter(function(x){return x.type==="timeZoneName";})[0];
          return p?p.value:"";};
        var cell=function(label,tz){
          return '<span class="util-cell"><small>'+label+" ("+abbr(tz)+')</small><strong>'+fmt(tz)+"</strong></span>";};
        util.innerHTML=cell("🇮🇳 India","Asia/Kolkata")+
          cell("Texas","America/Chicago")+
          cell("Eastern","America/New_York")+
          cell("Pacific","America/Los_Angeles")+
          (next?'<span class="util-cell util-fest"><small>Next festival</small><strong>'+
            next[1]+" · "+(days===0?"today":days===1?"tomorrow":"in "+days+" days")+"</strong></span>":"");
      };
      paintUtil();setInterval(paintUtil,30000);
    }

    var fest = $("#festival-strip");
    if (fest) {
      var FESTIVALS = [
        ["2027-01-01", "New Year", "నూతన సంవత్సరం"],
        ["2027-01-14", "Bhogi", "భోగి"],
        ["2027-01-15", "Makara Sankranti", "మకర సంక్రాంతి"],
        ["2027-04-07", "Ugadi", "ఉగాది"],
        ["2027-04-15", "Sri Rama Navami", "శ్రీరామ నవమి"],
        ["2027-09-04", "Vinayaka Chavithi", "వినాయక చవితి"],
        ["2027-10-09", "Dasara", "దసరా"],
        ["2027-10-29", "Deepavali", "దీపావళి"]
      ];
      var today = new Date(); today.setHours(0, 0, 0, 0);
      var next = null;
      for (var fi = 0; fi < FESTIVALS.length; fi++) {
        var fd = new Date(FESTIVALS[fi][0] + "T00:00:00");
        if (fd >= today) { next = { f: FESTIVALS[fi], d: fd }; break; }
      }
      if (next) {
        var days = Math.round((next.d - today) / 86400000);
        var when = days === 0 ? "Today!" : days === 1 ? "Tomorrow!" : days + " days to go";
        fest.innerHTML = '<a class="festival-card" href="/calendar">' +
          '<span class="festival-emoji">🪔</span><span><strong>' + esc(next.f[1]) +
          ' <span class="te">' + esc(next.f[2]) + "</span></strong> · " + when +
          '<br><span style="color:var(--muted)">Full 2027 Telugu calendar →</span></span></a>';
      }
    }
    var festWrap = $("#festival-strip");
    if (festWrap && window.MV_PHRASES && window.MV_PHRASES.length) {
      var dayNum = Math.floor(Date.now() / 86400000);
      var ph = window.MV_PHRASES[dayNum % window.MV_PHRASES.length];
      var pdiv = document.createElement("div");
      pdiv.innerHTML = '<button type="button" class="phrase-card" id="phrase-card">' +
        '<span class="festival-emoji">💬</span><span><strong>Phrase of the day · ' +
        '<span class="te">' + esc(ph[0]) + "</span></strong><br>" +
        '<span style="color:var(--muted)">' + esc(ph[1]) + " — " + esc(ph[2]) +
        " · tap to hear 🔊</span></span></button>";
      festWrap.parentNode.insertBefore(pdiv, festWrap.nextSibling);
      var phraseIdx = dayNum % window.MV_PHRASES.length;
      pdiv.querySelector("#phrase-card").addEventListener("click", function () {
        var playPhrase = function () {
          var src = window.MV_PHRASE_AUDIO && window.MV_PHRASE_AUDIO[phraseIdx];
          if (!src) return false;
          if (window.__phAudio) window.__phAudio.pause();
          window.__phAudio = new Audio(src);
          window.__phAudio.play().catch(function () {});
          return true;
        };
        if (playPhrase()) return;
        var sc = document.createElement("script");
        sc.src = "phrase-audio.js?v=20261221zn";
        sc.onload = function () { if (!playPhrase()) fallbackPhrase(); };
        sc.onerror = fallbackPhrase;
        document.body.appendChild(sc);
        function fallbackPhrase() {
        try {
          var u = new SpeechSynthesisUtterance(ph[0]);
          u.lang = "te-IN"; u.rate = 0.85;
          var v = speechSynthesis.getVoices().filter(function (x) {
            return x.lang && x.lang.toLowerCase().indexOf("te") === 0;
          })[0];
          if (v) u.voice = v;
          speechSynthesis.cancel(); speechSynthesis.speak(u);
        } catch (e) {}
        }
      });
    }
    function favList() {
      try { return JSON.parse(localStorage.getItem("mv-favs") || "[]"); } catch (e) { return []; }
    }
    function findVideo(reel) {
      for (var ci = 0; ci < window.MV_CHANNELS.length; ci++) {
        var ch = window.MV_CHANNELS[ci];
        for (var vi = 0; vi < ch.videos.length; vi++) {
          if (ch.videos[vi].reel === reel) return { ch: ch, v: ch.videos[vi] };
        }
      }
      return null;
    }
    var searchInput = $("#home-search"), searchResults = $("#search-results");
    var qParam = new URLSearchParams(location.search).get("q");
    if (searchInput && searchResults) {
      searchInput.addEventListener("input", function () {
        var q = searchInput.value.trim().toLowerCase();
        if (!q) { searchResults.style.display = "none"; searchResults.innerHTML = ""; return; }
        var SYN = { coffee: "కాఫీ", dosa: "దోసె", hair: "జుట్టు", skin: "చర్మం",
          car: "కార్లు suv", bike: "బైక్", song: "music", songs: "music",
          story: "కథ", stories: "కథలు", kids: "kids",
          rasi: "horoscope", zodiac: "horoscope", astrology: "horoscope",
          aries: "మేష", taurus: "వృషభ", gemini: "మిథున", cancer: "కర్కాటక",
          leo: "సింహ", virgo: "కన్య", libra: "తులా", scorpio: "వృశ్చిక",
          sagittarius: "ధనుస్సు", capricorn: "మకర", aquarius: "కుంభ", pisces: "మీన" };
        var terms = [q].concat((SYN[q] || "").split(" ").filter(Boolean));
        var hits = [];
        window.MV_CHANNELS.forEach(function (ch) {
          ch.videos.forEach(function (v) {
            var hay = (v.title + " " + ch.name + " " + ch.telugu + " " + ch.handle).toLowerCase();
            if (terms.some(function (t) { return hay.indexOf(t) !== -1; })) {
              hits.push(videoCard(ch, v));
            }
          });
        });
        searchResults.style.display = "";
        searchResults.innerHTML = hits.length ? hits.join("") :
          '<p class="prose">No videos match "' + esc(searchInput.value.trim()) + '" yet.</p>';
      });
      if (qParam) {
        searchInput.value = qParam;
        searchInput.dispatchEvent(new Event("input"));
        searchInput.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }
    var contBox = $("#continue-row");
    if (contBox) {
      try {
        var last = JSON.parse(localStorage.getItem("mv-last") || "null");
        if (last && last.reel && findVideo(last.reel)) {
          var lf = findVideo(last.reel);
          contBox.innerHTML = '<section class="block"><div class="sec-head"><h2>Continue watching</h2></div>' +
            '<div class="row-scroll">' + videoCard(lf.ch, lf.v) + "</div></section>";
        }
      } catch (e) {}
    }
    var favBox = $("#favorites-row");
    if (favBox) {
      var favCards = favList().map(findVideo).filter(Boolean)
        .map(function (x) { return videoCard(x.ch, x.v); });
      if (favCards.length) {
        favBox.innerHTML = '<section class="block"><div class="sec-head"><h2>Your favorites ❤️</h2></div>' +
          '<div class="row-scroll">' + favCards.join("") + "</div></section>";
      }
    }
    var feat = $("#featured-row");
    if (feat) {
      var picks = [];
      window.MV_CHANNELS.forEach(function (ch) {
        if (ch.videos[0]) picks.push(videoCard(ch, ch.videos[0]));
      });
      feat.innerHTML = picks.join("");
    }
  }


  /* ================= CHANNEL PAGE (/devops, /history, ...) ================= */
  if (page === "channel") {
    var chId = document.body.getAttribute("data-channel");
    var ch = channelById(chId);
    var box = $("#channel-page");
    if (ch && box) {
      var cards = ch.videos.length
        ? ch.videos.map(function (v) { return videoCard(ch, v); }).join("")
        : previewCard(ch);
      var others = window.MV_CHANNELS.filter(function (c) { return c.id !== ch.id; })
        .map(function (c) {
          return '<a class="chan-chip" href="/' + c.id + '"><span class="dot" style="background:' +
            c.color + '"></span>' + esc(c.name) + "</a>";
        }).join("");
      var rasiHtml = "";
      if (ch.id === "horoscope" && ch.videos.length >= 12) {
        var saved = "";
        try { saved = localStorage.getItem("mv-rasi") || ""; } catch (e) {}
        rasiHtml = '<section class="block"><div class="sec-head"><h2>Select your rasi</h2>' +
          '<span class="te">మీ రాశిని ఎంచుకోండి</span></div>' +
          '<div class="rasi-grid">' + ch.videos.slice(0, 12).map(function (v) {
            var name = v.title.replace(/ —.*$/, "");
            return '<button type="button" class="rasi-btn' + (saved === v.reel ? " mine" : "") +
              '" data-reel="' + esc(v.reel) + '">' + esc(name) +
              (saved === v.reel ? '<span class="rasi-mine">Your rasi</span>' : "") + "</button>";
          }).join("") + "</div></section>";
      }
      box.innerHTML =
        '<section class="block chan-hero" style="--thumb:' + ch.color + '">' +
        '<div class="sec-head"><h2>' + esc(ch.name) + '</h2><span class="te">' + esc(ch.telugu) + "</span></div>" +
        '<p class="prose">' + esc(ch.tagline) + " · <strong>@" + esc(ch.handle) + "</strong></p>" +
        '<p class="prose" style="color:var(--muted)">This channel\'s page: <strong>manavideos.com/' + ch.id + "</strong> — share it anywhere.</p>" +
        '<div class="btn-row" style="margin-top:14px">' +
        '<a class="btn gold" href="/watch?channel=' + ch.id + '">▶ Watch feed</a>' +
        '<a class="btn ghost" href="' + profileUrl(ch.handle) + '" target="_blank" rel="noopener">Follow on Instagram</a>' +
        '<button class="btn ghost" id="chan-share" type="button">Share this page</button></div></section>' +
        rasiHtml +
        '<section class="block"><div class="sec-head"><h2>Videos</h2>' +
        '<span style="color:var(--muted)">' + (ch.videos.length ? ch.videos.length + " videos — tap to play here" : "Coming soon here — watch on Instagram meanwhile") + "</span></div>" +
        '<div class="chan-grid">' + cards + "</div></section>" +
        '<section class="block"><div class="sec-head"><h2>More channels</h2></div>' +
        '<div class="chan-chips">' + others + "</div></section>";
      box.addEventListener("click", function (e) {
        var rb = e.target.closest(".rasi-btn"); if (!rb) return;
        try { localStorage.setItem("mv-rasi", rb.getAttribute("data-reel")); } catch (err) {}
        location.href = "/watch?channel=horoscope&v=" + rb.getAttribute("data-reel");
      });
      var sb = $("#chan-share");
      if (sb) sb.addEventListener("click", function () {
        var url = "https://manavideos.com/" + ch.id;
        var text = ch.name + " — " + ch.tagline + " | Mana Videos";
        if (navigator.share) navigator.share({ title: text, text: text, url: url }).catch(function () {});
        else window.open("https://wa.me/?text=" + encodeURIComponent(text + " " + url), "_blank", "noopener");
      });
    }
  }


  /* ================= 2027 TELUGU CALENDAR ================= */
  if (page === "calendar") {
    var cbox = $("#calendar-page");
    if (cbox && window.MV_CALENDAR_2027) {
      var MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
      var DAYS = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
      var todayC = new Date(); todayC.setHours(0,0,0,0);
      var nextIdx = window.MV_CALENDAR_2027.findIndex(function (f) {
        return new Date(f[0] + "T00:00:00") >= todayC;
      });
      var html = '<section class="block"><div class="sec-head"><h2>2027 Telugu Calendar</h2>' +
        '<span class="te">తెలుగు క్యాలెండర్ 2027</span></div>' +
        '<p class="prose">Sri Parabhava nama samvatsaram until 6 April, then ' +
        '<strong>Sri Plavanga nama samvatsaram</strong> from Ugadi, Wednesday 7 April 2027. ' +
        'Shalivahana Shaka 1949. Dates follow the Hyderabad (Amanta) panchangam — every Telugu month ' +
        'ends on Amavasya. In the USA some festivals fall a day earlier; your temple calendar decides local puja days.</p>' +
        '<div class="btn-row" style="margin:14px 0">' +
        '<a class="btn gold" href="/horoscope">Rasi phalalu</a>' +
        '<a class="btn ghost" href="/play">Make a greeting card</a>' +
        '<button class="btn ghost" id="cal-print" type="button">Print calendar</button>' +
        '<button class="btn ghost" id="cal-ics-all" type="button">Download full year (.ics)</button>' +
        '<button class="btn ghost" id="cal-wa" type="button">Share on WhatsApp</button>' +
        '<button class="btn ghost" id="cal-copy" type="button">Copy as text</button></div>' +
        '<div class="btn-row" style="margin:0 0 14px">' +
        '<button class="btn small ghost" id="cal-view-list" type="button">List view</button>' +
        '<button class="btn small gold" id="cal-view-grid" type="button">Month grid</button>' +
        '<button class="btn small ghost" id="cal-major" type="button" aria-pressed="false">Major festivals only</button></div>' +
        '<div id="cal-grid" style="display:none"></div>' +
        '<div class="field"><label for="cal-search">Search festival</label>' +
        '<input type="text" id="cal-search" placeholder="e.g. Ugadi, Deepavali, Bathukamma"></div></section>';
      var curMonth = -1;
      window.MV_CALENDAR_2027.forEach(function (f, i) {
        var d = new Date(f[0] + "T00:00:00");
        if (d.getMonth() !== curMonth) {
          if (curMonth !== -1) html += "</div></section>";
          curMonth = d.getMonth();
          html += '<section class="block cal-month"><div class="sec-head"><h2>' +
            MONTHS[curMonth] + ' 2027</h2></div><div class="cal-list">';
        }
        var days = Math.round((d - todayC) / 86400000);
        var when = days === 0 ? "Today" : days === 1 ? "Tomorrow" :
          days > 1 ? "in " + days + " days" : "";
        html += '<div class="cal-row' + (f[4] ? " major" : "") + (i === nextIdx ? " next" : "") +
          '" data-search="' + esc((f[1] + " " + f[2]).toLowerCase()) + '">' +
          '<div class="cal-date"><strong>' + d.getDate() + "</strong><span>" +
          MONTHS[d.getMonth()].slice(0,3) + " · " + DAYS[d.getDay()].slice(0,3) + "</span></div>" +
          '<div class="cal-info"><strong>' + esc(f[1]) + ' <span class="te">' + esc(f[2]) + "</span></strong>" +
          (i === nextIdx ? ' <span class="badge">Next</span>' : "") +
          (f[3] ? '<div class="cal-note">' + esc(f[3]) + "</div>" : "") +
          (when ? '<div class="cal-when">' + when + "</div>" : "") + "</div>" +
          '<button class="btn small ghost cal-add" type="button" data-i="' + i +
          '" aria-label="Add ' + esc(f[1]) + ' to my calendar">+ Cal</button></div>';
      });
      html += "</div></section>";
      html += '<section class="block"><div class="sec-head"><h2>Telugu months (masams)</h2>' +
        '<span class="te">మాసాలు</span></div><div class="cal-list">' +
        (window.MV_MASAMS_2027 || []).map(function (m) {
          return '<div class="cal-row"><div class="cal-info"><strong>' + esc(m[0]) +
            ' <span class="te">' + esc(m[1]) + '</span></strong></div>' +
            '<div class="cal-note">' + esc(m[2]) + "</div></div>";
        }).join("") + "</div></section>";
      html += '<section class="block"><div class="sec-head"><h2>India &amp; USA holidays 2027</h2></div>' +
        '<div class="cal-list">' + (window.MV_HOLIDAYS_2027 || []).map(function (h) {
          var hd = new Date(h[0] + "T00:00:00");
          return '<div class="cal-row"><div class="cal-date"><strong>' + hd.getDate() +
            "</strong><span>" + MONTHS[hd.getMonth()].slice(0,3) + " · " +
            DAYS[hd.getDay()].slice(0,3) + '</span></div><div class="cal-info"><strong>' +
            esc(h[1]) + '</strong><div class="cal-note">' + esc(h[2]) + "</div></div></div>";
        }).join("") + "</div></section>";
      html += '<section class="block"><div class="sec-head"><h2>Pelli Muhurtham Dates 2027</h2>' +
        '<span class="te">పెళ్లి ముహూర్తాలు</span></div>' +
        '<p class="prose">Telugu (AP &amp; Telangana) wedding dates. Panchangams differ by tradition ' +
        'and city, and a muhurtham also depends on the couple\'s stars — please confirm with your ' +
        'family priest before booking a venue. No dates Aug–Oct (Chaturmasam / Shukra moudhyami season).</p>' +
        '<div class="cal-list">' + (window.MV_MUHURTHAM_2027 || []).map(function (m) {
          var monthIdx = MONTHS.indexOf(m[0]);
          var chips = m[1].length ? m[1].map(function (day) {
            var wd = monthIdx >= 0 ? DAYS[new Date(2027, monthIdx, day).getDay()].slice(0, 3) : "";
            var weekend = wd === "Sat" || wd === "Sun";
            return '<span class="muh-chip' + (weekend ? " weekend" : "") + '">' + day +
              (wd ? " " + wd : "") + "</span>";
          }).join("") : '<span class="cal-note">No muhurtham dates</span>';
          return '<div class="cal-row"><div class="cal-info"><strong>' + esc(m[0]) +
            ' 2027</strong> <span class="cal-note">(' + m[1].length + ' dates)</span>' +
            '<div class="muh-chips">' + chips + "</div></div></div>";
        }).join("") + "</div>" +
        '<p class="prose" style="margin-top:12px">Gold chips fall on a weekend. ' +
        'January 1–2 fall in Dhanurmasam in some traditions — ask your priest. ' +
        'Housewarming (gruhapravesam) dates follow similar rules but differ; confirm separately.</p></section>';
      html += '<section class="block"><div class="sec-head"><h2>Good to know</h2></div>' +
        '<p class="prose">• No Vaikunta Ekadasi falls inside calendar 2027 — previous 20 Dec 2026, next 8 Jan 2028.<br>' +
        '• Bonalu is celebrated on Sundays through Ashadham in Hyderabad.<br>' +
        '• Bathukamma runs from Engili Pula (29 Sep) to Saddula Bathukamma (7 Oct).<br>' +
        '• Dates cross-checked against Hyderabad panchangam sources in Dec 2026; where calendars differ by a day, both are noted. Confirm important puja dates with your temple or priest.</p></section>';
      cbox.innerHTML = html;

      /* ---- calendar layout: sticky month nav + coming-up rail ---- */
      (function(){
        var months=$$(".cal-month",cbox);
        months.forEach(function(sec,i){
          var h=sec.querySelector("h2");
          sec.id="cal-"+(h?h.textContent.split(" ")[0].toLowerCase():"m"+i);
          sec.style.scrollMarginTop="90px";});
        $$("section.block",cbox).forEach(function(sec){
          var h=sec.querySelector("h2");if(!h)return;
          if(h.textContent.indexOf("Muhurtham")!==-1){sec.id="cal-muhurtham";sec.style.scrollMarginTop="90px";}
          if(h.textContent.indexOf("holidays")!==-1){sec.id="cal-holidays";sec.style.scrollMarginTop="90px";}});
        var nav=document.createElement("nav");
        nav.className="cal-nav";nav.setAttribute("aria-label","Jump to month");
        nav.innerHTML=MONTHS.map(function(m){
          return '<a href="#cal-'+m.toLowerCase()+'">'+m.slice(0,3)+"</a>";}).join("")+
          '<a href="#cal-holidays">Holidays</a><a href="#cal-muhurtham">Muhurtham</a>';
        var upcoming=window.MV_CALENDAR_2027.filter(function(f){
          return new Date(f[0]+"T00:00:00")>=todayC;}).slice(0,3);
        var nextMuh="";
        (window.MV_MUHURTHAM_2027||[]).forEach(function(m){
          if(nextMuh)return;var mi=MONTHS.indexOf(m[0]);
          m[1].forEach(function(day){
            if(nextMuh)return;
            var d=new Date(2027,mi,day);
            if(d>=todayC)nextMuh=day+" "+m[0].slice(0,3)+" 2027 ("+DAYS[d.getDay()].slice(0,3)+")";});});
        var rail=document.createElement("aside");
        rail.className="cal-rail";
        rail.innerHTML='<div class="wp-card"><div class="wp-label">Coming up</div>'+
          upcoming.map(function(f){
            var d=new Date(f[0]+"T00:00:00");
            var days=Math.round((d-todayC)/86400000);
            return '<div class="cal-up"><strong>'+esc(f[1])+'</strong><span>'+
              d.getDate()+" "+MONTHS[d.getMonth()].slice(0,3)+" · "+
              (days===0?"Today":days===1?"Tomorrow":"in "+days+" days")+"</span></div>";}).join("")+
          (nextMuh?'<div class="cal-up"><strong>Next muhurtham</strong><span>'+nextMuh+"</span></div>":"")+
          '<div class="btn-row" style="margin-top:14px">'+
          '<button class="btn gold" id="cal-rail-ics" type="button">Download full year</button>'+
          '<button class="btn ghost" id="cal-rail-wa" type="button">Share on WhatsApp</button></div></div>';
        var layout=document.createElement("div");layout.className="cal-layout";
        var mainCol=document.createElement("div");mainCol.className="cal-main";
        while(cbox.firstChild)mainCol.appendChild(cbox.firstChild);
        layout.appendChild(nav);layout.appendChild(mainCol);layout.appendChild(rail);
        cbox.appendChild(layout);
        var railIcs=$("#cal-rail-ics"),railWa=$("#cal-rail-wa");
        if(railIcs)railIcs.addEventListener("click",function(){
          var b=$("#cal-ics-all");if(b)b.click();});
        if(railWa)railWa.addEventListener("click",function(){
          var b=$("#cal-wa");if(b)b.click();});
        /* highlight current month in nav */
        var links=$$("a",nav);
        var onScroll=function(){
          var current=null;
          months.forEach(function(sec){
            if(sec.getBoundingClientRect().top<160)current=sec.id;});
          links.forEach(function(l){
            l.classList.toggle("active",l.getAttribute("href")==="#"+current);});};
        document.addEventListener("scroll",onScroll,{passive:true});onScroll();
        nav.addEventListener("click",function(e){
          var l=e.target.closest("a");if(!l)return;
          var id=l.getAttribute("href").slice(1);
          if(id.indexOf("cal-")===0&&id!=="cal-muhurtham"&&id!=="cal-holidays"){
            var listBtn=$("#cal-view-list");
            var sec=document.getElementById(id);
            if(listBtn&&sec&&sec.style.display==="none")listBtn.click();
          }});
      })();
      var search = $("#cal-search");
      if (search) search.addEventListener("input", function () {
        var q = search.value.trim().toLowerCase();
        $$(".cal-row[data-search]", cbox).forEach(function (r) {
          r.style.display = !q || r.getAttribute("data-search").indexOf(q) !== -1 ? "" : "none";
        });
        $$(".cal-month", cbox).forEach(function (sec) {
          var any = $$(".cal-row[data-search]", sec).some(function (r) { return r.style.display !== "none"; });
          sec.style.display = any ? "" : "none";
        });
      });
      function icsFor(f) {
        var dt = f[0].replace(/-/g, "");
        var end = new Date(f[0] + "T00:00:00"); end.setDate(end.getDate() + 1);
        return ["BEGIN:VEVENT",
          "UID:" + dt + "-" + f[1].replace(/[^A-Za-z0-9]+/g, "") + "@manavideos.com",
          "DTSTART;VALUE=DATE:" + dt,
          "DTEND;VALUE=DATE:" + end.toISOString().slice(0, 10).replace(/-/g, ""),
          "SUMMARY:" + f[1] + " (" + f[2] + ")",
          "DESCRIPTION:" + (f[3] || "Telugu festival") + " — manavideos.com/calendar",
          "END:VEVENT"].join("\r\n");
      }
      var icsAll = $("#cal-ics-all");
      if (icsAll) icsAll.addEventListener("click", function () {
        var ics = ["BEGIN:VCALENDAR", "VERSION:2.0",
          "PRODID:-//Mana Videos//Telugu Calendar 2027//EN"]
          .concat(window.MV_CALENDAR_2027.map(icsFor))
          .concat(["END:VCALENDAR"]).join("\r\n");
        var blob = new Blob([ics], { type: "text/calendar" });
        var url = URL.createObjectURL(blob);
        var a = document.createElement("a");
        a.href = url; a.download = "telugu-calendar-2027.ics";
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
      });
      function calendarText() {
        var lines = ["🪔 *2027 Telugu Calendar — Major Festivals*", ""];
        window.MV_CALENDAR_2027.filter(function (f) { return f[4]; }).forEach(function (f) {
          var d = new Date(f[0] + "T00:00:00");
          lines.push("• " + f[1] + " (" + f[2] + ") — " +
            DAYS[d.getDay()].slice(0, 3) + ", " + d.getDate() + " " + MONTHS[d.getMonth()]);
        });
        lines.push("", "Full calendar, muhurtham dates & holidays: https://manavideos.com/calendar",
          "— Mana Videos");
        return lines.join("\n");
      }
      var waBtn = $("#cal-wa");
      if (waBtn) waBtn.addEventListener("click", function () {
        window.open("https://wa.me/?text=" + encodeURIComponent(calendarText()), "_blank", "noopener");
      });
      var copyBtn = $("#cal-copy");
      if (copyBtn) copyBtn.addEventListener("click", function () {
        var done = function () {
          copyBtn.textContent = "Copied ✓";
          setTimeout(function () { copyBtn.textContent = "Copy as text"; }, 2000);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(calendarText()).then(done).catch(done);
        } else done();
      });
      var majorBtn = $("#cal-major"), majorOnly = false;
      if (majorBtn) majorBtn.addEventListener("click", function () {
        majorOnly = !majorOnly;
        majorBtn.setAttribute("aria-pressed", majorOnly ? "true" : "false");
        majorBtn.classList.toggle("gold", majorOnly);
        majorBtn.classList.toggle("ghost", !majorOnly);
        $$(".cal-month .cal-row[data-search]", cbox).forEach(function (r) {
          r.style.display = !majorOnly || r.classList.contains("major") ? "" : "none";
        });
        $$(".cal-month", cbox).forEach(function (sec) {
          var any = $$(".cal-row[data-search]", sec).some(function (r) { return r.style.display !== "none"; });
          sec.style.display = any ? "" : "none";
        });
      });
      var gridBox = $("#cal-grid"), listBtn = $("#cal-view-list"), gridBtn = $("#cal-view-grid");
      function renderGrid() {
        if (!gridBox || gridBox.innerHTML) return;
        var byDate = {};
        window.MV_CALENDAR_2027.forEach(function (f) { byDate[f[0]] = f; });
        var out = "";
        for (var m = 0; m < 12; m++) {
          var first = new Date(2027, m, 1), daysIn = new Date(2027, m + 1, 0).getDate();
          out += '<div class="cal-grid-month"><h3>' + MONTHS[m] + ' 2027</h3><div class="cal-grid-days">' +
            ["S","M","T","W","T","F","S"].map(function (x) {
              return '<span class="cal-grid-head">' + x + "</span>";
            }).join("");
          for (var b = 0; b < first.getDay(); b++) out += "<span></span>";
          for (var day = 1; day <= daysIn; day++) {
            var key = "2027-" + String(m + 1).padStart(2, "0") + "-" + String(day).padStart(2, "0");
            var f = byDate[key];
            out += f
              ? '<button type="button" class="cal-grid-day fest' + (f[4] ? " major" : "") +
                '" data-fest="' + esc(f[1]) + '" title="' + esc(f[1]) + '">' + day + "</button>"
              : '<span class="cal-grid-day">' + day + "</span>";
          }
          out += '</div></div>';
        }
        gridBox.innerHTML = '<p class="prose" id="cal-grid-note">Gold days are festivals — tap one to see its name.</p>' +
          '<div class="cal-grid-wrap">' + out + "</div>";
        gridBox.addEventListener("click", function (e) {
          var b = e.target.closest("[data-fest]"); if (!b) return;
          var note = $("#cal-grid-note");
          if (note) note.textContent = b.getAttribute("data-fest") + " — see list view for details and + Cal.";
        });
      }
      if (gridBtn) gridBtn.addEventListener("click", function () {
        renderGrid();
        gridBox.style.display = "";
        $$(".cal-month", cbox).forEach(function (s) { s.style.display = "none"; });
        gridBtn.classList.add("gold"); gridBtn.classList.remove("ghost");
        listBtn.classList.add("ghost"); listBtn.classList.remove("gold");
      });
      if (gridBtn) gridBtn.click();
      if (listBtn) listBtn.addEventListener("click", function () {
        gridBox.style.display = "none";
        $$(".cal-month", cbox).forEach(function (s) { s.style.display = ""; });
        listBtn.classList.add("gold"); listBtn.classList.remove("ghost");
        gridBtn.classList.add("ghost"); gridBtn.classList.remove("gold");
      });
      var printBtn = $("#cal-print");
      if (printBtn) printBtn.addEventListener("click", function () { window.print(); });
      cbox.addEventListener("click", function (e) {
        var b = e.target.closest(".cal-add"); if (!b) return;
        var f = window.MV_CALENDAR_2027[+b.getAttribute("data-i")];
        var dt = f[0].replace(/-/g, "");
        var end = new Date(f[0] + "T00:00:00"); end.setDate(end.getDate() + 1);
        var endStr = end.toISOString().slice(0,10).replace(/-/g, "");
        var ics = ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Mana Videos//Telugu Calendar 2027//EN",
          "BEGIN:VEVENT","UID:" + dt + "-" + f[1].replace(/[^A-Za-z0-9]+/g,"") + "@manavideos.com",
          "DTSTART;VALUE=DATE:" + dt,"DTEND;VALUE=DATE:" + endStr,
          "SUMMARY:" + f[1] + " (" + f[2] + ")",
          "DESCRIPTION:" + (f[3] || "Telugu festival") + " — manavideos.com/calendar",
          "END:VEVENT","END:VCALENDAR"].join("\r\n");
        var blob = new Blob([ics], { type: "text/calendar" });
        var url = URL.createObjectURL(blob);
        var a = document.createElement("a");
        a.href = url; a.download = f[1].replace(/[^A-Za-z0-9]+/g,"-") + "-2027.ics";
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
      });
    }
  }

  /* ================= WATCH FEED ================= */
  if (page === "watch") {
    var params = new URLSearchParams(location.search);
    var startChannel = params.get("channel") || "all";
    var startReel = params.get("v") || "";
    var track = $("#watch-track"), chips = $("#watch-chips");
    var progress = $("#watch-progress-bar"), count = $("#watch-count");
    var metaCh = $("#watch-meta-ch"), metaTi = $("#watch-meta-ti");
    var items = [], idx = 0;

    function buildItems(filter) {
      items = [];
      window.MV_CHANNELS.forEach(function (ch) {
        if (filter !== "all" && ch.id !== filter) return;
        if (ch.videos.length) {
          ch.videos.forEach(function (v) { items.push({ ch: ch, v: v }); });
        } else {
          items.push({ ch: ch, v: null });
        }
      });
    }
    function render() {
      track.innerHTML = items.map(function (it, i) {
        if (it.v) {
          return '<div class="watch-slide"><div class="watch-backdrop" style="--thumb:' + it.ch.color + '">' +
            '<div class="bc">@' + esc(it.ch.handle) + '</div>' +
            '<div class="bt te">' + esc(it.v.title) + "</div>" +
            '<span class="bplay">' + PLAY_SVG + "</span>" +
            '<div class="bnote">Loading video… it plays right here</div></div>' +
            /* No iframe here on purpose: only the ACTIVE slide gets one
               (see syncEmbed). Keeping every embed alive made several
               reels play audio at the same time. */
            '<div class="embed-slot"></div></div>';
        }
        return '<div class="watch-slide"><div class="watch-card" style="--thumb:' + it.ch.color + '">' +
          '<span class="badge">Preview</span><h3>' + esc(it.ch.name) +
          ' <span class="te">' + esc(it.ch.telugu) + "</span></h3><p>" + esc(it.ch.tagline) +
          '</p><p>Videos will play right here soon. Till then, watch on Instagram.</p>' +
          '<a class="btn gold" href="' + profileUrl(it.ch.handle) + '" target="_blank" rel="noopener">@' +
          esc(it.ch.handle) + "</a></div></div>";
      }).join("");
      update(false);
    }

    var SHORTCUTS={horoscope:["Rashi Compatibility","/horoscope#compatibility"],
      devops:["DevOps Interview Q&A deck","/learn"],
      history:["History Timeline — 5000 years in one scroll","/timeline"],
      automotive:["India ↔ USA Converter","/play#converter-tool"]};
    function paintPanel(){
      var panel=$("#watch-panel");if(!panel||!items[idx])return;
      var it=items[idx];
      var up=[1,2,3].map(function(d){return items[(idx+d)%items.length];})
        .filter(function(x,i,arr){return x&&arr.indexOf(x)===i&&x!==it;});
      var sc=SHORTCUTS[it.ch.id];
      panel.innerHTML=
        '<div class="wp-card"><div class="wp-label">Now playing</div>'+
        '<h2 class="te">'+esc(it.v?it.v.title:it.ch.name)+"</h2>"+
        '<p class="wp-chan"><span class="dot" style="background:'+it.ch.color+'"></span>'+
        esc(it.ch.name)+' · <span class="te">'+esc(it.ch.telugu)+"</span></p>"+
        '<p class="wp-handle">@'+esc(it.ch.handle)+"</p>"+
        '<p class="wp-tag">'+esc(it.ch.tagline)+"</p>"+
        '<div class="btn-row"><a class="btn gold" href="'+profileUrl(it.ch.handle)+
        '" target="_blank" rel="noopener">Follow</a>'+
        '<a class="btn ghost" href="/'+it.ch.id+'">Channel page</a></div></div>'+
        (up.length?'<div class="wp-card"><div class="wp-label">Up next</div>'+
          up.map(function(x){
            var pos=items.indexOf(x);
            return '<button type="button" class="wp-next" data-jump="'+pos+'">'+
              '<span class="dot" style="background:'+x.ch.color+'"></span><span><strong class="te">'+
              esc(x.v?x.v.title:x.ch.name)+'</strong><small>@'+esc(x.ch.handle)+"</small></span></button>";
          }).join("")+"</div>":"")+
        (sc?'<a class="wp-card wp-shortcut" href="'+sc[1]+'"><div class="wp-label">Try this</div>'+
          "<strong>"+esc(sc[0])+" →</strong></a>":"");
      panel.querySelectorAll("[data-jump]").forEach(function(b){
        b.addEventListener("click",function(){
          idx=Number(b.getAttribute("data-jump"));update(true);restartAuto();});});
    }
    function update(animate) {
      if (!items.length) return;
      idx = Math.max(0, Math.min(idx, items.length - 1));
      track.style.transition = animate === false ? "none" : "";
      track.style.transform = "translateY(-" + idx * 100 + "%)";
      var it = items[idx];
      metaCh.textContent = "@" + it.ch.handle;
      metaTi.textContent = it.v ? it.v.title : it.ch.name + " — " + it.ch.tagline;
      metaTi.className = "ti te";
      progress.style.width = ((idx + 1) / items.length * 100) + "%";
      count.textContent = (idx + 1) + " / " + items.length;
      count.setAttribute("aria-label", "Video " + (idx + 1) + " of " + items.length);
      if (it.v) {
        try { localStorage.setItem("mv-last", JSON.stringify({ reel: it.v.reel, channel: it.ch.id }));
          var hist=JSON.parse(localStorage.getItem("mv-history")||"[]");
          hist.unshift(it.ch.id);hist=hist.slice(0,30);
          localStorage.setItem("mv-history",JSON.stringify(hist)); } catch (e) {}
      }
      paintFav();
      paintPanel();
      syncEmbed();
    }
    /* Exactly ONE live embed at a time: destroy every iframe except the
       active slide's, so leaving a reel stops its audio immediately. */
    function syncEmbed() {
      var slides = track.children;
      for (var s = 0; s < slides.length; s++) {
        if (s === idx) continue;
        var old = slides[s].querySelector("iframe");
        if (old) old.remove();
      }
      var it = items[idx];
      if (!it || !it.v || !slides[idx]) return;
      var slot = slides[idx].querySelector(".embed-slot");
      if (!slot || slot.querySelector("iframe")) return;
      var f = document.createElement("iframe");
      f.title = it.v.title + " — @" + it.ch.handle;
      f.src = embedUrl(it.v.reel);
      f.allow = "autoplay; encrypted-media; picture-in-picture";
      f.allowFullscreen = true;
      f.referrerPolicy = "strict-origin-when-cross-origin";
      slot.appendChild(f);
    }
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        var f = track.querySelector("iframe");
        if (f) f.remove();
      } else syncEmbed();
    });
    function go(d) { idx += d; update(true); }

    chips.innerHTML = [{ id: "all", name: "All" }].concat(window.MV_CHANNELS).map(function (c) {
      return '<button class="chip' + (c.id === startChannel ? " active" : "") +
        '" data-filter="' + c.id + '">' + esc(c.name) + "</button>";
    }).join("");
    chips.addEventListener("click", function (e) {
      var b = e.target.closest("[data-filter]"); if (!b) return;
      $$(".chip", chips).forEach(function (c) { c.classList.remove("active"); });
      b.classList.add("active");
      buildItems(b.getAttribute("data-filter")); idx = 0; render(); restartAuto();
    });

    buildItems(startChannel);
    if (startReel) {
      var found = items.findIndex(function (it) { return it.v && it.v.reel === startReel; });
      if (found >= 0) idx = found;
    }
    render();

    function favIds() {
      try { return JSON.parse(localStorage.getItem("mv-favs") || "[]"); } catch (e) { return []; }
    }
    function paintFav() {
      var btn = $("#watch-fav"), lab = $("#watch-fav-label");
      if (!btn || !items[idx] || !items[idx].v) return;
      var on = favIds().indexOf(items[idx].v.reel) !== -1;
      btn.classList.toggle("on", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
      if (lab) lab.textContent = on ? "Saved" : "Fav";
    }
    var favBtn = $("#watch-fav");
    if (favBtn) favBtn.addEventListener("click", function () {
      var it = items[idx]; if (!it || !it.v) return;
      var ids = favIds(), pos = ids.indexOf(it.v.reel);
      if (pos === -1) ids.unshift(it.v.reel); else ids.splice(pos, 1);
      try { localStorage.setItem("mv-favs", JSON.stringify(ids.slice(0, 60))); } catch (e) {}
      paintFav();
    });
    $("#watch-next").addEventListener("click", function () { go(1); restartAuto(); });
    $("#watch-prev").addEventListener("click", function () { go(-1); restartAuto(); });

    /* Auto-play: tap Auto and the whole list plays through by itself,
       wrapping to the first reel. Instagram embeds do not report
       "ended", so each reel gets a fixed internal window (20s);
       no countdown is shown. Tap again to stop. */
    var autoOn = false, autoTimer = null;
    var AUTO_WINDOW_MS = 20000;
    var autoBtn = $("#watch-auto"), autoLabel = $("#watch-auto-label");
    function paintAuto() {
      if (!autoBtn) return;
      autoBtn.classList.toggle("on", autoOn);
      autoBtn.setAttribute("aria-pressed", autoOn ? "true" : "false");
      autoLabel.textContent = autoOn ? "Auto ON" : "Auto";
    }
    function stopAutoTimer() { if (autoTimer) { clearTimeout(autoTimer); autoTimer = null; } }
    function restartAuto() {
      stopAutoTimer();
      paintAuto();
      if (!autoOn) return;
      autoTimer = setTimeout(function () {
        if (document.hidden) { restartAuto(); return; }
        idx = idx + 1 >= items.length ? 0 : idx + 1;
        update(true);
        restartAuto();
      }, AUTO_WINDOW_MS);
    }
    if (autoBtn) autoBtn.addEventListener("click", function () {
      autoOn = !autoOn;
      if (autoOn) {
        /* start right away: fresh embed for the current reel */
        var f = track.querySelector("iframe");
        if (f) f.remove();
        syncEmbed();
      }
      restartAuto();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown" || e.key === "ArrowRight") { go(1); restartAuto(); }
      if (e.key === "ArrowUp" || e.key === "ArrowLeft") { go(-1); restartAuto(); }
    });
    var shell = $("#watch-shell"), ty = null;
    shell.addEventListener("touchstart", function (e) { ty = e.touches[0].clientY; }, { passive: true });
    shell.addEventListener("touchend", function (e) {
      if (ty === null) return;
      var dy = e.changedTouches[0].clientY - ty; ty = null;
      if (Math.abs(dy) > 55) { go(dy < 0 ? 1 : -1); restartAuto(); }
    }, { passive: true });

    $("#watch-share").addEventListener("click", function () {
      var it = items[idx]; if (!it) return;
      var url = it.v ? "https://www.instagram.com/reel/" + it.v.reel + "/" : profileUrl(it.ch.handle);
      var text = (it.v ? it.v.title + " — " : "") + "@" + it.ch.handle + " | Mana Videos";
      if (navigator.share) { navigator.share({ title: text, text: text, url: url }).catch(function () {}); }
      else window.open("https://wa.me/?text=" + encodeURIComponent(text + " " + url), "_blank", "noopener");
    });
  }

  /* ================= SLIDE PLAYER (kids / learn) ================= */
  function initPlayer(rootId, decks) {
    var root = document.getElementById(rootId); if (!root || !decks || !decks.length) return;
    var picker = $(".deck-picker", root), player = $(".player", root);
    var bars = $(".bars", player), stage = $(".stage", player), pos = $(".pos", player);
    var deck = decks[0], i = 0, timer = null, startedAt = 0, remaining = 5000, raf = null;
    var DURATION = 5000;

    var isLearn=rootId==="learn-player";
    var learnProg={};
    try{learnProg=JSON.parse(localStorage.getItem("mv-learn")||"{}");}catch(e){}
    var flash=false,flashRevealed=false;
    picker.innerHTML = decks.map(function (d, di) {
      var done=isLearn&&learnProg[d.id]&&learnProg[d.id].done;
      return '<button class="chip' + (di === 0 ? " active" : "") + '" data-deck="' + di + '">' +
        esc(d.title) + (done?" ✓":"") + "</button>";
    }).join("");
    if(isLearn){
      var cont=$("#learn-continue");
      var lastId=null;try{lastId=localStorage.getItem("mv-learn-last");}catch(e){}
      var lastDeck=decks.filter(function(d){return d.id===lastId;})[0];
      if(cont&&lastDeck&&learnProg[lastId]&&!learnProg[lastId].done){
        cont.innerHTML='<button type="button" class="phrase-card" id="learn-continue-btn" style="margin-bottom:14px">'+
          '<span><strong>Continue: '+esc(lastDeck.title)+'</strong><br><span style="color:var(--muted)">Slide '+
          (learnProg[lastId].i+1)+" of "+lastDeck.slides.length+"</span></span></button>";
        $("#learn-continue-btn").addEventListener("click",function(){
          var di=decks.indexOf(lastDeck);
          $$(".chip",picker).forEach(function(c,ci){c.classList.toggle("active",ci===di);});
          deck=lastDeck;i=learnProg[lastId].i||0;show();play();});
      }
      var ft=$("#flash-toggle");
      if(ft)ft.addEventListener("click",function(){
        flash=!flash;flashRevealed=false;
        ft.classList.toggle("gold",flash);ft.classList.toggle("ghost",!flash);
        ft.setAttribute("aria-pressed",flash?"true":"false");
        ft.textContent=flash?"Flashcard mode ON":"Flashcard mode";
        if(flash)pause();else play();
        show();});
      stage.addEventListener("click",function(){
        if(!flash)return;flashRevealed=!flashRevealed;show();});
    }
    picker.addEventListener("click", function (e) {
      var b = e.target.closest("[data-deck]"); if (!b) return;
      $$(".chip", picker).forEach(function (c) { c.classList.remove("active"); });
      b.classList.add("active");
      deck = decks[+b.getAttribute("data-deck")]; i = 0; show(); play();
    });

    function show() {
      var s = deck.slides[i];
      bars.innerHTML = deck.slides.map(function (_, bi) {
        return '<i class="' + (bi < i ? "done" : "") + '"><b></b></i>';
      }).join("");
      var bigCls = s.big.length > 3 ? "big word te" : "big te";
      if(flash&&!flashRevealed){
        stage.innerHTML='<div class="'+bigCls+'">'+esc(s.big)+"</div>"+
          '<h3 class="te">'+esc(s.head)+'</h3><p class="te" style="color:var(--gold2)">Tap card to reveal answer</p>';
      }else{
        stage.innerHTML = '<div class="' + bigCls + '">' + esc(s.big) + "</div>" +
          '<h3 class="te">' + esc(s.head) + '</h3><p class="te">' + esc(s.body) + "</p>";
      }
      if(isLearn){
        learnProg[deck.id]={i:i,done:i>=deck.slides.length-1};
        try{localStorage.setItem("mv-learn",JSON.stringify(learnProg));
          localStorage.setItem("mv-learn-last",deck.id);}catch(e){}
      }
      pos.textContent = (i + 1) + " / " + deck.slides.length;
      remaining = DURATION;
    }
    function tick(now) {
      var fill = bars.children[i] && bars.children[i].firstChild;
      var elapsed = now - startedAt;
      if (fill) fill.style.width = Math.min(100, elapsed / remaining * 100) + "%";
      if (elapsed >= remaining) { next(); return; }
      raf = requestAnimationFrame(tick);
    }
    function play() {
      stop(); startedAt = performance.now();
      raf = requestAnimationFrame(tick);
      player.setAttribute("data-playing", "1");
      $(".btn-pause", player).setAttribute("aria-label", "Pause");
      $(".btn-pause", player).innerHTML = '<svg viewBox="0 0 24 24"><path d="M7 4h4v16H7zM13 4h4v16h-4z"/></svg>';
    }
    function stop() { if (raf) cancelAnimationFrame(raf); raf = null; }
    function pause() {
      stop(); player.removeAttribute("data-playing");
      $(".btn-pause", player).setAttribute("aria-label", "Play");
      $(".btn-pause", player).innerHTML = PLAY_SVG;
    }
    function next() { if(flash&&!flashRevealed){flashRevealed=true;show();return;}
      i = (i + 1) % deck.slides.length; flashRevealed=false; show(); if(!flash)play(); }
    function prev() { i = (i - 1 + deck.slides.length) % deck.slides.length; flashRevealed=false; show(); if(!flash)play(); }

    $(".zone-prev", player).addEventListener("click", prev);
    $(".zone-next", player).addEventListener("click", next);
    $(".btn-next", player).addEventListener("click", next);
    $(".btn-prev", player).addEventListener("click", prev);
    $(".btn-pause", player).addEventListener("click", function () {
      if (player.hasAttribute("data-playing")) pause(); else play();
    });
    var tx = null;
    player.addEventListener("touchstart", function (e) { tx = e.touches[0].clientX; }, { passive: true });
    player.addEventListener("touchend", function (e) {
      if (tx === null) return;
      var dx = e.changedTouches[0].clientX - tx; tx = null;
      if (Math.abs(dx) > 50) { if (dx < 0) next(); else prev(); }
    }, { passive: true });

    show(); play();
  }

  if (page === "kids") {
    function speakTelugu(text, card, key) {
      document.querySelectorAll(".alpha-card.speaking").forEach(function (c) { c.classList.remove("speaking"); });
      if (card) card.classList.add("speaking");
      if (!("speechSynthesis" in window)) {
        setTimeout(function () { if (card) card.classList.remove("speaking"); }, 900);
        return;
      }
      var src = key && window.MV_KIDS_AUDIO && window.MV_KIDS_AUDIO[key];
      if (src) {
        if (window.__kidAudio) window.__kidAudio.pause();
        window.__kidAudio = new Audio(src);
        window.__kidAudio.onended = function () { if (card) card.classList.remove("speaking"); };
        window.__kidAudio.play().catch(function () {});
        return;
      }
      speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text);
      u.lang = "te-IN"; u.rate = 0.82;
      var voices = speechSynthesis.getVoices() || [];
      var te = voices.filter(function (v) { return /^te([-_]|$)/i.test(v.lang); })[0];
      if (te) { try { u.voice = te; } catch (e) {} }
      u.onend = u.onerror = function () { if (card) card.classList.remove("speaking"); };
      speechSynthesis.speak(u);
    }
    if ("speechSynthesis" in window) speechSynthesis.getVoices();
    function renderLetters(el, list, prefix) {
      if (!el || !list) return;
      el.innerHTML = list.map(function (a, i) {
        return '<button type="button" class="alpha-card" data-i="' + i + '" aria-label="Hear ' + esc(a[1]) + '">' +
          '<span class="spk" aria-hidden="true">🔊</span>' +
          '<div class="letter te">' + esc(a[0]) + '</div>' +
          '<div class="word te">' + esc(a[1]) + '</div><div class="mean">' + esc(a[2]) + "</div></button>";
      }).join("");
      el.addEventListener("click", function (e) {
        var card = e.target.closest(".alpha-card"); if (!card) return;
        var a = list[+card.getAttribute("data-i")];
        speakTelugu(a[0] + ". " + a[1], card, prefix ? prefix + card.getAttribute("data-i") : null);
      });
    }
    renderLetters($("#alpha-grid"), window.MV_ALPHABET, "v");
    renderLetters($("#cons-grid"), window.MV_CONSONANTS, "c");
    var NUMBERS = [["1","ఒకటి","okati"],["2","రెండు","rendu"],["3","మూడు","moodu"],
      ["4","నాలుగు","naalugu"],["5","ఐదు","aidu"],["6","ఆరు","aaru"],["7","ఏడు","edu"],
      ["8","ఎనిమిది","enimidi"],["9","తొమ్మిది","tommidi"],["10","పది","padi"]];
    var numGrid = $("#num-grid");
    if (numGrid) {
      numGrid.innerHTML = NUMBERS.map(function (n, ni) {
        return '<button type="button" class="alpha-card" data-key="n' + ni + '" data-say="' + esc(n[1]) + '">' +
          '<span class="alpha-letter">' + n[0] + '</span><span class="alpha-word te">' + esc(n[1]) +
          '</span><span class="alpha-mean">' + esc(n[2]) + ' 🔊</span></button>';
      }).join("");
      numGrid.addEventListener("click", function (e) {
        var card = e.target.closest(".alpha-card"); if (!card) return;
        speakTelugu(card.getAttribute("data-say"), card, card.getAttribute("data-key"));
      });
    }
    var SIGNS = [["","a"],["ా","aa"],["ి","i"],["ీ","ee"],["ు","u"],["ూ","oo"],["ృ","ru"],
      ["ె","e"],["ే","ae"],["ై","ai"],["ొ","o"],["ో","oo"],["ౌ","au"],["ం","am"],["ః","aha"]];
    var gunBase = $("#gun-base"), gunGrid = $("#gun-grid");
    if (gunBase && gunGrid && window.MV_CONSONANTS) {
      gunBase.innerHTML = window.MV_CONSONANTS.map(function (c) {
        return '<option value="' + esc(c[0]) + '">' + esc(c[0]) + "</option>";
      }).join("");
      function renderGun() {
        var base = gunBase.value;
        gunGrid.innerHTML = SIGNS.map(function (s) {
          var form = base + s[0];
          return '<button type="button" class="alpha-card" data-say="' + esc(form) + '">' +
            '<span class="alpha-letter te">' + esc(form) + '</span>' +
            '<span class="alpha-mean">' + esc(s[1]) + ' 🔊</span></button>';
        }).join("");
      }
      gunBase.addEventListener("change", renderGun);
      gunGrid.addEventListener("click", function (e) {
        var card = e.target.closest(".alpha-card"); if (!card) return;
        speakTelugu(card.getAttribute("data-say"), card, card.getAttribute("data-key"));
      });
      renderGun();
    }
    var wsBody = $("#ws-body");
    if (wsBody) {
      function traceRow(title, letters) {
        return '<h3 class="ws-title">' + esc(title) + '</h3><div class="ws-grid">' +
          letters.map(function (l) {
            return '<div class="ws-cell"><span class="ws-letter te">' + esc(l) + "</span></div>";
          }).join("") + "</div>";
      }
      wsBody.innerHTML =
        traceRow("Vowels — అచ్చులు", (window.MV_ALPHABET || []).map(function (x) { return x[0]; })) +
        traceRow("Consonants — హల్లులు", (window.MV_CONSONANTS || []).map(function (x) { return x[0]; })) +
        traceRow("Numbers — సంఖ్యలు", NUMBERS.map(function (n) { return n[0]; }));
      var wsPrint = $("#ws-print");
      if (wsPrint) wsPrint.addEventListener("click", function () {
        document.body.classList.add("print-ws"); window.print();
        setTimeout(function () { document.body.classList.remove("print-ws"); }, 500);
      });
    }
    initPlayer("kids-player", window.MV_KIDS_DECKS);
  }
  if (page === "learn") initPlayer("learn-player", window.MV_LEARN_DECKS);

  /* ================= STUDIO ================= */
  if (page === "studio") {
    var cg = $("#chan-grid");
    if (cg) {
      cg.innerHTML = window.MV_CHANNELS.map(function (ch) {
        return '<a class="chan-card" href="' + profileUrl(ch.handle) + '" target="_blank" rel="noopener">' +
          '<span class="dot" style="background:' + ch.color + '"></span><h3>' + esc(ch.name) +
          ' <span class="te" style="color:var(--gold2);font-size:1rem">' + esc(ch.telugu) + "</span></h3>" +
          '<div class="handle">@' + esc(ch.handle) + "</div><p>" + esc(ch.tagline) + "</p></a>";
      }).join("");
    }
  }

  /* ================= PLAY ================= */
  if (page === "play") {
    /* ---- greeting maker ---- */
    var gCanvas = $("#greeting-canvas"), gName = $("#greeting-name"), gDesign = $("#greeting-design"), gStyle = $("#greeting-style"), gFont = $("#greeting-font"),
      gMsg = $("#greeting-message"), gPhoto = $("#greeting-photo"), gBorder = $("#greeting-border");
    var gPhotoImg = null;
    function drawGreeting() {
      var ctx = gCanvas.getContext("2d"), W = gCanvas.width, H = gCanvas.height;
      var designs = {
        newyear: { bg: ["#0a1628", "#1b3260"], accent: "#d4af37", title: "Happy New Year", te: "నూతన సంవత్సర శుభాకాంక్షలు", sub: "Wishing you health, happiness & success" },
        sankranti: { bg: ["#7a1e12", "#c7511f"], accent: "#ffd97a", title: "Happy Sankranti", te: "సంక్రాంతి శుభాకాంక్షలు", sub: "May your home fill with harvest & joy" },
        ugadi: { bg: ["#0d3b1e", "#1d6b3a"], accent: "#ffe08a", title: "Happy Ugadi", te: "ఉగాది శుభాకాంక్షలు", sub: "New year, new hopes, sweet beginnings" },
        diwali: { bg: ["#1a0b2e", "#4a1a6b"], accent: "#ffb84d", title: "Happy Diwali", te: "దీపావళి శుభాకాంక్షలు", sub: "May your life shine bright with light" },
        birthday: { bg: ["#5b1030", "#a4135c"], accent: "#ffd6e8", title: "Happy Birthday", te: "పుట్టినరోజు శుభాకాంక్షలు", sub: "Wishing you a joyful, healthy year ahead" },
        thankyou: { bg: ["#0b2e4a", "#155e8a"], accent: "#aee3ff", title: "Thank You", te: "ధన్యవాదాలు", sub: "With gratitude, from our family to yours", motif: "🙏" },
        vinayaka: { bg: ["#6b2408", "#b45309"], accent: "#ffd97a", title: "Happy Vinayaka Chavithi", te: "వినాయక చవితి శుభాకాంక్షలు", sub: "May Lord Ganesha remove every obstacle", motif: "🐘" },
        dasara: { bg: ["#7a1020", "#b91c3c"], accent: "#ffd97a", title: "Happy Dasara", te: "దసరా శుభాకాంక్షలు", sub: "Bathukamma colours, Devi blessings, victory of good", motif: "🌺" },
        rakhi: { bg: ["#5b1030", "#9d2c5f"], accent: "#ffd6e8", title: "Happy Rakhi Pournami", te: "రాఖీ పౌర్ణమి శుభాకాంక్షలు", sub: "For the bond that protects and blesses", motif: "🎀" },
        krishna: { bg: ["#0a1a4a", "#1e3a8a"], accent: "#7dd3fc", title: "Happy Krishnashtami", te: "కృష్ణాష్టమి శుభాకాంక్షలు", sub: "May Krishna fill your home with joy", motif: "🦚" },
        varalakshmi: { bg: ["#06351f", "#0f6b3a"], accent: "#f0d27a", title: "Varalakshmi Vratam", te: "వరలక్ష్మీ వ్రత శుభాకాంక్షలు", sub: "May Goddess Lakshmi bless your family", motif: "🪷" },
        christmas: { bg: ["#0b2e1a", "#14532d"], accent: "#fca5a5", title: "Merry Christmas", te: "క్రిస్మస్ శుభాకాంక్షలు", sub: "Peace, love and joy to your family", motif: "🎄" },
        wedding: { bg: ["#4a1020", "#8a1c3c"], accent: "#f0d27a", title: "Happy Married Life", te: "వివాహ శుభాకాంక్షలు", sub: "Wishing the couple a lifetime of happiness", motif: "💍" },
        anniversary: { bg: ["#3d0a2e", "#7a1e5c"], accent: "#ffb3d9", title: "Happy Anniversary", te: "వివాహ వార్షికోత్సవ శుభాకాంక్షలు", sub: "Another year of love, laughter and togetherness", motif: "💕" },
        housewarming: { bg: ["#5c2e08", "#9a5b12"], accent: "#ffe08a", title: "Happy Housewarming", te: "గృహప్రవేశ శుభాకాంక్షలు", sub: "May your new home fill with peace and prosperity", motif: "🏡" },
        baby: { bg: ["#1e3a5f", "#3b6ea5"], accent: "#bae6fd", title: "Welcome Little One", te: "చిన్నారికి స్వాగతం", sub: "Congratulations on your bundle of joy", motif: "👶" },
        graduation: { bg: ["#0a1628", "#24365a"], accent: "#f0d27a", title: "Congratulations Graduate", te: "అభినందనలు", sub: "Your hard work paid off — fly high", motif: "🎓" },
        goodmorning: { bg: ["#7a2e08", "#d97706"], accent: "#fff3c4", title: "Good Morning", te: "శుభోదయం", sub: "Have a bright and beautiful day", motif: "🌅" },
        goodnight: { bg: ["#0a1028", "#1e2a5a"], accent: "#c7d2fe", title: "Good Night", te: "శుభ రాత్రి", sub: "Sleep well, dream sweet", motif: "🌙" },
        congrats: { bg: ["#3b0764", "#7c3aed"], accent: "#fde68a", title: "Congratulations", te: "అభినందనలు", sub: "You did it — so proud of you", motif: "🎉" },
        getwell: { bg: ["#0d3b2e", "#1d7a5f"], accent: "#a7f3d0", title: "Get Well Soon", te: "త్వరగా కోలుకోండి", sub: "Wishing you strength and speedy recovery", motif: "💐" }
      };
      var motifs = { newyear: "🎆", sankranti: "🪁", ugadi: "🌿", diwali: "🪔", birthday: "🎂" };
      Object.keys(motifs).forEach(function (k) { if (designs[k]) designs[k].motif = motifs[k]; });
      var d = designs[gDesign.value] || designs.newyear;
      var style = gStyle ? gStyle.value : "classic";
      var light = style === "light";
      if (light) d = Object.assign({}, d, { bg: ["#fdf6e3", "#fde68a"], accent: "#92400e" });
      if (style === "rich") d = Object.assign({}, d, { accent: "#f0d27a" });
      var ink = light ? "#3b2f10" : "#ffffff";
      var grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, d.bg[1]); grad.addColorStop(1, d.bg[0]);
      ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = d.accent; ctx.lineWidth = style === "rich" ? 12 : 6;
      var border = gBorder ? gBorder.value : "line";
      if (border !== "none") ctx.strokeRect(36, 36, W - 72, H - 72);
      if (style === "rich" || border === "double") {
        ctx.lineWidth = 3; ctx.strokeRect(58, 58, W - 116, H - 116);
      }
      if (border === "marigold") {
        for (var bx = 70; bx < W - 40; bx += 54) {
          [46, H - 46].forEach(function (by, ri) {
            ctx.fillStyle = (bx / 54 + ri) % 2 ? "#f59e0b" : "#facc15";
            ctx.beginPath(); ctx.arc(bx, by, 17, 0, 7); ctx.fill();
            ctx.fillStyle = "#b45309";
            ctx.beginPath(); ctx.arc(bx, by, 7, 0, 7); ctx.fill();
          });
        }
      }
      if (border === "leaves") {
        ctx.font = "44px system-ui, sans-serif"; ctx.textAlign = "center";
        for (var lx = 80; lx < W - 40; lx += 72) ctx.fillText("🌿", lx, 86);
      }
      if (border === "rangoli") {
        [[86, 86], [W - 86, 86], [86, H - 86], [W - 86, H - 86]].forEach(function (c) {
          for (var r = 34; r > 6; r -= 9) {
            ctx.strokeStyle = d.accent; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.arc(c[0], c[1], r, 0, 7); ctx.stroke();
          }
          ctx.fillStyle = d.accent;
          ctx.beginPath(); ctx.arc(c[0], c[1], 5, 0, 7); ctx.fill();
        });
      }
      /* decorative dots */
      ctx.fillStyle = d.accent;
      for (var k = 0; k < 46; k++) {
        var x = 70 + (k * 173) % (W - 140), y = 80 + (k * 271) % (H - 160);
        ctx.globalAlpha = 0.25 + (k % 4) * 0.14;
        ctx.beginPath(); ctx.arc(x, y, 3 + (k % 3) * 2, 0, 7); ctx.fill();
      }
      ctx.globalAlpha = 1; ctx.textAlign = "center";
      ctx.fillStyle = d.accent;
      ctx.font = "700 44px system-ui, sans-serif";
      ctx.fillText("MANA VIDEOS", W / 2, 150);
      if (gPhotoImg) {
        ctx.save();
        ctx.beginPath(); ctx.arc(W / 2, 275, 105, 0, 7); ctx.clip();
        var s = Math.max(210 / gPhotoImg.width, 210 / gPhotoImg.height);
        ctx.drawImage(gPhotoImg, W / 2 - gPhotoImg.width * s / 2, 275 - gPhotoImg.height * s / 2,
          gPhotoImg.width * s, gPhotoImg.height * s);
        ctx.restore();
        ctx.strokeStyle = d.accent; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.arc(W / 2, 275, 105, 0, 7); ctx.stroke();
      } else if (d.motif) {
        ctx.font = "150px system-ui, sans-serif";
        ctx.fillText(d.motif, W / 2, 330);
      }
      ctx.fillStyle = ink;
      var fonts = {
        modern: "900 104px system-ui, sans-serif",
        serif: "700 100px Georgia, 'Times New Roman', serif",
        rounded: "800 100px 'Comic Sans MS', 'Chalkboard SE', system-ui, sans-serif",
        elegant: "300 108px 'Avenir Next', system-ui, sans-serif"
      };
      ctx.font = fonts[gFont ? gFont.value : "modern"] || fonts.modern;
      wrapText(ctx, d.title, W / 2, 480, W - 180, 118);
      ctx.fillStyle = d.accent;
      ctx.font = "700 62px 'Noto Sans Telugu', system-ui, sans-serif";
      wrapText(ctx, d.te, W / 2, 700, W - 180, 82);
      ctx.fillStyle = light ? "rgba(59,47,16,.85)" : "rgba(255,255,255,.88)";
      ctx.font = "400 42px system-ui, sans-serif";
      wrapText(ctx, (gMsg && gMsg.value.trim()) || d.sub, W / 2, 880, W - 220, 56);
      var name = (gName.value || "").trim();
      if (name) {
        ctx.fillStyle = ink;
        ctx.font = "800 58px system-ui, 'Noto Sans Telugu', sans-serif";
        wrapText(ctx, "— " + name, W / 2, 1080, W - 180, 72);
      }
      ctx.fillStyle = d.accent; ctx.font = "700 36px system-ui, sans-serif";
      ctx.fillText("manavideos.com", W / 2, H - 90);
    }
    function wrapText(ctx, text, x, y, maxW, lh) {
      var words = String(text).split(" "), line = "", yy = y;
      words.forEach(function (w) {
        var test = line ? line + " " + w : w;
        if (ctx.measureText(test).width > maxW && line) { ctx.fillText(line, x, yy); line = w; yy += lh; }
        else line = test;
      });
      if (line) ctx.fillText(line, x, yy);
      return yy;
    }
    gName.addEventListener("input", drawGreeting);
    gDesign.addEventListener("change", drawGreeting);
    if (gStyle) gStyle.addEventListener("change", drawGreeting);
    if (gFont) gFont.addEventListener("change", drawGreeting);
    if (gBorder) gBorder.addEventListener("change", drawGreeting);
    if (gMsg) gMsg.addEventListener("input", drawGreeting);
    if (gPhoto) gPhoto.addEventListener("change", function () {
      var f = gPhoto.files && gPhoto.files[0];
      var status = $("#greeting-photo-status");
      if (!f) { gPhotoImg = null; if (status) status.textContent = ""; drawGreeting(); return; }
      if (status) status.textContent = "Adding your photo…";
      var done = function (img) {
        gPhotoImg = img; drawGreeting();
        var rm = $("#greeting-photo-remove"); if (rm) rm.hidden = false;
        if (status) status.textContent = "Photo added ✓ — see it in the card preview below";
        gCanvas.scrollIntoView({ behavior: "smooth", block: "center" });
      };
      var fail = function () {
        if (status) status.textContent = "That photo could not be read — try a JPG or PNG screenshot of it.";
      };
      if (window.createImageBitmap) {
        createImageBitmap(f).then(done).catch(function () {
          var img = new Image();
          img.onload = function () { done(img); };
          img.onerror = fail;
          img.src = URL.createObjectURL(f);
        });
      } else {
        var img2 = new Image();
        img2.onload = function () { done(img2); };
        img2.onerror = fail;
        img2.src = URL.createObjectURL(f);
      }
    });
    var rmBtn = $("#greeting-photo-remove");
    if (rmBtn) rmBtn.addEventListener("click", function () {
      gPhotoImg = null;
      if (gPhoto) gPhoto.value = "";
      rmBtn.hidden = true;
      var status = $("#greeting-photo-status");
      if (status) status.textContent = "";
      drawGreeting();
    });
    var waBtn2 = $("#greeting-wa");
    if (waBtn2) waBtn2.addEventListener("click", function () {
      var probe = new File(["x"], "probe.png", { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [probe] })) {
        gCanvas.toBlob(function (blob) {
          var file = new File([blob], "mana-videos-greeting.png", { type: "image/png" });
          navigator.share({ files: [file], title: "Mana Videos greeting",
            text: "Greetings from Mana Videos — manavideos.com/play" }).catch(function () {});
        }, "image/png");
      } else {
        downloadCanvas(gCanvas, "mana-videos-greeting.png");
        window.open("https://wa.me/?text=" + encodeURIComponent(
          "Greetings from Mana Videos! I made this card at manavideos.com/play — attaching it here."),
          "_blank", "noopener");
      }
    });
    drawGreeting();
    $("#greeting-download").addEventListener("click", function () { downloadCanvas(gCanvas, "mana-videos-greeting.png"); });
    $("#greeting-share").addEventListener("click", function () {
      shareCanvas(gCanvas, "mana-videos-greeting.png", "Greetings from Mana Videos — manavideos.com");
    });

    /* ---- English -> Telugu transliteration (phonetic, for names) ---- */
    function toTelugu(input) {
      if (/[\u0C00-\u0C7F]/.test(input)) return input;
      var dict = { namaste:"నమస్తే", namaskaram:"నమస్కారం", dhanyavadalu:"ధన్యవాదాలు",
        meeru:"మీరు", memu:"మేము", nenu:"నేను", ela:"ఎలా", unnaru:"ఉన్నారు", unnavu:"ఉన్నావు",
        bagunnanu:"బాగున్నాను", bagunnava:"బాగున్నావా", ekkada:"ఎక్కడ", eppudu:"ఎప్పుడు",
        enduku:"ఎందుకు", enti:"ఏంటి", evaru:"ఎవరు", avunu:"అవును", kadu:"కాదు",
        amma:"అమ్మ", nanna:"నాన్న", anna:"అన్న", akka:"అక్క", chelli:"చెల్లి", thammudu:"తమ్ముడు",
        illu:"ఇల్లు", intiki:"ఇంటికి", ooriki:"ఊరికి", telugu:"తెలుగు", bhasha:"భాష",
        prema:"ప్రేమ", snehithudu:"స్నేహితుడు", vidya:"విద్య", pusthakam:"పుస్తకం",
        annam:"అన్నం", neellu:"నీళ్ళు", coffee:"కాఫీ", chaaya:"చాయా", tiffin:"టిఫిన్",
        sankranti:"సంక్రాంతి", ugadi:"ఉగాది", deepavali:"దీపావళి", dasara:"దసరా",
        pelli:"పెళ్ళి", puttinaroju:"పుట్టినరోజు", subhakankshalu:"శుభాకాంక్షలు",
        hyderabad:"హైదరాబాద్", vijayawada:"విజయవాడ", vizag:"వైజాగ్", tirupati:"తిరుపతి",
        somesh:"సోమేష్", srinivas:"శ్రీనివాస్", venkatesh:"వెంకటేష్", ramesh:"రమేష్",
        suresh:"సురేష్", mahesh:"మహేష్", ganesh:"గణేష్", krishna:"కృష్ణ", rama:"రామ",
        lakshmi:"లక్ష్మి", saraswathi:"సరస్వతి", durga:"దుర్గ", shiva:"శివ", vishnu:"విష్ణు",
        hanuman:"హనుమాన్", satyanarayana:"సత్యనారాయణ", anjaneya:"ఆంజనేయ",
        andhra:"ఆంధ్ర", telangana:"తెలంగాణ", bharat:"భారత్", india:"ఇండియా",
        america:"అమెరికా", chicago:"చికాగో", dallas:"డల్లాస్", houston:"హ్యూస్టన్",
        devops:"డెవాప్స్", computer:"కంప్యూటర్", phone:"ఫోన్", school:"స్కూల్",
        college:"కాలేజీ", office:"ఆఫీసు", cinema:"సినిమా", paata:"పాట", katha:"కథ",
        kathalu:"కథలు", charitra:"చరిత్ర", horoscope:"హోరోస్కోప్", jathakam:"జాతకం",
        rasi:"రాశి", nakshatram:"నక్షత్రం", muhurtham:"ముహూర్తం", panchangam:"పంచాంగం",
        vanta:"వంట", vantalu:"వంటలు", curry:"కూర", biryani:"బిర్యానీ", dosa:"దోస",
        idli:"ఇడ్లీ", sambar:"సాంబార్", rasam:"రసం", perugu:"పెరుగు", pappu:"పప్పు",
        responsibility:"బాధ్యత", opportunity:"అవకాశం", experience:"అనుభవం", knowledge:"జ్ఞానం", education:"విద్య", government:"ప్రభుత్వం", development:"అభివృద్ధి", environment:"పర్యావరణం", technology:"సాంకేతికత", information:"సమాచారం", communication:"సమాచార మార్పిడి", relationship:"సంబంధం", friendship:"స్నేహం", happiness:"సంతోషం", sadness:"విచారం", beautiful:"అందమైన", important:"ముఖ్యమైన", necessary:"అవసరం", possible:"సాధ్యం", impossible:"అసాధ్యం", difficult:"కష్టం", easy:"సులభం", different:"విభిన్న", similar:"సారూప్యం", special:"ప్రత్యేకం", general:"సాధారణం", natural:"సహజం", traditional:"సంప్రదాయం", cultural:"సాంస్కృతికం", historical:"చారిత్రకం", political:"రాజకీయం", economic:"ఆర్థికం", social:"సామాజికం", personal:"వ్యక్తిగతం", professional:"వృత్తిపరం", successful:"విజయవంతం", failure:"వైఫల్యం", success:"విజయం", victory:"విజయం", defeat:"ఓటమి", courage:"ధైర్యం", patience:"ఓర్పు", honesty:"నిజాయితీ", kindness:"దయ", generosity:"ఔదార్యం", gratitude:"కృతజ్ఞత", respect:"గౌరవం", freedom:"స్వేచ్ఛ", justice:"న్యాయం", truth:"నిజం", peace:"శాంతి", strength:"బలం", weakness:"బలహీనత", wisdom:"వివేకం", intelligence:"తెలివి", creativity:"సృజనాత్మకత", confidence:"ఆత్మవిశ్వాసం", determination:"దృఢ సంకల్పం", dedication:"అంకితభావం", discipline:"క్రమశిక్షణ", sacrifice:"త్యాగం", achievement:"సాధన", adventure:"సాహసం", journey:"ప్రయాణం", destination:"గమ్యం", celebration:"వేడుక", festival:"పండుగ", tradition:"సంప్రదాయం", culture:"సంస్కృతి", heritage:"వారసత్వం", literature:"సాహిత్యం", poetry:"కవిత్వం", philosophy:"తత్వశాస్త్రం", spirituality:"ఆధ్యాత్మికత", devotion:"భక్తి", meditation:"ధ్యానం", prayer:"ప్రార్థన", blessing:"ఆశీర్వాదం", prosperity:"సమృద్ధి", abundance:"సమృద్ధి", harmony:"సామరస్యం", unity:"ఐక్యత", diversity:"వైవిధ్యం", community:"సమాజం", family:"కుటుంబం", generation:"తరం", ancestor:"పూర్వీకుడు", descendant:"వారసుడు", childhood:"బాల్యం", youth:"యవ్వనం", marriage:"వివాహం", anniversary:"వార్షికోత్సవం", birthday:"పుట్టినరోజు", congratulations:"అభినందనలు", welcome:"స్వాగతం", farewell:"వీడ్కోలు", time:"సమయం", day:"రోజు", today:"ఈరోజు", tomorrow:"రేపు", yesterday:"నిన్న",
        morning:"ఉదయం", evening:"సాయంత్రం", night:"రాత్రి", afternoon:"మధ్యాహ్నం",
        week:"వారం", month:"నెల", year:"సంవత్సరం", hour:"గంట", minute:"నిమిషం",
        second:"సెకను", monday:"సోమవారం", tuesday:"మంగళవారం", wednesday:"బుధవారం",
        thursday:"గురువారం", friday:"శుక్రవారం", saturday:"శనివారం", sunday:"ఆదివారం",
        water:"నీరు", food:"భోజనం", house:"ఇల్లు", home:"ఇల్లు", money:"డబ్బు",
        love:"ప్రేమ", friend:"స్నేహితుడు", mother:"అమ్మ", father:"నాన్న", brother:"అన్న",
        sister:"అక్క", son:"కొడుకు", daughter:"కూతురు", husband:"భర్త", wife:"భార్య",
        child:"పిల్లవాడు", children:"పిల్లలు", man:"మనిషి", woman:"స్త్రీ", people:"ప్రజలు",
        village:"ఊరు", city:"నగరం", road:"రోడ్డు", car:"కారు", bus:"బస్సు", train:"రైలు",
        book:"పుస్తకం", pen:"పెన్ను", school:"స్కూల్", teacher:"ఉపాధ్యాయుడు",
        student:"విద్యార్థి", doctor:"వైద్యుడు", hospital:"ఆసుపత్రి", market:"మార్కెట్",
        shop:"దుకాణం", work:"పని", job:"ఉద్యోగం", business:"వ్యాపారం",
        good:"మంచి", bad:"చెడు", big:"పెద్ద", small:"చిన్న", new:"కొత్త", old:"పాత",
        happy:"సంతోషం", sad:"దుఖం", beautiful:"అందమైన", fast:"వేగం", slow:"నెమ్మది",
        yes:"అవును", no:"కాదు", please:"దయచేసి", thanks:"ధన్యవాదాలు", sorry:"క్షమించండి",
        hello:"హలో", welcome:"స్వాగతం", bye:"వెళ్ళొస్తాను", ok:"సరే",
        one:"ఒకటి", two:"రెండు", three:"మూడు", four:"నాలుగు", five:"ఐదు",
        six:"ఆరు", seven:"ఏడు", eight:"ఎనిమిది", nine:"తొమ్మిది", ten:"పది",
        hundred:"వంద", thousand:"వెయ్యి", lakh:"లక్ష", crore:"కోటి",
        sun:"సూర్యుడు", moon:"చంద్రుడు", star:"నక్షత్రం", sky:"ఆకాశం", earth:"భూమి",
        rain:"వర్షం", wind:"గాలి", fire:"అగ్ని", tree:"చెట్టు", flower:"పువ్వు",
        dog:"కుక్క", cat:"పిల్లి", cow:"ఆవు", horse:"గుర్రం", bird:"పక్షి", fish:"చేప",
        rice:"బియ్యం", milk:"పాలు", sugar:"చక్కెర", salt:"ఉప్పు", oil:"నూనె",
        fruit:"పండు", vegetable:"కూరగాయ", mango:"మామిడి", banana:"అరటి",
        god:"దేవుడు", temple:"గుడి", prayer:"ప్రార్థన", festival:"పండుగ",
        birthday:"పుట్టినరోజు", wedding:"పెళ్ళి", marriage:"వివాహం",
        health:"ఆరోగ్యం", body:"శరీరం", head:"తల", eye:"కన్ను", hand:"చేయి",
        leg:"కాలు", heart:"గుండె", mind:"మనసు", life:"జీవితం", world:"ప్రపంచం",
        language:"భాష", word:"పదం", name:"పేరు", story:"కథ", song:"పాట",
        movie:"సినిమా", video:"వీడియో", photo:"ఫోటో", news:"వార్తలు",
        price:"ధర", free:"ఉచితం", offer:"ఆఫర్", discount:"డిస్కౌంట్",
        morning2:"ఉదయం", now:"ఇప్పుడు", later:"తర్వాత", before:"ముందు", after:"తర్వాత",
        here:"ఇక్కడ", there:"అక్కడ", where:"ఎక్కడ", when:"ఎప్పుడు", why:"ఎందుకు",
        how:"ఎలా", what:"ఏమిటి", who:"ఎవరు", which:"ఏది", all:"అన్నీ",
        very:"చాలా", more:"ఎక్కువ", less:"తక్కువ", first:"మొదటి", last:"చివరి",
        come:"రా", go:"వెళ్ళు", eat:"తిను", drink:"తాగు", sleep:"నిద్ర", wake:"మేలుకో",
        sit:"కూర్చో", stand:"నిలబడు", walk:"నడువు", run:"పరుగెత్తు", speak:"మాట్లాడు",
        listen:"విను", see:"చూడు", read:"చదువు", write:"రాయి", learn:"నేర్చుకో",
        teach:"నేర్పించు", buy:"కొను", sell:"అమ్ము", give:"ఇవ్వు", take:"తీసుకో",
        open:"తెరువు", close:"మూయి", start:"ప్రారంభం", stop:"ఆగు", wait:"ఆగు",
        help:"సహాయం", call:"కాల్", message:"సందేశం", send:"పంపు", share:"షేర్" };
      var cons = { ksh:"క్ష", kh:"ఖ", gh:"ఘ", ch:"చ", chh:"ఛ", jh:"ఝ", th:"త", dh:"ధ",
        ph:"ఫ", bh:"భ", sh:"శ", zh:"ళ", gn:"జ్ఞ",
        k:"క", g:"గ", c:"చ", j:"జ", t:"త", d:"ద", n:"న", p:"ప", b:"బ",
        m:"మ", y:"య", r:"ర", l:"ల", v:"వ", w:"వ", s:"స", h:"హ",
        f:"ఫ", z:"జ", q:"క", x:"క్స" };
      var vSign = { aa:"ా", ee:"ీ", ii:"ీ", oo:"ూ", uu:"ూ", ai:"ై", au:"ౌ", ou:"ౌ",
        a:"", e:"ె", i:"ి", o:"ొ", u:"ు" };
      var vInd = { aa:"ఆ", ee:"ఈ", ii:"ఈ", oo:"ఊ", uu:"ఊ", ai:"ఐ", au:"ఔ", ou:"ఔ",
        a:"అ", e:"ఎ", i:"ఇ", o:"ఒ", u:"ఉ" };
      return input.split(/(\s+)/).map(function (word) {
        if (!word.trim()) return word;
        var w = word.toLowerCase().replace(/[^a-z]/g, "");
        if (dict[w]) return dict[w];
        var out = "", i = 0;
        while (i < w.length) {
          /* anusvara: n/m before a consonant -> ం (sankranti, amba) */
          if ((w[i]==="n"||w[i]==="m") && w[i+1] && !"aeiouyrlvh".includes(w[i+1]) &&
              w[i+1]!==w[i] && out) { out += "ం"; i += 1; continue; }
          var three = w.substr(i,3), two = w.substr(i,2);
          var c = cons[three] ? three : (cons[two] ? two : (cons[w[i]] ? w[i] : null));
          if (c) {
            i += c.length;
            var v2 = w.substr(i,2);
            if (v2.length===2 && vSign[v2]!==undefined) { out += cons[c]+vSign[v2]; i+=2; }
            else if (w[i]==="y" && w[i+1] && !"aeiou".includes(w[i+1])) { out += cons[c]+"ై"; i+=1; }
            else if (w[i]!==undefined && vSign[w[i]]!==undefined) {
              var v=w[i];
              /* word-final -a is short (rama -> రామ), -e/-o lengthen at end */
              var sign = vSign[v];
              if (i===w.length-1 && v==="e") sign="ే";
              if (i===w.length-1 && v==="o") sign="ో";
              out += cons[c]+sign; i+=1;
            } else out += cons[c]+"్";
          } else if (vInd[two] || vInd[w[i]]) {
            var vv = vInd[two] ? two : w[i];
            out += vInd[vv]; i += vv.length;
          } else i += 1;
        }
        return out;
      }).join("");
    }

    /* ---- name card ---- */
    var nCanvas = $("#name-canvas"), nName = $("#name-input"), nStyle = $("#name-style");
    function drawName() {
      var ctx = nCanvas.getContext("2d"), W = nCanvas.width, H = nCanvas.height;
      var styles = {
        navy: ["#0a1628", "#16294d", "#d4af37"],
        maroon: ["#3d0a14", "#6d1224", "#f0d27a"],
        green: ["#06231a", "#0d4030", "#d4af37"]
      };
      var s = styles[nStyle.value] || styles.navy;
      var grad = ctx.createLinearGradient(0, 0, W, H);
      grad.addColorStop(0, s[1]); grad.addColorStop(1, s[0]);
      ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = s[2]; ctx.lineWidth = 5; ctx.strokeRect(34, 34, W - 68, H - 68);
      ctx.strokeRect(52, 52, W - 104, H - 104);
      ctx.textAlign = "center";
      var raw = (nName.value || "").trim();
      var name = raw ? toTelugu(raw) : "మీ పేరు";
      var preview = $("#name-preview");
      if (preview) preview.textContent = raw && name !== raw
        ? "In Telugu: " + name + "  (type in Telugu to override)" : "";
      ctx.fillStyle = "#ffffff";
      var size = 150;
      ctx.font = "900 " + size + "px 'Noto Sans Telugu', system-ui, sans-serif";
      while (ctx.measureText(name).width > W - 170 && size > 44) {
        size -= 8;
        ctx.font = "900 " + size + "px 'Noto Sans Telugu', system-ui, sans-serif";
      }
      ctx.fillText(name, W / 2, H / 2 + size * 0.36);
      if (raw && name !== raw) {
        ctx.fillStyle = s[2]; ctx.font = "600 46px system-ui, sans-serif";
        ctx.fillText(raw, W / 2, H / 2 + size * 0.36 + 84);
      }
      ctx.fillStyle = s[2]; ctx.font = "700 40px system-ui, sans-serif";
      ctx.fillText("M A N A   V I D E O S", W / 2, H - 110);
      ctx.font = "400 34px system-ui, sans-serif";
      ctx.fillText("manavideos.com", W / 2, 130);
    }
    nName.addEventListener("input", drawName);
    nStyle.addEventListener("change", drawName);
    drawName();
    $("#name-download").addEventListener("click", function () { downloadCanvas(nCanvas, "mana-videos-name-card.png"); });
    $("#name-share").addEventListener("click", function () {
      shareCanvas(nCanvas, "mana-videos-name-card.png", "My name card from Mana Videos — manavideos.com");
    });

    function downloadCanvas(canvas, filename) {
      /* iOS Safari ignores a[download] with data URLs (blank page) —
         use a Blob, and on iOS go through the share sheet / open the
         image so it can be saved with a long-press. */
      var isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
        (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
      function saveBlob(blob) {
        if (!blob) return;
        if (isIOS && navigator.canShare) {
          var file = new File([blob], filename, { type: "image/png" });
          if (navigator.canShare({ files: [file] })) {
            navigator.share({ files: [file] }).catch(function () {});
            return;
          }
        }
        var url = URL.createObjectURL(blob);
        if (isIOS) { window.open(url, "_blank"); return; }
        var a = document.createElement("a");
        a.href = url; a.download = filename;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
      }
      if (canvas.toBlob) canvas.toBlob(saveBlob, "image/png");
      else {
        var a2 = document.createElement("a");
        a2.href = canvas.toDataURL("image/png"); a2.download = filename;
        document.body.appendChild(a2); a2.click(); a2.remove();
      }
    }
    function shareCanvas(canvas, filename, text) {
      if (canvas.toBlob && navigator.canShare) {
        canvas.toBlob(function (blob) {
          var file = new File([blob], filename, { type: "image/png" });
          if (navigator.canShare({ files: [file] })) {
            navigator.share({ files: [file], text: text }).catch(function () {});
            return;
          }
          downloadCanvas(canvas, filename);
          window.open("https://wa.me/?text=" + encodeURIComponent(text), "_blank", "noopener");
        }, "image/png");
      } else {
        downloadCanvas(canvas, filename);
        window.open("https://wa.me/?text=" + encodeURIComponent(text), "_blank", "noopener");
      }
    }

    /* ---- birthday age + star ---- */
    var dobResult = $("#dob-result");
    if (dobResult && $("#dob-day")) {
      var NAK = ["అశ్విని Ashwini","భరణి Bharani","కృత్తిక Krittika","రోహిణి Rohini","మృగశిర Mrigashira",
        "ఆరుద్ర Arudra","పునర్వసు Punarvasu","పుష్యమి Pushyami","ఆశ్లేష Ashlesha","మఖ Magha",
        "పుబ్బ Pubba","ఉత్తర Uttara","హస్త Hasta","చిత్త Chitta","స్వాతి Swati","విశాఖ Vishakha",
        "అనూరాధ Anuradha","జ్యేష్ఠ Jyeshtha","మూల Moola","పూర్వాషాఢ Poorvashadha",
        "ఉత్తరాషాఢ Uttarashadha","శ్రవణం Shravanam","ధనిష్ఠ Dhanishtha","శతభిషం Shatabhisham",
        "పూర్వాభాద్ర Poorvabhadra","ఉత్తరాభాద్ర Uttarabhadra","రేవతి Revati"];
      var RASI = ["మేషం Mesham","వృషభం Vrishabham","మిథునం Mithunam","కర్కాటకం Karkatakam",
        "సింహం Simham","కన్య Kanya","తుల Tula","వృశ్చికం Vrishchikam","ధనుస్సు Dhanussu",
        "మకరం Makaram","కుంభం Kumbham","మీనం Meenam"];
      var MONTH_NAMES = ["January","February","March","April","May","June","July","August","September","October","November","December"];
      var fillSel = function (id, items) {
        var el = $(id); if (!el) return;
        items.forEach(function (it) {
          var o = document.createElement("option");
          o.value = it[0]; o.textContent = it[1]; el.appendChild(o);
        });
      };
      fillSel("#dob-day", Array.from({length:31}, function (_, i) { return [i + 1, i + 1]; }));
      fillSel("#dob-month", MONTH_NAMES.map(function (m, i) { return [i + 1, m]; }));
      var thisYear = new Date().getFullYear();
      fillSel("#dob-year", Array.from({length: thisYear - 1929}, function (_, i) {
        var y = thisYear - i; return [y, y];
      }));
      fillSel("#dob-hour", Array.from({length:12}, function (_, i) { return [i + 1, i + 1]; }));
      fillSel("#dob-min", Array.from({length:12}, function (_, i) {
        var m = i * 5; return [m, String(m).padStart(2, "0")];
      }));
      var calcDob = function () {
        var dEl = $("#dob-day"), mEl = $("#dob-month"), yEl = $("#dob-year");
        if (!dEl.value || !mEl.value || !yEl.value) {
          dobResult.innerHTML = '<p class="desc">👆 Select day, month and year above.</p>'; return;
        }
        var parts = [Number(yEl.value), Number(mEl.value), Number(dEl.value)];
        var hEl = $("#dob-hour"), minEl = $("#dob-min"), ampmEl = $("#dob-ampm");
        var t = [12, 0];
        if (hEl && hEl.value) {
          var hh = Number(hEl.value) % 12;
          if (ampmEl && ampmEl.value === "PM") hh += 12;
          t = [hh, minEl && minEl.value ? Number(minEl.value) : 0];
        }
        var birth = new Date(parts[0], parts[1] - 1, parts[2], t[0], t[1]);
        var now = new Date();
        if (birth > now) { dobResult.innerHTML = '<p class="desc">That date is in the future.</p>'; return; }
        var age = now.getFullYear() - birth.getFullYear();
        var had = (now.getMonth() > birth.getMonth()) ||
          (now.getMonth() === birth.getMonth() && now.getDate() >= birth.getDate());
        if (!had) age--;
        var days = Math.floor((now - birth) / 86400000);
        var next = new Date(now.getFullYear(), birth.getMonth(), birth.getDate());
        if (next < new Date(now.getFullYear(), now.getMonth(), now.getDate()))
          next = new Date(now.getFullYear() + 1, birth.getMonth(), birth.getDate());
        var toNext = Math.round((next - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
        var zodiac = ["Capricorn","Aquarius","Pisces","Aries","Taurus","Gemini","Cancer","Leo",
          "Virgo","Libra","Scorpio","Sagittarius"][
          [19,18,20,19,20,20,22,22,22,22,21,21][birth.getMonth()] >= birth.getDate()
            ? birth.getMonth() : (birth.getMonth() + 1) % 12];
        /* approximate Moon longitude -> nakshatram (simplified astronomy) */
        var tzSel = $("#dob-tz");
        var utcMs = Date.UTC(parts[0], parts[1] - 1, parts[2], t[0], t[1]) -
          (tzSel ? parseFloat(tzSel.value) : 5.5) * 3600000;
        var jd = utcMs / 86400000 + 2440587.5;
        var T = (jd - 2451545.0) / 36525;
        var L0 = 218.3164477 + 481267.88123421 * T;
        var M = 357.5291092 + 35999.0502909 * T;
        var Mm = 134.9633964 + 477198.8675055 * T;
        var D = 297.8501921 + 445267.1114034 * T;
        var rad = Math.PI / 180;
        var lon = L0 + 6.289 * Math.sin(Mm * rad) + 1.274 * Math.sin((2 * D - Mm) * rad)
          + 0.658 * Math.sin(2 * D * rad) + 0.214 * Math.sin(2 * Mm * rad)
          - 0.186 * Math.sin(M * rad) - 0.114 * Math.sin(2 * (93.272095 + 483202.0175233 * T) * rad);
        var ayanamsa = 23.85 + (parts[0] - 2000) * 0.01397;
        var sidereal = ((lon - ayanamsa) % 360 + 360) % 360;
        var nak = NAK[Math.floor(sidereal / (360 / 27)) % 27];
        var rasi = RASI[Math.floor(sidereal / 30) % 12];
        var weekday = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"][birth.getDay()];
        dobResult.innerHTML =
          '<div class="phrase-card" style="cursor:default"><span style="font-size:1.8rem">🎂</span><span>' +
          '<strong>Age: ' + age + ' years</strong> · ' + days.toLocaleString() + ' days lived<br>' +
          '<span style="color:var(--muted)">Born on a ' + weekday + ' · Next birthday in ' +
          (toNext === 0 ? "today! 🎉" : toNext + " days") + '<br>' +
          'Zodiac: ' + zodiac + ' · Rasi (approx): ' + rasi + '<br>' +
          'Nakshatram (approx): ' + nak + '</span></span></div>' +
          '<p class="desc" style="margin-top:10px">Star/rasi are approximate from Moon position — ' +
          'confirm exact janma nakshatram with a panchangam or priest.</p>';
      };
      ["#dob-day","#dob-month","#dob-year","#dob-hour","#dob-min","#dob-ampm"].forEach(function (id) {
        var el = $(id); if (el) el.addEventListener("change", calcDob);
      });
      calcDob();
      var tzEl = $("#dob-tz"); if (tzEl) tzEl.addEventListener("change", calcDob);
    }


    /* ---- antakshari ---- */
    var ANTA=[["అ","a"],["ఆ","aa"],["ఇ","i"],["ఈ","ee"],["ఉ","u"],["ఊ","oo"],["ఎ","e"],["ఏ","ae"],["ఒ","o"],["ఓ","oo"],
    ["క","ka"],["గ","ga"],["చ","cha"],["జ","ja"],["ట","ta"],["డ","da"],["త","tha"],["ద","dha"],["న","na"],["ప","pa"],
    ["బ","ba"],["మ","ma"],["య","ya"],["ర","ra"],["ల","la"],["వ","va"],["శ","sha"],["స","sa"],["హ","ha"]];
    var antaTimer=null;
    var antaPick=function(){
      var x=ANTA[Math.floor(Math.random()*ANTA.length)];
      $("#anta-letter").textContent=x[0];$("#anta-trans").textContent=x[1];
      $("#anta-timer").textContent="30 seconds";
      if(antaTimer)clearInterval(antaTimer);
    };
    if($("#anta-next")){antaPick();
      $("#anta-next").addEventListener("click",antaPick);
      $("#anta-start").addEventListener("click",function(){
        var left=30;if(antaTimer)clearInterval(antaTimer);
        $("#anta-timer").textContent=left+" seconds… sing!";
        antaTimer=setInterval(function(){left--;
          $("#anta-timer").textContent=left>0?left+" seconds… sing!":"⏰ Time up! Next letter 👉";
          if(left<=0)clearInterval(antaTimer);},1000);
      });}

    /* ---- word search ---- */
    var WS_POOL=[["PREMA", "ప్రేమ", "Love"], ["SNEHAM", "స్నేహం", "Friendship"], ["KATHA", "కథ", "Story"], ["PAATA", "పాట", "Song"], ["NIRU", "నీరు", "Water"], ["ANNAM", "అన్నం", "Rice / food"], ["ILLU", "ఇల్లు", "House"], ["OORU", "ఊరు", "Village / town"], ["AMMA", "అమ్మ", "Mother"], ["NANNA", "నాన్న", "Father"], ["ANNA", "అన్న", "Elder brother"], ["AKKA", "అక్క", "Elder sister"], ["CHELLI", "చెల్లి", "Younger sister"], ["PILLALU", "పిల్లలు", "Children"], ["PUSTHAKAM", "పుస్తకం", "Book"], ["VIDYA", "విద్య", "Education"], ["GNANAM", "జ్ఞానం", "Knowledge"], ["DHARMAM", "ధర్మం", "Righteousness"], ["KARMAM", "కర్మం", "Action / fate"], ["SATHYAM", "సత్యం", "Truth"], ["SHANTHI", "శాంతి", "Peace"], ["SANTHOSHAM", "సంతోషం", "Happiness"], ["BHAYAM", "భయం", "Fear"], ["KOPAM", "కోపం", "Anger"], ["NAVVU", "నవ్వు", "Smile / laugh"], ["EDUPU", "ఏడుపు", "Crying"], ["AATA", "ఆట", "Game / play"], ["PANI", "పని", "Work"], ["DABBULU", "డబ్బులు", "Money"], ["SAMAYAM", "సమయం", "Time"], ["ROJU", "రోజు", "Day"], ["NELA", "నెల", "Month"], ["SAMVATSARAM", "సంవత్సరం", "Year"], ["UDHAYAM", "ఉదయం", "Morning"], ["SAYANTRAM", "సాయంత్రం", "Evening"], ["RATHRI", "రాత్రి", "Night"], ["VELUGU", "వెలుగు", "Light"], ["CHEEKATI", "చీకటి", "Darkness"], ["SURYA", "సూర్యుడు", "Sun"], ["CHANDRA", "చంద్రుడు", "Moon"], ["NAKSHATRAM", "నక్షత్రం", "Star"], ["AAKASHAM", "ఆకాశం", "Sky"], ["BHUMI", "భూమి", "Earth"], ["SAMUDRAM", "సముద్రం", "Ocean"], ["NADHI", "నది", "River"], ["KONDA", "కొండ", "Hill"], ["CHETTU", "చెట్టు", "Tree"], ["PUVVU", "పువ్వు", "Flower"], ["PANDU", "పండు", "Fruit"], ["KAYAGURALU", "కాయగూరలు", "Vegetables"], ["VANTA", "వంట", "Cooking"], ["RUCHI", "రుచి", "Taste"], ["MADHURAM", "మధురం", "Sweetness"], ["TEEPI", "తీపి", "Sweet"], ["KARAM", "కారం", "Spicy / chilli"], ["UPPU", "ఉప్పు", "Salt"], ["PULUPU", "పులుపు", "Sour"], ["CHEDU", "చేదు", "Bitter"], ["TELANGANA", "తెలంగాణ", "Telangana state"], ["ANDHRA", "ఆంధ్ర", "Andhra Pradesh"], ["KERALA", "కేరళ", "Kerala state"], ["KARNATAKA", "కర్ణాటక", "Karnataka state"], ["TAMILNADU", "తమిళనాడు", "Tamil Nadu"], ["MAHARASHTRA", "మహారాష్ట్ర", "Maharashtra"], ["GUJARAT", "గుజరాత్", "Gujarat state"], ["RAJASTHAN", "రాజస్థాన్", "Rajasthan"], ["PUNJAB", "పంజాబ్", "Punjab state"], ["HARYANA", "హర్యానా", "Haryana state"], ["BIHAR", "బీహార్", "Bihar state"], ["ODISHA", "ఒడిశా", "Odisha state"], ["ASSAM", "అస్సాం", "Assam state"], ["GOA", "గోవా", "Goa state"], ["DELHI", "ఢిల్లీ", "Capital of India"], ["MUMBAI", "ముంబై", "Maharashtra capital"], ["CHENNAI", "చెన్నై", "Tamil Nadu capital"], ["KOLKATA", "కోల్‌కతా", "West Bengal capital"], ["BENGALURU", "బెంగళూరు", "Karnataka capital"], ["HYDERABAD", "హైదరాబాద్", "Telangana capital"], ["AMARAVATI", "అమరావతి", "Andhra capital"], ["VIJAYAWADA", "విజయవాడ", "City on Krishna river"], ["TIRUPATI", "తిరుపతి", "Venkateswara temple town"], ["WARANGAL", "వరంగల్", "Kakatiya capital"], ["GODAVARI", "గోదావరి", "River Godavari"], ["KRISHNA", "కృష్ణ", "River Krishna / Lord Krishna"], ["KAVERI", "కావేరి", "River Kaveri"], ["GANGA", "గంగ", "River Ganga"], ["YAMUNA", "యమున", "River Yamuna"], ["KAKATIYA", "కాకతీయ", "Kakatiya dynasty"], ["VIJAYANAGARA", "విజయనగర", "Vijayanagara empire"], ["MUGHAL", "మొఘల్", "Mughal empire"], ["MARATHA", "మరాఠా", "Maratha empire"], ["CHOLA", "చోళ", "Chola dynasty"], ["PANDYA", "పాండ్య", "Pandya dynasty"], ["SATAVAHANA", "శాతవాహన", "Satavahana dynasty"], ["ASHOKA", "అశోకుడు", "Emperor Ashoka"], ["AKBAR", "అక్బర్", "Mughal emperor"], ["SHIVAJI", "శివాజీ", "Chhatrapati Shivaji"], ["GANDHI", "గాంధీ", "Mahatma Gandhi"], ["NEHRU", "నెహ్రూ", "First PM of India"], ["BOSE", "బోస్", "Subhas Chandra Bose"], ["BHAGAT", "భగత్", "Bhagat Singh"], ["RANI", "రాణి", "Queen; Rani Lakshmibai"], ["JHANSI", "ఝాన్సీ", "Jhansi Rani's kingdom"], ["CHARMINAR", "చార్మినార్", "Hyderabad landmark"], ["GOLCONDA", "గోల్కొండ", "Golconda fort"], ["TAJMAHAL", "తాజ్ మహల్", "Taj Mahal"], ["REDFORT", "ఎర్రకోట", "Red Fort, Delhi"], ["QUTUB", "కుతుబ్", "Qutub Minar"], ["HAMPI", "హంపి", "Vijayanagara capital"], ["LEPAKSHI", "లేపాక్షి", "Lepakshi temple"], ["SRISAILAM", "శ్రీశైలం", "Srisailam temple"], ["BHADRACHALAM", "భద్రాచలం", "Rama temple town"], ["KALAMKARI", "కలంకారి", "Kalamkari art"], ["KUCHIPUDI", "కూచిపూడి", "Telugu classical dance"], ["BURRAKATHA", "బుర్రకథ", "Telugu folk storytelling"], ["OGGU", "ఒగ్గు", "Oggu Katha folk art"], ["BONALU", "బోనాలు", "Telangana festival"], ["BATHUKAMMA", "బతుకమ్మ", "Flower festival"], ["SANKRANTI", "సంక్రాంతి", "Harvest festival"], ["UGADI", "ఉగాది", "Telugu new year"], ["DEEPAVALI", "దీపావళి", "Festival of lights"], ["DASARA", "దసరా", "Victory of good"], ["PONGAL", "పొంగల్", "Harvest festival"], ["HOLI", "హోలీ", "Festival of colours"], ["DIWALI", "దీపావళి", "Festival of lights"]];
    var wsWords=[],wsSel=[],wsFound=[];
    var wsBuild=function(){
      var grid=$("#ws-grid");if(!grid)return;
      var wsLevel=(document.querySelector("#ws-level")||{}).value||"easy";var wsCount=wsLevel==="hard"?6:4;wsWords=WS_POOL.filter(function(w){return w[0].length<=8;}).sort(function(){return Math.random()-.5;}).slice(0,wsCount);window.__wsStart=Date.now();
      var rows=8,cols=8,cells=Array(rows*cols).fill("");
      wsWords.forEach(function(entry){
        var w=entry[0],placed=false,tries=0;
        while(!placed&&tries<200){tries++;
          var dirs=wsLevel==="hard"?[[0,1],[1,0],[1,1]]:[[0,1]];
          var d=dirs[Math.floor(Math.random()*dirs.length)];
          var r=Math.floor(Math.random()*(rows-d[0]*(w.length-1)));
          var c=Math.floor(Math.random()*(cols-d[1]*(w.length-1)));
          var ok=true;
          for(var k=0;k<w.length;k++){var cell=cells[(r+d[0]*k)*cols+(c+d[1]*k)];if(cell&&cell!==w[k]){ok=false;break;}}
          if(!ok)continue;
          for(var k2=0;k2<w.length;k2++)cells[(r+d[0]*k2)*cols+(c+d[1]*k2)]=w[k2];
          placed=true;
        }
      });
      var alpha="ABCDEFGHIJKLMNOPQRSTUVWXYZ";
      cells=cells.map(function(c){return c||alpha[Math.floor(Math.random()*26)];});
      wsSel=[];wsFound=[];
      grid.innerHTML=cells.map(function(c,i){
        return '<button type="button" data-i="'+i+'">'+c+'</button>';}).join("");
      $("#ws-words").innerHTML=wsWords.map(function(entry){
        return '<span class="muh-chip" data-w="'+entry[0]+'">'+entry[0]+' · '+entry[1]+' ('+entry[2]+')</span>';}).join("");
      $("#ws-status").textContent="Find the words — learn Telugu, states & history as you play!";
      grid.querySelectorAll("button").forEach(function(btn){
        btn.addEventListener("click",function(){
          if(btn.classList.contains("found"))return;
          btn.classList.toggle("sel");
          var i=Number(btn.getAttribute("data-i"));
          wsSel=wsSel.includes(i)?wsSel.filter(function(x){return x!==i;}):wsSel.concat(i);
          var spelled=wsSel.map(function(x){return cells[x];}).join("");
          var hitEntry=wsWords.filter(function(e){return e[0]===spelled&&!wsFound.includes(e[0]);})[0];var hit=hitEntry?hitEntry[0]:null;
          if(hit){wsFound.push(hit);
            wsSel.forEach(function(x){grid.children[x].classList.remove("sel");grid.children[x].classList.add("found");});
            wsSel=[];
            var chip=document.querySelector('[data-w="'+hit+'"]');
            if(chip){chip.style.textDecoration="line-through";chip.style.opacity=".55";}
            $("#ws-status").textContent=wsFound.length===wsWords.length?
              "🎉 All words found in "+Math.round((Date.now()-window.__wsStart)/1000)+"s! Great job!":"✅ "+hit+" = "+hitEntry[1]+" ("+hitEntry[2]+") — "+(wsWords.length-wsFound.length)+" to go";
          }else if(spelled.length>=8){wsSel=[];grid.querySelectorAll(".sel").forEach(function(b){b.classList.remove("sel");});}
        });});
    };
    if($("#ws-new")){wsBuild();$("#ws-new").addEventListener("click",wsBuild);}

    /* ---- converter ---- */
    var CONV={"kg-lb":[function(v){return v*2.20462;},"kg","lb"],"lb-kg":[function(v){return v/2.20462;},"lb","kg"],
    "km-mi":[function(v){return v*0.621371;},"km","miles"],"mi-km":[function(v){return v/0.621371;},"miles","km"],
    "c-f":[function(v){return v*9/5+32;},"°C","°F"],"f-c":[function(v){return (v-32)*5/9;},"°F","°C"],
    "cm-in":[function(v){return v/2.54;},"cm","inches"],"in-cm":[function(v){return v*2.54;},"inches","cm"],
    "l-gal":[function(v){return v*0.264172;},"liters","gallons"],"gal-l":[function(v){return v/0.264172;},"gallons","liters"]};
    var convRun=function(){
      var t=$("#conv-type"),inp=$("#conv-input"),out=$("#conv-result");
      if(!t||!inp||!out)return;
      var v=parseFloat(inp.value);
      if(isNaN(v)){out.innerHTML="";return;}
      var c=CONV[t.value],r=c[0](v);
      out.innerHTML='<div class="phrase-card" style="cursor:default"><span style="font-size:1.8rem">🔄</span><span>'+
        '<strong>'+v+" "+c[1]+" = "+(Math.round(r*100)/100)+" "+c[2]+"</strong></span></div>";
    };
    if($("#conv-input")){$("#conv-input").addEventListener("input",convRun);
      $("#conv-type").addEventListener("change",convRun);}

    /* ---- numerology ---- */
    var NUM_MEAN={1:"Leader — independent, confident, pioneer spirit",
    2:"Peacemaker — gentle, intuitive, diplomatic",
    3:"Creator — expressive, joyful, artistic",
    4:"Builder — practical, disciplined, dependable",
    5:"Explorer — freedom-loving, adaptable, energetic",
    6:"Caretaker — loving, responsible, family-first",
    7:"Thinker — spiritual, analytical, wise",
    8:"Achiever — ambitious, powerful, prosperity-focused",
    9:"Humanitarian — compassionate, generous, idealistic"};
    var numRun=function(){
      var inp=$("#num-name"),out=$("#num-result");if(!inp||!out)return;
      var name=inp.value.toUpperCase().replace(/[^A-Z]/g,"");
      if(!name){out.innerHTML="";return;}
      var sum=0;for(var i=0;i<name.length;i++)sum+=(name.charCodeAt(i)-65)%9+1;
      var n=sum;while(n>9)n=String(n).split("").reduce(function(a,b){return a+Number(b);},0);
      out.innerHTML='<div class="phrase-card" style="cursor:default"><span style="font-size:2rem">🔢</span><span>'+
        '<strong>Lucky number: '+n+"</strong><br><span style=\"color:var(--muted)\">"+NUM_MEAN[n]+"</span></span></div>";
    };
    if($("#num-name"))$("#num-name").addEventListener("input",numRun);

    /* ---- calendar wallpaper ---- */
    var wpDraw=function(){
      var sel=$("#wp-month"),cv=$("#wp-canvas");if(!sel||!cv)return;
      var m=Number(sel.value),ctx=cv.getContext("2d");
      var MONTHS=["January","February","March","April","May","June","July","August","September","October","November","December"];
      var grad=ctx.createLinearGradient(0,0,0,960);
      grad.addColorStop(0,"#0a1628");grad.addColorStop(1,"#132a4d");
      ctx.fillStyle=grad;ctx.fillRect(0,0,540,960);
      ctx.fillStyle="#d4af37";ctx.font="800 44px Poppins, sans-serif";ctx.textAlign="center";
      ctx.fillText(MONTHS[m]+" 2027",270,110);
      ctx.fillStyle="#c9d6ea";ctx.font="600 20px Inter, sans-serif";
      ctx.fillText("Mana Videos · Telugu Calendar",270,145);
      var fest={};
      (window.MV_CALENDAR_2027||[]).forEach(function(f){
        var d=new Date(f[0]+"T00:00:00");
        if(d.getMonth()===m)fest[d.getDate()]=f[1];});
      var first=new Date(2027,m,1).getDay(),days=new Date(2027,m+1,0).getDate();
      var cw=64,chh=64,x0=(540-cw*7)/2,y0=210;
      ctx.font="700 18px Inter, sans-serif";
      ["S","M","T","W","T","F","S"].forEach(function(d,i){
        ctx.fillStyle="#8fa5c4";ctx.fillText(d,x0+cw*i+cw/2,y0);});
      for(var day=1;day<=days;day++){
        var idx=first+day-1,col=idx%7,row=Math.floor(idx/7);
        var cx=x0+cw*col+cw/2,cy=y0+44+chh*row;
        if(fest[day]){ctx.fillStyle="#d4af37";ctx.beginPath();
          ctx.arc(cx,cy-7,26,0,Math.PI*2);ctx.fill();ctx.fillStyle="#1a1206";}
        else ctx.fillStyle="#e8eef7";
        ctx.font="700 22px Inter, sans-serif";ctx.fillText(String(day),cx,cy);
      }
      var list=Object.keys(fest).map(function(d){return d+" — "+fest[d];});
      ctx.fillStyle="#f2d98c";ctx.font="600 19px Inter, sans-serif";ctx.textAlign="left";
      list.slice(0,8).forEach(function(line,i){ctx.fillText("🪔 "+line,48,700+i*30);});
      ctx.fillStyle="#8fa5c4";ctx.font="600 17px Inter, sans-serif";ctx.textAlign="center";
      ctx.fillText("manavideos.com/calendar",270,920);
    };
    if($("#wp-month")){
      var MONTHS2=["January","February","March","April","May","June","July","August","September","October","November","December"];
      $("#wp-month").innerHTML=MONTHS2.map(function(m,i){
        return '<option value="'+i+'">'+m+" 2027</option>";}).join("");
      $("#wp-month").value=new Date().getMonth();
      wpDraw();
      $("#wp-month").addEventListener("change",wpDraw);
      $("#wp-download").addEventListener("click",function(){
        var cv=$("#wp-canvas");
        var big=document.createElement("canvas");big.width=1080;big.height=1920;
        big.getContext("2d").drawImage(cv,0,0,1080,1920);
        if(typeof downloadCanvas==="function")downloadCanvas(big,"manavideos-calendar-wallpaper.png");
      });}

    /* ---- spice names ---- */
    var SPICES=[["🌶️","మిరపకాయ","Mirapakaya","Red chilli"],["🟡","పసుపు","Pasupu","Turmeric"],
    ["🟤","జీలకర్ర","Jeelakarra","Cumin"],["🌿","ధనియాలు","Dhaniyalu","Coriander seeds"],
    ["⚫","ఆవాలు","Avalu","Mustard seeds"],["🟠","మెంతులు","Menthulu","Fenugreek"],
    ["🧄","వెల్లుల్లి","Vellulli","Garlic"],["🫚","అల్లం","Allam","Ginger"],
    ["🌶️","పచ్చిమిర్చి","Pachimirchi","Green chilli"],["🍃","కరివేపాకు","Karivepaku","Curry leaves"],
    ["🟤","దాల్చిన చెక్క","Dalchina Chekka","Cinnamon"],["🟢","యాలకులు","Yalakulu","Cardamom"],
    ["⚫","మిరియాలు","Miriyalu","Black pepper"],["🟤","లవంగాలు","Lavangalu","Cloves"],
    ["🌰","జాజికాయ","Jajikaya","Nutmeg"],["🟡","ఇంగువ","Inguva","Asafoetida (hing)"],
    ["🌿","సోంపు","Sompu","Fennel"],["🟤","గసగసాలు","Gasagasalu","Poppy seeds"],
    ["🥜","వేరుశనగ","Verusanaga","Peanut"],["🌰","నువ్వులు","Nuvvulu","Sesame seeds"]];
    var spiceRender=function(q){
      var g=$("#spice-grid");if(!g)return;
      q=(q||"").toLowerCase();
      g.innerHTML=SPICES.filter(function(s){
        return !q||(s[1]+s[2]+s[3]).toLowerCase().includes(q);})
        .map(function(s){return '<div style="background:var(--card);border:1px solid var(--line);'+
        'border-radius:16px;padding:16px"><span style="font-size:1.6rem">'+s[0]+"</span>"+
        "<strong style=\"display:block;margin-top:6px\">"+s[1]+"</strong>"+
        '<small style="color:var(--muted)">'+s[2]+" · "+s[3]+"</small></div>";}).join("")||
        '<p class="desc">No spice found — try another name.</p>';
    };
    if($("#spice-grid")){spiceRender("");
      $("#spice-search").addEventListener("input",function(){spiceRender(this.value);});}


    /* ---- tambola ---- */
    var tamPool=[],tamCalled=[];
    var tamReset=function(){
      tamPool=Array.from({length:90},function(_,i){return i+1;});
      tamCalled=[];
      var b=$("#tam-board");if(!b)return;
      b.innerHTML=Array.from({length:90},function(_,i){
        return '<button type="button" disabled>'+(i+1)+'</button>';}).join("");
      $("#tam-num").textContent="🎲";$("#tam-status").textContent="Ready?";
      $("#tam-count").textContent="90 numbers to go";
    };
    if($("#tam-call")){tamReset();
      $("#tam-reset").addEventListener("click",tamReset);
      $("#tam-call").addEventListener("click",function(){
        if(!tamPool.length){$("#tam-status").textContent="🏁 Game over — all 90 called!";return;}
        var idx=Math.floor(Math.random()*tamPool.length);
        var n=tamPool.splice(idx,1)[0];tamCalled.push(n);
        $("#tam-num").textContent=n;
        $("#tam-status").textContent="Number "+n+"!";
        $("#tam-count").textContent=tamPool.length+" numbers to go · called: "+tamCalled.slice(-8).join(", ");
        var cell=$("#tam-board").children[n-1];
        if(cell){cell.classList.add("found");cell.style.background="var(--gold)";cell.style.color="#1a1206";}
      });}

    /* ---- india usa time: live clocks + optional call planner ---- */
    var TC_ZONES=[["India (IST)","Asia/Kolkata"],["Texas (CST)","America/Chicago"],
      ["Eastern (EST)","America/New_York"],["Pacific (PST)","America/Los_Angeles"]];
    var tcCard=function(label,t,highlight){
      return '<div class="phrase-card" style="cursor:default;'+(highlight?"border-color:var(--gold)":"")+
        '"><span><strong>'+label+'</strong><br><span style="color:var(--muted)">'+t+"</span></span></div>";};
    var tcLive=function(){
      var out=$("#tc-result");if(!out)return;
      var now=new Date();
      out.innerHTML=TC_ZONES.map(function(z){
        var t=new Intl.DateTimeFormat("en-US",{hour:"numeric",minute:"2-digit",second:"2-digit",
          hour12:true,timeZone:z[1],weekday:"short",day:"numeric",month:"short"}).format(now);
        return tcCard(z[0],t,z[1]==="Asia/Kolkata");
      }).join("");
    };
    var tcRun=function(){
      var from=$("#tc-from"),out=$("#tc-plan-result");if(!from||!out)return;
      var h=Number($("#tc-hour").value||12)%12;
      if($("#tc-ampm").value==="PM")h+=12;
      var min=Number($("#tc-min").value||0);
      var now=new Date();
      /* UTC instant whose wall-clock in from-zone equals chosen h:min today */
      var target=new Date(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate(),h,min));
      for(var iter=0;iter<3;iter++){
        var parts=new Intl.DateTimeFormat("en-US",{timeZone:from.value,hour12:false,
          year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit"})
          .formatToParts(target);
        var get=function(t){return Number(parts.filter(function(x){return x.type===t;})[0].value);};
        var asUTC=Date.UTC(get("year"),get("month")-1,get("day"),get("hour")%24,get("minute"));
        var want=Date.UTC(now.getFullYear(),now.getMonth(),now.getDate(),h,min);
        var shift=want-asUTC;
        if(!shift)break;
        target=new Date(target.getTime()+shift);
      }
      var offMin=function(tz){
        var p=new Intl.DateTimeFormat("en-US",{timeZone:tz,hour12:false,year:"numeric",
          month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit"}).formatToParts(target);
        var g=function(t){return Number(p.filter(function(x){return x.type===t;})[0].value);};
        return (Date.UTC(g("year"),g("month")-1,g("day"),g("hour")%24,g("minute"))-target.getTime())/60000;};
      var fromOff=offMin(from.value);
      out.innerHTML='<p class="desc" style="margin-bottom:10px">That call time in each place:</p>'+
        TC_ZONES.map(function(z){
        var t=new Intl.DateTimeFormat("en-US",{hour:"numeric",minute:"2-digit",hour12:true,
          timeZone:z[1],weekday:"short",month:"short",day:"numeric"}).format(target);
        var diff=(offMin(z[1])-fromOff)/60;
        var note=z[1]===from.value?"":(" ("+(diff>0?"+":"")+diff+" hrs vs your time)");
        return tcCard(z[0]+(z[1]===from.value?" — your time":""),t+note,z[1]===from.value);
      }).join("");
    };
    if($("#tc-result")){
      tcLive();setInterval(tcLive,1000);
      $("#tc-hour").innerHTML=Array.from({length:12},function(_,i){
        return '<option value="'+(i+1)+'">'+(i+1)+"</option>";}).join("");
      $("#tc-min").innerHTML=[0,15,30,45].map(function(m){
        return '<option value="'+m+'">'+String(m).padStart(2,"0")+"</option>";}).join("");
      /* preset planner to current Houston time, rounded to next quarter */
      var parts=new Intl.DateTimeFormat("en-US",{hour:"numeric",minute:"numeric",hour12:false,
        timeZone:"America/Chicago"}).formatToParts(new Date());
      var ph=Number(parts.find(function(x){return x.type==="hour";}).value)%24;
      var pm=Number(parts.find(function(x){return x.type==="minute";}).value);
      pm=Math.ceil(pm/15)*15;if(pm===60){pm=0;ph=(ph+1)%24;}
      $("#tc-hour").value=(ph%12)||12;$("#tc-min").value=pm;
      $("#tc-ampm").value=ph>=12?"PM":"AM";
      ["#tc-from","#tc-hour","#tc-min","#tc-ampm"].forEach(function(id){
        $(id).addEventListener("change",tcRun);});
      $("#tc-plan-toggle").addEventListener("click",function(){
        var plan=$("#tc-plan");plan.hidden=!plan.hidden;
        this.textContent=plan.hidden?"Plan a call time":"Hide call planner";
        if(!plan.hidden)tcRun();});
    }

    /* ---- telugu typing pad ---- */
    var typeRun=function(){
      var inp=$("#type-input"),out=$("#type-output");if(!inp||!out)return;
      out.textContent=inp.value.trim()?inp.value.trim().split(/\s+/).map(toTelugu).join(" "):"నమస్తే";
    };
    if($("#type-input")){
      $("#type-input").addEventListener("input",typeRun);
      $("#type-copy").addEventListener("click",function(){
        var t=$("#type-output").textContent;
        if(navigator.clipboard)navigator.clipboard.writeText(t);
        this.textContent="Copied ✓";var b=this;
        setTimeout(function(){b.textContent="Copy Telugu";},1600);});
      $("#type-clear").addEventListener("click",function(){
        $("#type-input").value="";typeRun();$("#type-input").focus();});
      $("#type-wa").addEventListener("click",function(){
        window.open("https://wa.me/?text="+encodeURIComponent($("#type-output").textContent),
          "_blank","noopener");});}

    /* ---- proverbs ---- */
    var MV_PROVERBS = [["అల్పుడెప్పుడు పలుకు నాడంబరముగాను", "A shallow person always speaks pompously"], ["ఆదిలోనే హంసపాదు", "A flaw right at the beginning"], ["ఇంటి గుట్టు లంకకు చేటు", "Family secrets leaking out bring ruin"], ["ఉన్నది ఉన్నట్టు చెప్పితే ఊరంతా కోపం", "Speak the plain truth and the whole village gets angry"], ["ఎక్కడికెళ్లినా కుక్క తోక వంకరే", "A dog's tail stays crooked wherever it goes — nature doesn't change"], ["ఏనుగు ఎక్కిన వాడికి పల్లకీ ఎందుకు", "Why a palanquin for one who rides an elephant"], ["కాకి పిల్ల కాకికి ముద్దు", "A crow's chick is dear to the crow — every child is dear to its mother"], ["కాలం కలిసి వస్తే కర్రే పామవుతుంది", "When time favours you, even a stick becomes a snake (works in your favour)"], ["కుండ పగిలితే కుండే, మనసు పగిలితే మనసే", "A broken pot is just a pot; a broken heart is still a heart"], ["కొండను తవ్వి ఎలుకను పట్టినట్టు", "Digging a mountain to catch a mouse — huge effort, tiny result"], ["గోడ మీద పిల్లి వాటం", "Like a cat on a wall — sitting on the fence"], ["చేతిలో వెన్న ఉండగా నేతికోసం వెదకడం", "Searching for ghee while holding butter in hand"], ["జరిగినదానికి చింతించకు, జరగబోయేదానికి భయపడకు", "Don't grieve the past, don't fear the future"], ["తల్లి దీవెన తలదాచుకొనును", "A mother's blessing protects you"], ["దూరపు కొండలు నునుపు", "Distant hills look smooth — things look better from afar"], ["నిదానమే ప్రధానం", "Patience and steadiness are paramount"], ["పనిలో పని, పాటలో పాట", "Work while working, sing while singing — blend duty with joy"], ["పెద్దల మాట చద్దిమూట", "Elders' words are like packed food for the journey"], ["బుద్ధి గడ్డి తినడానికి పోతే, అదృష్టం అడ్డుపడుతుంది", "When wisdom goes grazing, luck blocks the way"], ["మనసుంటే మార్గముంటుంది", "Where there's a will, there's a way"], ["ముందు నుయ్యి, వెనుక గొయ్యి", "Well in front, pit behind — between a rock and a hard place"], ["రామాయణం విని రాముడికి సీత ఏమవుతుందని అడిగినట్టు", "Asking who Sita is to Rama after hearing the Ramayana"], ["వినదగునెవ్వరు చెప్పిన, వినినంతనె వేగపడక", "Listen to whoever speaks, but don't rush to act on hearing"], ["శ్రమే జయం", "Hard work is victory"], ["సమయానికి లేని సాయం, ఎందుకూ పనికిరాదు", "Help that doesn't come in time is useless"]];
    var pvIdx = Math.floor(Date.now() / 86400000) % MV_PROVERBS.length;
    var pvTe = $("#proverb-te"), pvEn = $("#proverb-en"), pvC = $("#proverb-count");
    if (pvTe) {
      var showProverb = function () {
        pvTe.textContent = MV_PROVERBS[pvIdx][0];
        pvEn.textContent = MV_PROVERBS[pvIdx][1];
        if (pvC) pvC.textContent = "Proverb " + (pvIdx + 1) + " of " + MV_PROVERBS.length + " · new one daily";
      };
      showProverb();
      $("#proverb-next").addEventListener("click", function () {
        pvIdx = (pvIdx + 1) % MV_PROVERBS.length; showProverb();
      });
      $("#proverb-hear").addEventListener("click", function () {
        var play = function () {
          var src = window.MV_PROVERB_AUDIO && window.MV_PROVERB_AUDIO[pvIdx];
          if (!src) return false;
          if (window.__pvAudio) window.__pvAudio.pause();
          window.__pvAudio = new Audio(src);
          window.__pvAudio.play().catch(function () {});
          return true;
        };
        if (play()) return;
        var sc = document.createElement("script");
        sc.src = "proverb-audio.js?v=20261221zo";
        sc.onload = play;
        document.body.appendChild(sc);
      });
    }

    /* ---- riddles ---- */
    var MV_RIDDLES = [["కాళ్లు లేవు, నడక ఉంది; నోరు లేదు, మాట ఉంది. ఏమిటి?", "గడియారం (Clock)"], ["పగలు నిద్ర, రాత్రి మేల్కొను. ఏమిటి?", "గబ్బిలం (Bat)"], ["ఇంట్లో ఉంటుంది, ఇల్లు కాదు; నీళ్లలో ఉంటుంది, చేప కాదు. ఏమిటి?", "అద్దం (Mirror)"], ["తల ఉంది, మెదడు లేదు; కాళ్లు ఉన్నాయి, నడవదు. ఏమిటి?", "కుర్చీ (Chair)"], ["ఎంత తీసినా తరగదు, ఎంత వేసినా నిండదు. ఏమిటి?", "గొయ్యి / నుయ్యి (Pit/Well)"], ["ఆకుపచ్చ చొక్కా, ఎర్రని గుండె, నల్లని గింజలు. ఏమిటి?", "పుచ్చకాయ (Watermelon)"], ["చిన్నది కానీ ఇల్లంతా వెలుగు. ఏమిటి?", "దీపం (Lamp)"], ["నోరు తెరిస్తే నీళ్లు, మూస్తే మౌనం. ఏమిటి?", "కుళాయి (Tap)"], ["ఎగరదు కానీ రెక్కలు ఉన్నాయి; మాట్లాడదు కానీ కథలు చెబుతుంది. ఏమిటి?", "పుస్తకం (Book)"], ["పుట్టినప్పుడు నలుపు, పెరిగినప్పుడు తెలుపు. ఏమిటి?", "వెంట్రుకలు (Hair)"], ["రోజూ వస్తుంది, ఎప్పుడూ ఆలస్యం కాదు. ఏమిటి?", "సూర్యోదయం (Sunrise)"], ["చేతిలో పడితే బరువు, నీటిలో పడితే తేలుతుంది. ఏమిటి?", "పడవ (Boat)"]];
    var rdIdx = Math.floor(Math.random() * MV_RIDDLES.length), rdSeen = 1;
    var rdQ = $("#riddle-q"), rdA = $("#riddle-a"), rdC = $("#riddle-count");
    if (rdQ) {
      var showRiddle = function () {
        rdQ.textContent = MV_RIDDLES[rdIdx][0];
        rdA.textContent = "";
        if (rdC) rdC.textContent = "Riddle " + rdSeen + " of " + MV_RIDDLES.length;
      };
      showRiddle();
      $("#riddle-reveal").addEventListener("click", function () {
        rdA.textContent = "జవాబు: " + MV_RIDDLES[rdIdx][1];
      });
      $("#riddle-next").addEventListener("click", function () {
        rdIdx = (rdIdx + 1) % MV_RIDDLES.length;
        rdSeen = rdSeen % MV_RIDDLES.length + 1;
        showRiddle();
      });
    }

    /* ---- tongue twisters ---- */
    var MV_TWISTERS = [["కాకి కాకి కాకి, కాకి కాకి కాకి", "Kaaki kaaki kaaki — crow, crow, crow"], ["పచ్చి పచ్చి మిర్చి, పచ్చి మిర్చి పచ్చి", "Pachchi pachchi mirchi — raw green chilli"], ["తాత తాటి చెట్టు, తాటి చెట్టు తాత", "Taata taati chettu — grandfather's palm tree"], ["అక్క అక్క అక్క, అక్కకు అక్క", "Akka akka akka — elder sister"], ["బొమ్మ బొమ్మ బొమ్మ, బొమ్మకు బొమ్మ", "Bomma bomma bomma — doll"], ["చిన్న చిన్న చీమ, చీమ చిన్న చీమ", "Chinna chinna cheema — tiny ant"], ["పెద్ద పెద్ద పేరు, పేరు పెద్ద పేరు", "Pedda pedda peru — big name"], ["వంకాయ వంకాయ, వంకాయకు వంకాయ", "Vankaaya vankaaya — brinjal"], ["గోదావరి గోదావరి, గోదావరి నది", "Godavari Godavari — the river"], ["సంక్రాంతి సంక్రాంతి, సంక్రాంతి పండుగ", "Sankranti Sankranti — the festival"]];
    var twIdx = Math.floor(Math.random() * MV_TWISTERS.length), twStart = null;
    var twTe = $("#twister-te"), twEn = $("#twister-en"), twRes = $("#twister-result");
    if (twTe) {
      var showTwister = function () {
        twTe.textContent = MV_TWISTERS[twIdx][0];
        twEn.textContent = MV_TWISTERS[twIdx][1];
      };
      showTwister();
      $("#twister-next").addEventListener("click", function () {
        twIdx = (twIdx + 1) % MV_TWISTERS.length; showTwister();
        if (twRes) twRes.textContent = "";
      });
      $("#twister-hear").addEventListener("click", function () {
        var src = window.MV_TWISTER_AUDIO && window.MV_TWISTER_AUDIO[twIdx];
        if (src) {
          if (window.__twAudio) window.__twAudio.pause();
          window.__twAudio = new Audio(src);
          window.__twAudio.play().catch(function () {});
          return;
        }
        if (!("speechSynthesis" in window)) return;
        speechSynthesis.cancel();
        var u = new SpeechSynthesisUtterance(MV_TWISTERS[twIdx][0]);
        u.lang = "te-IN"; u.rate = 0.85;
        speechSynthesis.speak(u);
      });
      $("#twister-timer").addEventListener("click", function () {
        var btn = $("#twister-timer");
        if (!twStart) {
          twStart = Date.now(); btn.textContent = "Done! Stop timer";
          if (twRes) twRes.textContent = "Go! Say it 5 times…";
        } else {
          var secs = ((Date.now() - twStart) / 1000).toFixed(1);
          twStart = null; btn.textContent = "Start 5× timer";
          if (twRes) twRes.textContent = "⏱ " + secs + " seconds for 5 times" +
            (secs < 8 ? " — super fast! 🏆" : secs < 14 ? " — great! 🎉" : " — keep practicing! 💪");
        }
      });
    }

    /* ---- name meaning finder ---- */
    var MV_NAMES = [["Aadhya", "ఆధ్య", "First power; Goddess Durga"], ["Aarav", "ఆరవ్", "Peaceful sound; wisdom"], ["Abhinav", "అభినవ్", "Brand new, innovative"], ["Aditya", "ఆదిత్య", "Sun; son of Aditi"], ["Advait", "అద్వైత్", "Non-duality; one without a second"], ["Aishwarya", "ఐశ్వర్య", "Prosperity, wealth"], ["Akash", "ఆకాష్", "Sky"], ["Akhil", "అఖిల్", "Entire, complete"], ["Amara", "అమర", "Immortal"], ["Amrutha", "అమృత", "Nectar of immortality"], ["Anand", "ఆనంద్", "Bliss, happiness"], ["Ananya", "అనన్య", "Unique, without equal"], ["Anirudh", "అనిరుధ్", "Unstoppable; boundless"], ["Anitha", "అనిత", "Graceful; Goddess Durga"], ["Anjali", "అంజలి", "Offering with folded hands"], ["Ankitha", "అంకిత", "Dedicated, devoted"], ["Anusha", "అనుష", "Beautiful morning; star"], ["Aparna", "అపర్ణ", "Goddess Parvati"], ["Archana", "అర్చన", "Worship, offering"], ["Arjun", "అర్జున్", "Bright, shining; the Mahabharata hero"], ["Aruna", "అరుణ", "Reddish dawn; Sun's charioteer"], ["Ashok", "అశోక్", "Without sorrow"], ["Ashwin", "అశ్విన్", "Light; Ashwini star"], ["Avani", "అవని", "Earth"], ["Bhanu", "భాను", "Sun, ray of light"], ["Bharath", "భరత్", "India; universal monarch"], ["Bhargav", "భార్గవ్", "Lord Shiva; descendant of Bhrigu"], ["Bhavani", "భవాని", "Goddess Parvati"], ["Bhavya", "భవ్య", "Grand, splendid"], ["Bindu", "బిందు", "Drop; point"], ["Chaitanya", "చైతన్య", "Consciousness, awareness"], ["Chandana", "చందన", "Sandalwood"], ["Chandra", "చంద్ర", "Moon"], ["Chandu", "చందు", "Moon"], ["Charan", "చరణ్", "Feet of the Lord; humble"], ["Charitha", "చరిత", "Good character; history"], ["Darshini", "దర్శిని", "One who gives darshan"], ["Deepak", "దీపక్", "Lamp, light"], ["Deepika", "దీపిక", "Little lamp; light"], ["Deepthi", "దీప్తి", "Brightness, glow"], ["Devi", "దేవి", "Goddess"], ["Devika", "దేవిక", "Little goddess"], ["Dhanush", "ధనుష్", "Bow"], ["Dhruv", "ధ్రువ్", "Pole star; firm"], ["Dinesh", "దినేష్", "Lord of the day; Sun"], ["Divya", "దివ్య", "Divine, heavenly"], ["Durga", "దుర్గ", "Goddess Durga, the invincible"], ["Eswar", "ఈశ్వర్", "Lord Shiva; God"], ["Ganesh", "గణేష్", "Lord Ganesha, remover of obstacles"], ["Gayatri", "గాయత్రి", "Mother of the Vedas; sacred hymn"], ["Geetha", "గీత", "Song; Bhagavad Gita"], ["Gopi", "గోపి", "Cowherd; Lord Krishna"], ["Goutham", "గౌతమ్", "Lord Buddha; sage Gautama"], ["Hari", "హరి", "Lord Vishnu"], ["Harika", "హారిక", "Wondrous; Goddess Lakshmi"], ["Harini", "హారిణి", "Deer; Goddess Lakshmi"], ["Harish", "హరీష్", "Lord Shiva"], ["Harsha", "హర్ష", "Joy, happiness"], ["Hemalatha", "హేమలత", "Golden creeper"], ["Hyma", "హైమ", "Golden; Goddess Parvati"], ["Indira", "ఇందిర", "Goddess Lakshmi"], ["Indu", "ఇందు", "Moon"], ["Ishaan", "ఈశాన్", "Lord Shiva; the sun"], ["Jagan", "జగన్", "World, universe"], ["Janaki", "జానకి", "Goddess Sita"], ["Jaya", "జయ", "Victory"], ["Jayashree", "జయశ్రీ", "Goddess of victory"], ["Jhansi", "ఝాన్సీ", "Queen Lakshmibai's kingdom"], ["Jyothsna", "జ్యోత్స్న", "Moonlight"], ["Kalyani", "కళ్యాణి", "Auspicious; Goddess Parvati"], ["Kamal", "కమల్", "Lotus"], ["Kamala", "కమల", "Lotus; Goddess Lakshmi"], ["Karthik", "కార్తీక్", "Lord Murugan/Subramanya"], ["Kavitha", "కవిత", "Poem, poetry"], ["Kavya", "కావ్య", "Poetry"], ["Keerthi", "కీర్తి", "Fame, glory"], ["Kiran", "కిరణ్", "Ray of light"], ["Kishore", "కిశోర్", "Young, youthful"], ["Koushik", "కౌశిక్", "Sage Vishwamitra"], ["Krishna", "కృష్ణ", "Dark, all-attractive; Lord Krishna"], ["Krishnaveni", "కృష్ణవేణి", "River Krishna"], ["Kumari", "కుమారి", "Young girl; Goddess Durga"], ["Lakshman", "లక్ష్మణ్", "Brother of Lord Rama"], ["Lakshmi", "లక్ష్మి", "Goddess of wealth and fortune"], ["Lalithya", "లాలిత్య", "Grace, elegance"], ["Lavanya", "లావణ్య", "Grace, beauty"], ["Leela", "లీల", "Divine play"], ["Lokesh", "లోకేష్", "Lord of the world"], ["Madhav", "మాధవ్", "Lord Krishna"], ["Madhuri", "మాధురి", "Sweetness"], ["Mahesh", "మహేష్", "Lord Shiva, the great lord"], ["Mamatha", "మమత", "Motherly love, affection"], ["Manasa", "మానస", "Mind, intellect; Goddess Manasa"], ["Manikanta", "మణికంఠ", "Lord Ayyappa"], ["Manish", "మనీష్", "God of mind; intelligence"], ["Manju", "మంజు", "Pleasant, sweet"], ["Manoj", "మనోజ్", "Born of mind; Kamadeva"], ["Meena", "మీన", "Fish; precious stone"], ["Meghana", "మేఘన", "Cloud; rain"], ["Mohan", "మోహన్", "Charming; Lord Krishna"], ["Mounika", "మౌనిక", "Silence; sage-like"], ["Murali", "మురళి", "Flute; Lord Krishna"], ["Murthy", "మూర్తి", "Idol, embodiment"], ["Nagaraju", "నాగరాజు", "King of serpents"], ["Nagesh", "నాగేష్", "Lord Shiva; king of snakes"], ["Nandini", "నందిని", "Delightful; Goddess Durga"], ["Narayan", "నారాయణ్", "Lord Vishnu"], ["Naresh", "నరేష్", "King of men"], ["Naveen", "నవీన్", "New, fresh"], ["Navya", "నవ్య", "New, praiseworthy"], ["Neeraja", "నీరజ", "Lotus"], ["Niharika", "నిహారిక", "Nebula; dew drops"], ["Nikhil", "నిఖిల్", "Complete, whole"], ["Niranjan", "నిరంజన్", "Pure, without blemish"], ["Nishanth", "నిశాంత్", "Dawn; end of night"], ["Nithin", "నితిన్", "Master of law; righteous"], ["Padma", "పద్మ", "Lotus"], ["Padmaja", "పద్మజ", "Born of lotus; Goddess Lakshmi"], ["Pallavi", "పల్లవి", "Young leaf; melody"], ["Pavan", "పవన్", "Wind, breeze; Hanuman"], ["Pavani", "పావని", "Sacred; River Ganga"], ["Poojitha", "పూజిత", "Worshipped"], ["Prabhakar", "ప్రభాకర్", "Sun, light maker"], ["Pradeep", "ప్రదీప్", "Light, lamp"], ["Pragathi", "ప్రగతి", "Progress"], ["Prakash", "ప్రకాష్", "Light, brightness"], ["Pranav", "ప్రణవ్", "The sacred Om sound"], ["Pranitha", "ప్రణిత", "Led forward; sacred"], ["Prasad", "ప్రసాద్", "Divine offering, blessing"], ["Prasanna", "ప్రసన్న", "Pleased, cheerful"], ["Prashanth", "ప్రశాంత్", "Calm, peaceful"], ["Prathibha", "ప్రతిభ", "Talent, genius"], ["Praveen", "ప్రవీణ్", "Skilled, expert"], ["Preethi", "ప్రీతి", "Love, affection"], ["Priya", "ప్రియ", "Beloved, dear"], ["Priyanka", "ప్రియాంక", "Beloved, lovable"], ["Pushpa", "పుష్ప", "Flower"], ["Radha", "రాధ", "Goddess Radha, Krishna's beloved"], ["Radhika", "రాధిక", "Goddess Radha"], ["Raghav", "రాఘవ్", "Lord Rama"], ["Rahul", "రాహుల్", "Efficient, conqueror of misery"], ["Rajani", "రజని", "Night"], ["Rajesh", "రాజేష్", "King of kings"], ["Rajeshwari", "రాజేశ్వరి", "Goddess Parvati, queen"], ["Rajini", "రజిని", "Night"], ["Raju", "రాజు", "King"], ["Rakesh", "రాకేష్", "Lord of full moon"], ["Ram", "రామ్", "Lord Rama"], ["Rama", "రామ", "Lord Rama"], ["Ramesh", "రమేష్", "Lord Vishnu"], ["Ramya", "రమ్య", "Beautiful, delightful"], ["Rani", "రాణి", "Queen"], ["Ranjith", "రంజిత్", "Delighted, pleased"], ["Rashmi", "రష్మి", "Ray of light"], ["Rathna", "రత్న", "Gem, jewel"], ["Ravi", "రవి", "Sun"], ["Ravi Teja", "రవి తేజ", "Sun's radiance"], ["Rekha", "రేఖ", "Line, streak"], ["Renuka", "రేణుక", "Mother of Parashurama"], ["Revathi", "రేవతి", "Star; Balarama's wife"], ["Rithika", "రితిక", "Stream; brass"], ["Rohan", "రోహన్", "Ascending; sandalwood"], ["Roopa", "రూప", "Beauty, form"], ["Rupesh", "రూపేష్", "Lord of beauty"], ["Sahana", "సహన", "Patience, tolerance"], ["Sahithi", "సాహితి", "Literature"], ["Sai", "సాయి", "Divine; saintly"], ["Sai Krishna", "సాయి కృష్ణ", "Divine Krishna"], ["Sai Ram", "సాయి రామ్", "Divine Rama"], ["Saketh", "సాకేత్", "Ayodhya, Rama's city"], ["Samhitha", "సంహిత", "Vedic hymns collection"], ["Sandeep", "సందీప్", "Lighted lamp"], ["Sandhya", "సంధ్య", "Twilight, evening"], ["Sangeetha", "సంగీత", "Music"], ["Sanjana", "సంజన", "Gentle, soft"], ["Sanjay", "సంజయ్", "Victorious"], ["Sankar", "శంకర్", "Lord Shiva, giver of bliss"], ["Santhosh", "సంతోష్", "Happiness, contentment"], ["Saranya", "శరణ్య", "Refuge; Goddess Durga"], ["Saraswathi", "సరస్వతి", "Goddess of learning"], ["Saritha", "సరిత", "River"], ["Sathish", "సతీష్", "Lord of truth; Shiva"], ["Sathya", "సత్య", "Truth"], ["Satya", "సత్య", "Truth"], ["Savitha", "సవిత", "Sun; Goddess Gayatri"], ["Seetha", "సీత", "Goddess Sita"], ["Shailaja", "శైలజ", "Daughter of mountain; Parvati"], ["Shankar", "శంకర్", "Lord Shiva"], ["Shanthi", "శాంతి", "Peace"], ["Sharanya", "శరణ్య", "Refuge, protector"], ["Sharmila", "శర్మిల", "Shy, modest"], ["Shashank", "శశాంక్", "Moon"], ["Shilpa", "శిల్ప", "Sculpture, art"], ["Shirisha", "శిరీష", "Flower; rain tree"], ["Shiva", "శివ", "Auspicious; Lord Shiva"], ["Shobha", "శోభ", "Beauty, splendour"], ["Shravan", "శ్రవణ్", "Hearing; month of Sravana"], ["Shreya", "శ్రేయ", "Auspicious, best"], ["Shyam", "శ్యామ్", "Dark; Lord Krishna"], ["Siddharth", "సిద్ధార్థ్", "One who achieved goal; Buddha"], ["Sindhu", "సింధు", "River, ocean"], ["Siri", "సిరి", "Wealth, prosperity; Goddess Lakshmi"], ["Sirisha", "సిరీష", "Flower"], ["Sita", "సీత", "Goddess Sita"], ["Siva", "శివ", "Auspicious; Lord Shiva"], ["Sneha", "స్నేహ", "Friendship, affection"], ["Snehalatha", "స్నేహలత", "Creeper of friendship"], ["Sohan", "సోహన్", "Charming"], ["Soma", "సోమ", "Moon; divine nectar"], ["Somesh", "సోమేష్", "Lord Shiva, lord of the moon"], ["Sounith", "సౌనిత్", "Well-guided"], ["Sowjanya", "సౌజన్య", "Kindness, gentleness"], ["Sowmya", "సౌమ్య", "Gentle, calm"], ["Sravani", "శ్రావణి", "Born in Sravana month; Goddess Lakshmi"], ["Sravanthi", "శ్రావంతి", "Flowing stream"], ["Sreeja", "శ్రీజ", "Born of wealth; Lakshmi"], ["Sreelekha", "శ్రీలేఖ", "Auspicious writing"], ["Sreenivas", "శ్రీనివాస్", "Lord Venkateswara"], ["Sridhar", "శ్రీధర్", "Lord Vishnu, bearer of Lakshmi"], ["Srikanth", "శ్రీకాంత్", "Lord Vishnu"], ["Srilaxmi", "శ్రీలక్ష్మి", "Goddess Lakshmi"], ["Srinidhi", "శ్రీనిధి", "Treasure of wealth"], ["Srinivas", "శ్రీనివాస్", "Abode of Goddess Lakshmi; Lord Venkateswara"], ["Srinivasulu", "శ్రీనివాసులు", "Lord Venkateswara"], ["Srivani", "శ్రీవాణి", "Goddess Saraswathi"], ["Srividya", "శ్రీవిద్య", "Sacred knowledge; Goddess Lalitha"], ["Sruthi", "శ్రుతి", "Melody; the Vedas heard"], ["Subba Rao", "సుబ్బారావు", "Auspicious lord"], ["Subhash", "సుభాష్", "Well-spoken"], ["Sudha", "సుధ", "Nectar"], ["Sudhakar", "సుధాకర్", "Moon, nectar maker"], ["Sudheer", "సుధీర్", "Wise, brave"], ["Suguna", "సుగుణ", "Virtuous"], ["Sujatha", "సుజాత", "Well-born"], ["Sujith", "సుజిత్", "Victorious"], ["Sukanya", "సుకన్య", "Beautiful daughter"], ["Suman", "సుమన్", "Flower; good mind"], ["Sumathi", "సుమతి", "Wise, good-minded"], ["Sunil", "సునీల్", "Dark blue; sapphire"], ["Sunitha", "సునీత", "Well-behaved; good guidance"], ["Supriya", "సుప్రియ", "Very beloved"], ["Surekha", "సురేఖ", "Beautiful line"], ["Surendra", "సురేంద్ర", "Lord of the gods; Indra"], ["Suresh", "సురేష్", "Lord of the gods"], ["Suresh Kumar", "సురేష్ కుమార్", "Lord of gods"], ["Surya", "సూర్య", "Sun"], ["Sushma", "సుష్మ", "Beautiful smile"], ["Susmitha", "సుస్మిత", "Beautiful smile"], ["Suvarna", "సువర్ణ", "Golden"], ["Swapna", "స్వప్న", "Dream"], ["Swathi", "స్వాతి", "Star Swati; pure drop"], ["Swetha", "శ్వేత", "White, pure"], ["Syamala", "శ్యామల", "Goddess Parvati"], ["Tarun", "తరుణ్", "Young"], ["Teja", "తేజ", "Radiance, brilliance"], ["Tejaswi", "తేజస్వి", "Radiant, brilliant"], ["Tejaswini", "తేజస్విని", "Radiant woman"], ["Tharun", "తరుణ్", "Young"], ["Triveni", "త్రివేణి", "Confluence of three rivers"], ["Tulasi", "తులసి", "Holy basil"], ["Uday", "ఉదయ్", "Sunrise, rising"], ["Uma", "ఉమ", "Goddess Parvati"], ["Usha", "ఉష", "Dawn"], ["Vaishnavi", "వైష్ణవి", "Goddess Durga; devotee of Vishnu"], ["Vamshi", "వంశీ", "Flute; Krishna"], ["Vamsi", "వంశీ", "Flute; Lord Krishna"], ["Vani", "వాణి", "Speech; Goddess Saraswathi"], ["Varalakshmi", "వరలక్ష్మి", "Goddess Lakshmi, giver of boons"], ["Varsha", "వర్ష", "Rain"], ["Varun", "వరుణ్", "God of water and rain"], ["Vasantha", "వసంత", "Spring season"], ["Vasavi", "వాసవి", "Goddess; wife of Indra"], ["Vasudha", "వసుధ", "Earth"], ["Veena", "వీణ", "Musical instrument"], ["Veeresh", "వీరేష్", "Lord of heroes"], ["Venkata", "వెంకట", "Lord Venkateswara"], ["Venkatesh", "వెంకటేష్", "Lord Venkateswara of Tirupati"], ["Venkateswarlu", "వెంకటేశ్వర్లు", "Lord Venkateswara"], ["Venu", "వేణు", "Flute"], ["Vidya", "విద్య", "Knowledge, learning"], ["Vidya Sagar", "విద్యాసాగర్", "Ocean of knowledge"], ["Vignesh", "విఘ్నేష్", "Lord Ganesha"], ["Vijay", "విజయ్", "Victory"], ["Vijay Kumar", "విజయ్ కుమార్", "Victorious prince"], ["Vijaya", "విజయ", "Victory; Goddess Durga"], ["Vijayalakshmi", "విజయలక్ష్మి", "Goddess of victory"], ["Vikas", "వికాస్", "Growth, development"], ["Vikram", "విక్రమ్", "Valour, courage"], ["Vikranth", "విక్రాంత్", "Powerful, victorious"], ["Vinay", "వినయ్", "Humility, modesty"], ["Vinay Kumar", "వినయ్ కుమార్", "Humble prince"], ["Vinod", "వినోద్", "Joy, delight"], ["Vinutha", "వినుత", "Praised, new"], ["Virat", "విరాట్", "Vast, gigantic"], ["Vishal", "విశాల్", "Vast, grand"], ["Vishnu", "విష్ణు", "The all-pervading Lord Vishnu"], ["Vishnu Priya", "విష్ణుప్రియ", "Beloved of Vishnu; Lakshmi"], ["Vivek", "వివేక్", "Wisdom, discernment"], ["Yamini", "యామిని", "Night"], ["Yashoda", "యశోద", "Krishna's foster mother"], ["Yashwanth", "యశ్వంత్", "Glorious, famous"], ["Yogesh", "యోగేష్", "Lord of yoga; Shiva"], ["Yuva", "యువ", "Youthful"], ["Aaradhya", "ఆరాధ్య", "Worshipped, adorable"], ["Aarohi", "ఆరోహి", "Ascending musical note"], ["Aarush", "ఆరుష్", "First ray of sun"], ["Aashritha", "ఆశ్రిత", "Dependent, sheltered"], ["Aayansh", "అయాన్ష్", "First ray of light"], ["Abhay", "అభయ్", "Fearless"], ["Abhiram", "అభిరామ్", "Pleasing, Lord Rama"], ["Abhishek", "అభిషేక్", "Sacred anointing"], ["Aditi", "అదితి", "Mother of gods, boundless"], ["Advaith", "అద్వైత్", "Non-duality"], ["Advik", "అద్విక్", "Unique"], ["Agastya", "అగస్త్య", "Sage Agastya"], ["Ahaana", "అహాన", "First rays of sun"], ["Ahaan", "అహాన్", "Dawn, sunrise"], ["Aishani", "ఐశాని", "Goddess Durga"], ["Akhila", "అఖిల", "Complete, whole"], ["Akira", "అకిర", "Graceful strength"], ["Akshara", "అక్షర", "Letter, imperishable"], ["Akshay", "అక్షయ్", "Indestructible"], ["Alankritha", "అలంకృత", "Decorated"], ["Alekhya", "ఆలేఖ్య", "Painting, picture"], ["Amaira", "అమైర", "Princess, immortal"], ["Amal", "అమల్", "Pure, bright"], ["Aman", "అమన్", "Peace"], ["Ameya", "అమేయ", "Boundless"], ["Amit", "అమిత్", "Boundless, infinite"], ["Amogh", "అమోఘ్", "Unfailing, Lord Ganesha"], ["Amulya", "అమూల్య", "Priceless"], ["Anagha", "అనఘ", "Sinless, pure"], ["Anandhi", "ఆనంది", "Joyful"], ["Anay", "అనయ్", "Lord Vishnu"], ["Anika", "అనిక", "Grace, Goddess Durga"], ["Aniket", "అనికేత్", "Lord Shiva"], ["Anil", "అనిల్", "Wind, air"], ["Anirban", "అనిర్బాన్", "Indescribable light"], ["Anisha", "అనీషా", "Pure, Goddess Lakshmi"], ["Anita", "అనిత", "Graceful"], ["Anjana", "అంజన", "Mother of Hanuman"], ["Ankit", "అంకిత్", "Marked, dedicated"], ["Ankush", "అంకుశ్", "Control, goad"], ["Anmol", "అన్మోల్", "Priceless"], ["Ansh", "అంశ్", "Portion, part"], ["Anshul", "అంశుల్", "Radiant, sunny"], ["Anshuman", "అంశుమాన్", "Sun"], ["Anubhav", "అనుభవ్", "Experience"], ["Anudeep", "అనుదీప్", "Light"], ["Anugna", "అనుజ్ఞ", "Permission, blessing"], ["Anuhya", "అనుహ్య", "Unexpected gift"], ["Anupama", "అనుపమ", "Incomparable"], ["Anurag", "అనురాగ్", "Love, affection"], ["Anuradha", "అనురాధ", "Star, Goddess Lakshmi"], ["Anvesh", "అన్వేష్", "Seeker, explorer"], ["Anvi", "అన్వి", "Goddess Lakshmi"], ["Apoorva", "అపూర్వ", "Rare, unique"], ["Aradhana", "ఆరాధన", "Worship"], ["Aravind", "అరవింద్", "Lotus"], ["Archit", "అర్చిత్", "Worshipped"], ["Arham", "అర్హమ్", "Merciful"], ["Aria", "ఆరియా", "Melody, air"], ["Arika", "అరిక", "Goddess of wealth"], ["Arin", "అరిన్", "Mountain of strength"], ["Arisha", "అరిషా", "First ray of sun"], ["Arnav", "అర్నవ్", "Ocean"], ["Arpit", "అర్పిత్", "Dedicated, offered"], ["Arth", "అర్థ్", "Meaning, wealth"], ["Arundhati", "అరుంధతి", "Star, sage's wife"], ["Arushi", "అరుషి", "First ray of sun"], ["Arya", "ఆర్య", "Noble"], ["Aryan", "ఆర్యన్", "Noble, honourable"], ["Aseem", "అసీమ్", "Limitless"], ["Asha", "ఆశ", "Hope"], ["Ashika", "ఆశిక", "Beloved"], ["Ashish", "ఆశిష్", "Blessing"], ["Ashlesha", "ఆశ్లేష", "Star, embrace"], ["Ashrith", "ఆశ్రిత్", "Sheltered"], ["Ashutosh", "ఆశుతోష్", "Lord Shiva, easily pleased"], ["Asmi", "అస్మి", "I am, pride"], ["Atharva", "అథర్వ", "Veda, Lord Ganesha"], ["Atharv", "అథర్వ్", "Lord Ganesha"], ["Atul", "అతుల్", "Incomparable"], ["Avanthika", "అవంతిక", "Ancient city, Goddess Lakshmi"], ["Avinash", "అవినాష్", "Indestructible"], ["Avyan", "అవ్యాన్", "Perfect, no imperfections"], ["Ayaan", "అయాన్", "Gift of God"], ["Ayana", "అయన", "Innocent"], ["Ayush", "ఆయుష్", "Long life"], ["Ayushman", "ఆయుష్మాన్", "Long-lived"], ["Bala", "బాల", "Young, child"], ["Balaji", "బాలాజీ", "Lord Venkateswara"], ["Balakrishna", "బాలకృష్ణ", "Young Krishna"], ["Bandhavi", "బాంధవి", "Relative, kin"], ["Bhanuprakash", "భానుప్రకాష్", "Sunlight"], ["Bhanusri", "భానుశ్రీ", "Sun's glory"], ["Bharathi", "భారతి", "Goddess Saraswathi"], ["Bhargavi", "భార్గవి", "Goddess Lakshmi"], ["Bhaswathi", "భాస్వతి", "Radiant"], ["Bhavitha", "భావిత", "Imaginative"], ["Bhavna", "భావన", "Feeling, emotion"], ["Bhavesh", "భావేష్", "Lord Shiva"], ["Bhuvan", "భువన్", "World"], ["Bhuvana", "భువన", "World, earth"], ["Bindhu", "బింధు", "Drop"], ["Brahma", "బ్రహ్మ", "Creator god"], ["Brahmani", "బ్రాహ్మణి", "Goddess Saraswathi"], ["Chaitra", "చైత్ర", "Spring month"], ["Chakradhar", "చక్రధర్", "Lord Vishnu"], ["Chakri", "చక్రి", "Lord Vishnu"], ["Chandini", "చాందిని", "Moonlight"], ["Chandrakanth", "చంద్రకాంత్", "Moonstone"], ["Chandrika", "చంద్రిక", "Moonlight"], ["Charan Teja", "చరణ్ తేజ", "Radiant feet of Lord"], ["Charishma", "చరిష్మ", "Gift, grace"], ["Charvi", "చార్వి", "Beautiful woman"], ["Chaturya", "చాతుర్య", "Cleverness"], ["Chaya", "ఛాయ", "Shadow, shade"], ["Chetan", "చేతన్", "Consciousness, life"], ["Chinmay", "చిన్మయ్", "Full of knowledge"], ["Chinmayi", "చిన్మయి", "Blissful knowledge"], ["Chirag", "చిరాగ్", "Lamp"], ["Chiranjeevi", "చిరంజీవి", "Immortal"], ["Chithra", "చిత్ర", "Picture, star"], ["Chitti", "చిట్టి", "Little one"], ["Daksha", "దక్ష", "Skilled, Goddess Durga"], ["Daksh", "దక్ష్", "Skilled, competent"], ["Dakshayani", "దాక్షాయణి", "Goddess Parvati"], ["Damini", "దామిని", "Lightning"], ["Damodar", "దామోదర్", "Lord Krishna"], ["Darsh", "దర్శ్", "Sight, vision"], ["Darshan", "దర్శన్", "Vision of deity"], ["Dattatreya", "దత్తాత్రేయ", "Lord Dattatreya"], ["Dayanand", "దయానంద్", "Joy of compassion"], ["Deeksha", "దీక్ష", "Initiation"], ["Deekshith", "దీక్షిత్", "Initiated"], ["Deepa", "దీప", "Lamp"], ["Dev", "దేవ్", "God"], ["Devaki", "దేవకి", "Krishna's mother"], ["Devansh", "దేవాంశ్", "Part of God"], ["Devaraj", "దేవరాజ్", "King of gods"], ["Devendra", "దేవేంద్ర", "Lord Indra"], ["Dhanalakshmi", "ధనలక్ష్మి", "Goddess of wealth"], ["Dhananjay", "ధనంజయ్", "Arjun, winner of wealth"], ["Dhanvi", "ధన్వి", "Wealthy"], ["Dhanvika", "ధన్విక", "Wealthy, bow"], ["Dharani", "ధరణి", "Earth"], ["Dharma", "ధర్మ", "Righteousness"], ["Dharmendra", "ధర్మేంద్ర", "Lord of dharma"], ["Dharshini", "దర్శిని", "One who gives darshan"], ["Dhatri", "ధాత్రి", "Earth, mother"], ["Dheeraj", "ధీరజ్", "Patience, courage"], ["Dheera", "ధీర", "Brave, wise"], ["Dhrithi", "ధృతి", "Courage, patience"], ["Dhruva", "ధ్రువ", "Pole star"], ["Dhruthi", "ధృతి", "Courage"], ["Dhyan", "ధ్యాన్", "Meditation"], ["Diksha", "దీక్ష", "Initiation"], ["Dilip", "దిలీప్", "King, protector"], ["Dimple", "డింపుల్", "Dimple"], ["Disha", "దిశ", "Direction"], ["Dishita", "దిశిత", "Focused"], ["Divakar", "దివాకర్", "Sun"], ["Divisha", "దివిష", "Goddess Durga"], ["Divit", "దివిత్", "Immortal"], ["Divyansh", "దివ్యాంశ్", "Divine part"], ["Divyanshi", "దివ్యాంశి", "Divine part"], ["Dolly", "డాలీ", "Gift of God"], ["Durgesh", "దుర్గేష్", "Lord Shiva"], ["Eesha", "ఈషా", "Goddess Parvati"], ["Eeshan", "ఈశాన్", "Lord Shiva"], ["Ekansh", "ఏకాంశ్", "Whole, complete"], ["Ekta", "ఏక్తా", "Unity"], ["Elina", "ఎలినా", "Pure, intelligent"], ["Eshani", "ఈశాని", "Goddess Durga"], ["Eshita", "ఈషిత", "Desired"], ["Eshwar", "ఈశ్వర్", "Lord Shiva"], ["Eswari", "ఈశ్వరి", "Goddess"], ["Falguni", "ఫాల్గుని", "Spring month"], ["Gagan", "గగన్", "Sky"], ["Gajendra", "గజేంద్ర", "King of elephants"], ["Gamya", "గమ్య", "Destination"], ["Ganapathi", "గణపతి", "Lord Ganesha"], ["Gandharva", "గంధర్వ", "Celestial musician"], ["Ganga", "గంగ", "River Ganga"], ["Gangadhar", "గంగాధర్", "Lord Shiva"], ["Garima", "గరిమ", "Dignity, warmth"], ["Garvit", "గర్విత్", "Proud"], ["Gaurav", "గౌరవ్", "Honour, pride"], ["Gauri", "గౌరి", "Goddess Parvati"], ["Gautam", "గౌతమ్", "Lord Buddha"], ["Gayathri", "గాయత్రి", "Sacred hymn"], ["Geetanjali", "గీతాంజలి", "Offering of songs"], ["Geethika", "గీతిక", "Small song"], ["Giridhar", "గిరిధర్", "Lord Krishna"], ["Girija", "గిరిజ", "Goddess Parvati"], ["Girish", "గిరీష్", "Lord Shiva"], ["Githika", "గితిక", "Small song"], ["Gnanesh", "జ్ఞానేష్", "Lord of knowledge"], ["Gnaneshwar", "జ్ఞానేశ్వర్", "Lord of knowledge"], ["Gokul", "గోకుల్", "Krishna's village"], ["Gopal", "గోపాల్", "Lord Krishna"], ["Gopichand", "గోపీచంద్", "Moon of Gopis"], ["Gopika", "గోపిక", "Cowherd girl"], ["Gouthami", "గౌతమి", "River Godavari"], ["Govardhan", "గోవర్ధన్", "Krishna's hill"], ["Govind", "గోవింద్", "Lord Krishna"], ["Govinda", "గోవింద", "Lord Krishna"], ["Gowri", "గౌరి", "Goddess Parvati"], ["Gowtham", "గౌతమ్", "Lord Buddha"], ["Gowthami", "గౌతమి", "River Godavari"], ["Greeshma", "గ్రీష్మ", "Summer"], ["Grishma", "గ్రీష్మ", "Summer"], ["Guna", "గుణ", "Virtue, quality"], ["Gunasekhar", "గుణశేఖర్", "Virtuous"], ["Gurudev", "గురుదేవ్", "Divine teacher"], ["Guruprasad", "గురుప్రసాద్", "Teacher's blessing"], ["Hamsa", "హంస", "Swan"], ["Hamsika", "హంసిక", "Swan, Goddess Saraswathi"], ["Hamsini", "హంసిని", "Swan"], ["Hanish", "హనీష్", "Lord Shiva"], ["Hanishka", "హనీష్క", "Grace"], ["Hanmanth", "హనుమంత్", "Lord Hanuman"], ["Hanumayya", "హనుమయ్య", "Lord Hanuman"], ["Haranath", "హరనాథ్", "Lord Shiva"], ["Hareesh", "హరీష్", "Lord Shiva"], ["Haresh", "హరేష్", "Lord Shiva"], ["Hari Krishna", "హరి కృష్ణ", "Lord Krishna"], ["Hari Prasad", "హరి ప్రసాద్", "Vishnu's blessing"], ["Haricharan", "హరిచరణ్", "Feet of Vishnu"], ["Harikrishna", "హరికృష్ణ", "Lord Krishna"], ["Harinath", "హరినాథ్", "Lord Vishnu"], ["Haripriya", "హరిప్రియ", "Beloved of Vishnu"], ["Haritha", "హరిత", "Green, Goddess Lakshmi"], ["Harivardhan", "హరివర్ధన్", "Vishnu's growth"], ["Harsha Vardhan", "హర్ష వర్ధన్", "Increasing joy"], ["Harshada", "హర్షద", "Giver of joy"], ["Harshavardhan", "హర్షవర్ధన్", "Increasing joy"], ["Harshini", "హర్షిణి", "Joyful"], ["Harshita", "హర్షిత", "Joyful"], ["Harshitha", "హర్షిత", "Joyful"], ["Hasini", "హాసిని", "Smiling"], ["Hasitha", "హసిత", "Smiling"], ["Hemanth", "హేమంత్", "Winter"], ["Hemanth Kumar", "హేమంత్ కుమార్", "Winter prince"], ["Hemavathi", "హేమవతి", "Golden"], ["Himesh", "హిమేష్", "Lord Shiva"], ["Himaja", "హిమజ", "Daughter of Himalayas"], ["Himalaya", "హిమాలయ", "Abode of snow"], ["Himanshu", "హిమాంశు", "Moon"], ["Himavanth", "హిమవంత్", "Snowy mountain"], ["Hinduja", "హిందూజ", "Born in India"], ["Hiranmayi", "హిరణ్మయి", "Golden"], ["Hiranya", "హిరణ్య", "Golden"], ["Hiranyakashipu", "హిరణ్యకశిపు", "Demon king"], ["Hitha", "హిత", "Beneficial"], ["Hithesh", "హితేష్", "Well-wisher"], ["Hrithik", "హృతిక్", "From the heart"], ["Hrithika", "హృతిక", "From the heart"], ["Hruday", "హృదయ్", "Heart"], ["Hrudaya", "హృదయ", "Heart"], ["Hrudayesh", "హృదయేష్", "Lord of heart"], ["Iha", "ఇహ", "Earth, wish"], ["Ihana", "ఇహాన", "Enthusiasm"], ["Ihitha", "ఇహిత", "Desired"], ["Ika", "ఇక", "One"], ["Iksha", "ఇక్ష", "Sight, vision"], ["Ikshitha", "ఇక్షిత", "Visible"], ["Ilena", "ఇలీనా", "Torch, light"], ["Ilesh", "ఇలేష్", "Lord of earth"], ["Ilesha", "ఇలేశ", "Goddess"], ["Iliana", "ఇలియానా", "Daughter of sun"], ["Ilin", "ఇలిన్", "Pure"], ["Ilina", "ఇలినా", "Pure"], ["Ilisha", "ఇలీషా", "Queen of earth"], ["Ilita", "ఇలిత", "Earth"], ["Iliya", "ఇలియా", "God is Lord"], ["Ilka", "ఇల్కా", "Flattering"], ["Jahnavi", "జాహ్నవి", "River Ganga"], ["Jaisimha", "జైసింహ", "Victorious lion"], ["Janardhan", "జనార్ధన్", "Lord Vishnu"], ["Jaswanth", "జస్వంత్", "Famous, glorious"], ["Jayanth", "జయంత్", "Victorious"], ["Jayaprakash", "జయప్రకాష్", "Light of victory"], ["Jayaram", "జయరామ్", "Victorious Rama"], ["Jayavardhan", "జయవర్ధన్", "Increasing victory"], ["Jeevan", "జీవన్", "Life"], ["Jeevana", "జీవన", "Life"], ["Jithendra", "జితేంద్ర", "Conqueror of senses"], ["Jithesh", "జితేష్", "Lord of victory"], ["Jyothi", "జ్యోతి", "Light, flame"], ["Jyothirmayi", "జ్యోతిర్మయి", "Full of light"], ["Kailash", "కైలాష్", "Abode of Shiva"], ["Kalyan", "కళ్యాణ్", "Auspicious, welfare"], ["Kalyana Chakravarthy", "కళ్యాణ చక్రవర్తి", "Auspicious emperor"], ["Kamakshi", "కామాక్షి", "Goddess Parvati"], ["Kameshwari", "కామేశ్వరి", "Goddess Parvati"], ["Kanaka Durga", "కనకదుర్గ", "Golden Durga"], ["Kanchana", "కాంచన", "Golden"], ["Karan", "కరణ్", "Ear; Karna"], ["Karuna", "కరుణ", "Compassion"], ["Karunakar", "కరుణాకర్", "Compassionate"], ["Kashinath", "కాశీనాథ్", "Lord Shiva of Kashi"], ["Kaveri", "కావేరి", "River Kaveri"], ["Keshav", "కేశవ్", "Lord Krishna"], ["Keshava Rao", "కేశవరావు", "Lord Krishna"], ["Kiran Kumar", "కిరణ్ కుమార్", "Ray of light"], ["Kiranmayi", "కిరణ్మయి", "Full of rays"], ["Kishan", "కిషన్", "Lord Krishna"], ["Kishore Kumar", "కిశోర్ కుమార్", "Youthful prince"], ["Koteswara Rao", "కోటేశ్వరరావు", "Lord of crores, Shiva"], ["Koteswari", "కోటేశ్వరి", "Goddess Parvati"], ["Krishna Chaitanya", "కృష్ణ చైతన్య", "Krishna consciousness"], ["Krishna Murthy", "కృష్ణమూర్తి", "Embodiment of Krishna"], ["Krishna Prasad", "కృష్ణ ప్రసాద్", "Krishna's blessing"], ["Krishna Rao", "కృష్ణారావు", "Lord Krishna"], ["Kumara Swamy", "కుమారస్వామి", "Lord Murugan"], ["Kumudha", "కుముద", "Lotus"], ["Kundana", "కుందన", "Golden"], ["Kusuma", "కుసుమ", "Flower"], ["Lakshmana Rao", "లక్ష్మణరావు", "Lakshmana"], ["Lakshmi Narayana", "లక్ష్మీ నారాయణ", "Lakshmi and Vishnu"], ["Lakshmi Prasanna", "లక్ష్మీ ప్రసన్న", "Pleased Lakshmi"], ["Lalitha", "లలిత", "Graceful, playful"], ["Lalitha Devi", "లలితా దేవి", "Goddess Lalitha"], ["Latha", "లత", "Creeper"], ["Lathika", "లతిక", "Small creeper"], ["Lavanya Latha", "లావణ్యలత", "Graceful creeper"], ["Leela Krishna", "లీలాకృష్ణ", "Playful Krishna"], ["Leelavathi", "లీలావతి", "Playful goddess"], ["Lohith", "లోహిత్", "Red, copper"], ["Lokeshwari", "లోకేశ్వరి", "Goddess of world"], ["Madhavi", "మాధవి", "Spring creeper; Lakshmi"], ["Madhavi Latha", "మాధవీలత", "Spring creeper"], ["Madhava Rao", "మాధవరావు", "Lord Krishna"], ["Madhukar", "మధుకర్", "Bee, honey maker"], ["Madhulatha", "మధులత", "Sweet creeper"], ["Madhusudhan", "మధుసూదన్", "Lord Krishna"], ["Madhusudhana Rao", "మధుసూదనరావు", "Lord Krishna"], ["Mahalakshmi", "మహాలక్ష్మి", "Great goddess Lakshmi"], ["Mahathi", "మహతి", "Great; Narada's veena"], ["Mahendra", "మహేంద్ర", "Lord Indra"], ["Mahesh Babu", "మహేష్ బాబు", "Lord Shiva"], ["Maheshwari", "మహేశ్వరి", "Goddess Parvati"], ["Mahitha", "మహిత", "Great, honoured"], ["Maitreyi", "మైత్రేయి", "Friendly; sage"], ["Malathi", "మాలతి", "Jasmine creeper"], ["Malini", "మాలిని", "Garland maker"], ["Mallikarjun", "మల్లికార్జున్", "Lord Shiva"], ["Mallikarjuna Rao", "మల్లికార్జునరావు", "Lord Shiva"], ["Mamatha Reddy", "మమతా రెడ్డి", "Motherly love"], ["Manasa Devi", "మానసాదేవి", "Goddess Manasa"], ["Manasa Veena", "మానస వీణ", "Mind's veena"], ["Manaswini", "మనస్విని", "Wise, self-controlled"], ["Manga", "మంగ", "Auspicious"], ["Mangamma", "మంగమ్మ", "Goddess"], ["Mangathayaru", "మంగతాయారు", "Goddess Lakshmi"], ["Mani", "మణి", "Gem"], ["Manikanta Reddy", "మణికంఠ రెడ్డి", "Lord Ayyappa"], ["Manikya Rao", "మాణిక్యరావు", "Ruby"], ["Manikyam", "మాణిక్యం", "Ruby"], ["Manimala", "మణిమాల", "Garland of gems"], ["Manisha", "మనీషా", "Intellect, desire"], ["Manjusha", "మంజూష", "Treasure box"], ["Manjula", "మంజుల", "Pleasant, sweet"], ["Manohar", "మనోహర్", "Charming"], ["Manorama", "మనోరమ", "Beautiful"], ["Mansoor", "మన్సూర్", "Victorious"], ["Manvitha", "మాన్విత", "Humanity"], ["Maruthi", "మారుతి", "Lord Hanuman"], ["Maruthi Rao", "మారుతీరావు", "Lord Hanuman"], ["Mastan Rao", "మస్తాన్ రావు", "Saintly"], ["Mastanamma", "మస్తానమ్మ", "Saintly mother"], ["Mayuri", "మయూరి", "Peahen"], ["Meenakshi", "మీనాక్షి", "Goddess Parvati"], ["Meenakumari", "మీనాకుమారి", "Fish princess"], ["Meera", "మీరా", "Devotee of Krishna"], ["Meghamala", "మేఘమాల", "Garland of clouds"], ["Megharaj", "మేఘరాజ్", "King of clouds"], ["Mohan Rao", "మోహన్ రావు", "Charming Krishna"], ["Mohana", "మోహన", "Charming"], ["Mohana Krishna", "మోహన కృష్ణ", "Charming Krishna"], ["Mohana Rao", "మోహనరావు", "Charming"], ["Mohan Reddy", "మోహన్ రెడ్డి", "Charming"], ["Mohini", "మోహిని", "Enchanting"], ["Mohith", "మోహిత్", "Enchanted"], ["Mokshagna", "మోక్షజ్ఞ", "Knower of liberation"], ["Monica", "మోనికా", "Advisor"], ["Mouna", "మౌన", "Silence"], ["Mounisha", "మౌనిష", "Silent one"], ["Mounith", "మౌనిత్", "Silent"], ["Moushmi", "మౌష్మి", "Seasonal wind"], ["Mridula", "మృదుల", "Soft, gentle"], ["Mriganka", "మృగాంక", "Moon"], ["Mrinmayi", "మృణ్మయి", "Earthly"], ["Mrudula", "మృదుల", "Soft"], ["Mrudula Devi", "మృదులా దేవి", "Gentle goddess"], ["Mrutyunjay", "మృత్యుంజయ్", "Conqueror of death, Shiva"], ["Mudra", "ముద్ర", "Seal, gesture"], ["Mugdha", "ముగ్ధ", "Innocent, lovely"], ["Mukesh", "ముకేష్", "Lord Shiva"], ["Mukesh Kumar", "ముకేష్ కుమార్", "Lord Shiva"], ["Mukta", "ముక్త", "Liberated, pearl"], ["Muktha", "ముక్త", "Pearl"], ["Mukthavalli", "ముక్తవల్లి", "Pearl creeper"], ["Mukul", "ముకుల్", "Bud"], ["Mukund", "ముకుంద్", "Lord Krishna"], ["Mukunda Rao", "ముకుందరావు", "Lord Krishna"], ["Mukunda Reddy", "ముకుంద రెడ్డి", "Lord Krishna"], ["Mukunda Sharma", "ముకుంద శర్మ", "Lord Krishna"], ["Mukunda Varma", "ముకుంద వర్మ", "Lord Krishna"], ["Mukunda Venkatesh", "ముకుంద వెంకటేష్", "Krishna and Venkateswara"]];
    var meaningInput = $("#meaning-input"), meaningResult = $("#meaning-result");
    if (meaningInput && meaningResult) {
      var renderMeaning = function () {
        var q = meaningInput.value.trim().toLowerCase();
        if (!q) { meaningResult.innerHTML = ""; return; }
        var hits = MV_NAMES.filter(function (n) {
          return n[0].toLowerCase().indexOf(q) === 0 || n[1].indexOf(meaningInput.value.trim()) === 0;
        }).slice(0, 30);
        meaningResult.innerHTML = hits.length ? hits.map(function (n) {
          return '<div class="phrase-card" style="cursor:default"><span style="font-size:1.6rem">✨</span>' +
            '<span><strong>' + esc(n[0]) + ' · ' + esc(n[1]) + '</strong><br>' +
            '<span style="color:var(--muted)">' + esc(n[2]) + '</span></span></div>';
        }).join("") : '<p class="desc">No match yet — try a common spelling, e.g. Ananya, Aarav, Lakshmi.</p>';
      };
      meaningInput.addEventListener("input", renderMeaning);
    }

    /* ---- quiz ---- */
    var quizBox = $("#quiz-box"), qi = 0, score = 0, answered = false;
    function shuffled(arr) {
      var a = arr.slice();
      for (var i = a.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t;
      }
      return a;
    }
    function newQuizSet() {
      return shuffled(window.MV_QUIZ).slice(0, 8).map(function (q) {
        var opts = shuffled(q.options.map(function (o, oi) { return { o: o, right: oi === q.answer }; }));
        return { q: q.q, topic: q.topic,
                 options: opts.map(function (x) { return x.o; }),
                 answer: opts.findIndex(function (x) { return x.right; }) };
      });
    }
    var questions = newQuizSet();
    function showQuestion() {
      answered = false;
      if (qi >= questions.length) {
        var streak = 1, best = 1;
        try {
          var todayStr = new Date().toDateString();
          var yest = new Date(Date.now() - 86400000).toDateString();
          var rec = JSON.parse(localStorage.getItem("mv-quiz") || "{}");
          if (rec.last === todayStr) { streak = rec.streak || 1; }
          else if (rec.last === yest) { streak = (rec.streak || 0) + 1; }
          best = Math.max(rec.best || 0, streak);
          localStorage.setItem("mv-quiz", JSON.stringify(
            { last: todayStr, streak: streak, best: best, plays: (rec.plays || 0) + 1 }));
        } catch (e) {}
        quizBox.innerHTML = '<div class="quiz-meta">Quiz complete · 🔥 ' + streak +
          "-day streak (best " + best + ")</div>" +
          '<div class="quiz-q">You scored ' + score + " / " + questions.length + "</div>" +
          '<p style="color:var(--muted);margin-bottom:16px">' +
          (score >= 7 ? "Superb! You know your history and cinema." :
           score >= 4 ? "Good try! Watch History and come back stronger." :
           "Every expert started somewhere — watch, learn, play again!") + "</p>" +
          '<div class="btn-row"><button class="btn gold" id="quiz-restart">Play again</button>' +
          '<button class="btn ghost" id="quiz-share">' + SHARE_SVG + " Share score</button></div>";
        $("#quiz-restart").addEventListener("click", function () { qi = 0; score = 0; questions = newQuizSet(); showQuestion(); });
        $("#quiz-share").addEventListener("click", function () {
          var text = "I scored " + score + "/" + questions.length + " on the Mana Videos quiz! Try it: https://manavideos.com/play";
          if (navigator.share) navigator.share({ text: text }).catch(function () {});
          else window.open("https://wa.me/?text=" + encodeURIComponent(text), "_blank", "noopener");
        });
        return;
      }
      var q = questions[qi];
      quizBox.innerHTML = '<div class="quiz-meta">' + esc(q.topic) + " · Question " + (qi + 1) +
        " / " + questions.length + " · Score " + score + "</div>" +
        '<div class="quiz-q">' + esc(q.q) + '</div><div class="quiz-opts">' +
        q.options.map(function (o, oi) {
          return '<button data-opt="' + oi + '">' + esc(o) + "</button>";
        }).join("") + "</div>" +
        '<div class="btn-row"><button class="btn small gold" id="quiz-next" style="display:none">Next question →</button></div>';
      $$(".quiz-opts button", quizBox).forEach(function (b) {
        b.addEventListener("click", function () {
          if (answered) return; answered = true;
          var pick = +b.getAttribute("data-opt");
          $$(".quiz-opts button", quizBox).forEach(function (x, xi) {
            x.disabled = true;
            if (xi === q.answer) x.classList.add("right");
            else if (xi === pick) x.classList.add("wrong");
          });
          if (pick === q.answer) score++;
          var nxt = $("#quiz-next");
          nxt.style.display = "";
          nxt.textContent = qi === questions.length - 1 ? "See my score →" : "Next question →";
          nxt.addEventListener("click", function () { qi++; showQuestion(); });
        });
      });
    }
    if (quizBox) {
      try {
        var qrec = JSON.parse(localStorage.getItem("mv-quiz") || "{}");
        if (qrec.streak) {
          var qb = $("#quiz-tool h3");
          if (qb) qb.innerHTML += ' <span class="badge">🔥 ' + qrec.streak + "-day streak</span>";
        }
      } catch (e) {}
      showQuestion();
    }
  }
  /* install prompt (Android/Chrome) */
  var deferredInstall = null;
  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault(); deferredInstall = e;
    if (page !== "home") return;
    var wrap = document.querySelector("#festival-strip");
    if (!wrap || document.getElementById("install-card")) return;
    var card = document.createElement("button");
    card.type = "button"; card.id = "install-card"; card.className = "phrase-card";
    card.innerHTML = '<span class="festival-emoji">📲</span><span><strong>Install Mana Videos app</strong><br>' +
      '<span style="color:var(--muted)">Add to home screen — opens like an app, works offline for pages</span></span>';
    wrap.parentNode.insertBefore(card, wrap.nextSibling);
    card.addEventListener("click", function () {
      if (!deferredInstall) return;
      deferredInstall.prompt();
      deferredInstall.userChoice.then(function () { card.remove(); deferredInstall = null; });
    });
  });
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("/sw.js").then(function (reg) {
        reg.addEventListener("updatefound", function () {
          var nw = reg.installing; if (!nw) return;
          nw.addEventListener("statechange", function () {
            if (nw.state === "installed" && navigator.serviceWorker.controller) {
              var toast = document.createElement("button");
              toast.type = "button"; toast.id = "update-toast";
              toast.textContent = "✨ New version available — tap to refresh";
              toast.addEventListener("click", function () { location.reload(); });
              document.body.appendChild(toast);
              setTimeout(function () { toast.remove(); }, 15000);
            }
          });
        });
      }).catch(function () {});
    });
  }
    /* ---- kids shapes + family ---- */
    var SHAPES=[["వృత్తం", "Circle"], ["చతురస్రం", "Square"], ["త్రిభుజం", "Triangle"], ["దీర్ఘచతురస్రం", "Rectangle"], ["నక్షత్రం", "Star"], ["హృదయం", "Heart"], ["అండాకారం", "Oval"], ["వజ్రం", "Diamond"], ["పంచభుజం", "Pentagon"], ["షడ్భుజం", "Hexagon"], ["అర్ధవృత్తం", "Semicircle"], ["శంకువు", "Cone"]];
    var SHAPE_ICONS=["⭕","⬛","🔺","▭","⭐","❤️","🥚","🔷","⬠","⬡","🌗","🍦"];
    var FAMILY=[["అమ్మ", "Amma — mother"], ["నాన్న", "Nanna — father"], ["అన్నయ్య", "Annayya — elder brother"], ["అక్క", "Akka — elder sister"], ["తమ్ముడు", "Tammudu — younger brother"], ["చెల్లి", "Chelli — younger sister"], ["తాతయ్య", "Tatayya — grandfather"], ["నానమ్మ", "Nanamma — paternal grandmother"], ["అమ్మమ్మ", "Ammamma — maternal grandmother"], ["బాబాయి", "Babai — paternal uncle"], ["పిన్ని", "Pinni — paternal aunt"], ["మామయ్య", "Mamayya — maternal uncle"], ["అత్తయ్య", "Attayya — paternal aunt (father's sister)"], ["కొడుకు", "Koduku — son"], ["కూతురు", "Kooturu — daughter"], ["భర్త", "Bharta — husband"], ["భార్య", "Bharya — wife"], ["మనవడు", "Manavadu — grandson"], ["మనవరాలు", "Manavaralu — granddaughter"], ["స్నేహితుడు", "Snehitudu — friend"]];
    var playFam=function(key){
      var src=window.MV_FAMILY_AUDIO&&window.MV_FAMILY_AUDIO[key];
      if(!src)return;
      if(window.__famAudio)window.__famAudio.pause();
      window.__famAudio=new Audio(src);
      window.__famAudio.play().catch(function(){});
    };
    var sg=$("#shapes-grid");
    if(sg){sg.innerHTML=SHAPES.map(function(s,i){
      return '<button type="button" class="alpha-card" data-key="s'+i+'"><span style="font-size:2rem">'+
        SHAPE_ICONS[i]+'</span><strong>'+s[0]+'</strong><small>'+s[1]+' 🔊</small></button>';}).join("");
      sg.querySelectorAll("button").forEach(function(b){
        b.addEventListener("click",function(){playFam(b.getAttribute("data-key"));});});}
    var fg=$("#family-grid");
    if(fg){fg.innerHTML=FAMILY.map(function(f,i){
      return '<button type="button" class="alpha-card" data-key="f'+i+'"><strong style="font-size:1.25rem">'+
        f[0]+'</strong><small>'+f[1]+' 🔊</small></button>';}).join("");
      fg.querySelectorAll("button").forEach(function(b){
        b.addEventListener("click",function(){playFam(b.getAttribute("data-key"));});});}

    /* ---- multiplication tables ---- */
    var tableRun=function(){
      var sel=$("#table-num"),out=$("#table-out");if(!sel||!out)return;
      var n=Number(sel.value),lines=[];
      for(var i=1;i<=10;i++)lines.push(n+" × "+i+" = <strong>"+(n*i)+"</strong>");
      out.innerHTML='<span style="font-size:1.15rem;line-height:1.9">'+lines.join("<br>")+"</span>";
    };
    if($("#table-num")){
      $("#table-num").innerHTML=Array.from({length:19},function(_,i){
        return '<option value="'+(i+2)+'">Table of '+(i+2)+"</option>";}).join("");
      $("#table-num").value=7;tableRun();
      $("#table-num").addEventListener("change",tableRun);
      $("#table-quiz").addEventListener("click",function(){
        var n=Number($("#table-num").value),m=2+Math.floor(Math.random()*9);
        var box=$("#table-quiz-box");
        box.innerHTML='<div class="field"><label>What is '+n+" × "+m+'?</label>'+
          '<input type="text" inputmode="numeric" id="tq-input" placeholder="Your answer"></div>'+
          '<div class="btn-row"><button class="btn gold" id="tq-check" type="button">Check</button></div>'+
          '<p class="desc" id="tq-result" style="margin-top:10px"></p>';
        $("#tq-check").addEventListener("click",function(){
          var v=Number($("#tq-input").value);
          $("#tq-result").textContent=v===n*m?"🎉 Correct! "+n+" × "+m+" = "+(n*m):
            "Try again — hint: "+n+" × "+(m-1)+" = "+(n*(m-1))+", add "+n+" more.";
        });});}

    /* ---- rashi compatibility ---- */
    var RASHI_DATA=[
      ["Mesham మేషం","Fire","Deva","Mars"],["Vrishabham వృషభం","Earth","Manushya","Venus"],
      ["Mithunam మిథునం","Air","Manushya","Mercury"],["Karkatakam కర్కాటకం","Water","Deva","Moon"],
      ["Simham సింహం","Fire","Rakshasa","Sun"],["Kanya కన్య","Earth","Manushya","Mercury"],
      ["Tula తుల","Air","Rakshasa","Venus"],["Vrishchikam వృశ్చికం","Water","Rakshasa","Mars"],
      ["Dhanussu ధనుస్సు","Fire","Manushya","Jupiter"],["Makaram మకరం","Earth","Rakshasa","Saturn"],
      ["Kumbham కుంభం","Air","Manushya","Saturn"],["Meenam మీనం","Water","Deva","Jupiter"]];
    var FRIENDLY={Mars:["Sun","Moon","Jupiter"],Venus:["Mercury","Saturn"],Mercury:["Sun","Venus"],
      Moon:["Sun","Mercury"],Sun:["Moon","Mars","Jupiter"],Jupiter:["Sun","Moon","Mars"],Saturn:["Mercury","Venus"]};
    var compatRun=function(){
      var a=$("#compat-a"),b=$("#compat-b"),out=$("#compat-result");
      if(!a||!b||!out||a.value===""||b.value==="")return;
      var A=RASHI_DATA[Number(a.value)],B=RASHI_DATA[Number(b.value)];
      var score=0,good=[],watch=[];
      if(A[1]===B[1]){score+=3;good.push("Same element ("+A[1]+") — natural understanding");}
      else if((A[1]==="Fire"&&B[1]==="Air")||(A[1]==="Air"&&B[1]==="Fire")||
              (A[1]==="Earth"&&B[1]==="Water")||(A[1]==="Water"&&B[1]==="Earth")){
        score+=3;good.push(A[1]+" + "+B[1]+" elements support each other");}
      else{score+=1;watch.push(A[1]+" + "+B[1]+" elements need adjustment");}
      if(A[2]===B[2]){score+=3;good.push("Same gana ("+A[2]+") — similar temperament");}
      else if(A[2]==="Rakshasa"||B[2]==="Rakshasa"){score+=1;
        watch.push("Different gana ("+A[2]+" + "+B[2]+") — patience needed");}
      else{score+=2;good.push("Compatible gana ("+A[2]+" + "+B[2]+")");}
      if(A[3]===B[3]){score+=3;good.push("Same planetary lord ("+A[3]+")");}
      else if((FRIENDLY[A[3]]||[]).includes(B[3])&&(FRIENDLY[B[3]]||[]).includes(A[3])){
        score+=3;good.push("Friendly lords ("+A[3]+" + "+B[3]+")");}
      else if((FRIENDLY[A[3]]||[]).includes(B[3])||(FRIENDLY[B[3]]||[]).includes(A[3])){
        score+=2;good.push("Mostly friendly lords ("+A[3]+" + "+B[3]+")");}
      else{score+=1;watch.push("Lords "+A[3]+" + "+B[3]+" are not natural friends");}
      var verdict=score>=8?"💛 Excellent match":score>=6?"💚 Good match":score>=4?"💙 Workable with effort":"🧡 Challenging — understanding is key";
      out.innerHTML='<div class="phrase-card" style="cursor:default;display:block">'+
        '<strong style="font-size:1.25rem">'+verdict+" · "+score+"/9</strong>"+
        (good.length?'<p style="margin:10px 0 4px"><strong>Why it works:</strong><br>✅ '+good.join("<br>✅ ")+"</p>":"")+
        (watch.length?'<p style="margin:10px 0 4px"><strong>Watch out for:</strong><br>⚠️ '+watch.join("<br>⚠️ ")+"</p>":"")+
        '<p class="desc" style="margin-top:10px">Basic rashi-level check only — full Kundali Milan needs both birth nakshatras.</p></div>';
    };
    if($("#compat-a")){
      var opts=RASHI_DATA.map(function(r,i){return '<option value="'+i+'">'+r[0]+"</option>";}).join("");
      $("#compat-a").innerHTML='<option value="">Your rashi</option>'+opts;
      $("#compat-b").innerHTML='<option value="">Partner rashi</option>'+opts;
      $("#compat-a").addEventListener("change",compatRun);
      $("#compat-b").addEventListener("change",compatRun);}






    /* ---- smart recommendations + voice search (home) ---- */
    var recBox=$("#rec-row");
    if(recBox){
      try{
        var hist2=JSON.parse(localStorage.getItem("mv-history")||"[]");
        if(hist2.length>=2){
          var counts={};hist2.forEach(function(c){counts[c]=(counts[c]||0)+1;});
          var top=Object.keys(counts).sort(function(x,y){return counts[y]-counts[x];})[0];
          var topCh=channelById(top);
          if(topCh&&topCh.videos.length){
            recBox.innerHTML='<section class="block"><div class="sec-head"><h2>Because you watch '+esc(topCh.name)+'</h2></div>'+
              '<div class="row-scroll">'+topCh.videos.slice(0,6).map(function(v){return videoCard(topCh,v);}).join("")+"</div></section>";
          }
        }
      }catch(e){}
    }
    var voiceBtn=$("#voice-search");
    if(voiceBtn){
      var SR=window.SpeechRecognition||window.webkitSpeechRecognition;
      if(!SR){voiceBtn.style.display="none";}
      else voiceBtn.addEventListener("click",function(){
        var rec=new SR();rec.lang="te-IN";rec.interimResults=false;
        voiceBtn.textContent="🔴";
        rec.onresult=function(ev){
          var text=ev.results[0][0].transcript;
          var inp=$("#home-search");inp.value=text;
          inp.dispatchEvent(new Event("input"));};
        rec.onend=function(){voiceBtn.textContent="🎙️";};
        rec.onerror=function(){voiceBtn.textContent="🎙️";};
        try{rec.start();}catch(e){voiceBtn.textContent="🎙️";}
      });
    }

    /* ---- greeting message writer ---- */
    var writerBtn=$("#writer-generate");
    if(writerBtn){
      var MSGS={
        festival:{warm:["Wishing you and your family health, happiness and prosperity!","May this festival fill your home with light and laughter."],
          formal:["Warm festival greetings to you and your family.","Wishing you a blessed and prosperous festival."],
          fun:["Eat well, laugh loud, celebrate big — happy festival!","Sweets ready? Smiles ready? Happy festival!"],
          telugu:["మీకు మీ కుటుంబానికి ఆరోగ్యం, ఆనందం కలగాలని కోరుకుంటున్నాను!","పండుగ మీ ఇంట్లో వెలుగులు నింపాలని ఆశిస్తున్నాను."]},
        birthday:{warm:["Happy birthday! May your year be as wonderful as you are.","Wishing you health, success and lots of cake!"],
          formal:["Warm birthday wishes. May the year ahead bring you success.","Happy birthday — wishing you a year of good health and achievement."],
          fun:["Another year wiser… or at least older. Party time!","Cake first, age questions later. Happy birthday!"],
          telugu:["పుట్టినరోజు శుభాకాంక్షలు! మీ జీవితం ఆనందంతో నిండాలని కోరుకుంటున్నాను.","మరో ఏడాది, మరిన్ని విజయాలు — జన్మదిన శుభాకాంక్షలు!"]},
        wedding:{warm:["Wishing you both a lifetime of love and laughter.","Congratulations! May your journey together be beautiful."],
          formal:["Heartfelt congratulations on your wedding.","Wishing the couple a blessed married life."],
          fun:["Game over… I mean, happily ever after begins!","Two hearts, one remote control. Congratulations!"],
          telugu:["వివాహ శుభాకాంక్షలు! మీ దాంపత్య జీవితం ఆనందమయం కావాలి.","నూతన వధూవరులకు హృదయపూర్వక శుభాకాంక్షలు!"]},
        newhome:{warm:["Congratulations on your new home — may it be full of love.","Wishing you happiness in every corner of your new home."],
          formal:["Warm congratulations on your new home.","May your new home bring peace and prosperity."],
          fun:["New home, new memories, same old family drama!","Housewarming party when? Congratulations!"],
          telugu:["గృహప్రవేశ శుభాకాంక్షలు! మీ కొత్త ఇల్లు ఆనందంతో నిండాలి.","కొత్త ఇంట్లో సుఖశాంతులు వెల్లివిరియాలని కోరుకుంటున్నాను."]},
        success:{warm:["Congratulations! Your hard work truly paid off.","So proud of you — this success is well deserved."],
          formal:["Congratulations on this well-earned achievement.","Wishing you continued success in all your endeavours."],
          fun:["Told you! Now treat is due. Congratulations!","Level up! Party pending."],
          telugu:["అభినందనలు! మీ కష్టానికి తగిన ఫలితం దక్కింది.","మీ విజయం మాకు గర్వకారణం — అభినందనలు!"]},
        morning:{warm:["Good morning! Have a beautiful day ahead.","Wishing you a bright and peaceful morning."],
          formal:["Good morning. Wishing you a productive day.","Warm morning greetings to you."],
          fun:["Wake up, coffee up, conquer the day!","Good morning! The bed misses you already."],
          telugu:["శుభోదయం! మీ రోజు ఆనందంగా గడవాలని కోరుకుంటున్నాను.","ఉదయం శుభాకాంక్షలు — ఈ రోజు మీదే!"]}
      };
      writerBtn.addEventListener("click",function(){
        var occ=$("#writer-occasion").value,tone=$("#writer-tone").value;
        var list=(MSGS[occ]&&MSGS[occ][tone])||[];
        $("#writer-results").innerHTML=list.map(function(m){
          return '<button type="button" class="btn ghost writer-pick" style="text-align:left;white-space:normal">'+esc(m)+"</button>";
        }).join("");
        document.querySelectorAll(".writer-pick").forEach(function(b){
          b.addEventListener("click",function(){
            var inp=$("#greeting-message");
            inp.value=b.textContent.slice(0,90);
            inp.dispatchEvent(new Event("input",{bubbles:true}));
            inp.scrollIntoView({behavior:"smooth",block:"center"});});});
      });
    }


    /* ---- kids stars ---- */
    var starsBox=$("#kids-stars");
    if(starsBox){
      var STAR_SECTIONS=["vowels","consonants","numbers","guninthalu","shapes","family","fruits","vegetables","colors","body","tables"];
      var stars={};try{stars=JSON.parse(localStorage.getItem("mv-kids-stars")||"{}");}catch(e){}
      var paintStars=function(){
        var earned=STAR_SECTIONS.filter(function(id){return stars[id];}).length;
        starsBox.innerHTML="<strong>Your stars: "+earned+" / "+STAR_SECTIONS.length+"</strong> "+
          STAR_SECTIONS.map(function(id){
            return '<span class="'+(stars[id]?"star-on":"star-off")+'" title="'+id+'">★</span>';}).join("");
      };
      paintStars();
      STAR_SECTIONS.forEach(function(id){
        var sec=document.getElementById(id);if(!sec)return;
        sec.addEventListener("click",function(){
          if(!stars[id]){stars[id]=1;
            try{localStorage.setItem("mv-kids-stars",JSON.stringify(stars));}catch(e){}
            paintStars();}});});
    }

    /* ---- channel page related tool ---- */
    if(page==="channel"){
      var REL={
        devops:["Learn decks — Docker, Kubernetes, Interview Q&A","/learn"],
        history:["History Timeline — 5000 years in one scroll","/timeline"],
        automotive:["Car EMI & Fuel Calculators","/play#emi-tool"],
        horoscope:["2027 Telugu Calendar & Muhurtham","/calendar"]};
      var rel=REL[document.body.getAttribute("data-channel")];
      var chanBox=$("#channel-page");
      if(rel&&chanBox){
        var card=document.createElement("section");card.className="block";
        card.innerHTML='<a class="teaser" href="'+rel[1]+'"><h3>Try this tool</h3><p>'+esc(rel[0])+
          '</p><div class="go">Open →</div></a>';
        chanBox.appendChild(card);
      }
    }

    /* ---- studio media kit (print to PDF) ---- */
    var mkBtn=$("#media-kit");
    if(mkBtn)mkBtn.addEventListener("click",function(){
      var rows=window.MV_CHANNELS.map(function(ch){
        return "<tr><td><strong>"+esc(ch.name)+"</strong></td><td>@"+esc(ch.handle)+
          "</td><td>"+esc(ch.tagline)+"</td><td>manavideos.com/"+ch.id+"</td></tr>";}).join("");
      var w=window.open("","_blank");
      if(!w)return;
      w.document.write("<html><head><title>Mana Videos Media Kit</title><style>"+
        "body{font-family:Arial,sans-serif;color:#0a1628;padding:40px}h1{margin:0}"+
        ".gold{color:#b8860b}table{border-collapse:collapse;width:100%;margin:20px 0}"+
        "td,th{border:1px solid #ccc;padding:9px;text-align:left;font-size:14px}"+
        "th{background:#0a1628;color:#fff}</style></head><body>"+
        "<h1>MANA <span class='gold'>VIDEOS</span></h1><p>Watch · Learn · Play — Telugu entertainment family</p>"+
        "<p>Website: <strong>manavideos.com</strong> · News sister site: manavideosmedia.com</p>"+
        "<table><tr><th>Channel</th><th>Instagram</th><th>About</th><th>Page</th></tr>"+rows+"</table>"+
        "<p>Collaborations: DM <strong>@manavideos_official</strong> on Instagram or visit manavideos.com/studio.</p>"+
        "<p>Every collaboration is clearly disclosed to viewers.</p>"+
        "<script>window.onload=function(){window.print();}<\/script></body></html>");
      w.document.close();
    });

    /* ---- professional icon set (gold line icons, no emoji UI) ---- */
  /* ---- homepage share + tool of the day ---- */
  if(page==="home"){
    var hero=document.querySelector(".hero .cta");
    if(hero&&!document.getElementById("share-wa")){
      var wa=document.createElement("a");wa.id="share-wa";wa.className="btn ghost";
      wa.target="_blank";wa.rel="noopener";
      wa.href="https://wa.me/?text="+encodeURIComponent("Watch Mana Videos reels + free Telugu tools (2027 calendar, greeting maker, kids learning): https://manavideos.com");
      wa.textContent="Share on WhatsApp";hero.appendChild(wa);
    }
    var tools=[["2027 Telugu Calendar","Festivals, muhurtham dates & holidays","/calendar"],
      ["Festival Greeting Maker","Cards with your photo, free","/play#greeting-tool"],
      ["Kids Telugu Zone","Letters, guninthalu & voice","/kids"],
      ["Horoscope & Compatibility","Your rasi, your year","/horoscope"],
      ["Daily Slokam","A slokam with meaning & voice","/play#slokam-tool"],
      ["Name Meaning Finder","712 Telugu names & meanings","/play#meaning-tool"]];
    var day=Math.floor(Date.now()/86400000),t=tools[day%tools.length];
    var strip=document.createElement("a");strip.className="tool-day";strip.href=t[2];
    strip.innerHTML="<small>TOOL OF THE DAY</small><strong>"+t[0]+"</strong><span>"+t[1]+" \u2192</span>";
    var news=document.querySelector(".news-strip");
    if(news&&news.parentNode)news.parentNode.insertBefore(strip,news.nextSibling);
  }
  /* ---- menu dropdowns (all items) ---- */
  (function(){
    var DD={
      home:[["2027 Calendar","/calendar"],["Tools & Fun","/play"],["Kids Zone","/kids"],["USA Telugu News","https://manavideosmedia.com"]],
      watch:[["All Reels","/watch"],["History","/history"],["History Timeline","/timeline"],["Horoscope","/horoscope"],["Automotive","/automotive"],["DevOps","/devops"]],
      kids:[["Letters","/kids#vowels"],["Numbers","/kids#numbers"],["Guninthalu","/kids#guninthalu"],["Shapes","/kids#shapes"],["Family","/kids#family"],["Fruits & Vegetables","/kids#fruits"],["Colors","/kids#colors"],["Body Parts","/kids#body"],["Tables","/kids#tables"]],
      learn:[["All Decks","/learn"],["DevOps Basics","/learn"],["Docker Basics","/learn"],["Kubernetes Basics","/learn"],["Telugu Phrases","/learn"],["Interview Q&A","/learn"],["Months & Seasons","/learn"],["DevOps Cheat Sheets","/cheatsheets"]],
      play:[["Greeting Maker","/play#greeting-tool"],["Quiz","/play#quiz-tool"],["Name Meanings","/play#meaning-tool"],["Typing Pad","/play#typing-tool"],["Daily Slokam","/play#slokam-tool"],["Tambola","/play#tambola-tool"],["Time Converter","/play#timeconv-tool"],["Car EMI Calculator","/play#emi-tool"],["2027 Calendar","/calendar"]],
      studio:[["About / Channels","/studio"],["Media Kit","/studio"],["Horoscope Reading","/horoscope#compatibility"],["Contact","/studio"]]
    };
    document.querySelectorAll("nav.main a[data-nav]").forEach(function(link){
      var items=DD[link.getAttribute("data-nav")];if(!items)return;
      var wrap=document.createElement("span");wrap.className="dd-wrap";
      link.parentNode.insertBefore(wrap,link);wrap.appendChild(link);
      link.innerHTML=link.textContent+' <span class="dd-arrow">\u25be</span>';
      var menu=document.createElement("span");menu.className="dd-menu";
      menu.innerHTML=items.map(function(it){
        return '<a href="'+it[1]+'">'+it[0]+"</a>";}).join("");
      wrap.appendChild(menu);
    });
  })();
  /* ---- mobile top-nav dropdown panels (Media-site way) ---- */
  (function(){
    var DD2={
      home:["Home","/",[["2027 Calendar","/calendar"],["Tools & Fun","/play"],["Kids Zone","/kids"],["USA Telugu News","https://manavideosmedia.com"]]],
      watch:["Watch","/watch",[["All Reels","/watch"],["History","/history"],["History Timeline","/timeline"],["Horoscope","/horoscope"],["Automotive","/automotive"],["DevOps","/devops"]]],
      kids:["Kids","/kids",[["Letters","/kids#vowels"],["Numbers","/kids#numbers"],["Guninthalu","/kids#guninthalu"],["Shapes","/kids#shapes"],["Family","/kids#family"],["Fruits & Vegetables","/kids#fruits"],["Colors","/kids#colors"],["Body Parts","/kids#body"],["Tables","/kids#tables"]]],
      learn:["Learn","/learn",[["All Decks","/learn"],["DevOps Basics","/learn"],["Docker Basics","/learn"],["Kubernetes Basics","/learn"],["Telugu Phrases","/learn"],["Interview Q&A","/learn"],["Months & Seasons","/learn"],["DevOps Cheat Sheets","/cheatsheets"]]],
      play:["Play","/play",[["Greeting Maker","/play#greeting-tool"],["Quiz","/play#quiz-tool"],["Name Meanings","/play#meaning-tool"],["Typing Pad","/play#typing-tool"],["Daily Slokam","/play#slokam-tool"],["Tambola","/play#tambola-tool"],["Time Converter","/play#timeconv-tool"],["Car EMI Calculator","/play#emi-tool"],["2027 Calendar","/calendar"]]],
      studio:["Studio","/studio",[["About / Channels","/studio"],["Media Kit","/studio"],["Horoscope Reading","/horoscope#compatibility"],["Contact","/studio"]]]
    };
    var panel=document.createElement("div");panel.id="mnav-panel";panel.hidden=true;
    document.querySelector("header.site").appendChild(panel);
    var openKey=null;
    document.querySelectorAll("nav.main a[data-nav]").forEach(function(link){
      link.addEventListener("click",function(e){
        if(window.innerWidth>768)return; /* desktop: hover dropdown, click navigates */
        e.preventDefault();
        var key=link.getAttribute("data-nav"),g=DD2[key];if(!g)return;
        if(openKey===key){panel.hidden=true;openKey=null;return;}
        openKey=key;
        panel.innerHTML='<a class="mnav-open-page" href="'+g[1]+'">Open '+g[0]+' page \u2192</a>'+
          g[2].map(function(it){return '<a href="'+it[1]+'">'+it[0]+"</a>";}).join("");
        panel.hidden=false;
      });
    });
    document.addEventListener("click",function(e){
      if(!panel.hidden&&!e.target.closest("header.site")){panel.hidden=true;openKey=null;}});
  })();

  /* ---- enhancements Dec 22: ws level, name A-Z, typing suggestions, Sankranti ---- */
  (function(){
    var wsGrid=document.querySelector("#ws-grid");
    if(wsGrid&&!document.querySelector("#ws-level")){
      var sel=document.createElement("select");sel.id="ws-level";
      sel.innerHTML='<option value="easy">Easy · 4 words</option><option value="hard">Hard · 6 words, vertical + diagonal</option>';
      sel.style.cssText="margin:0 0 12px;min-height:48px";
      wsGrid.parentNode.insertBefore(sel,document.querySelector("#ws-words"));
      sel.addEventListener("change",function(){document.querySelector("#ws-new").click();});
    }
    var meaningInput=document.querySelector("#meaning-input");
    if(meaningInput&&window.__mvNamesBrowse!==true){
      window.__mvNamesBrowse=true;
      var bar=document.createElement("div");bar.className="btn-row";bar.style.margin="10px 0";
      bar.innerHTML="ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").map(function(L){
        return '<button type="button" class="chip" data-letter="'+L+'">'+L+'</button>';}).join("");
      meaningInput.parentNode.insertBefore(bar,meaningInput.nextSibling);
      bar.addEventListener("click",function(e){
        var L=e.target.getAttribute&&e.target.getAttribute("data-letter");if(!L)return;
        meaningInput.value=L;meaningInput.dispatchEvent(new Event("input",{bubbles:true}));
      });
    }
    var typeIn=document.querySelector("#type-input");
    if(typeIn&&!document.querySelector("#type-suggest")){
      var PHRASES=[["good morning","శుభోదయం"],["good afternoon","శుభ మధ్యాహ్నం"],["good evening","శుభ సాయంత్రం"],["good night","శుభ రాత్రి"],["how are you","మీరు ఎలా ఉన్నారు"],["thank you very much","చాలా ధన్యవాదాలు"],["happy birthday","పుట్టినరోజు శుభాకాంక్షలు"],["happy sankranti","సంక్రాంతి శుభాకాంక్షలు"],["happy new year","నూతన సంవత్సర శుభాకాంక్షలు"],["i love you","నేను నిన్ను ప్రేమిస్తున్నాను"],["see you tomorrow","రేపు కలుద్దాం"],["take care","జాగ్రత్తగా ఉండండి"],["all the best","అన్నీ శుభాలే కలగాలి"],["congratulations","అభినందనలు"],["welcome home","ఇంటికి స్వాగతం"],["where are you","మీరు ఎక్కడ ఉన్నారు"],["what is your name","మీ పేరు ఏమిటి"],["my name is","నా పేరు"],["please help me","దయచేసి నాకు సహాయం చేయండి"],["i am fine","నేను బాగున్నాను"]];
      var box=document.createElement("div");box.id="type-suggest";box.className="btn-row";box.style.margin="10px 0";
      typeIn.parentNode.insertBefore(box,typeIn.nextSibling);
      var renderSug=function(){
        var q=typeIn.value.trim().toLowerCase();
        var hits=q?PHRASES.filter(function(p){return p[0].indexOf(q)===0||p[0].split(" ").some(function(w){return w.indexOf(q)===0;});}):PHRASES.slice(0,6);
        box.innerHTML=hits.slice(0,6).map(function(p){
          return '<button type="button" class="chip" data-phrase="'+p[0]+'">'+p[0]+' · '+p[1]+'</button>';}).join("");
      };
      typeIn.addEventListener("input",renderSug);renderSug();
      box.addEventListener("click",function(e){
        var p=e.target.getAttribute&&e.target.getAttribute("data-phrase");if(!p)return;
        var hit=PHRASES.filter(function(x){return x[0]===p;})[0];
        typeIn.value=p;typeIn.dispatchEvent(new Event("input",{bubbles:true}));
        var out=document.querySelector("#type-output");if(out&&hit)out.textContent=hit[1];
      });
    }
    if(document.body.getAttribute("data-page")==="home"){
      var now=new Date(),target=new Date("2027-01-15T00:00:00"),end=new Date("2027-01-17T00:00:00");
      if(now<end&&!document.querySelector("#sankranti-special")){
        var days=Math.max(0,Math.ceil((target-now)/86400000));
        var strip=document.createElement("div");strip.id="sankranti-special";
        strip.style.cssText="margin:14px auto;max-width:1100px;padding:16px 20px;border:1px solid rgba(212,175,55,.5);border-radius:16px;background:linear-gradient(135deg,#3a1408,#7a1e12);color:#fff;text-align:center";
        strip.innerHTML='<strong style="font-size:1.15rem">🪁 Makara Sankranti · మకర సంక్రాంతి</strong><br>'+
          (days>0?days+" days to go (Bhogi Jan 14 · Sankranti Jan 15 · Kanuma Jan 16)":"Festival days are here!")+
          '<br><a href="/play#greeting-tool" style="color:#ffd97a;font-weight:700">Make a Sankranti greeting card →</a> · <a href="/calendar" style="color:#ffd97a;font-weight:700">2027 Calendar →</a>';
        var main=document.querySelector("main");
        if(main)main.insertBefore(strip,main.children[1]||null);
      }
    }
  })();

  /* ---- Dec 26 additions: EMI/fuel, cheat sheets, word of the day ---- */
  (function(){
    var fmt=function(n){return n.toLocaleString("en-IN",{maximumFractionDigits:2});};
    var emiRun=function(){
      var amt=parseFloat((document.querySelector("#emi-amount")||{}).value);
      var rate=parseFloat((document.querySelector("#emi-rate")||{}).value);
      var yrs=parseFloat((document.querySelector("#emi-years")||{}).value);
      var out=document.querySelector("#emi-result");if(!out)return;
      if(!(amt>0&&rate>=0&&yrs>0)){out.innerHTML="";return;}
      var r=rate/1200,n=Math.round(yrs*12);
      var emi=r===0?amt/n:amt*r*Math.pow(1+r,n)/(Math.pow(1+r,n)-1);
      out.innerHTML='<div class="phrase-card" style="cursor:default"><span><strong>Monthly EMI: '+fmt(emi)+'</strong><br>'+
        '<span style="color:var(--muted)">Total interest: '+fmt(emi*n-amt)+' · Total payable: '+fmt(emi*n)+' over '+n+' months</span></span></div>';
    };
    ["#emi-amount","#emi-rate","#emi-years"].forEach(function(s){
      var el=document.querySelector(s);if(el)el.addEventListener("input",emiRun);});
    var fuelRun=function(){
      var dist=parseFloat((document.querySelector("#fuel-dist")||{}).value);
      var mil=parseFloat((document.querySelector("#fuel-mileage")||{}).value);
      var price=parseFloat((document.querySelector("#fuel-price")||{}).value);
      var unit=(document.querySelector("#fuel-unit")||{}).value||"km";
      var out=document.querySelector("#fuel-result");if(!out)return;
      if(!(dist>0&&mil>0&&price>=0)){out.innerHTML="";return;}
      var qty=dist/mil;
      out.innerHTML='<div class="phrase-card" style="cursor:default"><span><strong>Fuel needed: '+fmt(qty)+' '+(unit==="km"?"litres":"gallons")+'</strong><br>'+
        '<span style="color:var(--muted)">Trip cost: '+fmt(qty*price)+' · Cost per '+(unit==="km"?"km":"mile")+': '+fmt(qty*price/dist)+'</span></span></div>';
    };
    ["#fuel-dist","#fuel-mileage","#fuel-price","#fuel-unit"].forEach(function(s){
      var el=document.querySelector(s);if(el){el.addEventListener("input",fuelRun);el.addEventListener("change",fuelRun);}});
    var csSearch=document.querySelector("#cs-search");
    if(csSearch){
      csSearch.addEventListener("input",function(){
        var q=csSearch.value.trim().toLowerCase();
        document.querySelectorAll(".cs-row").forEach(function(row){
          row.style.display=(!q||row.textContent.toLowerCase().indexOf(q)>-1)?"":"none";});
        document.querySelectorAll(".cs-section").forEach(function(sec){
          var any=[].some.call(sec.querySelectorAll(".cs-row"),function(r){return r.style.display!=="none";});
          sec.style.display=any?"":"none";});
      });
      document.querySelectorAll(".cs-row").forEach(function(row){
        row.addEventListener("click",function(){
          var cmd=row.getAttribute("data-cmd");
          var done=function(){var st=document.querySelector("#cs-status");if(st)st.textContent="Copied: "+cmd;};
          if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(cmd).then(done,done);
          else done();
        });});
    }
    var wd=document.querySelector("#word-day");
    if(wd){
      var WORDS=[["prema", "ప్రేమ", "love", "నాకు నీపై ప్రేమ ఉంది — I have love for you"], ["sneham", "స్నేహం", "friendship", "మన స్నేహం గొప్పది — Our friendship is great"], ["katha", "కథ", "story", "ఒక కథ చెప్పు — Tell a story"], ["paata", "పాట", "song", "ఈ పాట బాగుంది — This song is good"], ["neeru", "నీరు", "water", "నీరు తాగండి — Drink water"], ["annam", "అన్నం", "rice / food", "అన్నం తిన్నావా? — Did you eat?"], ["illu", "ఇల్లు", "house", "మా ఇల్లు ఇక్కడే — Our house is here"], ["ooru", "ఊరు", "village / town", "మీ ఊరు ఏది? — Which is your town?"], ["amma", "అమ్మ", "mother", "అమ్మ ఇంట్లో ఉంది — Mother is at home"], ["nanna", "నాన్న", "father", "నాన్న ఆఫీసుకు వెళ్ళారు — Father went to office"], ["anna", "అన్న", "elder brother", "అన్న వచ్చాడు — Brother has come"], ["akka", "అక్క", "elder sister", "అక్క నవ్వింది — Sister smiled"], ["chelli", "చెల్లి", "younger sister", "చెల్లి చదువుతోంది — Sister is studying"], ["pillalu", "పిల్లలు", "children", "పిల్లలు ఆడుతున్నారు — Children are playing"], ["pusthakam", "పుస్తకం", "book", "పుస్తకం చదువు — Read the book"], ["vidya", "విద్య", "education", "విద్య గొప్పది — Education is great"], ["gnanam", "జ్ఞానం", "knowledge", "జ్ఞానం శక్తి — Knowledge is power"], ["dharmam", "ధర్మం", "righteousness", "ధర్మం గెలుస్తుంది — Righteousness wins"], ["sathyam", "సత్యం", "truth", "సత్యం చెప్పు — Tell the truth"], ["shanthi", "శాంతి", "peace", "శాంతి కావాలి — We need peace"], ["santhosham", "సంతోషం", "happiness", "నాకు సంతోషంగా ఉంది — I am happy"], ["navvu", "నవ్వు", "smile", "నవ్వు అందం — A smile is beauty"], ["aata", "ఆట", "game", "ఆట మొదలైంది — The game has started"], ["pani", "పని", "work", "పని అయిపోయింది — Work is done"], ["dabbulu", "డబ్బులు", "money", "డబ్బులు జాగ్రత్త — Be careful with money"], ["samayam", "సమయం", "time", "సమయం విలువైనది — Time is precious"], ["roju", "రోజు", "day", "ప్రతి రోజు కొత్తది — Every day is new"], ["nela", "నెల", "month", "ఈ నెల పండుగ — Festival this month"], ["udhayam", "ఉదయం", "morning", "శుభోదయం — Good morning"], ["sayantram", "సాయంత్రం", "evening", "సాయంత్రం కలుద్దాం — Let us meet in the evening"], ["rathri", "రాత్రి", "night", "శుభ రాత్రి — Good night"], ["velugu", "వెలుగు", "light", "వెలుగు వచ్చింది — Light has come"], ["cheekati", "చీకటి", "darkness", "చీకటిలో దీపం — A lamp in darkness"], ["suryudu", "సూర్యుడు", "sun", "సూర్యుడు ఉదయించాడు — The sun has risen"], ["chandrudu", "చంద్రుడు", "moon", "చంద్రుడు అందంగా ఉన్నాడు — The moon looks beautiful"], ["nakshatram", "నక్షత్రం", "star", "నక్షత్రం మెరుస్తోంది — The star is shining"], ["aakasham", "ఆకాశం", "sky", "ఆకాశం నీలంగా ఉంది — The sky is blue"], ["bhumi", "భూమి", "earth", "భూమి మన తల్లి — Earth is our mother"], ["samudram", "సముద్రం", "ocean", "సముద్రం పెద్దది — The ocean is vast"], ["nadhi", "నది", "river", "నది ప్రవహిస్తోంది — The river is flowing"], ["konda", "కొండ", "hill", "కొండ ఎత్తుగా ఉంది — The hill is tall"], ["chettu", "చెట్టు", "tree", "చెట్టు నీడ ఇస్తుంది — The tree gives shade"], ["puvvu", "పువ్వు", "flower", "పువ్వు వికసించింది — The flower bloomed"], ["pandu", "పండు", "fruit", "పండు తీపిగా ఉంది — The fruit is sweet"], ["vanta", "వంట", "cooking", "వంట రుచిగా ఉంది — The food is tasty"], ["ruchi", "రుచి", "taste", "రుచి బాగుంది — The taste is good"], ["teepi", "తీపి", "sweet", "తీపి ఎక్కువైంది — It became too sweet"], ["karam", "కారం", "spicy", "కారం ఘాటుగా ఉంది — It is very spicy"], ["uppu", "ఉప్పు", "salt", "ఉప్పు తక్కువైంది — Salt is less"], ["dhairyam", "ధైర్యం", "courage", "ధైర్యం ఉండాలి — One must have courage"], ["orpu", "ఓర్పు", "patience", "ఓర్పు గొప్ప గుణం — Patience is a great quality"], ["daya", "దయ", "kindness", "దయ చూపించు — Show kindness"], ["kshama", "క్షమ", "forgiveness", "క్షమ గొప్పది — Forgiveness is great"], ["namaskaram", "నమస్కారం", "greetings", "అందరికీ నమస్కారం — Greetings to all"], ["dhanyavadalu", "ధన్యవాదాలు", "thank you", "మీకు ధన్యవాదాలు — Thank you"], ["subhakankshalu", "శుభాకాంక్షలు", "best wishes", "జన్మదిన శుభాకాంక్షలు — Birthday wishes"], ["vijayam", "విజయం", "victory", "విజయం మనదే — Victory is ours"], ["prayatnam", "ప్రయత్నం", "effort", "ప్రయత్నం ఫలిస్తుంది — Effort bears fruit"], ["swapnam", "స్వప్నం", "dream", "నా స్వప్నం నెరవేరింది — My dream came true"], ["aasha", "ఆశ", "hope", "ఆశ ఉండాలి — There must be hope"], ["nammmakam", "నమ్మకం", "trust", "నమ్మకం ముఖ్యం — Trust is important"], ["bhaasha", "భాష", "language", "తెలుగు మన భాష — Telugu is our language"], ["samskruthi", "సంస్కృతి", "culture", "మన సంస్కృతి గొప్పది — Our culture is great"], ["panduga", "పండుగ", "festival", "పండుగ వచ్చింది — The festival has come"], ["pelli", "పెళ్ళి", "wedding", "పెళ్ళి శుభాకాంక్షలు — Wedding wishes"], ["puttinaroju", "పుట్టినరోజు", "birthday", "పుట్టినరోజు శుభాకాంక్షలు — Happy birthday"]];
      var now=new Date();
      var dayNum=Math.floor(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())/86400000);
      var idx=((dayNum%WORDS.length)+WORDS.length)%WORDS.length;
      var w=WORDS[idx];
      var opts=[w[2],WORDS[(idx+7)%WORDS.length][2],WORDS[(idx+19)%WORDS.length][2],WORDS[(idx+31)%WORDS.length][2]]
        .sort(function(x,y){return ((x.charCodeAt(0)+dayNum)%5)-((y.charCodeAt(0)+dayNum)%5);});
      var streak={count:0,last:""};
      try{streak=JSON.parse(localStorage.getItem("mv-word-streak")||'{"count":0,"last":""}');}catch(e){}
      var today=now.toISOString().slice(0,10);
      wd.innerHTML='<section class="block word-day-card"><div class="sec-head"><h2>Telugu Word of the Day</h2><span class="te">రోజుకో పదం</span></div>'+
        '<div class="wd-main"><div><div class="wd-word te">'+w[1]+'</div><div class="wd-trans">'+w[0]+' · '+w[2]+'</div>'+
        '<p class="prose">'+w[3]+'</p></div>'+
        '<button class="btn gold" type="button" id="wd-hear">Hear it</button></div>'+
        '<p class="desc" style="margin-top:14px">Quiz: what does <strong class="te">'+w[1]+'</strong> mean?'+
        (streak.count?' <span class="wd-streak">Streak: '+streak.count+' day'+(streak.count>1?"s":"")+'</span>':'')+'</p>'+
        '<div class="btn-row" id="wd-opts">'+opts.map(function(o){
          return '<button type="button" class="btn ghost" data-opt="'+o+'">'+o+'</button>';}).join("")+'</div>'+
        '<p class="desc" id="wd-status" role="status"></p></section>';
      document.querySelector("#wd-hear").addEventListener("click",function(){
        try{var u=new SpeechSynthesisUtterance(w[1]);u.lang="te-IN";speechSynthesis.speak(u);}catch(e){}
      });
      document.querySelector("#wd-opts").addEventListener("click",function(e){
        var pick=e.target.getAttribute&&e.target.getAttribute("data-opt");if(!pick)return;
        var st=document.querySelector("#wd-status");
        if(pick===w[2]){
          if(streak.last!==today){
            var yest=new Date(now.getTime()-86400000).toISOString().slice(0,10);
            streak.count=(streak.last===yest)?streak.count+1:1;streak.last=today;
            try{localStorage.setItem("mv-word-streak",JSON.stringify(streak));}catch(err){}
          }
          st.textContent="Correct! "+w[1]+" = "+w[2]+". Streak: "+streak.count+" day"+(streak.count>1?"s":"")+". Come back tomorrow for a new word.";
        }else{
          st.textContent="Not quite — try again.";
        }
      });
    }
  })();
    var ICONS={
      gift:'<rect x="3" y="8" width="18" height="4"/><path d="M5 12v9h14v-9M12 8v13M12 8a3 3 0 1 1 3-3c0 2-3 3-3 3zM12 8a3 3 0 1 0-3-3c0 2 3 3 3 3z"/>',
      flame:'<path d="M12 3c2 3.5 5 5.5 5 9a5 5 0 0 1-10 0c0-2 1-3.5 2-5 .5 1.2 1.2 2 2 2.5C10.8 7 11 5 12 3z"/><path d="M5 21h14"/>',
      star:'<path d="M12 3l2.7 5.6 6.1.8-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1L3.2 9.4l6.1-.8z"/>',
      shapes:'<circle cx="8" cy="8" r="4"/><rect x="13" y="13" width="8" height="8" rx="1"/><path d="M17 3l4 7H13z"/>',
      sparkles:'<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.9 2.6L22.5 18.5l-2.6.9L19 22l-.9-2.6-2.6-.9 2.6-.9z"/>',
      trophy:'<path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 5H4a3 3 0 0 0 3 5M17 5h3a3 3 0 0 1-3 5M12 14v4M8 21h8M10 18h4l.5 3h-5z"/>',
      palette:'<path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 2-2s-.5-1.5.5-2.5S17 16 19 15.5A9 9 0 0 0 12 3z"/><circle cx="7.5" cy="10.5" r="1" fill="currentColor"/><circle cx="12" cy="7.5" r="1" fill="currentColor"/><circle cx="16.5" cy="10.5" r="1" fill="currentColor"/>',
      gamepad:'<rect x="2" y="7" width="20" height="11" rx="5.5"/><path d="M7 11v4M5 13h4"/><circle cx="16" cy="11" r=".8" fill="currentColor"/><circle cx="18.5" cy="13.5" r=".8" fill="currentColor"/>',
      calculator:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8"/><circle cx="8.5" cy="12" r=".8" fill="currentColor"/><circle cx="12" cy="12" r=".8" fill="currentColor"/><circle cx="15.5" cy="12" r=".8" fill="currentColor"/><circle cx="8.5" cy="16" r=".8" fill="currentColor"/><circle cx="12" cy="16" r=".8" fill="currentColor"/><circle cx="15.5" cy="16" r=".8" fill="currentColor"/>',
      calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
      globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/>',
      play:'<circle cx="12" cy="12" r="9"/><path d="M10 8.5l6 3.5-6 3.5z" fill="currentColor" stroke="none"/>',
      search:'<circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21"/>',
      grid:'<rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="8" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/>'
    };
    var iconSvg=function(name){
      if(name==="letters")return '<span class="glyph">అ</span>';
      if(name==="numbers")return '<span class="glyph">123</span>';
      return '<svg viewBox="0 0 24 24" aria-hidden="true">'+(ICONS[name]||ICONS.sparkles)+"</svg>";};
    document.querySelectorAll("[data-icon]").forEach(function(el){
      el.innerHTML=iconSvg(el.getAttribute("data-icon"));});

    /* ---- kids words: fruits, vegetables, colors, body ---- */
    var playWord=function(key){
      var src=window.MV_WORDS_AUDIO&&window.MV_WORDS_AUDIO[key];
      if(!src)return;
      if(window.__wordAudio)window.__wordAudio.pause();
      window.__wordAudio=new Audio(src);
      window.__wordAudio.play().catch(function(){});
    };
    var wordGrid=function(gridId,list,prefix,swatch){
      var g=$(gridId);if(!g)return;
      g.innerHTML=list.map(function(s,i){
        var icon=swatch?'<span style="display:block;width:44px;height:44px;border-radius:50%;margin:0 auto 6px;background:'+s[3]+';border:2px solid var(--line)"></span>'
          :'<span style="font-size:2rem">'+s[0]+"</span>";
        return '<button type="button" class="alpha-card" data-key="'+prefix+i+'">'+icon+
          "<strong>"+s[1]+"</strong><small>"+s[2]+" 🔊</small></button>";}).join("");
      g.querySelectorAll("button").forEach(function(b){
        b.addEventListener("click",function(){playWord(b.getAttribute("data-key"));});});
    };
    wordGrid("#fruits-grid",[["🍎", "ఆపిల్", "Apple"], ["🍌", "అరటిపండు", "Banana"], ["🥭", "మామిడిపండు", "Mango"], ["🍇", "ద్రాక్ష", "Grapes"], ["🍊", "కమలా పండు", "Orange"], ["🍍", "అనాస పండు", "Pineapple"], ["🍉", "పుచ్చకాయ", "Watermelon"], ["🍋", "నిమ్మకాయ", "Lemon"], ["🥥", "కొబ్బరికాయ", "Coconut"], ["🍐", "బేరి పండు", "Pear"], ["🍓", "స్ట్రాబెర్రీ", "Strawberry"], ["🥝", "కివి", "Kiwi"]],"fr");
    wordGrid("#veg-grid",[["🥕", "క్యారెట్", "Carrot"], ["🍅", "టమాటా", "Tomato"], ["🥔", "బంగాళదుంప", "Potato"], ["🧅", "ఉల్లిపాయ", "Onion"], ["🍆", "వంకాయ", "Brinjal"], ["🥒", "దోసకాయ", "Cucumber"], ["🌽", "మొక్కజొన్న", "Corn"], ["🥦", "బ్రోకలీ", "Broccoli"], ["🎃", "గుమ్మడికాయ", "Pumpkin"], ["🌶️", "మిరపకాయ", "Chilli"], ["🥬", "ఆకుకూర", "Leafy greens"], ["🍠", "చిలగడదుంప", "Sweet potato"]],"vg");
    wordGrid("#colors-grid",[["🔴", "ఎరుపు", "Red", "#e63946"], ["🔵", "నీలం", "Blue", "#4361ee"], ["🟢", "ఆకుపచ్చ", "Green", "#2a9d8f"], ["🟡", "పసుపు", "Yellow", "#f4d35e"], ["🟠", "నారింజ", "Orange", "#ee964b"], ["🟣", "ఊదా", "Purple", "#7b2cbf"], ["🩷", "గులాబీ", "Pink", "#ef476f"], ["⚫", "నలుపు", "Black", "#222"], ["⚪", "తెలుపు", "White", "#f8f9fa"], ["🟤", "గోధుమ", "Brown", "#8d6e63"], ["🩶", "బూడిద", "Grey", "#adb5bd"], ["✨", "బంగారు", "Gold", "#d4af37"]],"co",true);
    wordGrid("#body-grid",[["👁️", "కన్ను", "Eye"], ["👂", "చెవి", "Ear"], ["👃", "ముక్కు", "Nose"], ["👄", "నోరు", "Mouth"], ["🦷", "పన్ను", "Tooth"], ["👅", "నాలుక", "Tongue"], ["💇", "జుట్టు", "Hair"], ["🧠", "మెదడు", "Brain"], ["❤️", "గుండె", "Heart"], ["✋", "చేయి", "Hand"], ["🦶", "కాలు", "Leg/Foot"], ["👆", "వేలు", "Finger"], ["💪", "భుజం", "Shoulder"], ["🦴", "ఎముక", "Bone"], ["🩸", "రక్తం", "Blood"], ["😊", "ముఖం", "Face"]],"bo");

    /* ---- daily slokam ---- */
    var SLOKAMS=[["వక్రతుండ మహాకాయ సూర్యకోటి సమప్రభ। నిర్విఘ్నం కురు మే దేవ సర్వకార్యేషు సర్వదా॥", "Ganesha — remover of obstacles; may all my works succeed without hindrance."], ["సరస్వతి నమస్తుభ్యం వరదే కామరూపిణి। విద్యారంభం కరిష్యామి సిద్ధిర్భవతు మే సదా॥", "Saraswati — goddess of learning; bless my studies with success."], ["గురుర్బ్రహ్మా గురుర్విష్ణుః గురుర్దేవో మహేశ్వరః। గురుః సాక్షాత్ పరబ్రహ్మ తస్మై శ్రీ గురవే నమః॥", "The guru is Brahma, Vishnu and Shiva — salutations to the teacher."], ["శాంతాకారం భుజగశయనం పద్మనాభం సురేశం। విశ్వాధారం గగనసదృశం మేఘవర్ణం శుభాంగం॥", "Vishnu — peaceful, resting on the serpent, sustainer of the universe."], ["కరాగ్రే వసతే లక్ష్మీః కరమధ్యే సరస్వతీ। కరమూలే తు గోవిందః ప్రభాతే కరదర్శనం॥", "Morning prayer — Lakshmi, Saraswati and Govinda reside in my palms."], ["ఓం త్ర్యంబకం యజామహే సుగంధిం పుష్టివర్ధనం। ఉర్వారుకమివ బంధనాన్మృత్యోర్ముక్షీయ మామృతాత్॥", "Mahamrityunjaya — Shiva, grant health and liberation from death."], ["యా దేవీ సర్వభూతేషు శక్తిరూపేణ సంస్థితా। నమస్తస్యై నమస్తస్యై నమస్తస్యై నమో నమః॥", "Devi — the goddess who resides as power in all beings, salutations."], ["మనోజవం మారుతతుల్యవేగం జితేంద్రియం బుద్ధిమతాం వరిష్ఠం। వాతాత్మజం వానరయూథముఖ్యం శ్రీరామదూతం శరణం ప్రపద్యే॥", "Hanuman — swift as mind and wind, messenger of Rama, I take refuge."], ["అసతో మా సద్గమయ। తమసో మా జ్యోతిర్గమయ। మృత్యోర్మా అమృతం గమయ॥", "Lead me from untruth to truth, darkness to light, death to immortality."], ["సర్వే భవంతు సుఖినః సర్వే సంతు నిరామయాః। సర్వే భద్రాణి పశ్యంతు మా కశ్చిద్దుఃఖభాగ్భవేత్॥", "May all be happy, healthy, and free from sorrow."], ["కర్మణ్యేవాధికారస్తే మా ఫలేషు కదాచన। మా కర్మఫలహేతుర్భూర్మా తే సంగోఽస్త్వకర్మణి॥", "Gita — you have right to action alone, never to its fruits."], ["ఓం సహ నావవతు। సహ నౌ భునక్తు। సహ వీర్యం కరవావహై॥", "May we be protected together, nourished together, grow strong together."], ["లోకాః సమస్తాః సుఖినో భవంతు॥", "May all beings in all worlds be happy."], ["శుభం కరోతి కల్యాణం ఆరోగ్యం ధనసంపదా। శత్రుబుద్ధి వినాశాయ దీపజ్యోతిర్నమోఽస్తు తే॥", "Evening lamp prayer — light brings auspiciousness, health and prosperity."]];
    var slIdx=Math.floor(Date.now()/86400000)%SLOKAMS.length;
    var slShow=function(){
      if(!$("#slokam-te"))return;
      $("#slokam-te").textContent=SLOKAMS[slIdx][0];
      $("#slokam-en").textContent=SLOKAMS[slIdx][1];
    };
    if($("#slokam-te")){slShow();
      $("#slokam-next").addEventListener("click",function(){
        slIdx=(slIdx+1)%SLOKAMS.length;slShow();});
      $("#slokam-hear").addEventListener("click",function(){
        var play=function(){
          var src=window.MV_WORDS_AUDIO&&window.MV_WORDS_AUDIO["sl"+slIdx];
          if(!src)return false;
          if(window.__wordAudio)window.__wordAudio.pause();
          window.__wordAudio=new Audio(src);
          window.__wordAudio.play().catch(function(){});
          return true;};
        if(play())return;
        var sc=document.createElement("script");
        sc.src="words-audio.js?v=20261221zz";sc.onload=play;
        document.body.appendChild(sc);});}

    /* ---- organize: grouped categories + filter chips + search ---- */
    var ORGANIZE={
      play:{cats:[["all","grid","All"],["create","palette","Create"],["games","gamepad","Games"],["telugu","letters","Telugu"],["useful","calculator","Useful"]],
        map:{"greeting-tool":"create","name-tool":"create","wallpaper-tool":"create",
        "quiz-tool":"games","riddle-tool":"games","wordsearch-tool":"games","tambola-tool":"games",
        "antakshari-tool":"games","twister-tool":"games",
        "meaning-tool":"telugu","proverb-tool":"telugu","typing-tool":"telugu","slokam-tool":"telugu",
        "converter-tool":"useful","timeconv-tool":"useful","spice-tool":"useful",
        "numerology-tool":"useful","birthday-tool":"useful","emi-tool":"useful","fuel-tool":"useful"},
        labels:{create:["palette","Create"],games:["gamepad","Games"],telugu:["letters","Telugu"],useful:["calculator","Useful"]}},
      kids:{cats:[["all","grid","All"],["letters","letters","Letters"],["numbers","numbers","Numbers"],["words","globe","Words"]],
        map:{vowels:"letters",consonants:"letters",guninthalu:"letters",worksheet:"letters",
        numbers:"numbers",tables:"numbers",shapes:"words",family:"words",fruits:"words",vegetables:"words",colors:"words",body:"words"},
        labels:{letters:["letters","Letters"],numbers:["numbers","Numbers"],words:["globe","Words"]}}
    };
    var orgCfg=ORGANIZE[page];
    if(orgCfg){
      var items=Object.keys(orgCfg.map).map(function(id){return document.getElementById(id);})
        .filter(Boolean);
      if(items.length){
        var parent=items[0].parentNode;
        var anchor=items[0];
        /* reorder items grouped by category */
        var order=orgCfg.cats.map(function(c){return c[0];}).filter(function(c){return c!=="all";});
        var sorted=items.slice().sort(function(x,y){
          return order.indexOf(orgCfg.map[x.id])-order.indexOf(orgCfg.map[y.id]);});
        sorted.forEach(function(el){parent.appendChild(el);});
        /* group headers */
        var heads={};
        order.forEach(function(cat){
          var first=sorted.filter(function(el){return orgCfg.map[el.id]===cat;})[0];
          if(!first)return;
          var h=document.createElement("div");
          h.className="cat-head";h.setAttribute("data-cat-head",cat);
          var count=sorted.filter(function(el){return orgCfg.map[el.id]===cat;}).length;
          h.innerHTML=iconSvg(orgCfg.labels[cat][0])+"<h2>"+orgCfg.labels[cat][1]+"</h2><span>"+count+" tools</span>";
          parent.insertBefore(h,first);heads[cat]=h;
        });
        /* chips + search */
        var bar=document.createElement("div");
        bar.innerHTML='<div class="field" style="margin-bottom:6px"><label for="tool-search">Find a tool</label>'+
          '<input type="text" id="tool-search" placeholder="Type tool name… e.g. greeting, quiz, spice"></div>'+
          '<div class="cat-chips" role="group" aria-label="Tool categories">'+
          orgCfg.cats.map(function(c){
            return '<button type="button" data-cat="'+c[0]+'"'+(c[0]==="all"?' class="active"':"")+">"+iconSvg(c[1])+c[2]+"</button>";
          }).join("")+"</div>";
        var idxNav=document.querySelector(".tool-index");
        if(idxNav&&idxNav.parentNode)idxNav.parentNode.insertBefore(bar,idxNav.nextSibling);
        else parent.insertBefore(bar,heads[order[0]]||sorted[0]);
        var activeCat="all";
        var applyFilter=function(){
          var q=($("#tool-search").value||"").toLowerCase().trim();
          sorted.forEach(function(el){
            var catOk=activeCat==="all"||orgCfg.map[el.id]===activeCat;
            var qOk=!q||el.textContent.toLowerCase().includes(q);
            el.style.display=(catOk&&qOk)?"":"none";
          });
          order.forEach(function(cat){
            if(!heads[cat])return;
            var any=sorted.some(function(el){
              return orgCfg.map[el.id]===cat&&el.style.display!=="none";});
            heads[cat].style.display=any?"":"none";
          });
        };
        bar.querySelectorAll("[data-cat]").forEach(function(btn){
          btn.addEventListener("click",function(){
            activeCat=btn.getAttribute("data-cat");
            bar.querySelectorAll("[data-cat]").forEach(function(b){
              b.classList.toggle("active",b===btn);});
            applyFilter();
          });});
        $("#tool-search").addEventListener("input",applyFilter);
        /* deep links: show target even if filtered */
        var showHash=function(){
          if(!location.hash)return;
          var el=document.getElementById(location.hash.slice(1));
          if(el&&orgCfg.map[el.id]){
            activeCat="all";$("#tool-search").value="";
            bar.querySelectorAll("[data-cat]").forEach(function(b){
              b.classList.toggle("active",b.getAttribute("data-cat")==="all");});
            applyFilter();
            setTimeout(function(){el.scrollIntoView({behavior:"smooth",block:"start"});},60);
          }};
        window.addEventListener("hashchange",showHash);
        if(location.hash)setTimeout(showHash,120);
      }
    }


})();
