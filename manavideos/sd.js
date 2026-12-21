/* Structured data for search engines (injected JSON-LD). */
(function () {
  var base = "https://manavideos.com";
  var org = {
    "@type": "Organization",
    "@id": base + "/#org",
    "name": "Mana Videos",
    "url": base + "/",
    "logo": base + "/icon-512.png",
    "slogan": "Watch · Learn · Play",
    "sameAs": [
      "https://www.instagram.com/manavideos_official/",
      "https://www.instagram.com/manavideos_kathalu/",
      "https://www.instagram.com/manavideos_history/",
      "https://www.instagram.com/manavideos_horoscope/",
      "https://www.instagram.com/manavideos_music/",
      "https://www.instagram.com/manavideos_kitchen/",
      "https://www.instagram.com/manavideos_beauty/",
      "https://www.instagram.com/manavideos_automotive/",
      "https://www.instagram.com/manavideos_devops/",
      "https://www.instagram.com/manavideos_dj/"
    ]
  };
  var graph = [org];
  var page = document.body.getAttribute("data-page") || "";
  var path = location.pathname.replace(/\/$/, "") || "/";
  if (page === "home") {
    graph.push({
      "@type": "WebSite", "@id": base + "/#site", "url": base + "/",
      "name": "Mana Videos", "publisher": { "@id": base + "/#org" },
      "inLanguage": ["te", "en"]
    });
  } else if (page === "channel") {
    var chId = document.body.getAttribute("data-channel");
    var ch = (window.MV_CHANNELS || []).filter(function (c) { return c.id === chId; })[0];
    if (ch) {
      graph.push({
        "@type": "CollectionPage", "url": base + path,
        "name": ch.name + " — Mana Videos",
        "description": ch.tagline,
        "isPartOf": { "@id": base + "/#site" },
        "about": { "@type": "Organization", "name": ch.name,
          "sameAs": "https://www.instagram.com/" + ch.handle + "/" }
      });
      (ch.videos || []).forEach(function (v) {
        graph.push({
          "@type": "VideoObject",
          "name": v.title || ch.name,
          "description": ch.tagline + " — @" + ch.handle,
          "thumbnailUrl": "https://www.instagram.com/p/" + v.reel + "/media/?size=l",
          "embedUrl": "https://www.instagram.com/reel/" + v.reel + "/embed",
          "url": base + "/watch?channel=" + ch.id + "&v=" + v.reel,
          "publisher": { "@id": base + "/#org" },
          "inLanguage": ch.id === "devops" ? "en" : "te"
        });
      });
    }
  } else if (page === "calendar" && window.MV_CALENDAR_2027) {
    graph.push({
      "@type": "ItemList", "url": base + "/calendar",
      "name": "2027 Telugu Calendar — Festivals",
      "itemListElement": window.MV_CALENDAR_2027.filter(function (f) { return f[4]; })
        .map(function (f, i) {
          return { "@type": "ListItem", "position": i + 1,
            "item": { "@type": "Event", "name": f[1] + " 2027",
              "startDate": f[0], "eventAttendanceMode": "https://schema.org/OfflineEventAttendanceMode",
              "location": { "@type": "Place", "name": "Telangana & Andhra Pradesh, India" } } };
        })
    });
  } else {
    graph.push({
      "@type": "WebPage", "url": base + path,
      "name": document.title, "isPartOf": { "@id": base + "/#site" },
      "publisher": { "@id": base + "/#org" }
    });
  }
  var s = document.createElement("script");
  s.type = "application/ld+json";
  s.textContent = JSON.stringify({ "@context": "https://schema.org", "@graph": graph });
  document.head.appendChild(s);

  if(page==="home"){
    out.push({"@context":"https://schema.org","@type":"FAQPage","mainEntity":[
      {"@type":"Question","name":"What is Mana Videos?","acceptedAnswer":{"@type":"Answer","text":"Mana Videos is a Telugu entertainment family of Instagram channels — kids stories, history, horoscope, music, kitchen, beauty, automotive and DevOps. Watch free at manavideos.com, no login needed."}},
      {"@type":"Question","name":"Where can I find the 2027 Telugu calendar and muhurtham dates?","acceptedAnswer":{"@type":"Answer","text":"manavideos.com/calendar has the full 2027 Telugu calendar with festivals, vratams, India and USA holidays, and pelli muhurtham dates, with downloads for your phone calendar."}},
      {"@type":"Question","name":"Is manavideos.com free?","acceptedAnswer":{"@type":"Answer","text":"Yes. All videos and tools — greeting maker, kids Telugu learning, quiz, name meanings, daily slokam — are free with no login."}},
      {"@type":"Question","name":"Where is USA Telugu news?","acceptedAnswer":{"@type":"Answer","text":"USA Telugu news is on the sister site manavideosmedia.com. manavideos.com is for watching, learning and playing."}}
    ]});
  }
})();
