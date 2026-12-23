#!/usr/bin/env python3
"""
Mana Videos Media website sync — pulls new Instagram reels/posts into the website.
Runs via cron; does NOT touch the Instagram publishing schedule.

Reads new content from:
  ~/workspace/manavideos_reel/run_*/  (reel runs: caption.txt, SOURCES.md, publish_result.txt)
  ~/workspace/manavideos_post/*/      (static posts: caption.txt, *_1080x1350.png, sources.txt)

Generates article pages, updates stories.html + index.html + sitemap.xml,
pushes to GitHub (Cloudflare Pages auto-deploys).

State: ~/workspace/manavideosmedia-website/.sync_state.json
"""
import json, os, re, sys, shutil, subprocess, base64, io, html as htmlmod, fcntl
from datetime import datetime
from pathlib import Path
from PIL import Image

SITE = Path.home() / "workspace" / "manavideosmedia-website"
REEL_DIR = Path.home() / "workspace" / "manavideos_reel"
POST_DIR = Path.home() / "workspace" / "manavideos_post"
STATE_FILE = SITE / ".sync_state.json"
ARTICLES_DIR = SITE / "articles"
esc = lambda t: htmlmod.escape(str(t), quote=True)

# Category keywords for auto-classification
CATEGORY_RULES = [
    ("visa", ["visa", "h-1b", "h1b", "uscis", "perm", "green card", "immigration", "deport"]),
    ("politics", ["election", "senate", "congress", "vote", "midterm", "khanna", "jayapal", "bill", "trump", "biden"]),
    ("nri", ["flight", "nri", "diaspora", "india-us", "direct", "hyderabad", "chennai"]),
    ("community", []),  # default
]
CATEGORY_LABELS = {
    "visa": "Visa & Immigration",
    "politics": "Politics",
    "nri": "NRI Hub",
    "community": "Community News",
}
TE_SUBS = {
    "visa": "వీసా & ఇమ్మిగ్రేషన్ వార్తలు",
    "politics": "రాజకీయ వార్తలు",
    "nri": "ఎన్నారై వార్తలు",
    "community": "కమ్యూనిటీ వార్తలు",
}

# Category landing pages (2026-12-18): indexable /visa, /community,
# /politics, /nri-hub pages (nav/footer used to point at the Stories
# filter, stories.html?cat=... — not indexable per category).
# build_category_pages() regenerates them on every sync from the same
# multi-tag classification update_archive() uses, so membership always
# matches the Stories/Archive filters.
CATEGORY_PAGES = {
    "visa": {
        "slug": "visa",
        "title": "Visa & Immigration News for Telugu America",
        "description": "H-1B, H-4, green card, PERM and USCIS updates that affect Telugu families in the USA — latest visa and immigration news from Mana Videos Media.",
        "intro": "H-1B, H-4, green card, PERM and USCIS updates that affect Telugu families in the USA, newest first.",
    },
    "community": {
        "slug": "community",
        "title": "Telugu Community News in the USA",
        "description": "Telugu community news across America — events, achievements, safety updates and stories from our people, from Mana Videos Media.",
        "intro": "Events, achievements, safety updates and stories from the Telugu community across America, newest first.",
    },
    "politics": {
        "slug": "politics",
        "title": "US Politics News for Telugu America",
        "description": "US politics that matters to Telugu America — Congress, elections, bills and policy changes, explained plainly by Mana Videos Media.",
        "intro": "Congress, elections, bills and policy changes that matter to Telugu America, newest first.",
    },
    "nri": {
        "slug": "nri-hub",
        "title": "NRI Hub — India-US News for Telugu Families",
        "description": "India-US travel, flights, consular updates and diaspora news for Telugu families, from Mana Videos Media.",
        "intro": "India-US travel, flights, consular updates and diaspora news for Telugu families, newest first.",
    },
}

def load_state():
    if STATE_FILE.exists():
        return json.loads(STATE_FILE.read_text())
    return {"synced_reels": [], "synced_posts": []}

# Pictographic emojis (from Instagram captions) never reach the website:
# the site is text + typography only (user, 2026-11-28).
_EMOJI_RE = re.compile(r"[\U0001F000-\U0001FAFF\uFE0F\u20E3\u2705\u2728\u26A0\u26A1\u2600]")


def strip_emojis(s):
    return _EMOJI_RE.sub("", s)


def save_state(state):
    STATE_FILE.write_text(json.dumps(state, indent=2))


def article_is_live(slug):
    """Ground-truth check: does the live site serve this article's real
    headline? Cloudflare serves a generic fallback page for articles that
    never reached the repo, so a missing headline means NOT live."""
    import html as ihtml
    import urllib.request
    fp = ARTICLES_DIR / f"{slug}.html"
    if not fp.exists():
        return False
    m1 = re.search(r'<h1[^>]*>(.*?)</h1>', fp.read_text(), re.DOTALL)
    if not m1:
        return False
    headline = ihtml.unescape(re.sub(r'<[^>]+>', '', m1.group(1))).strip()
    if not headline:
        return False
    try:
        req = urllib.request.Request(
            f"https://www.manavideosmedia.com/articles/{slug}",
            headers={"User-Agent": "manavideos-sync-parity/1.0"})
        with urllib.request.urlopen(req, timeout=20) as resp:
            body = resp.read().decode("utf-8", "ignore")
    except Exception:
        return False
    return headline[:60] in ihtml.unescape(body)


def find_stranded_articles(state, exclude_slugs=()):
    """PARITY CHECK (2026-11-28, user-approved reliability fix): a locally
    built article that never reached the repo is stranded — sync_posts'
    retry-safety skip can mark a post synced without its file ever being
    pushed, and a run dying mid-push strands the rest. Verify every
    not-yet-verified local article against the live site and return
    (recovery, verified): recovery = [{'slug': ...}] to push this run;
    verified = slugs confirmed live, recorded in state so each article
    is checked only once."""
    live = set(state.get("live_articles", []))
    recovery, verified = [], []
    for fp in sorted(ARTICLES_DIR.glob("*.html")):
        slug = fp.stem
        if slug in live or slug in exclude_slugs:
            continue
        if article_is_live(slug):
            live.add(slug)
            verified.append(slug)
        else:
            recovery.append({"slug": slug})
    state["live_articles"] = sorted(live)
    return recovery, verified

def classify(text):
    t = text.lower()
    for cat, keywords in CATEGORY_RULES:
        if any(re.search(r'(?<![a-z0-9])' + re.escape(k) + r'(?![a-z0-9])', t) for k in keywords):
            return cat
    return "community"

def classify_all(text):
    """Every category whose keyword rules match, in CATEGORY_RULES order
    (multi-tag support, 2026-11-28). classify() returns only the first
    match; this returns all of them. Empty list when nothing matches —
    callers fall back to "community"."""
    t = text.lower()
    cats = []
    for cat, keywords in CATEGORY_RULES:
        if not keywords:
            continue
        if any(re.search(r'(?<![a-z0-9])' + re.escape(k) + r'(?![a-z0-9])', t) for k in keywords):
            cats.append(cat)
    return cats

def slugify(text):
    s = re.sub(r'[^a-z0-9]+', '-', text.lower()).strip('-')
    return s[:60]

def _norm_headline(text):
    """Full-headline identity key (2026-12-18 slug-collision fix).

    Retry-safety must compare the WHOLE headline, never the 60-char
    truncated slug: different headlines sharing a 60-char prefix
    (China quake toll 39 vs toll 61) slugify identically, so the old
    slug comparison silently skipped the newer post as a 'duplicate'
    and it never got an article. Alphanumeric-only, entity-decoded.
    """
    import html as _html
    return re.sub(r'[^a-z0-9]+', '', _html.unescape(text).lower())

def parse_reel_caption(caption):
    """Extract story bullets from a reel caption. Returns (title_date, stories)."""
    lines = caption.strip().split('\n')
    # First line is like "Friday Evening, Oct 16 — USA Telugu News Roundup 🇺🇸📰"
    header = lines[0] if lines else "USA Telugu News Roundup"
    stories = []
    for line in lines[1:]:
        line = line.strip()
        if not line or line.startswith('@') or line.startswith('#'):
            continue
        # Story bullets start with emoji
        if len(line) > 10:
            # Strip leading emoji
            clean = re.sub(r'^[^\w]+', '', line).strip()
            if clean:
                stories.append(clean)
    return header, stories

def save_webp(img_bytes, name, max_w=None, quality=72):
    """Save image bytes as images/<name>.webp (optionally resized). Returns name."""
    try:
        im = Image.open(io.BytesIO(img_bytes)).convert("RGB")
        if max_w and im.width > max_w:
            im = im.resize((max_w, int(im.height * max_w / im.width)), Image.LANCZOS)
        out = SITE / "images" / name
        out.parent.mkdir(parents=True, exist_ok=True)
        im.save(out, "WEBP", quality=quality)
        return name
    except Exception:
        return None


def reel_cover_thumb(run_dir, slug):
    """Build images/<slug>-thumb.webp from a reel run's cover. Returns filename or None."""
    cover = run_dir / "cover-1080x1920.png"
    if not cover.exists():
        cands = sorted(run_dir.glob("*cover*.png")) + sorted(run_dir.glob("*cover*.jpg"))
        if not cands:
            return None
        cover = cands[0]
    target = SITE / "images" / f"{slug}-thumb.webp"
    if target.exists():
        return target.name
    return save_webp(cover.read_bytes(), f"{slug}-thumb.webp", max_w=480, quality=68)


def webp_b64(img_bytes, max_w=None, quality=60):
    """Base64 WebP payload (no data: prefix) for inlining. None on failure.
    2026-11-27 (revised): the GitHub push tool carries text only and per-file
    binary uploads each need a user approval, so images are inlined as WebP —
    roughly half the bytes of the old JPEG inlining."""
    try:
        im = Image.open(io.BytesIO(img_bytes)).convert("RGB")
        if max_w and im.width > max_w:
            im = im.resize((max_w, int(im.height * max_w / im.width)), Image.LANCZOS)
        buf = io.BytesIO()
        im.save(buf, "WEBP", quality=quality)
        return base64.b64encode(buf.getvalue()).decode()
    except Exception:
        return None


def _cover_path(run_dir):
    cover = run_dir / "cover-1080x1920.png"
    if cover.exists():
        return cover
    cands = sorted(run_dir.glob("*cover*.png")) + sorted(run_dir.glob("*cover*.jpg"))
    return cands[0] if cands else None


def cover_thumb_b64(run_dir):
    """Card thumb from a reel cover: 16:9 band crop, 240x135 WebP, base64."""
    cover = _cover_path(run_dir)
    if not cover:
        return None
    try:
        im = Image.open(cover).convert("RGB")
        w, h = im.size
        bh = int(w * 9 / 16)
        y0 = min(max(0, (h - bh) // 2 - int(h * 0.08)), h - bh)
        im = im.crop((0, y0, w, y0 + bh)).resize((200, 113), Image.LANCZOS)
        buf = io.BytesIO()
        im.save(buf, "WEBP", quality=38)
        return base64.b64encode(buf.getvalue()).decode()
    except Exception:
        return None


def cover_card_b64(run_dir):
    """Homepage reel-card image from a reel cover: 360w WebP, base64."""
    cover = _cover_path(run_dir)
    if not cover:
        return None
    return webp_b64(cover.read_bytes(), max_w=260, quality=45)


def get_reel_url(run_dir):
    """Find the published Instagram reel URL."""
    pr = run_dir / "publish_result.txt"
    if pr.exists():
        text = pr.read_text()
        m = re.search(r'https://www\.instagram\.com/reel/[\w-]+/?', text)
        if m:
            return m.group(0)
    return None

def get_post_url(post_dir):
    # publish_result.txt is the canonical marker, but the daily-post job
    # stopped writing it on 2026-12-11 (Dec 11-15 statics were live on
    # Instagram yet silently skipped here). Fall back to the other
    # publish-evidence files that job does write: publish_manifest.json
    # (state live + url) and verify_raw.txt (post-publish verification
    # fetch containing the live post URL).
    for name in ("publish_result.txt", "publish_manifest.json", "verify_raw.txt"):
        pr = post_dir / name
        if pr.exists():
            text = pr.read_text(errors="ignore")
            m = re.search(r'https://www\.instagram\.com/p/[\w-]+/?', text)
            if m:
                return m.group(0)
    return None


def crop_post_graphic(graphic_path):
    """
    Crop the photo section from a 1080x1350 post graphic.
    Returns base64 JPEG of the cropped image (photos + English labels, no Telugu text, watermark included).
    Pattern approved by user 2026-10-17: simple crop from the post, like the sample.
    """
    try:
        img = Image.open(graphic_path)
        w, h = img.size
        # Photo section is generally in the middle: crop y=35% to y=70%
        # This captures photos + English name labels, excludes header and Telugu text at bottom
        # Also excludes body text below the labels
        y1 = int(h * 0.35)
        y2 = int(h * 0.70)
        # Leave side margins
        x1 = int(w * 0.04)
        x2 = int(w * 0.96)
        cropped = img.crop((x1, y1, x2, y2))
        # Resize if too large
        if cropped.width > 900:
            ratio = 900 / cropped.width
            cropped = cropped.resize((900, int(cropped.height * ratio)), Image.LANCZOS)
        buf = io.BytesIO()
        cropped.save(buf, format='JPEG', quality=80, optimize=True)
        return base64.b64encode(buf.getvalue()).decode()
    except Exception as e:
        print(f"Crop failed for {graphic_path}: {e}")
        return None


def get_related_stories_html(current_slug, category, limit=3):
    """Generate Related Stories section HTML for static posts."""
    import re as _re
    related = []
    for f in sorted(ARTICLES_DIR.glob("*.html"), reverse=True):
        slug = f.stem
        if slug == current_slug:
            continue
        # Skip roundups for related (or include them? User said related from same category)
        # Let's include all, but prioritize same category
        try:
            html = f.read_text(encoding='utf-8')
            # Extract category from pill
            m = _re.search(r'<span class="pill">([^<]+)', html)
            cat = m.group(1).strip() if m else ""
            # Extract headline
            hm = _re.search(r'<h1>([^<]+)', html)
            headline = hm.group(1).strip() if hm else slug
            # Extract date
            dm = _re.search(r'<div class="meta"><span>([^<]+)', html)
            date = dm.group(1).strip() if dm else ""
            related.append((slug, headline, date, cat))
        except:
            continue
        if len(related) >= 20:  # Scan enough to find same-category
            break
    
    # Prioritize same category
    cat_label = CATEGORY_LABELS.get(category, category)
    same_cat = [r for r in related if r[3] == cat_label]
    others = [r for r in related if r[3] != cat_label]
    picked = (same_cat + others)[:limit]
    
    if not picked:
        return ""
    
    cards = ""
    for slug, headline, date, cat in picked:
        cards += f"""      <a href="{slug}.html" class="related-card">
        <span class="related-cat">{cat}</span>
        <span class="related-title">{headline}</span>
        <span class="related-date">{date}</span>
      </a>
"""
    
    return f"""      <div class="related-stories">
        <h3>Related Stories</h3>
        <div class="related-grid">
{cards}        </div>
      </div>"""

def article_structured_data(slug, headline, date_str, cat_label):
    """JSON-LD graph (NewsArticle + BreadcrumbList) for article pages."""
    import json as _j
    from datetime import datetime as _dt
    iso_date = None
    for _fmt in ("%Y-%m-%d", "%m/%d/%Y"):
        try:
            iso_date = _dt.strptime(str(date_str).strip(), _fmt).strftime("%Y-%m-%d")
            break
        except Exception:
            pass
    url = f"https://manavideosmedia.com/articles/{slug}"
    org = {"@type": "NewsMediaOrganization",
           "@id": "https://manavideosmedia.com/#organization",
           "name": "Mana Videos Media", "url": "https://manavideosmedia.com/",
           "logo": {"@type": "ImageObject",
                    "url": "https://manavideosmedia.com/og-image.png"},
           "sameAs": ["https://www.instagram.com/manavideos_media"]}
    art = {"@type": "NewsArticle", "@id": url + "#article",
           "mainEntityOfPage": {"@type": "WebPage", "@id": url},
           "headline": headline[:110], "url": url,
           "author": {"@type": "Organization", "name": "Mana Videos Media",
                      "url": "https://manavideosmedia.com/"},
           "publisher": org,
           "image": ["https://manavideosmedia.com/og-image.png"],
           "inLanguage": ["en", "te"], "articleSection": cat_label}
    if iso_date:
        art["datePublished"] = iso_date
        art["dateModified"] = iso_date
    crumb = {"@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": 1, "name": "Home",
         "item": "https://manavideosmedia.com/"},
        {"@type": "ListItem", "position": 2, "name": "All Stories",
         "item": "https://manavideosmedia.com/stories"},
        {"@type": "ListItem", "position": 3, "name": headline[:110],
         "item": url}]}
    return _j.dumps({"@context": "https://schema.org",
                     "@graph": [art, crumb]}, ensure_ascii=False)


def reading_minutes(text):
    """Reading time from actual body words (~200 wpm), min 1."""
    words = len(re.findall(r"\S+", re.sub(r"<[^>]+>", " ", text or "")))
    return max(1, round(words / 200))

def article_template(slug, headline, te_sub, date_str, read_min, category, body_paras, extra_html="", image_html="", reel_url=None, related_html=""):
    cat_label = CATEGORY_LABELS[category]
    import json as _js
    headline_json = _js.dumps(headline)
    structured_json = article_structured_data(slug, headline, date_str, cat_label)
    # Build article body section - with reel sidebar for roundups, related stories for static posts
    # Ad banner HTML for roundups (inside article column, below stories)
    ad_banner_html = """
      <div class="ad-slot">
        <a href="https://www.vihatom.com" target="_blank" rel="noopener">
          <img src="../images/vihatom-ad-800x400.jpg" alt="Vihatom - Roasted, never fried. Crunchy makhana snacks, six flavours, from Rs 199. Shop at www.vihatom.com" style="width:100%;height:auto;border-radius:8px;">
        </a>
      </div>"""

    if reel_url:
        # Roundup: two-column layout with reel sidebar
        # Parse edition and date from slug (e.g., roundup-2026-10-17-morning)
        import re as _re
        from datetime import datetime as _dt
        m = _re.match(r'roundup-(\d{4})-(\d{2})-(\d{2})-(morning|evening)', slug)
        if m:
            edition = m.group(4).capitalize() + " Edition"
            date_obj = _dt(int(m.group(1)), int(m.group(2)), int(m.group(3)))
            date_lbl = date_obj.strftime("%b %d").replace(" 0", " ")
        else:
            edition, date_lbl = "Edition", date_str
        article_body_section = f"""<style>@media (max-width: 900px) {{ .article-page .container .article-with-reel {{ grid-template-columns: 1fr !important; }} .reel-sidebar-sticky {{ position: static !important; max-height: none !important; }} }}</style><div class="article-with-reel" style="display:grid;grid-template-columns:1fr 360px;gap:32px;align-items:start;width:100%;">
        <div class="article-body">
{body_paras}
{extra_html}
{ad_banner_html}
        </div>
        <aside class="reel-sidebar" style="min-width:0;">
          <div class="reel-sidebar-sticky" style="position:sticky;top:20px;max-height:calc(100vh - 40px);overflow-y:auto;">
            <h3>Watch: {edition} &bull; {date_lbl}</h3>
            <blockquote class="instagram-media" data-instgrm-permalink="{reel_url}" data-instgrm-version="14"></blockquote>
          </div>
        </aside>
        <script>
        (function () {{
          var el = document.querySelector('.reel-sidebar .instagram-media');
          if (!el) return;
          var done = false;
          function load() {{
            if (done) return; done = true;
            var sc = document.createElement('script');
            sc.async = true; sc.src = 'https://www.instagram.com/embed.js';
            document.body.appendChild(sc);
          }}
          if ('IntersectionObserver' in window) {{
            var io = new IntersectionObserver(function (es) {{
              es.forEach(function (e) {{ if (e.isIntersecting) {{ load(); io.disconnect(); }} }});
            }}, {{ rootMargin: '600px' }});
            io.observe(el);
            setTimeout(load, 6000);
          }} else {{ load(); }}
        }})();
        </script>
      </div>"""
    else:
        # Static post: single column + related stories
        article_body_section = f"""<div class="article-body">
{body_paras}
{extra_html}
      </div>
{related_html}"""

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>{headline} — Mana Videos Media</title>
  <meta name="description" content="{headline}">
  <link rel="canonical" href="https://manavideosmedia.com/articles/{slug}.html">
  <meta property="og:type" content="article">
  <meta property="og:title" content="{headline}">
  <meta property="og:description" content="{headline}">
  <meta property="og:url" content="https://manavideosmedia.com/articles/{slug}.html">
  <meta property="og:site_name" content="Mana Videos Media">
  <meta property="og:image" content="https://manavideosmedia.com/og-image.png">
  <meta property="article:published_time" content="{date_str}">
  <script type="application/ld+json">
  {structured_json}
  </script>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Telugu:wght@400;600;700;800&family=Noto+Sans:wght@400;600;700;800&display=swap" rel="stylesheet">
  <script>try{{var _t=localStorage.getItem('mvThemeChoice');document.documentElement.dataset.theme=(_t==='light'?'light':'dark');if(localStorage.getItem('mvLite')==='1')document.documentElement.classList.add('mv-lite');}}catch(e){{document.documentElement.dataset.theme='dark';}}</script>
  <link rel="stylesheet" href="../styles.css?v=20261223a">
  <script defer src="https://cloud.umami.is/script.js" data-website-id="057a8fb0-a6cb-489c-868d-18291b14028d"></script>
  <link rel="manifest" href="/manifest.json">
  <meta name="theme-color" content="#0a1628">
  <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
</head>
<body>
<!-- AUTO-GENERATED by website sync. Source: Instagram @manavideos_media -->

<div class="topbar">
  <div class="container">
    <span class="date">{date_str}</span>
    <span class="social">
      <a href="https://www.instagram.com/manavideos_media" target="_blank" rel="noopener">Instagram</a>
      <a href="../contact.html">Contact</a>
    </span>
  </div>
</div>

<header class="brandbar">
  <div class="container">
    <div class="logo"><span class="brand-logo-img"></span>MANA VIDEOS <span class="gold">MEDIA</span></div>
    <div class="tagline">USA Telugu News, Every Morning &amp; Evening &nbsp;•&nbsp; <span class="te">అమెరికా తెలుగు వార్తలు</span></div>
  </div>
</header>

<nav class="mainnav" aria-label="Main navigation"><input type="radio" name="mnav" id="mnav-news" class="mnav-check">
  <div class="container">
    <ul class="navlinks">
      <li><a href="../today.html">Today</a></li>
      <li><a href="../index.html">Home</a></li>
      <li class="has-dropdown" style="position:relative;">
        <a href="../stories.html">News ▾</a><label class="mnav-label" for="mnav-news">News ▾</label>
        <ul class="dropdown" style="display:none;position:absolute;top:100%;left:0;background:#1a1a2e;border:1px solid #333;border-radius:8px;min-width:220px;padding:8px 0;z-index:1000;list-style:none;margin:0;box-shadow:0 8px 24px rgba(0,0,0,0.4);">
          <li><a href="../stories.html">All Stories</a></li>
          <li><a href="../community.html">Community News</a></li>
          <li><a href="../politics.html">Politics</a></li>
          <li><a href="../nri-hub.html">NRI Hub</a></li>
          <li><a href="../visa.html">Visa &amp; Immigration</a></li>
          <li><a href="../archive.html">Archive</a></li>
        </ul>
      </li>
 <li><a href="../matrimony.html">Matrimony</a></li>
      <li><a href="../about.html">About</a></li>
      <li><a href="../contact.html">Contact</a></li>
    </ul>
  </div>
<div class="mnav-panel mnav-panel-news"><a href="../stories.html">All Stories</a><a href="../community.html">Community News</a><a href="../politics.html">Politics</a><a href="../nri-hub.html">NRI Hub</a><a href="../visa.html">Visa &amp; Immigration</a><a href="../archive.html">Archive</a></div></nav>

<main>
  <article class="article-page">
    <div class="container">
      <a href="../stories.html" class="back-link">← Back to Stories</a>
      <span class="pill">{cat_label}</span>
      <h1>{headline}</h1>
      {image_html}
      <div class="te-sub">{te_sub}</div>
      <div class="meta"><span>{date_str}</span><span class="sep">•</span><span>{read_min} min read</span><span class="sep">•</span><span>By Mana Videos Media</span></div>

      <div class="share share-top">
        <div class="share-buttons">
          <span class="share-label">Share this story:</span>
          <a href="#" class="share-btn whatsapp" data-share="whatsapp" aria-label="Share on WhatsApp">WhatsApp</a>
          <a href="#" class="share-btn x" data-share="x" aria-label="Share on X">X</a>
          <a href="#" class="share-btn facebook" data-share="facebook" aria-label="Share on Facebook">Facebook</a>
          <button class="share-btn copy" data-share="copy" aria-label="Copy link">Copy Link</button>
        </div>
      </div>
{article_body_section}
      <div class="share">
        <div class="share-buttons">
          <span class="share-label">Share this story:</span>
          <a href="#" class="share-btn whatsapp" data-share="whatsapp" aria-label="Share on WhatsApp">WhatsApp</a>
          <a href="#" class="share-btn x" data-share="x" aria-label="Share on X">X</a>
          <a href="#" class="share-btn facebook" data-share="facebook" aria-label="Share on Facebook">Facebook</a>
          <button class="share-btn copy" data-share="copy" aria-label="Copy link">Copy Link</button>
        </div>
        <p>Follow <a href="https://www.instagram.com/manavideos_media" target="_blank" rel="noopener">@manavideos_media</a> on Instagram for daily Telugu news roundups.</p>
      </div>
      <p><a href="../stories.html">&larr; More stories</a></p>
    </div>
  </article>
</main>

<footer>
  <div class="container">
    <div class="foot-grid">
      <div class="foot-brand">
        <div class="logo">MANA VIDEOS <span class="gold">MEDIA</span></div>
        <p>Helping our people grow every day with the knowledge we give — genuine, honest day-to-day info for the Telugu diaspora.</p>
      </div>
      <div class="foot-links">
        <a href="../stories.html">Stories</a>
        <a href="../about.html">About</a>
        <a href="../contact.html">Contact</a>
      </div>
    </div>
    <div class="foot-bottom">&copy; 2026 Mana Videos Media. All rights reserved.</div>
  </div>
</footer>
<script>
(function () {{
  var buttons = document.querySelectorAll('.share-btn');
  var url = encodeURIComponent(window.location.href);
  var title = encodeURIComponent(document.title);
  buttons.forEach(function (btn) {{
    btn.addEventListener('click', function (e) {{
      e.preventDefault();
      var type = btn.getAttribute('data-share');
      if (type === 'whatsapp') {{
        window.open('https://wa.me/?text=' + title + '%20' + url, '_blank');
      }} else if (type === 'x') {{
        window.open('https://twitter.com/intent/tweet?text=' + title + '&url=' + url, '_blank');
      }} else if (type === 'facebook') {{
        window.open('https://www.facebook.com/sharer/sharer.php?u=' + url, '_blank');
      }} else if (type === 'copy') {{
        navigator.clipboard.writeText(window.location.href).then(function () {{
          btn.textContent = 'Copied!';
          setTimeout(function () {{ btn.textContent = 'Copy Link'; }}, 2000);
        }});
      }}
    }});
  }});
}})();
</script>

<script src="/navfix.js" defer></script>
<script src="/install.js" defer></script>
</body>
</html>
"""

def sync_reels(state):
    """Find new reel runs and create roundup articles."""
    new_articles = []
    for run_dir in sorted(REEL_DIR.glob("run_*")):
        run_id = run_dir.name
        if not re.fullmatch(r'run_\d{8}_(am|pm)', run_dir.name):
            continue
        if run_id in state["synced_reels"]:
            continue
        caption_file = run_dir / "caption.txt"
        if not caption_file.exists():
            continue
        caption = caption_file.read_text()
        header, stories = parse_reel_caption(caption)
        if not stories:
            continue
        reel_url = get_reel_url(run_dir)
        # SKIP unpublished reels — only sync after the reel is actually live on Instagram
        if not reel_url:
            continue
        # Date from run_id like run_20261016_pm
        m = re.search(r'run_(\d{4})(\d{2})(\d{2})_(am|pm)', run_id)
        if m:
            date_str = f"{m.group(2)}/{m.group(3)}/{m.group(1)}"
            slug_date = f"{m.group(1)}-{m.group(2)}-{m.group(3)}"
        else:
            date_str = datetime.now().strftime("%m/%d/%Y")
            slug_date = datetime.now().strftime("%Y-%m-%d")
        ampm = "morning" if "_am" in run_id else "evening"
        slug = f"roundup-{slug_date}-{ampm}"
        headline = f"USA Telugu News Roundup — {date_str} ({ampm.title()})"
        te_sub = "అమెరికా తెలుగు న్యూస్ రౌండప్"
        # Multi-tag (2026-11-28): tag the card with every category its own
        # story headlines match; "community" always first (roundup primary).
        tags = ["community"]
        for s in stories:
            for c in classify_all(s):
                if c not in tags:
                    tags.append(c)

        # Body: intro + story list + reel embed
        paras = f"<p>{header}</p>\n"
        for s in stories:
            paras += f"<p><strong>•</strong> {esc(s)}</p>\n"
        # Reel goes in sidebar via reel_url param, not in body
        html = article_template(slug, esc(headline), te_sub, date_str, reading_minutes(paras), "community", paras, "", reel_url=reel_url)
        (ARTICLES_DIR / f"{slug}.html").write_text(strip_emojis(html))
        thumb_b64 = cover_thumb_b64(run_dir)
        new_articles.append({
            "slug": slug, "headline": headline, "te_sub": te_sub,
            "thumb_b64": thumb_b64, "thumb_mime": "webp",
            "date": date_str, "read_min": reading_minutes(paras), "category": "community",
            "categories": " ".join(tags),
            "excerpt": esc(f"{len(stories)} stories: " + "; ".join(stories[:2]) + ("..." if len(stories) > 2 else "")),
        })
        state["synced_reels"].append(run_id)
        print(f"Reel article: {slug}")
    return new_articles

def sync_posts(state):
    """Find new static post runs and create articles."""
    new_articles = []
    # 2026-11-28: was POST_DIR.glob("20*") — silently skipped the
    # utility_* carousel folders (utility_2026-11-07/14/21/28), all
    # published on Instagram with no website article. Scan every
    # directory; the caption.txt + publish_result guards below filter
    # out non-posts (dryrun_, youtube_shorts, __pycache__).
    for post_dir in sorted(p for p in POST_DIR.iterdir() if p.is_dir()):
        post_id = post_dir.name
        # Article date must be a parseable YYYY-MM-DD (stories sort +
        # 48-cap recency check parse only MM/DD/YYYY and YYYY-MM-DD).
        # Search ANYWHERE in the folder name: trailing dates
        # ("utility_2026-11-28") and leading dates ("2026-12-01_amber_alert")
        # both occur; the old $-anchored regex missed leading dates and
        # baked the raw folder name in as the date (Dec 1, 2026: broke
        # archive.html, rss.xml and the sanity recency check for that post).
        _m = re.search(r"(\d{4}-\d{2}-\d{2})", post_id)
        date_str = _m.group(1) if _m else post_id
        if post_id in state["synced_posts"]:
            continue
        caption_file = post_dir / "caption.txt"
        if not caption_file.exists():
            continue
        caption = caption_file.read_text().strip()
        if not caption:
            continue
        # SKIP unpublished posts — only sync after the post is actually live on Instagram
        post_url = get_post_url(post_dir)
        if not post_url:
            continue
        # Headline = first line of caption
        headline = caption.split('\n')[0][:120]
        headline = re.sub(r'[^\w\s\-–—.,!?\'"()]', '', headline).strip()
        if not headline:
            continue
        slug = slugify(headline) or f"post-{post_id}"
        # Retry-safety (2026-10-23): if a same-headline article already exists
        # (e.g. an earlier run whose push landed but whose state wasn't saved),
        # reuse it — don't mint a -post_id duplicate. Match on headline via <h1>.
        existing_article = None
        for af in ARTICLES_DIR.glob("*.html"):
            try:
                atext = af.read_text()
            except Exception:
                continue
            m1 = re.search(r'<h1[^>]*>(.*?)</h1>', atext, re.DOTALL)
            if m1 and _norm_headline(re.sub(r'<[^>]+>', '', m1.group(1))) == _norm_headline(headline):
                existing_article = af.name
                break
        if existing_article:
            if post_id not in state["synced_posts"]:
                state["synced_posts"].append(post_id)
            print(f"Post {post_id}: article already exists as {existing_article}, skipping")
            continue
        # Slug collision with a DIFFERENT headline (same 60-char prefix):
        # mint a unique slug from the post folder id, never overwrite.
        if (ARTICLES_DIR / f"{slug}.html").exists():
            slug = f"{slug}-{post_id}"
            _n = 2
            while (ARTICLES_DIR / f"{slug}.html").exists():
                slug = f"{slug}-{_n}"
                _n += 1
        category = classify(caption)
        # Multi-tag (2026-11-28): primary category first, then every other
        # category the caption's keyword rules match.
        tags = [category] + [c for c in classify_all(caption) if c != category]
        te_sub = TE_SUBS[category]
        # Body from caption paragraphs
        paras = ""
        for p in caption.split('\n\n'):
            p = p.strip()
            if p and not p.startswith('#') and not p.startswith('@'):
                paras += f"<p>{p}</p>\n"
        # Find graphic
        graphic = None
        cropped_b64 = None
        thumb_file = None
        thumb_b64 = None
        image_html = ""
        for img in post_dir.glob("*1080x1350.png"):
            # Crop the photo section (simple crop, no Telugu text, watermark included)
            # Pattern: user-approved 2026-10-17 — same image in card and article.
            # 2026-11-27: hero + card thumb inlined as WebP (see below).
            cropped_b64 = crop_post_graphic(img)
            if cropped_b64:
                raw = base64.b64decode(cropped_b64)
                # Inline WebP: push tool carries text only; per-file binary
                # uploads each need an approval (user rejected, 2026-11-27).
                hero_b64 = webp_b64(raw, max_w=1080, quality=72)
                if hero_b64:
                    image_html = f'<div class="article-image"><img src="data:image/webp;base64,{hero_b64}" alt="{headline[:50]}" style="width:100%;height:auto;border-radius:8px" decoding="async"></div>'
                    thumb_b64 = webp_b64(raw, max_w=200, quality=38)
                else:
                    image_html = ""
            else:
                image_html = ""
            break
        else:
            image_html = ""
        extra = ""
        if post_url:
            extra += f'\n<p><a href="{post_url}" target="_blank" rel="noopener">View on Instagram</a></p>'

        related_html = get_related_stories_html(slug, category)
        html = article_template(slug, esc(headline), te_sub, date_str, reading_minutes(paras), category, paras, extra, image_html, related_html=related_html)
        (ARTICLES_DIR / f"{slug}.html").write_text(strip_emojis(html))
        new_articles.append({
            "slug": slug, "headline": headline, "te_sub": te_sub,
            "date": date_str, "read_min": reading_minutes(paras), "category": category,
            "categories": " ".join(tags),
            "excerpt": esc(caption.split('\n')[1][:150]) if '\n' in caption else esc(headline[:100]),
            "thumb_b64": thumb_b64, "thumb_mime": "webp",
        })
        state["synced_posts"].append(post_id)
        print(f"Post article: {slug}")
    return new_articles

TICKER_PROMO = ("Vihatom — healthy roasted makhana in 6 yummy flavors! "
                "Order now at www.vihatom.com • For collaborations & "
                "promotions, email manavideosmedia@gmail.com")


def _ticker_short(headline, limit=90):
    """Trim a headline to at most ~limit chars, cutting at a word boundary."""
    if len(headline) <= limit:
        return headline
    cut = headline[:limit].rsplit(" ", 1)[0]
    return cut or headline[:limit]


def update_ticker():
    """Update the ticker on all main pages: latest headlines + Vihatom promo.

    User decision 2026-12-03 (supersedes the 2026-11-28 single-headline
    rule): the ticker scrolls the latest 5 headlines with the Vihatom
    promotional line in the rotation. The full text is duplicated once
    only so the scroll loop wraps seamlessly."""
    import glob, re
    # Get the latest article headlines from the first stories.html cards
    sp = SITE / "stories.html"
    html = sp.read_text()
    headlines = re.findall(r'<h3><a[^>]*>([^<]+)</a></h3>', html)[:5]
    if not headlines:
        return
    # Shorten each headline at a word boundary (~90 chars) so a full
    # scroll cycle stays ~25s and every item actually passes the screen;
    # the Vihatom promo sits after the 2nd headline so it appears early
    # in every cycle (user reported 2026-12-03: "only one news scrolling"
    # when full-length headlines made the cycle ~56s).
    items = [_ticker_short(h) for h in headlines]
    rotation = items[:2] + [TICKER_PROMO] + items[2:]
    # Build ticker content (duplicated for seamless loop)
    ticker_text = " • ".join(rotation)
    ticker_html = f"{ticker_text} &nbsp;•&nbsp; {ticker_text}"
    
    for page in ["index.html", "stories.html", "archive.html", "about.html", "contact.html", "today.html"]:
        pp = SITE / page
        if not pp.exists():
            continue
        phtml = pp.read_text()
        # Replace ticker content
        new_phtml = re.sub(
            r'(<div class="ticker-content">).*?(</div>)',
            lambda m: m.group(1) + ticker_html + m.group(2),
            phtml,
            count=1,
            flags=re.DOTALL
        )
        if new_phtml != phtml:
            pp.write_text(strip_emojis(new_phtml))
    print(f"Updated ticker with {len(headlines)} headlines")


def update_reels():
    """Update homepage Latest Reels with 3 most recent published reels."""
    import re
    reels = []
    for run_dir in REEL_DIR.glob("run_*"):
        if not re.fullmatch(r'run_\d{8}_(am|pm)', run_dir.name):
            continue
        url = get_reel_url(run_dir)
        if not url:
            continue
        # Extract date from run_id like run_20261017_am
        m = re.search(r'run_(\d{8})_(am|pm)', run_dir.name)
        if m:
            date_key = m.group(1) + ("1" if m.group(2) == "am" else "2")
            reels.append((date_key, url))
    # Sort newest first, take 3
    reels.sort(reverse=True)
    latest = [url for _, url in reels[:3]]
    if len(latest) < 3:
        return
    # Update index.html
    ip = SITE / "index.html"
    html = ip.read_text()
    # Build new reels HTML as direct IG embeds (show by default)
    reels_html = ""
    for url in latest:
        if not url.endswith("/"):
            url += "/"
        reels_html += f"""        <blockquote class="instagram-media" data-instgrm-permalink="{url}" data-instgrm-version="14"></blockquote>
"""
    # Replace the reels-grid content (homepage markup since the 2026-10-17 rebuild;
    # the old "reels-static" pattern silently stopped matching — fixed 2026-10-22)
    new_html, n_subs = re.subn(
        r'(<div class="grid reels-grid">\n).*?(\n\s*</div>)',
        lambda m: m.group(1) + reels_html.rstrip("\n") + m.group(2),
        html,
        count=1,
        flags=re.DOTALL
    )
    if n_subs == 0:
        print("WARNING: update_reels could not find the reels-grid section in index.html — homepage reels NOT updated")
    elif new_html != html:
        ip.write_text(strip_emojis(new_html))
        print(f"Updated homepage reels: {len(latest)} latest")


def _grid_inner_span(html, start):
    """Return (inner_start, inner_end) for the content of a <div> whose
    opening tag ends at `start`, found by div-depth walking — the same
    technique update_listings uses for the story grid. Indentation-
    independent: the 2026-11-27 rebuild flattened the site to 1-space
    indent, which silently broke the fixed-indent regexes that
    update_homepage_stories / update_homepage_categories used before
    (same failure class as the 2026-11-28 reels-grid fix)."""
    depth, pos = 1, start
    while pos < len(html):
        if html[pos:pos+4] == '<div':
            depth += 1
        elif html[pos:pos+6] == '</div>':
            depth -= 1
            if depth == 0:
                return start, pos
        pos += 1
    return None


def update_homepage_stories():
    """Update homepage Latest Stories with 6 most recent articles."""
    import re
    sp = SITE / "stories.html"
    html = sp.read_text()
    # Extract first 6 cards from stories.html
    cards = re.findall(r'<article class="card"[^>]*>.*?</article>', html, re.DOTALL)[:6]
    if len(cards) < 6:
        return
    # Update index.html - replace cards in the Latest Stories grid
    # (the grid after <h2>Latest Stories</h2>), located by depth walking.
    ip = SITE / "index.html"
    ihtml = ip.read_text()
    h2 = ihtml.find('<h2>Latest Stories</h2>')
    g = ihtml.find('<div class="grid">', h2) if h2 >= 0 else -1
    span = _grid_inner_span(ihtml, g + len('<div class="grid">')) if g >= 0 else None
    if not span:
        print("WARNING: Latest Stories grid not found in index.html")
        return
    new_cards = "\n".join(["        " + c for c in cards])
    new_ihtml = ihtml[:span[0]] + "\n" + new_cards + "\n" + ihtml[span[1]:]
    if new_ihtml != ihtml:
        ip.write_text(strip_emojis(new_ihtml))
        print(f"Updated homepage Latest Stories: {len(cards)} articles")


def update_homepage_categories():
    """Update homepage category sections with 3 latest per category."""
    import re
    sp = SITE / "stories.html"
    html = sp.read_text()
    full_cards = re.findall(r'(<article class="card" data-category="([^"]+)"[^>]*>.*?</article>)', html, re.DOTALL)
    by_cat = {"community": [], "politics": [], "nri": [], "visa": []}
    for full, cat in full_cards:
        # Multi-tag cards (2026-11-28): data-category may hold several
        # space-separated categories; the homepage section placement uses
        # the first (primary) one.
        primary = cat.split()[0] if cat.split() else cat
        if primary in by_cat and len(by_cat[primary]) < 3:
            by_cat[primary].append(full)
    ip = SITE / "index.html"
    ihtml = ip.read_text()
    for cat_key in by_cat:
        cards_html = "\n".join(["        " + c for c in by_cat[cat_key]])
        # Replace cards in this category section's grid (depth-walked,
        # indentation-independent — see _grid_inner_span)
        sec = ihtml.find(f'<section class="section" id="cat-{cat_key}">')
        g = ihtml.find('<div class="grid">', sec) if sec >= 0 else -1
        span = _grid_inner_span(ihtml, g + len('<div class="grid">')) if g >= 0 else None
        if span:
            ihtml = ihtml[:span[0]] + "\n" + cards_html + "\n" + ihtml[span[1]:]
    ip.write_text(strip_emojis(ihtml))
    print(f"Updated homepage category sections")


# Archive search + category filters (2026-11-28): the controls are part of
# the block update_archive() regenerates, so every rebuild keeps them; the
# filter script lives outside that block and update_archive() re-adds it
# if missing. Behaviour mirrors stories.html: normText() normalization
# (case/hyphen-insensitive) and multi-tag data-category matching.
ARCHIVE_CONTROLS = """<div class="search-wrap">
 <input type="search" id="archive-search" placeholder="Search the archive… (try H-1B, Dallas)" aria-label="Search archive">
 <button type="button" id="archive-search-btn" class="search-btn">Search</button>
 </div>
 <div class="filters archive-filters" role="tablist" aria-label="Filter archive by category">
 <button class="filter-btn active" data-filter="all">All</button>
 <button class="filter-btn" data-filter="community">Community News</button>
 <button class="filter-btn" data-filter="politics">Politics</button>
 <button class="filter-btn" data-filter="nri">NRI Hub</button>
 <button class="filter-btn" data-filter="visa">Visa &amp; Immigration</button>
 </div>"""

ARCHIVE_SCRIPT = """<script>
// Archive search + category filters: mirrors stories.html behaviour —
// normText() normalization and ANY-match on multi-tag data-category.
(function () {
  var items = Array.prototype.slice.call(document.querySelectorAll('.archive-list li'));
  if (!items.length) return;
  var search = document.getElementById('archive-search');
  var btn = document.getElementById('archive-search-btn');
  var buttons = document.querySelectorAll('.archive-filters .filter-btn');
  var sections = Array.prototype.slice.call(document.querySelectorAll('.archive-month'));
  var activeFilter = 'all';
  var noResults = document.createElement('p');
  noResults.className = 'no-results';
  noResults.style.display = 'none';
  noResults.textContent = 'No stories match your search. Try a different keyword.';
  if (sections.length) sections[0].parentNode.insertBefore(noResults, sections[0]);
  function normText(s) {
    return (s || '').toLowerCase().replace(/[\\s\\-]+/g, '');
  }
  var itemTexts = items.map(function (li) { return normText(li.textContent); });
  function applyFilters() {
    var q = normText(search ? search.value : '');
    var visible = 0;
    items.forEach(function (li, idx) {
      var cats = (li.getAttribute('data-category') || '').split(/\\s+/);
      var catOk = (activeFilter === 'all') || cats.indexOf(activeFilter) !== -1;
      var qOk = !q || itemTexts[idx].indexOf(q) !== -1;
      var show = catOk && qOk;
      li.style.display = show ? '' : 'none';
      if (show) visible++;
    });
    sections.forEach(function (sec) {
      var any = Array.prototype.some.call(sec.querySelectorAll('li'), function (li) { return li.style.display !== 'none'; });
      sec.style.display = any ? '' : 'none';
    });
    noResults.style.display = visible ? 'none' : '';
  }
  buttons.forEach(function (b) {
    b.addEventListener('click', function () {
      buttons.forEach(function (x) { x.classList.remove('active'); });
      b.classList.add('active');
      activeFilter = b.getAttribute('data-filter');
      applyFilters();
    });
  });
  if (search) {
    search.addEventListener('input', applyFilters);
    search.addEventListener('keydown', function (e) { if (e.key === 'Enter') { applyFilters(); search.blur(); } });
  }
  if (btn) btn.addEventListener('click', function () { applyFilters(); if (search) search.blur(); });
})();
</script>"""

def update_archive():
    """Rebuild archive.html from all articles, grouped by month."""
    import re
    from datetime import datetime
    from collections import defaultdict
    
    articles = []
    for af in (SITE / "articles").glob("*.html"):
        try:
            text = af.read_text()
        except:
            continue
        # Extract title
        tm = re.search(r'<title>([^<]+)</title>', text)
        title = tm.group(1).split('|')[0].strip() if tm else af.stem
        # Extract date
        date_str = None
        m = re.search(r'<span class="date">([^<]+)</span>', text)
        if m:
            date_str = m.group(1).strip()
        else:
            m2 = re.search(r'<div class="meta"><span>([^<]+)</span>', text)
            if m2:
                date_str = m2.group(1).strip()
        if not date_str:
            continue
        # Parse date (MM/DD/YYYY, YYYY-MM-DD, or "Friday, October 16, 2026")
        dt = None
        # Strip weekday prefix like "Friday, October 16, 2026 | ..." -> "October 16, 2026"
        clean_date = re.sub(r'^[A-Za-z]+,\s*', '', date_str).split('|')[0].strip()
        for fmt in ("%m/%d/%Y", "%Y-%m-%d", "%B %d, %Y"):
            try:
                dt = datetime.strptime(clean_date, fmt)
                break
            except:
                continue
        if not dt:
            continue
        # Multi-tag (2026-11-28): categories from the title; roundups also
        # from their story bullets (<p><strong>•</strong> lines in the body),
        # with "community" first as the roundup primary.
        bullets = re.findall(r'<p><strong>•</strong>\s*(.*?)</p>', text)
        if bullets:
            cats = ["community"]
            for b in bullets:
                for c in classify_all(re.sub(r'<[^>]+>', '', b)):
                    if c not in cats:
                        cats.append(c)
        else:
            primary = classify(title)
            cats = [primary] + [c for c in classify_all(title) if c != primary]
        articles.append((dt, title, f"articles/{af.name}", " ".join(cats)))
    
    # Sort newest first
    articles.sort(reverse=True, key=lambda x: x[0])
    
    # Group by month
    by_month = defaultdict(list)
    for dt, title, href, cats in articles:
        key = dt.strftime("%Y-%m")
        by_month[key].append((dt, title, href, cats))
    
    # Build HTML
    months_html = ""
    for key in sorted(by_month.keys(), reverse=True):
        dt0 = datetime.strptime(key, "%Y-%m")
        month_name = dt0.strftime("%B %Y")
        items = by_month[key]
        lis = "\n".join([
            f'  <li data-category="{c}"><span class="archive-date">{d.strftime("%Y-%m-%d")}</span> <a href="{h}">{t}</a></li>'
            for d, t, h, c in items
        ])
        months_html += f'<section class="archive-month"><h2>{month_name} <span class="count">({len(items)})</span></h2>\n<ul class="archive-list">\n{lis}\n</ul></section>\n'
    
    # Replace in archive.html — the search/filter controls are regenerated
    # as part of this block so every rebuild keeps them (2026-11-28).
    ap = SITE / "archive.html"
    ahtml = ap.read_text()
    new_ahtml = re.sub(
        r'(<main><div class="container"><h1>Archive</h1><p class="te-sub">Browse all stories by month</p>).*?(\n</div></main>)',
        lambda m: m.group(1) + "\n" + ARCHIVE_CONTROLS + "\n" + months_html.rstrip("\n") + m.group(2),
        ahtml,
        count=1,
        flags=re.DOTALL
    )
    # The filter script lives outside the rebuilt block; re-add if missing.
    if "Archive search + category filters" not in new_ahtml:
        new_ahtml = new_ahtml.replace('</body>', ARCHIVE_SCRIPT + '\n</body>', 1)
    if new_ahtml != ahtml:
        ap.write_text(strip_emojis(new_ahtml))
        print(f"Updated archive.html: {len(articles)} articles in {len(by_month)} months")


# ---------------------------------------------------------------------------
# TODAY PAGE (2026-11-28): today.html collects the current Chicago day's
# three items — AM roundup reel, afternoon static post, PM roundup reel.
# update_today() rebuilds it on every sync run; a slot shows its embed or
# card only once the item is actually published (publish_result.txt
# present), otherwise "Coming up later today".
# ---------------------------------------------------------------------------

def _today_reel_embed(run_dir):
    """Instagram embed blockquote for a published reel run, else None."""
    url = get_reel_url(run_dir)
    if not url:
        return None
    if not url.endswith("/"):
        url += "/"
    return ('<div class="today-embed"><blockquote class="instagram-media" '
            f'data-instgrm-permalink="{url}" data-instgrm-version="14"></blockquote></div>')


def _today_post_slot(date_iso):
    """Afternoon static-post slot data for the Today page, or None.

    The day's post counts once it is live on Instagram (get_post_url).
    Its website article is found by the same headline-slug match
    sync_posts uses, and the card reuses the article's own hero image —
    same image in card and article (user requirement 2026-10-17)."""
    post_dir = POST_DIR / date_iso
    if not post_dir.is_dir():
        return None
    ig_url = get_post_url(post_dir)
    if not ig_url:
        return None
    headline = None
    caption_file = post_dir / "caption.txt"
    if caption_file.exists():
        headline = caption_file.read_text().strip().split("\n")[0][:120]
        headline = re.sub(r'[^\w\s\-–—.,!?\'"()]', '', headline).strip()
    slot = {"ig_url": ig_url, "headline": headline, "href": None, "img_src": None}
    if headline:
        want = _norm_headline(headline)
        for af in ARTICLES_DIR.glob("*.html"):
            try:
                text = af.read_text()
            except Exception:
                continue
            m1 = re.search(r'<h1[^>]*>(.*?)</h1>', text, re.DOTALL)
            if m1 and _norm_headline(re.sub(r'<[^>]+>', '', m1.group(1))) == want:
                slot["href"] = f"articles/{af.name}"
                slot["headline"] = re.sub(r'<[^>]+>', '', m1.group(1)).strip()
                mi = re.search(r'<div class="article-image"><img src="([^"]+)"', text)
                if mi:
                    slot["img_src"] = mi.group(1)
                break
    return slot


_TODAY_EMBED_SCRIPT = """<script>
(function () {
  var loaded = false;
  function load() { if (loaded) return; loaded = true; var s = document.createElement('script'); s.async = true; s.src = 'https://www.instagram.com/embed.js'; document.body.appendChild(s); }
  var t = document.querySelector('.today-embed');
  if (!t || !('IntersectionObserver' in window)) { load(); return; }
  var io = new IntersectionObserver(function (es) { for (var i = 0; i < es.length; i++) { if (es[i].isIntersecting) { load(); io.disconnect(); break; } } }, { rootMargin: '600px' });
  io.observe(t); setTimeout(load, 6000);
})();
</script>"""

_TODAY_PAGE = """<!DOCTYPE html>
<html lang="en">
<head>
 <meta charset="UTF-8">
 <meta name="viewport" content="width=device-width, initial-scale=1.0">
 <title>Today — Mana Videos Media | %%FULL_DATE%%</title>
 <meta name="description" content="Today on Mana Videos Media — the morning roundup, afternoon post and evening roundup for %%FULL_DATE%%.">
 <link rel="canonical" href="https://manavideosmedia.com/today.html">
 <meta property="og:type" content="website">
 <meta property="og:title" content="Today — Mana Videos Media">
 <meta property="og:description" content="Today's Telugu news roundups and stories — %%FULL_DATE%%.">
 <meta property="og:url" content="https://manavideosmedia.com/today.html">
 <meta property="og:image" content="https://manavideosmedia.com/og-image.png">
 <meta property="og:image:width" content="1200">
 <meta property="og:image:height" content="630">
 <meta name="twitter:card" content="summary_large_image">
 <meta name="twitter:image" content="https://manavideosmedia.com/og-image.png">
 <meta property="og:site_name" content="Mana Videos Media">
 <link rel="preconnect" href="https://fonts.googleapis.com">
 <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
 <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Telugu:wght@400;600;700;800&family=Noto+Sans:wght@400;600;700;800&display=swap" rel="stylesheet">
 <script>try{{var _t=localStorage.getItem('mvThemeChoice');document.documentElement.dataset.theme=(_t==='light'?'light':'dark');if(localStorage.getItem('mvLite')==='1')document.documentElement.classList.add('mv-lite');}}catch(e){{document.documentElement.dataset.theme='dark';}}</script>
 <link rel="stylesheet" href="styles.css?v=20261223a">
 <script defer src="https://cloud.umami.is/script.js" data-website-id="057a8fb0-a6cb-489c-868d-18291b14028d"></script>
 <link rel="alternate" type="application/rss+xml" title="Mana Videos Media RSS" href="/rss.xml">
 <link rel="icon" type="image/x-icon" href="/favicon.ico">
 <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png">
 <link rel="icon" type="image/png" sizes="16x16" href="/favicon-16.png">
 <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
 <link rel="manifest" href="/manifest.json">
 <meta name="theme-color" content="#0a1628">
 <style>
 .today-coming { color: var(--muted); font-size: 16px; padding: 8px 0 4px; }
 .today-embed { max-width: 540px; margin: 0 auto; }
 .today-embed .instagram-media { margin-left: auto !important; margin-right: auto !important; }
 </style>
</head>
<body>

<div class="topbar">
 <div class="container">
 <span class="date">%%FULL_DATE%% | %%TE_DAY%%</span>
 <span class="social">
 <a href="https://www.instagram.com/manavideos_media" target="_blank" rel="noopener">Instagram</a>
 <a href="contact.html">Contact</a>
 </span>
 </div>
</div>

<header class="brandbar">
 <div class="container">
 <div class="logo"><span class="brand-logo-img"></span>MANA VIDEOS <span class="gold">MEDIA</span></div>
 <div class="tagline">USA Telugu News, Every Morning &amp; Evening &nbsp;•&nbsp; <span class="te">అమెరికా తెలుగు వార్తలు</span></div>
 </div>
</header>

<nav class="mainnav" aria-label="Main navigation"><input type="radio" name="mnav" id="mnav-news" class="mnav-check">
 <div class="container">
 <ul class="navlinks">
 <li><a href="today.html">Today</a></li>
 <li><a href="index.html">Home</a></li>
 <li class="has-dropdown" style="position:relative;">
 <a href="stories.html">News ▾</a><label class="mnav-label" for="mnav-news">News ▾</label>
 <ul class="dropdown" style="display:none;position:absolute;top:100%;left:0;background:#1a1a2e;border:1px solid #333;border-radius:8px;min-width:220px;padding:8px 0;z-index:1000;list-style:none;margin:0;box-shadow:0 8px 24px rgba(0,0,0,0.4);">
 <li><a href="stories.html">All Stories</a></li>
 <li><a href="community.html">Community News</a></li>
 <li><a href="politics.html">Politics</a></li>
 <li><a href="nri-hub.html">NRI Hub</a></li>
 <li><a href="visa.html">Visa & Immigration</a></li>
 <li><a href="archive.html">Archive</a></li>
 </ul>
 </li>
 <li><a href="matrimony.html">Matrimony</a></li>
 <li><a href="about.html">About</a></li>
 <li><a href="contact.html">Contact</a></li>
 </ul>
 </div>
<div class="mnav-panel mnav-panel-news"><a href="stories.html">All Stories</a><a href="community.html">Community News</a><a href="politics.html">Politics</a><a href="nri-hub.html">NRI Hub</a><a href="visa.html">Visa & Immigration</a><a href="archive.html">Archive</a></div></nav>

<main>
 <section class="page-hero">
 <div class="container">
 <h1>Today</h1>
 <p>%%FULL_DATE%% — the day's roundups and stories from @manavideos_media, in one place.</p>
 </div>
 </section>

 <section class="section">
 <div class="container">
 <div class="section-head">
 <h2>Morning Roundup <span class="te">ఉదయం రౌండప్</span></h2>
 </div>
 %%AM_BLOCK%%
 </div>
 </section>

 <section class="section alt">
 <div class="container">
 <div class="section-head">
 <h2>Afternoon Post <span class="te">మధ్యాహ్నం పోస్ట్</span></h2>
 </div>
 %%POST_BLOCK%%
 </div>
 </section>

 <section class="section">
 <div class="container">
 <div class="section-head">
 <h2>Evening Roundup <span class="te">సాయంత్రం రౌండప్</span></h2>
 </div>
 %%PM_BLOCK%%
 </div>
 </section>
</main>

<footer>
 <div class="container">
 <div class="foot-grid">
 <div class="foot-brand">
 <div class="logo"><span class="brand-logo-img"></span>MANA VIDEOS <span class="gold">MEDIA</span></div>
 <p>Helping our people grow every day with the knowledge we give — genuine, honest day-to-day info for the Telugu diaspora.</p>
 </div>
 <div>
 <h4>Explore</h4>
 <ul>
 <li><a href="today.html">Today</a></li>
 <li><a href="index.html">Home</a></li>
 <li><a href="stories.html">Stories</a></li>
 <li><a href="matrimony.html">Matrimony</a></li>
 <li><a href="about.html">About</a></li>
 </ul>
 </div>
 <div>
 <h4>Categories</h4>
 <ul>
 <li><a href="stories.html">Community News</a></li>
 <li><a href="stories.html">Politics</a></li>
 <li><a href="stories.html">NRI Hub</a></li>
 <li><a href="stories.html">Visa &amp; Immigration</a></li>
 </ul>
 </div>
 <div>
 <h4>Connect</h4>
 <ul>
 <li><a href="https://www.instagram.com/manavideos_media" target="_blank" rel="noopener">Instagram</a></li>
 <li><a href="contact.html">Contact Us</a></li>
 <li><a href="mailto:manavideosmedia@gmail.com">manavideosmedia@gmail.com</a></li>
 </ul>
 </div>
 </div>
 <div class="copy">© 2026 Mana Videos Media • manavideosmedia.com • All rights reserved.</div>
 </div>
</footer>

<div class="bottom-ticker" id="news-ticker">
 <span class="ticker-label">LATEST</span>
 <div class="ticker-scroll"><div class="ticker-content">%%TICKER%%</div></div>
 <button class="ticker-close" onclick="document.getElementById('news-ticker').style.display='none'">✕</button>
</div>

%%EMBED_SCRIPT%%
<script src="/navfix.js" defer></script>
<script src="/install.js" defer></script>
</body>
</html>
"""

def update_today():
    """Rebuild today.html for the current America/Chicago date.

    Slot rules: the AM/PM reel slots embed the reel once its run folder
    has a publish_result.txt with a live Instagram URL; the afternoon
    slot cards the day's static post once it is live on Instagram. Any
    slot not yet published shows "Coming up later today" — including
    all three on an early-morning run. Also ensures the sitemap carries
    today.html. Returns True if today.html or sitemap.xml changed, so
    main() can push even on an otherwise quiet run."""
    try:
        from zoneinfo import ZoneInfo
        now_ct = datetime.now(ZoneInfo("America/Chicago"))
    except Exception:
        now_ct = datetime.now()
    date_iso = now_ct.strftime("%Y-%m-%d")
    run_key = now_ct.strftime("%Y%m%d")
    full_date = now_ct.strftime("%A, %B ") + str(now_ct.day) + now_ct.strftime(", %Y")
    te_days = ['ఆదివారం', 'సోమవారం', 'మంగళవారం', 'బుధవారం', 'గురువారం', 'శుక్రవారం', 'శనివారం']
    te_day = te_days[(now_ct.weekday() + 1) % 7]

    am_embed = _today_reel_embed(REEL_DIR / f"run_{run_key}_am")
    pm_embed = _today_reel_embed(REEL_DIR / f"run_{run_key}_pm")
    post = _today_post_slot(date_iso)
    coming = '<p class="today-coming">Coming up later today</p>'

    if post:
        thumb = ""
        if post["img_src"]:
            thumb = (f'<div class="thumb"><img src="{post["img_src"]}" alt="" loading="lazy" '
                     'decoding="async" style="width:100%;height:100%;object-fit:cover"></div>\n          ')
        headline = esc(post["headline"] or "Today's post")
        if post["href"]:
            title_html = f'<h3><a href="{post["href"]}">{headline}</a></h3>'
            meta_link = f'<span><a href="{post["href"]}">Read the story</a></span>'
        else:
            title_html = f'<h3><a href="{post["ig_url"]}" target="_blank" rel="noopener">{headline}</a></h3>'
            meta_link = '<span>On Instagram</span>'
        post_block = f"""<div style="max-width:560px">
        <article class="card">
          {thumb}<div class="body">
            {title_html}
            <div class="meta"><span>{date_iso}</span>{meta_link}</div>
          </div>
        </article>
        </div>"""
    else:
        post_block = coming

    # Ticker: latest 5 headlines + Vihatom promo, same rule as update_ticker().
    ticker_html = ""
    sp = SITE / "stories.html"
    if sp.exists():
        heads = re.findall(r'<h3><a[^>]*>([^<]+)</a></h3>', sp.read_text())[:5]
        if heads:
            _items = [_ticker_short(h) for h in heads]
            _rotation = _items[:2] + [TICKER_PROMO] + _items[2:]
            _ttext = " • ".join(_rotation)
            ticker_html = f"{_ttext} &nbsp;•&nbsp; {_ttext}"

    page = (_TODAY_PAGE
            .replace("%%FULL_DATE%%", full_date)
            .replace("%%TE_DAY%%", te_day)
            .replace("%%AM_BLOCK%%", am_embed or coming)
            .replace("%%POST_BLOCK%%", post_block)
            .replace("%%PM_BLOCK%%", pm_embed or coming)
            .replace("%%TICKER%%", ticker_html)
            .replace("%%EMBED_SCRIPT%%",
                     _TODAY_EMBED_SCRIPT if (am_embed or pm_embed) else ""))

    changed = False
    tp = SITE / "today.html"
    old = tp.read_text() if tp.exists() else ""
    if page != old:
        tp.write_text(strip_emojis(page))
        changed = True
        print(f"Updated today.html for {date_iso}")

    smp = SITE / "sitemap.xml"
    if smp.exists():
        sm = smp.read_text()
        if "manavideosmedia.com/today.html" not in sm:
            entry = ("  <url>\n"
                     "    <loc>https://manavideosmedia.com/today.html</loc>\n"
                     f"    <lastmod>{date_iso}</lastmod>\n"
                     "    <changefreq>daily</changefreq>\n"
                     "    <priority>0.9</priority>\n"
                     "  </url>\n")
            smp.write_text(sm.replace('</urlset>', entry + '</urlset>'))
            changed = True
    return changed


def update_listings(new_articles):
    """Prepend new cards to stories.html and update sitemap."""
    if not new_articles:
        return
    # Update stories.html — insert after <div class="grid" id="story-grid">
    sp = SITE / "stories.html"
    html = sp.read_text()
    cards = ""
    for a in new_articles:
        # Skip if this article card already exists (retry safety)
        if f"articles/{a['slug']}.html" in html:
            continue
        cat_label = CATEGORY_LABELS[a["category"]]
        # Same image in card and article (user requirement 2026-10-17)
        if a.get("thumb_b64"):
            thumb_html = f'<img src="data:image/{a.get("thumb_mime", "jpeg")};base64,{a["thumb_b64"]}" alt="" loading="lazy" decoding="async" style="width:100%;height:100%;object-fit:cover">'
        elif a.get("thumb_file"):
            thumb_html = f'<img src="images/{a["thumb_file"]}" alt="" loading="lazy" decoding="async" style="width:100%;height:100%;object-fit:cover">'
        else:
            thumb_html = cat_label.upper()
        cards += f"""        <article class="card" data-category="{a.get('categories') or a['category']}">
          <div class="thumb">{thumb_html}</div>
          <div class="body">
            <span class="pill">{cat_label}</span>
            <h3><a href="articles/{a['slug']}.html">{esc(a['headline'])}</a></h3>
            <div class="te-sub">{a['te_sub']}</div>
            <p class="excerpt">{a['excerpt']}</p>
            <div class="meta"><span>{a['date']}</span><span>{a['read_min']} min read</span></div>
          </div>
        </article>
"""
    html = html.replace('<div class="grid" id="story-grid">',
                        '<div class="grid" id="story-grid">\n' + cards, 1)
    # Sort all cards newest-first and dedupe (prevents sort drift)
    import re as _re
    from datetime import datetime as _dt
    _cards = _re.findall(r'<article class="card"[^>]*>.*?</article>', html, _re.DOTALL)
    def _d(c):
        # Card dates are MM/DD/YYYY for roundups but YYYY-MM-DD for static
        # posts (sync_posts sets date=post_id). Parse BOTH, anchored on the
        # meta span: the old regex only matched roundups, so statics sorted
        # as datetime.min and the 48-cap silently dropped every static post
        # from Stories (caught 2026-11-27: 48/48 cards were roundups, 23
        # newer statics missing). Never let a date format sink a card again.
        m = _re.search(r'<div class="meta"><span>([^<]+)</span>', c)
        ds = m.group(1).strip() if m else ""
        for fmt in ('%m/%d/%Y', '%Y-%m-%d'):
            try: return _dt.strptime(ds, fmt)
            except: pass
        # Fallback: any date-like string anywhere in the card
        m = _re.search(r'(\d{2}/\d{2}/\d{4})', c)
        if m:
            try: return _dt.strptime(m.group(1), '%m/%d/%Y')
            except: pass
        m = _re.search(r'(20\d\d-\d\d-\d\d)', c)
        if m:
            try: return _dt.strptime(m.group(1), '%Y-%m-%d')
            except: pass
        return _dt.min
    _seen, _unique = set(), []
    for c in sorted(_cards, key=_d, reverse=True):
        tm = _re.search(r'<h3[^>]*>(.*?)</h3>', c, _re.DOTALL)
        t = _re.sub(r'<[^>]+>', '', tm.group(1)).strip() if tm else ""
        if t not in _seen:
            _seen.add(t)
            _unique.append(c)
    # Cap the stories page at 48 cards (2026-11-27): older stories stay fully
    # listed in archive.html; uncapped, the page reached 473 KB on mobile.
    _unique = _unique[:48]
    gs = html.find('id="story-grid"')
    gs = html.rfind('<div', 0, gs)
    depth, pos = 0, gs
    while pos < len(html):
        if html[pos:pos+4] == '<div': depth += 1
        elif html[pos:pos+6] == '</div>':
            depth -= 1
            if depth == 0:
                ge = pos + 6
                break
        pos += 1
    ot = html[gs:html.find('>', gs)+1]
    html = html[:gs] + ot + '\n' + '\n'.join(_unique) + '\n</div>' + html[ge:]
    sp.write_text(strip_emojis(html))
    print(f"Sorted {len(_unique)} cards newest-first")

    # Update sitemap.xml
    smp = SITE / "sitemap.xml"
    sm = smp.read_text()
    today = datetime.now().strftime("%Y-%m-%d")
    urls = ""
    for a in new_articles:
        # Skip if already in sitemap (retry safety: unmarked state re-runs
        # would otherwise append a duplicate <url> on every run — seen
        # 2026-11-16: 22 copies of roundup-2026-11-15-evening)
        if f"articles/{a['slug']}.html" in sm:
            continue
        urls += f"""  <url>
    <loc>https://manavideosmedia.com/articles/{a['slug']}.html</loc>
    <lastmod>{today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>
"""
    sm = sm.replace('</urlset>', urls + '</urlset>')
    smp.write_text(sm)
    print(f"Updated listings with {len(new_articles)} new articles")
    update_ticker()
    update_reels()
    update_homepage_stories()
    update_homepage_categories()
    update_archive()


def rebuild_rss():
    """Rebuild rss.xml from all articles in the articles folder.

    Enriched 2026-12-21: each item carries a description (article
    summary), its category, and a media:content image (the article's
    images/<slug>.webp when present, else the site OG image) so feed
    readers/apps render proper cards.
    """
    from xml.sax.saxutils import escape as xesc
    def _txt(fragment):
        fragment = re.sub(r'<script.*?</script>', ' ', fragment, flags=re.S)
        fragment = re.sub(r'<style.*?</style>', ' ', fragment, flags=re.S)
        fragment = re.sub(r'<[^>]+>', ' ', fragment)
        return re.sub(r'\s+', ' ', htmlmod.unescape(fragment)).strip()
    items = []
    for fp in sorted((ARTICLES_DIR).glob("*.html"), reverse=True):
        content = fp.read_text()
        h = re.search(r'<h1[^>]*>(.*?)</h1>', content, re.S)
        if not h:
            continue
        title = _txt(h.group(1))
        date_str = None
        m = re.search(r'class="meta"[^>]*>\s*(?:<span>)?\s*'
                      r'(\d{4}-\d{2}-\d{2}|\d{2}/\d{2}/\d{4})', content)
        if m:
            date_str = m.group(1)
        if not date_str:
            continue
        m_norm = re.match(r'(\d{2})/(\d{2})/(\d{4})$', date_str)
        if m_norm:
            date_str = f"{m_norm.group(3)}-{m_norm.group(1)}-{m_norm.group(2)}"
        te = re.search(r'class="te-sub">(.*?)</div>', content, re.S)
        category = _txt(te.group(1)) if te else ""
        desc = ""
        bm = re.search(r'<div class="article-body">(.*?)(?:<div class="ad-slot">'
                       r'|<div class="share|</article>)', content, re.S)
        if not bm:
            bm = re.search(r'<article[^>]*>(.*?)</article>', content, re.S)
        if bm:
            desc = _txt(bm.group(1))
        desc = re.sub(r'Follow @manavideos_media.*$', '', desc).strip()
        if len(desc) > 320:
            desc = desc[:317].rsplit(' ', 1)[0] + '...'
        img = SITE / "images" / f"{fp.stem}.webp"
        img_url = (f"https://manavideosmedia.com/images/{fp.stem}.webp"
                   if img.exists() else
                   "https://manavideosmedia.com/og-image.png")
        bullets = re.findall(r'<p><strong>•</strong>\s*(.*?)</p>', content, re.S)
        if bullets:
            cats = ["community"]
            for b in bullets:
                for c in classify_all(_txt(b)):
                    if c not in cats:
                        cats.append(c)
        else:
            primary = classify(title)
            cats = [primary] + [c for c in classify_all(title) if c != primary]
        items.append((date_str, title, fp.stem, desc, category, img_url, cats))
    items.sort(key=lambda x: (x[0], x[1]), reverse=True)

    def _feed(feed_items, feed_title, feed_desc, feed_file, page_url):
        rss = f"""<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/">
<channel>
  <title>{xesc(feed_title)}</title>
  <link>{page_url}</link>
  <description>{xesc(feed_desc)}</description>
  <language>en</language>
  <atom:link href="https://manavideosmedia.com/{feed_file}" rel="self" type="application/rss+xml" />
"""
        for date_str, title, stem, desc, category, img_url, cats in feed_items[:50]:
            try:
                from datetime import datetime as dt
                pubdate = dt.strptime(date_str, '%Y-%m-%d').strftime('%a, %d %b %Y 00:00:00 +0000')
            except Exception:
                pubdate = date_str
            rss += f"""  <item>
        <title>{xesc(title)}</title>
        <link>https://manavideosmedia.com/articles/{stem}.html</link>
        <guid isPermaLink="true">https://manavideosmedia.com/articles/{stem}.html</guid>
        <pubDate>{pubdate}</pubDate>
    """
            if desc:
                rss += f"    <description>{xesc(desc)}</description>\n"
            if category:
                rss += f"    <category>{xesc(category)}</category>\n"
            rss += (f'    <media:content url="{xesc(img_url)}" medium="image" />\n'
                    f'    <enclosure url="{xesc(img_url)}" type="image/'
                    f'{"webp" if img_url.endswith(".webp") else "png"}" />\n'
                    "  </item>\n")
        rss += "</channel>\n</rss>\n"
        (SITE / feed_file).write_text(rss)
        return len(feed_items[:50])

    _feed(items, "Mana Videos Media",
          "USA Telugu News, Every Morning & Evening",
          "rss.xml", "https://manavideosmedia.com/")
    # Category feeds (2026-12-21 batch 3): same enriched format,
    # membership = same multi-tag classification as category pages.
    for cat in ("visa", "community", "politics", "nri"):
        n = _feed([it for it in items if cat in it[6]],
                  f"Mana Videos Media — {CATEGORY_LABELS[cat]}",
                  f"{CATEGORY_LABELS[cat]} news for Telugu America — Mana Videos Media",
                  f"rss-{cat}.xml",
                  f"https://manavideosmedia.com/{CATEGORY_PAGES[cat]['slug']}")
        print(f"RSS rss-{cat}.xml: {n} items")
    print(f"RSS rebuilt: {len(items)} articles")

def build_search_index():
    """Rebuild search-index.json from every article on disk (2026-12-18).

    Powers the header search (search.js, loaded via navfix.js on every
    page). Runs on every sync so new articles become searchable with no
    manual step. Returns True only when the file content changed, so a
    no-op sync never pushes. No generated-at timestamp: it would churn
    the file (and trigger a push) on every hourly run.
    """
    def _text(fragment):
        fragment = re.sub(r'<script.*?</script>', ' ', fragment, flags=re.S)
        fragment = re.sub(r'<style.*?</style>', ' ', fragment, flags=re.S)
        fragment = re.sub(r'<[^>]+>', ' ', fragment)
        return re.sub(r'\s+', ' ', htmlmod.unescape(fragment)).strip()

    entries = []
    for fp in sorted(ARTICLES_DIR.glob("*.html")):
        content = fp.read_text()
        h = re.search(r'<h1[^>]*>(.*?)</h1>', content, re.S)
        if not h:
            continue
        title = _text(h.group(1))
        te = re.search(r'class="te-sub">(.*?)</div>', content, re.S)
        category = _text(te.group(1)) if te else ""
        # Date: meta line carries YYYY-MM-DD (statics) or MM/DD/YYYY
        # (roundups); normalize to ISO so sorting is chronological.
        date_str = ""
        m = re.search(r'class="meta"[^>]*>\s*(?:<span>)?\s*'
                      r'(\d{4}-\d{2}-\d{2}|\d{2}/\d{2}/\d{4})', content)
        if not m:
            m = re.search(r'article:published_time" content="([^"]+)"', content)
        if not m:  # oldest hand-built articles: <span>Oct 15, 2026</span>
            m = re.search(r'class="meta"[^>]*>\s*<span>'
                          r'([A-Z][a-z]{2} \d{1,2}, \d{4})</span>', content)
        if m:
            date_str = m.group(1).strip()
            mn = re.match(r'(\d{2})/(\d{2})/(\d{4})$', date_str)
            if mn:
                date_str = f"{mn.group(3)}-{mn.group(1)}-{mn.group(2)}"
            else:
                try:
                    date_str = datetime.strptime(
                        date_str, "%b %d, %Y").strftime("%Y-%m-%d")
                except ValueError:
                    pass
        # Keywords: article body text (roundup bodies carry every story
        # headline, so a keyword finds the right roundup too), minus the
        # share/follow boilerplate every article ends with.
        body = ""
        bm = re.search(r'<div class="article-body">(.*?)(?:<div class="ad-slot">'
                       r'|<div class="share|</article>)', content, re.S)
        if not bm:  # oldest hand-built articles have no .article-body
            bm = re.search(r'<article[^>]*>(.*?)</article>', content, re.S)
        if bm:
            body = _text(bm.group(1))
        body = re.sub(r'Follow @manavideos_media.*$', '', body).strip()
        entries.append({
            "t": title,
            "u": f"/articles/{fp.stem}",
            "d": date_str,
            "c": category,
            "k": body[:900],
        })
    entries.sort(key=lambda e: (e["d"], e["t"]), reverse=True)
    payload = json.dumps({"articles": entries}, ensure_ascii=False,
                         separators=(",", ":"))
    index_file = SITE / "search-index.json"
    if index_file.exists() and index_file.read_text() == payload:
        return False
    index_file.write_text(payload)
    print(f"Search index rebuilt: {len(entries)} articles")
    return True

def update_404_latest():
    """Refresh the Latest Stories list on 404.html (2026-12-18).

    Cloudflare Pages serves /404.html (with a real 404 status) for any
    unknown URL. The list between the LATEST-404 markers is rebuilt
    from search-index.json on every sync so it never goes stale.
    Returns True only when the block actually changed.
    """
    page_file = SITE / "404.html"
    index_file = SITE / "search-index.json"
    if not page_file.exists() or not index_file.exists():
        return False
    try:
        entries = json.loads(index_file.read_text()).get("articles", [])
    except (ValueError, AttributeError):
        return False
    # Newest date first; within a day the evening roundup outranks the
    # morning one (index order is date + title, which reverses them).
    entries = sorted(
        entries,
        key=lambda e: (e.get("d", ""), 1 if "(Evening)" in e.get("t", "") else 0),
        reverse=True)[:5]
    items = "\n".join(
        f' <li><a href="{esc(e["u"])}"><span class="t">{esc(e["t"])}</span>'
        f'<span class="d">{esc(e.get("d", ""))}</span></a></li>'
        for e in entries)
    page = page_file.read_text()
    new_page, n = re.subn(
        r"(<!-- LATEST-404:START -->).*?(<!-- LATEST-404:END -->)",
        lambda m: f"{m.group(1)}\n{items}\n {m.group(2)}",
        page, flags=re.S)
    if not n:
        print("404: LATEST-404 markers missing, latest list not refreshed")
        return False
    if new_page == page:
        return False
    page_file.write_text(new_page)
    print(f"404 latest stories refreshed: {len(entries)} stories")
    return True

def build_category_pages():
    """Regenerate the category landing pages (2026-12-18).

    /visa, /community, /politics, /nri-hub — indexable pages listing
    every article in the category (cards: headline + date), with their
    own title/meta/canonical and CollectionPage + ItemList schema.
    Membership uses the same multi-tag classification as
    update_archive(), so it matches the Stories/Archive filters.
    Also ensures the four URLs are in sitemap.xml. Returns True only
    when a page or the sitemap actually changed (no timestamp churn:
    sitemap lastmod moves only when that page's content changed).
    """
    from collections import defaultdict
    by_cat = defaultdict(list)
    for af in (SITE / "articles").glob("*.html"):
        try:
            text = af.read_text()
        except Exception:
            continue
        tm = re.search(r'<title>([^<]+)</title>', text)
        title_tag = tm.group(1).split('|')[0].strip() if tm else af.stem
        hm = re.search(r'<h1[^>]*>(.*?)</h1>', text, re.S)
        headline = re.sub(r'<[^>]+>', '', hm.group(1)).strip() if hm else title_tag
        headline = htmlmod.unescape(headline)
        date_str = None
        m = re.search(r'<span class="date">([^<]+)</span>', text)
        if m:
            date_str = m.group(1).strip()
        else:
            m2 = re.search(r'<div class="meta"><span>([^<]+)</span>', text)
            if m2:
                date_str = m2.group(1).strip()
        if not date_str:
            continue
        clean_date = re.sub(r'^[A-Za-z]+,\s*', '', date_str).split('|')[0].strip()
        dt = None
        for fmt in ("%m/%d/%Y", "%Y-%m-%d", "%B %d, %Y"):
            try:
                dt = datetime.strptime(clean_date, fmt)
                break
            except Exception:
                continue
        if not dt:
            continue
        bullets = re.findall(r'<p><strong>•</strong>\s*(.*?)</p>', text)
        if bullets:
            cats = ["community"]
            for b in bullets:
                for c in classify_all(re.sub(r'<[^>]+>', '', b)):
                    if c not in cats:
                        cats.append(c)
        else:
            primary = classify(title_tag)
            cats = [primary] + [c for c in classify_all(title_tag) if c != primary]
        for c in cats:
            by_cat[c].append((dt, headline, af.stem))

    nav_cats = "".join(
        f' <li><a href="/{CATEGORY_PAGES[c]["slug"]}">{esc(CATEGORY_LABELS[c])}</a></li>\n'
        for c in ("community", "politics", "nri", "visa"))
    mnav_cats = "".join(
        f'<a href="/{CATEGORY_PAGES[c]["slug"]}">{esc(CATEGORY_LABELS[c])}</a>'
        for c in ("community", "politics", "nri", "visa"))

    changed = False
    changed_slugs = []
    for cat, page in CATEGORY_PAGES.items():
        items = sorted(by_cat.get(cat, []), key=lambda x: (x[0], x[1]), reverse=True)
        label = CATEGORY_LABELS[cat]
        url = f"https://manavideosmedia.com/{page['slug']}"
        # Compact card markup (2026-12-21 page-weight trim): no
        # indentation/newlines and no repeated te-sub line per card —
        # the pill already names the category. Same content/links.
        cards = "".join(
            f'<article class="card" data-category="{cat}"><div class="body">'
            f'<span class="pill">{esc(label)}</span>'
            f'<h3><a href="/articles/{stem}">{esc(headline)}</a></h3>'
            f'<div class="meta"><span>{dt.strftime("%Y-%m-%d")}</span></div>'
            f'</div></article>'
            for dt, headline, stem in items)
        schema = {
            "@context": "https://schema.org",
            "@graph": [
                {"@type": "CollectionPage", "@id": url + "#page",
                 "url": url, "name": page["title"],
                 "description": page["description"],
                 "inLanguage": ["en", "te"],
                 "isPartOf": {"@type": "WebSite", "name": "Mana Videos Media",
                              "url": "https://manavideosmedia.com/"},
                 "about": label,
                 "mainEntity": {"@id": url + "#list"}},
                {"@type": "ItemList", "@id": url + "#list",
                 "name": page["title"], "numberOfItems": len(items),
                 "itemListElement": [
                     {"@type": "ListItem", "position": i + 1,
                      "name": headline,
                      "url": f"https://manavideosmedia.com/articles/{stem}"}
                     for i, (dt, headline, stem) in enumerate(items[:50])]},
                {"@type": "BreadcrumbList", "itemListElement": [
                    {"@type": "ListItem", "position": 1, "name": "Home",
                     "item": "https://manavideosmedia.com/"},
                    {"@type": "ListItem", "position": 2, "name": "All Stories",
                     "item": "https://manavideosmedia.com/stories"},
                    {"@type": "ListItem", "position": 3, "name": label,
                     "item": url}]},
            ],
        }
        html = f"""<!DOCTYPE html>
<html lang="en">
<head>
 <meta charset="UTF-8">
 <meta name="viewport" content="width=device-width, initial-scale=1.0">
 <title>{esc(page['title'])} — Mana Videos Media</title>
 <meta name="description" content="{esc(page['description'])}">
 <link rel="canonical" href="{url}">
 <meta property="og:type" content="website">
 <meta property="og:title" content="{esc(page['title'])} — Mana Videos Media">
 <meta property="og:description" content="{esc(page['description'])}">
 <meta property="og:url" content="{url}">
 <meta property="og:site_name" content="Mana Videos Media">
 <meta property="og:image" content="https://manavideosmedia.com/og-image.png">
 <meta name="twitter:card" content="summary_large_image">
 <script type="application/ld+json">
 {json.dumps(schema, ensure_ascii=False, separators=(',', ':'))}
 </script>
 <link rel="preconnect" href="https://fonts.googleapis.com">
 <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
 <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Telugu:wght@400;600;700;800&family=Noto+Sans:wght@400;600;700;800&display=swap" rel="stylesheet">
 <script>try{{var _t=localStorage.getItem('mvThemeChoice');document.documentElement.dataset.theme=(_t==='light'?'light':'dark');if(localStorage.getItem('mvLite')==='1')document.documentElement.classList.add('mv-lite');}}catch(e){{document.documentElement.dataset.theme='dark';}}</script>
 <link rel="stylesheet" href="/styles.css?v=20261223a">
 <script defer src="https://cloud.umami.is/script.js" data-website-id="057a8fb0-a6cb-489c-868d-18291b14028d"></script>
 <link rel="alternate" type="application/rss+xml" title="Mana Videos Media RSS" href="/rss.xml">
 <link rel="alternate" type="application/rss+xml" title="Mana Videos Media — {esc(label)} RSS" href="/rss-{cat}.xml">
 <link rel="icon" type="image/x-icon" href="/favicon.ico">
 <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png">
 <link rel="icon" type="image/png" sizes="16x16" href="/favicon-16.png">
 <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
 <link rel="manifest" href="/manifest.json">
 <meta name="theme-color" content="#0a1628">
</head>
<body>

<div class="topbar">
 <div class="container">
 <span class="date"></span>
 <span class="social">
 <a href="https://www.instagram.com/manavideos_media" target="_blank" rel="noopener">Instagram</a>
 <a href="/contact">Contact</a>
 </span>
 </div>
</div>

<header class="brandbar">
 <div class="container">
 <div class="logo"><span class="brand-logo-img"></span>MANA VIDEOS <span class="gold">MEDIA</span></div>
 <div class="tagline">USA Telugu News, Every Morning &amp; Evening &nbsp;•&nbsp; <span class="te">అమెరికా తెలుగు వార్తలు</span></div>
 </div>
</header>

<nav class="mainnav" aria-label="Main navigation"><input type="radio" name="mnav" id="mnav-news" class="mnav-check">
 <div class="container">
 <ul class="navlinks">
 <li><a href="/today">Today</a></li>
 <li><a href="/">Home</a></li>
 <li class="has-dropdown" style="position:relative;">
 <a href="/stories">News ▾</a><label class="mnav-label" for="mnav-news">News ▾</label>
 <ul class="dropdown" style="display:none;position:absolute;top:100%;left:0;background:#1a1a2e;border:1px solid #333;border-radius:8px;min-width:220px;padding:8px 0;z-index:1000;list-style:none;margin:0;box-shadow:0 8px 24px rgba(0,0,0,0.4);">
 <li><a href="/stories">All Stories</a></li>
{nav_cats} <li><a href="/archive">Archive</a></li>
 </ul>
 </li>
 <li><a href="/reels">Reels</a></li>
 <li><a href="/events">Events</a></li>
 <li><a href="/matrimony">Matrimony</a></li>
 <li><a href="/visa-help">Visa Help</a></li>
 <li><a href="/corrections">Corrections</a></li>
 <li><a href="/about">About</a></li>
 <li><a href="/contact">Contact</a></li>
 </ul>
 </div>
<div class="mnav-panel mnav-panel-news"><a href="/stories">All Stories</a>{mnav_cats}<a href="/archive">Archive</a></div></nav>

<main>
 <section class="category-page">
 <div class="container">
 <h1>{esc(label)}</h1>
 <p class="te-sub">{TE_SUBS[cat]}</p>
 <p class="category-intro">{esc(page['intro'])}</p>
 <p class="category-count"><span>{len(items)}</span> <span>stories</span></p>
 {'<p class="category-intro"><a href="/visa-help"><strong>Visa &amp; Consulate Help</strong></a> — official links for OCI, passport renewal, USCIS case status and consular services. Topics: <a href="/topic-h1b">H-1B</a> • <a href="/topic-opt">OPT &amp; STEM OPT</a></p>' if cat == 'visa' else ''}
 {'<p class="category-intro"><a href="/events"><strong>Community Events</strong></a> — upcoming Telugu events from our coverage. Topic: <a href="/topic-houston">Houston</a></p>' if cat == 'community' else ''}
 <div class="grid" id="category-grid">
{cards}
 </div>
 </div>
 </section>
</main>

<footer>
 <div class="container">
 <div class="foot-grid">
 <div class="foot-brand">
 <div class="logo"><span class="brand-logo-img"></span>MANA VIDEOS <span class="gold">MEDIA</span></div>
 <p>Helping our people grow every day with the knowledge we give — genuine, honest day-to-day info for the Telugu diaspora.</p>
 </div>
 <div>
 <h4>Explore</h4>
 <ul>
 <li><a href="/">Home</a></li>
 <li><a href="/stories">Stories</a></li>
 <li><a href="/matrimony">Matrimony</a></li>
 <li><a href="/visa-help">Visa Help</a></li>
 <li><a href="/about">About</a></li>
 </ul>
 </div>
 <div>
 <h4>Categories</h4>
 <ul>
{nav_cats} </ul>
 </div>
 <div>
 <h4>Connect</h4>
 <ul>
 <li><a href="https://www.instagram.com/manavideos_media" target="_blank" rel="noopener">Instagram</a></li>
 <li><a href="/contact">Contact Us</a></li>
 <li><a href="mailto:manavideosmedia@gmail.com">manavideosmedia@gmail.com</a></li>
 </ul>
 </div>
 </div>
 <div class="copy">© 2026 Mana Videos Media • manavideosmedia.com • All rights reserved.</div>
 </div>
</footer>
<script src="/navfix.js" defer></script>
</body>
</html>
"""
        fp = SITE / f"{page['slug']}.html"
        if not fp.exists() or fp.read_text() != html:
            fp.write_text(strip_emojis(html))
            changed = True
            changed_slugs.append(page['slug'])
            print(f"Category page rebuilt: /{page['slug']} ({len(items)} stories)")

    # Sitemap: ensure the four category URLs are present; lastmod moves
    # only for pages whose content changed this run.
    smp = SITE / "sitemap.xml"
    if smp.exists():
        sm = smp.read_text()
        today = datetime.now().strftime("%Y-%m-%d")
        for page in CATEGORY_PAGES.values():
            loc = f"https://manavideosmedia.com/{page['slug']}"
            if f"<loc>{loc}</loc>" not in sm:
                entry = (f"  <url>\n    <loc>{loc}</loc>\n"
                         f"    <lastmod>{today}</lastmod>\n"
                         f"    <changefreq>daily</changefreq>\n"
                         f"    <priority>0.9</priority>\n  </url>\n")
                sm = sm.replace('</urlset>', entry + '</urlset>')
                changed = True
            elif page['slug'] in changed_slugs:
                sm = re.sub(
                    r"(<loc>" + re.escape(loc) + r"</loc>\s*<lastmod>)[^<]+(</lastmod>)",
                    lambda m: m.group(1) + today + m.group(2), sm)
        if sm != smp.read_text():
            smp.write_text(sm)
            changed = True
    return changed



# --- Batch-2 enhancements (2026-12-21): topic hubs, reels archive,
# events calendar, corrections policy. All regenerated every sync from
# articles on disk; no hand-maintained lists, no invented content. ---

def _ensure_sitemap_urls(slugs, changed_slugs=()):
    """Add /slug entries to sitemap.xml; bump lastmod only for changed."""
    smp = SITE / "sitemap.xml"
    if not smp.exists():
        return False
    sm = smp.read_text()
    orig = sm
    today = datetime.now().strftime("%Y-%m-%d")
    for slug in slugs:
        loc = f"https://manavideosmedia.com/{slug}"
        if f"<loc>{loc}</loc>" not in sm:
            entry = (f"  <url>\n    <loc>{loc}</loc>\n"
                     f"    <lastmod>{today}</lastmod>\n"
                     f"    <changefreq>daily</changefreq>\n"
                     f"    <priority>0.8</priority>\n  </url>\n")
            sm = sm.replace('</urlset>', entry + '</urlset>')
        elif slug in changed_slugs:
            sm = re.sub(r"(<loc>" + re.escape(loc) + r"</loc>\s*<lastmod>)[^<]+(</lastmod>)",
                        lambda m: m.group(1) + today + m.group(2), sm)
    if sm != orig:
        smp.write_text(sm)
        return True
    return False


def _page_shell(slug, title, description, h1, te_sub, intro, body_html, schema):
    """Shared shell for generated landing pages (same nav/footer as the
    category pages, plus Reels/Events/Corrections footer links)."""
    url = f"https://manavideosmedia.com/{slug}"
    nav_cats = "".join(
        f' <li><a href="/{CATEGORY_PAGES[c]["slug"]}">{esc(CATEGORY_LABELS[c])}</a></li>\n'
        for c in ("community", "politics", "nri", "visa"))
    mnav_cats = "".join(
        f'<a href="/{CATEGORY_PAGES[c]["slug"]}">{esc(CATEGORY_LABELS[c])}</a>'
        for c in ("community", "politics", "nri", "visa"))
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
 <meta charset="UTF-8">
 <meta name="viewport" content="width=device-width, initial-scale=1.0">
 <title>{esc(title)} — Mana Videos Media</title>
 <meta name="description" content="{esc(description)}">
 <link rel="canonical" href="{url}">
 <meta property="og:type" content="website">
 <meta property="og:title" content="{esc(title)} — Mana Videos Media">
 <meta property="og:description" content="{esc(description)}">
 <meta property="og:url" content="{url}">
 <meta property="og:site_name" content="Mana Videos Media">
 <meta property="og:image" content="https://manavideosmedia.com/og-image.png">
 <meta name="twitter:card" content="summary_large_image">
 <script type="application/ld+json">
 {json.dumps(schema, ensure_ascii=False, separators=(',', ':'))}
 </script>
 <link rel="preconnect" href="https://fonts.googleapis.com">
 <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
 <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Telugu:wght@400;600;700;800&family=Noto+Sans:wght@400;600;700;800&display=swap" rel="stylesheet">
 <script>try{{var _t=localStorage.getItem('mvThemeChoice');document.documentElement.dataset.theme=(_t==='light'?'light':'dark');if(localStorage.getItem('mvLite')==='1')document.documentElement.classList.add('mv-lite');}}catch(e){{document.documentElement.dataset.theme='dark';}}</script>
 <link rel="stylesheet" href="/styles.css?v=20261223a">
 <script defer src="https://cloud.umami.is/script.js" data-website-id="057a8fb0-a6cb-489c-868d-18291b14028d"></script>
 <link rel="alternate" type="application/rss+xml" title="Mana Videos Media RSS" href="/rss.xml">
 <link rel="icon" type="image/x-icon" href="/favicon.ico">
 <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png">
 <link rel="icon" type="image/png" sizes="16x16" href="/favicon-16.png">
 <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
 <link rel="manifest" href="/manifest.json">
 <meta name="theme-color" content="#0a1628">
</head>
<body>

<div class="topbar">
 <div class="container">
 <span class="date"></span>
 <span class="social">
 <a href="https://www.instagram.com/manavideos_media" target="_blank" rel="noopener">Instagram</a>
 <a href="/contact">Contact</a>
 </span>
 </div>
</div>

<header class="brandbar">
 <div class="container">
 <div class="logo"><span class="brand-logo-img"></span>MANA VIDEOS <span class="gold">MEDIA</span></div>
 <div class="tagline">USA Telugu News, Every Morning &amp; Evening &nbsp;•&nbsp; <span class="te">అమెరికా తెలుగు వార్తలు</span></div>
 </div>
</header>

<nav class="mainnav" aria-label="Main navigation"><input type="radio" name="mnav" id="mnav-news" class="mnav-check">
 <div class="container">
 <ul class="navlinks">
 <li><a href="/today">Today</a></li>
 <li><a href="/">Home</a></li>
 <li class="has-dropdown" style="position:relative;">
 <a href="/stories">News ▾</a><label class="mnav-label" for="mnav-news">News ▾</label>
 <ul class="dropdown" style="display:none;position:absolute;top:100%;left:0;background:#1a1a2e;border:1px solid #333;border-radius:8px;min-width:220px;padding:8px 0;z-index:1000;list-style:none;margin:0;box-shadow:0 8px 24px rgba(0,0,0,0.4);">
 <li><a href="/stories">All Stories</a></li>
{nav_cats} <li><a href="/archive">Archive</a></li>
 </ul>
 </li>
 <li><a href="/matrimony">Matrimony</a></li>
 <li><a href="/visa-help">Visa Help</a></li>
 <li><a href="/about">About</a></li>
 <li><a href="/contact">Contact</a></li>
 </ul>
 </div>
<div class="mnav-panel mnav-panel-news"><a href="/stories">All Stories</a>{mnav_cats}<a href="/archive">Archive</a></div></nav>

<main>
 <section class="category-page">
 <div class="container">
 <h1>{esc(h1)}</h1>
 <p class="te-sub">{te_sub}</p>
 <p class="category-intro">{intro}</p>
{body_html}
 </div>
 </section>
</main>

<footer>
 <div class="container">
 <div class="foot-grid">
 <div class="foot-brand">
 <div class="logo"><span class="brand-logo-img"></span>MANA VIDEOS <span class="gold">MEDIA</span></div>
 <p>Helping our people grow every day with the knowledge we give — genuine, honest day-to-day info for the Telugu diaspora.</p>
 </div>
 <div>
 <h4>Explore</h4>
 <ul>
 <li><a href="/">Home</a></li>
 <li><a href="/stories">Stories</a></li>
 <li><a href="/reels">Reels</a></li>
 <li><a href="/events">Events</a></li>
 <li><a href="/matrimony">Matrimony</a></li>
 <li><a href="/visa-help">Visa Help</a></li>
 <li><a href="/corrections">Corrections</a></li>
 <li><a href="/about">About</a></li>
 </ul>
 </div>
 <div>
 <h4>Categories</h4>
 <ul>
{nav_cats} </ul>
 </div>
 <div>
 <h4>Connect</h4>
 <ul>
 <li><a href="https://www.instagram.com/manavideos_media" target="_blank" rel="noopener">Instagram</a></li>
 <li><a href="/contact">Contact Us</a></li>
 <li><a href="mailto:manavideosmedia@gmail.com">manavideosmedia@gmail.com</a></li>
 </ul>
 </div>
 </div>
 <div class="copy">© 2026 Mana Videos Media • manavideosmedia.com • All rights reserved.</div>
 </div>
</footer>
<script src="/navfix.js" defer></script>
</body>
</html>
"""


def _collection_schema(slug, title, description, items):
    """items: [(name, url)] newest first."""
    url = f"https://manavideosmedia.com/{slug}"
    return {
        "@context": "https://schema.org",
        "@graph": [
            {"@type": "CollectionPage", "@id": url + "#page", "url": url,
             "name": title, "description": description,
             "inLanguage": ["en", "te"],
             "isPartOf": {"@type": "WebSite", "name": "Mana Videos Media",
                          "url": "https://manavideosmedia.com/"},
             "mainEntity": {"@id": url + "#list"}},
            {"@type": "ItemList", "@id": url + "#list", "name": title,
             "numberOfItems": len(items),
             "itemListElement": [
                 {"@type": "ListItem", "position": i + 1, "name": name, "url": u}
                 for i, (name, u) in enumerate(items[:50])]},
            {"@type": "BreadcrumbList", "itemListElement": [
                {"@type": "ListItem", "position": 1, "name": "Home",
                 "item": "https://manavideosmedia.com/"},
                {"@type": "ListItem", "position": 2, "name": title, "item": url}]},
        ],
    }


def _article_parts(text):
    """(headline, story-headlines, body-text, date) from an article file."""
    def _t(frag):
        frag = re.sub(r'<script.*?</script>|<style.*?</style>', ' ', frag, flags=re.S)
        return re.sub(r'\s+', ' ', htmlmod.unescape(re.sub(r'<[^>]+>', ' ', frag))).strip()
    hm = re.search(r'<h1[^>]*>(.*?)</h1>', text, re.S)
    headline = _t(hm.group(1)) if hm else ""
    heads = []
    for b in re.findall(r'<p><strong>•</strong>\s*(.*?)</p>', text, re.S):
        heads.append(_t(b).split(':')[0][:140])
    bm = re.search(r'<div class="article-body">(.*?)(?:<div class="ad-slot">'
                   r'|<div class="share|</article>)', text, re.S)
    if not bm:
        bm = re.search(r'<article[^>]*>(.*?)</article>', text, re.S)
    body = _t(bm.group(1)) if bm else ""
    body = re.sub(r'Follow @manavideos_media.*$', '', body).strip()
    dt = None
    m = re.search(r'class="meta"[^>]*>\s*(?:<span>)?\s*'
                  r'(\d{4}-\d{2}-\d{2}|\d{2}/\d{2}/\d{4})', text)
    if not m:
        m = re.search(r'article:published_time" content="(\d{4}-\d{2}-\d{2})', text)
    if m:
        ds = m.group(1)
        for fmt in ("%Y-%m-%d", "%m/%d/%Y"):
            try:
                dt = datetime.strptime(ds, fmt)
                break
            except ValueError:
                continue
    return headline, heads, body, dt


# Topic hubs (2026-12-21). Matching rule (precise, stated to readers):
# the topic must appear in the article headline, in a roundup story
# headline (text before the colon), or at least 3 times in the body —
# a single incidental mention never qualifies.
TOPIC_HUBS = {
    "topic-h1b": {
        "label": "H-1B",
        "pattern": r"\bh-?1b\b",
        "te": "H-1B వార్తలు",
        "title": "H-1B News for Telugu America",
        "description": "Every H-1B update affecting Telugu families in the USA — rules, fees, stamping, grace period and policy changes, newest first, from Mana Videos Media.",
        "intro": "Every H-1B update that affects Telugu families in the USA — rules, fees, stamping and policy changes, newest first.",
    },
    "topic-opt": {
        "label": "OPT & STEM OPT",
        "pattern": r"\b(?:stem\s+)?opt\b|optional practical training",
        "te": "OPT, STEM OPT వార్తలు",
        "title": "OPT & STEM OPT News for Telugu Students",
        "description": "OPT and STEM OPT updates for Telugu students in the USA — rules, deadlines and policy changes, newest first, from Mana Videos Media.",
        "intro": "OPT and STEM OPT updates for Telugu students in the USA, newest first.",
    },
    "topic-houston": {
        "label": "Houston",
        "pattern": r"\bhouston\b",
        "te": "హ్యూస్టన్ వార్తలు",
        "title": "Houston Telugu News",
        "description": "Houston news for the Telugu community — consulate, weather, events and local stories, newest first, from Mana Videos Media.",
        "intro": "Houston stories for our Telugu community — consulate, weather, events and local news, newest first.",
    },
}


def build_topic_hubs():
    """Regenerate /topic-h1b, /topic-opt, /topic-houston (only hubs
    with >=5 matching stories are published)."""
    articles = []
    for af in ARTICLES_DIR.glob("*.html"):
        try:
            headline, heads, body, dt = _article_parts(af.read_text())
        except Exception:
            continue
        if headline and dt:
            articles.append((dt, headline, af.stem, heads, body))
    changed, changed_slugs, live_slugs = False, [], []
    for slug, hub in TOPIC_HUBS.items():
        pat = re.compile(hub["pattern"], re.I)
        items = [(dt, headline, stem) for dt, headline, stem, heads, body in articles
                 if pat.search(headline) or any(pat.search(h) for h in heads)
                 or len(pat.findall(body)) >= 3]
        items.sort(key=lambda x: (x[0], x[1]), reverse=True)
        if len(items) < 5:
            print(f"Topic hub /{slug}: only {len(items)} stories, not publishing")
            continue
        live_slugs.append(slug)
        cards = "".join(
            f'<article class="card"><div class="body">'
            f'<span class="pill">{esc(hub["label"])}</span>'
            f'<h3><a href="/articles/{stem}">{esc(headline)}</a></h3>'
            f'<div class="meta"><span>{dt.strftime("%Y-%m-%d")}</span></div>'
            f'</div></article>'
            for dt, headline, stem in items)
        body_html = (f' <p class="category-count"><span>{len(items)}</span> '
                     f'<span>stories</span></p>\n'
                     f' <div class="grid">\n{cards}\n </div>\n')
        schema = _collection_schema(
            slug, hub["title"], hub["description"],
            [(h, f"https://manavideosmedia.com/articles/{s}") for _, h, s in items])
        html = _page_shell(slug, hub["title"], hub["description"], hub["label"],
                           hub["te"], esc(hub["intro"]), body_html, schema)
        fp = SITE / f"{slug}.html"
        if not fp.exists() or fp.read_text() != html:
            fp.write_text(strip_emojis(html))
            changed = True
            changed_slugs.append(slug)
            print(f"Topic hub rebuilt: /{slug} ({len(items)} stories)")
    if _ensure_sitemap_urls(live_slugs, changed_slugs):
        changed = True
    return changed


def build_reels_page():
    """Regenerate /reels: every roundup reel with its real Instagram
    URL taken from the synced article (never invented), newest first.
    Latest 3 embed inline (homepage pattern); the rest are cards."""
    items = []
    for af in ARTICLES_DIR.glob("roundup-*.html"):
        text = af.read_text()
        m = re.search(r'https://www\.instagram\.com/reel/[A-Za-z0-9_-]+/?', text)
        if not m:
            continue
        headline, _, _, dt = _article_parts(text)
        if not dt:
            continue
        reel_url = m.group(0)
        if not reel_url.endswith("/"):
            reel_url += "/"
        items.append((dt, headline, af.stem, reel_url))
    items.sort(key=lambda x: (x[0], x[2]), reverse=True)
    embeds = "".join(
        f'<div class="reel-embed"><blockquote class="instagram-media" '
        f'data-instgrm-permalink="{esc(u)}" data-instgrm-version="14"></blockquote>'
        f'<p class="meta"><span>{dt.strftime("%Y-%m-%d")}</span> • '
        f'<a href="/articles/{stem}">Read the roundup</a></p></div>'
        for dt, _, stem, u in items[:3])
    cards = "".join(
        f'<article class="card"><div class="body">'
        f'<span class="pill">Reel</span>'
        f'<h3><a href="{esc(u)}" target="_blank" rel="noopener">{esc(headline)}</a></h3>'
        f'<div class="meta"><span>{dt.strftime("%Y-%m-%d")}</span> • '
        f'<a href="/articles/{stem}">Read</a></div>'
        f'</div></article>'
        for dt, headline, stem, u in items[3:])
    body_html = (
        f' <p class="category-count"><span>{len(items)}</span> <span>reels</span></p>\n'
        f' <div class="grid">\n{embeds}\n </div>\n'
        f' <div class="grid" style="margin-top:18px">\n{cards}\n </div>\n'
        f' <script async src="https://www.instagram.com/embed.js"></script>\n')
    schema = _collection_schema(
        "reels", "USA Telugu News Roundup Reels",
        "Every USA Telugu News Roundup reel from Mana Videos Media, newest first — watch on Instagram or read the roundup.",
        [(h, u) for _, h, _, u in items])
    html = _page_shell(
        "reels", "USA Telugu News Roundup Reels",
        "Every USA Telugu News Roundup reel from Mana Videos Media, newest first — watch on Instagram or read the roundup.",
        "Roundup Reels", "రౌండప్ రీల్స్",
        "Every morning and evening USA Telugu News Roundup reel, newest first. "
        "Tap a card to watch on Instagram, or read the roundup here.",
        body_html, schema)
    fp = SITE / "reels.html"
    changed = False
    if not fp.exists() or fp.read_text() != html:
        fp.write_text(strip_emojis(html))
        changed = True
        print(f"Reels page rebuilt: /reels ({len(items)} reels)")
    if _ensure_sitemap_urls(["reels"], ["reels"] if changed else []):
        changed = True
    return changed


_EVENT_KEYWORDS = re.compile(
    r"festival|celebrat|convention|conference|gala|fundraiser|workshop|"
    r"seminar|breakfast|meetup|darshan|sambaralu|divas|consular camp|"
    r"community event|quiz|cultural program|temple event", re.I)
_EVENT_CONTEXT = re.compile(
    r"telugu|indian|diaspora|pravasi|nats|sambaralu|tirumala|darshan|"
    r"consular|temple|gurdwara|hindu", re.I)
_EVENT_EXCLUDE = re.compile(
    r"premiere|theatres|film|movie|box office|deadline|effective|"
    r"registration closes|last day|expires|fee|register by|early-bird|"
    r"collect your|badge|cancelled|canceled", re.I)
_MONTHS = {name: i + 1 for i, name in enumerate(
    ["january", "february", "march", "april", "may", "june", "july",
     "august", "september", "october", "november", "december"])}
_MONTHS.update({name[:3]: i for name, i in list(_MONTHS.items())})
_EVENT_DATE_RE = re.compile(
    r"\b(January|February|March|April|May|June|July|August|September|"
    r"October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)"
    r"\s+(\d{1,2})(?:\s*(?:[-–]|to)\s*(?:"
    r"(January|February|March|April|May|June|July|August|September|October|"
    r"November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\s+)?"
    r"(\d{1,2}))?(?:,?\s*(202[6-9]))?", re.I)


def extract_events(today=None):
    """Upcoming community events extracted ONLY from published articles:
    a sentence must carry an explicit date, an event keyword, and
    Telugu/Indian community context. Returns [(start, end, name, stem)]
    sorted by start, deduped by (start, event signature)."""
    from datetime import date as _date, timedelta
    if today is None:
        try:
            from zoneinfo import ZoneInfo
            today = datetime.now(ZoneInfo("America/Chicago")).date()
        except Exception:
            today = _date.today()
    found = {}
    for af in ARTICLES_DIR.glob("*.html"):
        try:
            headline, heads, body, dt = _article_parts(af.read_text())
        except Exception:
            continue
        if not body:
            continue
        sentences = re.split(r"(?<=[.!])\s+|•", body)
        for sent in sentences:
            sent = sent.strip()
            if len(sent) < 25 or _EVENT_EXCLUDE.search(sent):
                continue
            if not _EVENT_KEYWORDS.search(sent):
                continue
            # Context must be in the sentence itself — a roundup's
            # generic headline must not bless an unrelated festival.
            if not _EVENT_CONTEXT.search(sent):
                continue
            for dm in _EVENT_DATE_RE.finditer(sent):
                mon = _MONTHS.get(dm.group(1).lower()[:3])
                if not mon:
                    continue
                year = int(dm.group(5)) if dm.group(5) else (dt.year if dt else today.year)
                try:
                    start = _date(year, mon, int(dm.group(2)))
                except ValueError:
                    continue
                # No explicit year and the date is well before the
                # article: it means next year's edition.
                if not dm.group(5) and dt and start < dt.date() - timedelta(days=30):
                    try:
                        start = _date(year + 1, mon, int(dm.group(2)))
                    except ValueError:
                        continue
                end = start
                if dm.group(4):
                    end_mon = _MONTHS.get((dm.group(3) or dm.group(1)).lower()[:3], mon)
                    try:
                        end = _date(start.year, end_mon, int(dm.group(4)))
                    except ValueError:
                        end = start
                    if end < start:
                        end = start
                if end < today:
                    continue
                # Name: roundup story headline when the sentence is a
                # bullet, else the sentence itself, clipped.
                name = sent.split(":")[0].strip() if ":" in sent[:90] else sent
                name = re.sub(r"^\d+\)\s*", "", name).strip()
                if len(name) > 130:
                    name = name[:130].rsplit(" ", 1)[0].rstrip(",;:") + "…"
                ctx = _EVENT_CONTEXT.search(sent).group(0).lower()
                sig = (start.isoformat(), ctx)
                # Same article + overlapping range = same event
                # (e.g. darshan Dec 20-29 and Dec 22-29 mentions).
                overlap = [k for k, v in found.items()
                           if v[3] == af.stem and v[0] <= end and start <= v[1]]
                if overlap:
                    k = overlap[0]
                    prev = found[k]
                    if (end - start) > (prev[1] - prev[0]):
                        found[k] = (start, end, name, af.stem)
                elif sig not in found:
                    found[sig] = (start, end, name, af.stem)
    return sorted(found.values(), key=lambda x: (x[0], x[2]))


def build_events_page():
    """Regenerate /events from extract_events() — honest empty state
    when nothing upcoming is in our published coverage."""
    events = extract_events()
    if events:
        cards = ""
        for start, end, name, stem in events:
            when = start.strftime("%B %d, %Y")
            if end != start:
                when += f" – {end.strftime('%B %d, %Y')}"
            cards += (
                f'<article class="card"><div class="body">'
                f'<span class="pill">{esc(when)}</span>'
                f'<h3><a href="/articles/{stem}">{esc(name)}</a></h3>'
                f'<div class="meta"><span>From our coverage — tap for details</span></div>'
                f'</div></article>')
        body_html = (f' <p class="category-count"><span>{len(events)}</span> '
                     f'<span>upcoming events</span></p>\n'
                     f' <div class="grid">\n{cards}\n </div>\n')
    else:
        body_html = (' <p class="category-intro">No upcoming community events '
                     'in our published coverage right now. New events appear '
                     'here automatically when we report them. '
                     'Hosting an event? <a href="/contact">Tell us</a>.</p>\n')
    schema = _collection_schema(
        "events", "Telugu Community Events in the USA",
        "Upcoming Telugu community events in the USA from Mana Videos Media coverage — conventions, festivals, consular camps and community programs.",
        [(name, f"https://manavideosmedia.com/articles/{stem}")
         for _, _, name, stem in events])
    html = _page_shell(
        "events", "Telugu Community Events in the USA",
        "Upcoming Telugu community events in the USA from Mana Videos Media coverage — conventions, festivals, consular camps and community programs.",
        "Community Events", "కమ్యూనిటీ కార్యక్రమాలు",
        "Upcoming Telugu community events from our published coverage, soonest first. "
        "Dates come from the linked story — always confirm with the organizer.",
        body_html, schema)
    fp = SITE / "events.html"
    changed = False
    if not fp.exists() or fp.read_text() != html:
        fp.write_text(strip_emojis(html))
        changed = True
        print(f"Events page rebuilt: /events ({len(events)} upcoming events)")
    if _ensure_sitemap_urls(["events"], ["events"] if changed else []):
        changed = True
    return changed


def build_corrections_page():
    """Regenerate /corrections: verification, corrections handling,
    error reporting, and honest AI/TTS disclosure."""
    body_html = """
 <div class="article-body" style="max-width:820px">
 <h2>How we verify</h2>
 <p>Every story we publish is checked against a primary source before it goes out: a wire service (AP, Reuters, PTI, ANI), an official source (government agency, court, consulate, or the organization itself), or a major established news outlet. Aggregators and social-media-only reports are never our primary source for a major story.</p>
 <p>We check that the source itself shows a current publication date inside our coverage window, and we cross-check the story's own date anchors — vote counts, deadlines, weekday-and-date pairs — against the current year, so last year's news is never republished as today's. Claims like "lifted", "ended" or "resumed" need a second live source confirming the status today. If we cannot confirm a story is current and correct, we do not run it.</p>
 <h2>How corrections work</h2>
 <p>When a story develops, we update the original post with a timestamped update note rather than quietly changing it. When we get something wrong, we correct it in the open: the corrected fact replaces the error, and the update is noted on the post. We do not delete published posts to hide a mistake.</p>
 <h2>Report an error</h2>
 <p>Spotted something wrong? Email us at <a href="mailto:manavideosmedia@gmail.com">manavideosmedia@gmail.com</a> with the story link and what is incorrect, or use the <a href="/contact">contact page</a>. Corrections from readers are checked against primary sources the same way as our own reporting.</p>
 <h2>Frequently asked questions</h2>
 <h3>How does Mana Videos Media verify a story?</h3>
 <p>Every story is checked against a primary source before it goes out: a wire service (AP, Reuters, PTI, ANI), an official source, or a major established news outlet, with the source's own current publication date inside our coverage window.</p>
 <h3>What happens when you get something wrong?</h3>
 <p>We correct it in the open: the corrected fact replaces the error, the update is noted on the post with a timestamp, and we do not delete published posts to hide a mistake.</p>
 <h3>How do I report an error?</h3>
 <p>Email manavideosmedia@gmail.com with the story link and what is incorrect, or use the contact page. Reader corrections are checked against primary sources the same way as our own reporting.</p>
 <h3>Is the Telugu voice in your reels AI-generated?</h3>
 <p>Yes. Our Telugu news roundup reels use an AI-generated Telugu voice for narration. The reporting, story selection, scripts and verification are done by our team.</p>
 <h2>AI and voice disclosure</h2>
 <p>Our Telugu news roundup reels use an AI-generated Telugu voice for narration, and some graphics use AI-assisted imagery. The reporting, story selection, scripts and verification are done by our team, and every fact in a reel or article comes from the verified sources described above. Photos of named people are checked against official or authoritative sources before use; if we cannot verify a photo, we do not use a face.</p>
 </div>
"""
    url = "https://manavideosmedia.com/corrections"
    schema = {
        "@context": "https://schema.org",
        "@graph": [
            {"@type": "WebPage", "@id": url + "#page", "url": url,
             "name": "Corrections & Sources Policy",
             "description": "How Mana Videos Media verifies news, handles corrections, and discloses AI narration. Report an error here.",
             "inLanguage": ["en", "te"],
             "isPartOf": {"@type": "WebSite", "name": "Mana Videos Media",
                          "url": "https://manavideosmedia.com/"}},
            {"@type": "BreadcrumbList", "itemListElement": [
                {"@type": "ListItem", "position": 1, "name": "Home",
                 "item": "https://manavideosmedia.com/"},
                {"@type": "ListItem", "position": 2, "name": "Corrections",
                 "item": url}]},
            {"@type": "FAQPage", "mainEntity": [
                {"@type": "Question", "name": "How does Mana Videos Media verify a story?",
                 "acceptedAnswer": {"@type": "Answer", "text": "Every story is checked against a primary source before it goes out: a wire service (AP, Reuters, PTI, ANI), an official source, or a major established news outlet, with the source's own current publication date inside our coverage window."}},
                {"@type": "Question", "name": "What happens when you get something wrong?",
                 "acceptedAnswer": {"@type": "Answer", "text": "We correct it in the open: the corrected fact replaces the error, the update is noted on the post with a timestamp, and we do not delete published posts to hide a mistake."}},
                {"@type": "Question", "name": "How do I report an error?",
                 "acceptedAnswer": {"@type": "Answer", "text": "Email manavideosmedia@gmail.com with the story link and what is incorrect, or use the contact page. Reader corrections are checked against primary sources the same way as our own reporting."}},
                {"@type": "Question", "name": "Is the Telugu voice in your reels AI-generated?",
                 "acceptedAnswer": {"@type": "Answer", "text": "Yes. Our Telugu news roundup reels use an AI-generated Telugu voice for narration. The reporting, story selection, scripts and verification are done by our team."}},
            ]},
        ],
    }
    html = _page_shell(
        "corrections", "Corrections & Sources Policy",
        "How Mana Videos Media verifies news, handles corrections, and discloses AI narration. Report an error here.",
        "Corrections & Sources", "సవరణలు, వనరులు",
        "How we verify every story, how we correct mistakes, and how to report an error.",
        body_html, schema)
    fp = SITE / "corrections.html"
    changed = False
    if not fp.exists() or fp.read_text() != html:
        fp.write_text(strip_emojis(html))
        changed = True
        print("Corrections page rebuilt: /corrections")
    if _ensure_sitemap_urls(["corrections"], ["corrections"] if changed else []):
        changed = True
    return changed


# IndexNow (2026-12-18): instant indexing ping for Bing/Yandex/etc.
# No signup — ownership is proven by the self-hosted key file below
# (the key is public by design; it only authorizes pings for this host).
INDEXNOW_KEY = "b1b4a1761faf39e4197f93828c7957ce"
INDEXNOW_HOST = "manavideosmedia.com"


def ensure_indexnow_key_file():
    """Write the IndexNow key file (<key>.txt) if missing/wrong.

    Returns True only when the file changed, so a no-op sync never
    pushes. The file must be live at
    https://manavideosmedia.com/<key>.txt before pings verify.
    """
    fp = SITE / f"{INDEXNOW_KEY}.txt"
    if fp.exists() and fp.read_text().strip() == INDEXNOW_KEY:
        return False
    fp.write_text(INDEXNOW_KEY + "\n")
    print("IndexNow key file written")
    return True


def rebuild_sitemap_images():
    """Add image:image entries to sitemap.xml (2026-12-21): each
    article URL gets its hero images/<slug>.webp when that file
    exists, else the site OG image. Idempotent: existing image tags
    are stripped and rebuilt; returns True only on real change."""
    smp = SITE / "sitemap.xml"
    if not smp.exists():
        return False
    sm = smp.read_text()
    orig = sm
    sm = re.sub(r"\s*<image:image>.*?</image:image>", "", sm, flags=re.DOTALL)
    if "xmlns:image" not in sm:
        sm = sm.replace('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
                        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n'
                        '        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">', 1)
    def _add(m):
        block, loc = m.group(0), m.group(1)
        am = re.search(r"/articles/([a-z0-9-]+)\.html$", loc)
        if not am:
            return block
        slug = am.group(1)
        img = f"https://manavideosmedia.com/images/{slug}.webp" \
            if (SITE / "images" / f"{slug}.webp").exists() \
            else "https://manavideosmedia.com/og-image.png"
        return block.replace("</url>",
            f"    <image:image><image:loc>{img}</image:loc></image:image>\n  </url>", 1)
    sm = re.sub(r"<url>\s*<loc>([^<]+)</loc>.*?</url>", _add, sm, flags=re.DOTALL)
    if sm != orig:
        smp.write_text(sm)
        print("Sitemap image entries rebuilt")
        return True
    return False


def build_news_sitemap():
    """Rebuild news-sitemap.xml: articles from the last 48 hours (2026-12-18).

    Google News sitemap format (news:publication / publication_date /
    title), sourced from search-index.json (rebuilt earlier in the run,
    so it always covers the newest article). Articles carry date-only
    timestamps, so the 48h window is by calendar date in Chicago time:
    an article dated the cutoff day is kept (its evening edition is
    inside 48h) and Google drops anything it judges too old. Returns
    True only when content changed — no timestamp churn on no-op runs.
    """
    from xml.sax.saxutils import escape as xesc
    from datetime import datetime as _dt, timedelta as _td
    try:
        from zoneinfo import ZoneInfo
        now = _dt.now(ZoneInfo("America/Chicago"))
    except Exception:
        now = _dt.now()
    cutoff = (now - _td(hours=48)).strftime("%Y-%m-%d")
    index_file = SITE / "search-index.json"
    entries = []
    if index_file.exists():
        try:
            entries = json.loads(index_file.read_text()).get("articles", [])
        except Exception:
            entries = []
    recent = [e for e in entries
              if e.get("d", "") >= cutoff and e.get("u") and e.get("t")][:1000]
    out = ['<?xml version="1.0" encoding="UTF-8"?>',
           '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"',
           '        xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">']
    for e in recent:
        out += ["  <url>",
                f"    <loc>https://manavideosmedia.com{xesc(e['u'])}</loc>",
                "    <news:news>",
                "      <news:publication>",
                "        <news:name>Mana Videos Media</news:name>",
                "        <news:language>en</news:language>",
                "      </news:publication>",
                f"      <news:publication_date>{xesc(e['d'])}</news:publication_date>",
                f"      <news:title>{xesc(e['t'])}</news:title>",
                "    </news:news>",
                "  </url>"]
    out.append("</urlset>")
    payload = "\n".join(out) + "\n"
    fp = SITE / "news-sitemap.xml"
    if fp.exists() and fp.read_text() == payload:
        return False
    fp.write_text(payload)
    print(f"News sitemap rebuilt: {len(recent)} articles (cutoff {cutoff})")
    return True


def ping_indexnow(urls):
    """Ping IndexNow for new/changed URLs. Non-blocking, never raises.

    Called only after a successful GitHub push, so the URLs (and the
    key file) are on their way live. Logs the HTTP status; a failed
    ping is harmless — search engines still find pages via sitemaps.
    """
    urls = list(dict.fromkeys(u for u in urls if u))[:10000]
    if not urls:
        return False
    try:
        import urllib.request
        body = json.dumps({
            "host": INDEXNOW_HOST,
            "key": INDEXNOW_KEY,
            "keyLocation": f"https://{INDEXNOW_HOST}/{INDEXNOW_KEY}.txt",
            "urlList": urls,
        }).encode()
        req = urllib.request.Request(
            "https://api.indexnow.org/indexnow", data=body,
            headers={"Content-Type": "application/json; charset=utf-8"})
        with urllib.request.urlopen(req, timeout=10) as resp:
            print(f"IndexNow ping: HTTP {resp.status} for {len(urls)} URL(s)")
            return resp.status in (200, 202)
    except Exception as exc:
        print(f"IndexNow ping failed (non-blocking): {exc}")
        return False



def push_to_github(new_articles=None):
    """Push only changed files to GitHub."""
    files = []
    if new_articles:
        for a in new_articles:
            fp = ARTICLES_DIR / f"{a['slug']}.html"
            if fp.exists():
                files.append({"path": f"articles/{fp.name}", "content": fp.read_text()})
    for f in ["stories.html", "sitemap.xml", "rss.xml", "index.html", "archive.html", "about.html", "contact.html", "today.html", "manifest.json", "sw.js", "search-index.json", "search.js", "lang.js", "navfix.js", "a11y.js", "related.js", "top.js", "share.js", "print.js", "saved.js", "saved.html", "recent.js", "listen.js", "theme.js", "article.js", "weather.js", "track.js", "digest.js", "rss-visa.xml", "rss-community.xml", "rss-politics.xml", "rss-nri.xml", "styles.css", "visa-help.html", "topic-h1b.html", "topic-opt.html", "topic-houston.html", "reels.html", "events.html", "corrections.html", "fontsize.js", "chrome.js", "llms.txt", "matrimony.html", "_headers", "_redirects", "404.html", "visa.html", "community.html", "politics.html", "nri-hub.html", "news-sitemap.xml", "robots.txt", f"{INDEXNOW_KEY}.txt"]:
        fp = SITE / f
        if fp.exists():
            files.append({"path": f, "content": fp.read_text()})

    # Separate text and binary
    text_files = [f for f in files if not f.get("_binary")]
    # NOTE (2026-10-17): `github call-tool --arguments-json` passes the whole
    # payload as one argv string; on this VM the stack limit (ulimit -s 8192)
    # makes ARG_MAX tiny, so full-page payloads die with "Argument list too
    # long". `github push-files` reads file contents through privsep instead.
    import tempfile
    with tempfile.NamedTemporaryFile("w", suffix=".paths", delete=False) as pf:
        pf.write("\0".join(f["path"] for f in text_files) + "\0")
        paths_file = pf.name
    result = subprocess.run(
        ["/opt/hatch/bin/github", "push-files",
         "--owner", "smotupally", "--repo", "manavideosmedia-website",
         "--branch", "main",
         "--message", f"Website sync: {len(text_files)} new articles",
         "--source-dir", str(SITE),
         "--paths-file", paths_file],
        capture_output=True, text=True, timeout=600)
    print("Push result:", result.stdout[:200])
    if result.returncode != 0:
        print("Push stderr:", result.stderr[:500])
    return result.returncode == 0


def sanity_check():
    """Validate all articles are in sync across disk, stories.html, archive.html, homepage.
    Returns (ok, issues) where issues is a list of problem descriptions.
    Auto-fixes what's fixable, reports the rest."""
    import re, os
    issues = []
    fixed = []
    
    articles = set(f for f in os.listdir(SITE / "articles") if f.endswith('.html'))
    
    # Check stories.html — capped at the 48 newest cards (2026-11-27 design);
    # older stories live in archive.html, so "missing" is only a failure when
    # stories.html is below the cap, or an article NEWER than the oldest shown
    # card is absent. Dates come from archive.html (authoritative per-article
    # dates); card dates parse both formats (roundups MM/DD/YYYY, statics
    # YYYY-MM-DD) — see update_listings.
    stories_html = (SITE / "stories.html").read_text()
    story_links = set(re.findall(r'articles/([a-z0-9_\-]+\.html)', stories_html))
    missing_stories = articles - story_links
    broken_stories = story_links - articles
    if missing_stories:
        if len(story_links) < 48:
            issues.append(f"{len(missing_stories)} articles missing from stories.html: {sorted(missing_stories)[:3]}")
        else:
            from datetime import datetime as _dt2
            def _card_date(card):
                m = re.search(r'<div class="meta"><span>([^<]+)</span>', card)
                ds = m.group(1).strip() if m else ""
                for fmt in ('%m/%d/%Y', '%Y-%m-%d'):
                    try: return _dt2.strptime(ds, fmt)
                    except: pass
                return _dt2.min
            _cards = re.findall(r'<article class="card"[^>]*>.*?</article>', stories_html, re.DOTALL)
            _cdates = [_card_date(c) for c in _cards]
            oldest = min(_cdates) if _cdates else _dt2.min
            _arch = (SITE / "archive.html").read_text()
            _adates = dict((s, _dt2.strptime(d, '%Y-%m-%d')) for d, s in
                           re.findall(r'<span class="archive-date">(\d{4}-\d{2}-\d{2})</span>\s*<a href="articles/([a-z0-9_\-]+\.html)"', _arch))
            newer_missing = [f for f in sorted(missing_stories)
                             if f in _adates and _adates[f] > oldest]
            if newer_missing:
                issues.append(f"{len(newer_missing)} newer articles missing from stories.html: {newer_missing[:3]}")
    if broken_stories:
        issues.append(f"{len(broken_stories)} broken links in stories.html: {sorted(broken_stories)[:3]}")
    
    # Check archive.html
    archive_html = (SITE / "archive.html").read_text()
    archive_links = set(re.findall(r'articles/([a-z0-9_\-]+\.html)', archive_html))
    missing_archive = articles - archive_links
    if missing_archive:
        issues.append(f"{len(missing_archive)} articles missing from archive.html")
        # Auto-fix: rebuild archive
        update_archive()
        fixed.append("rebuilt archive.html")
    
    # Check homepage Latest Stories matches stories.html top cards
    index_html = (SITE / "index.html").read_text()
    # Get first 6 story slugs from stories.html (in order)
    story_order = []
    for m in re.finditer(r'articles/([a-z0-9_\-]+\.html)', stories_html):
        slug = m.group(1)
        if slug not in story_order:
            story_order.append(slug)
    top6 = story_order[:6]
    # Check they're all in index.html
    missing_home = [s for s in top6 if s not in index_html]
    if missing_home:
        issues.append(f"Homepage missing {len(missing_home)} of top-6 stories: {missing_home[:3]}")
        # Auto-fix: rebuild homepage sections
        update_homepage_stories()
        update_homepage_categories()
        fixed.append("rebuilt homepage sections")
    
    # Check homepage Latest Reels shows the 3 most recent published reels
    exp_reels = []
    for run_dir in REEL_DIR.glob("run_*"):
        if not re.fullmatch(r'run_\d{8}_(am|pm)', run_dir.name):
            continue
        u = get_reel_url(run_dir)
        if not u:
            continue
        mm = re.search(r'run_(\d{8})_(am|pm)', run_dir.name)
        if mm:
            exp_reels.append((mm.group(1) + ("1" if mm.group(2) == "am" else "2"), u if u.endswith("/") else u + "/"))
    exp_reels.sort(reverse=True)
    exp_latest = [u for _, u in exp_reels[:3]]
    shown_reels = re.findall(r'data-instgrm-permalink="(https://www\.instagram\.com/reel/[^"]+)"', index_html)
    if len(exp_latest) == 3 and shown_reels[:3] != exp_latest:
        issues.append(f"Homepage Latest Reels stale: shows {shown_reels[:3]}, expected {exp_latest}")
        update_reels()
        fixed.append("updated homepage Latest Reels")
        index_html = (SITE / "index.html").read_text()

    # Re-verify after fixes: the issues above were computed BEFORE the auto-fix
    # ran, so drop the ones the fix actually repaired — verified against the
    # current files, not assumed. (2026-11-27: the old code printed SANITY
    # FAIL for a homepage issue the auto-fix had just repaired and pushed.)
    # The old `ok` line also required all articles to be in stories.html,
    # which can never hold under the intentional 48-card cap.
    if fixed:
        index_html = (SITE / "index.html").read_text()
        archive_html = (SITE / "archive.html").read_text()
        archive_links = set(re.findall(r'articles/([a-z0-9_\-]+\.html)', archive_html))
        _order = []
        for m in re.finditer(r'articles/([a-z0-9_\-]+\.html)', stories_html):
            if m.group(1) not in _order:
                _order.append(m.group(1))
        _top6_ok = all(s in index_html for s in _order[:6])
        _shown_reels = re.findall(r'data-instgrm-permalink="(https://www\.instagram\.com/reel/[^"]+)"', index_html)
        issues = [i for i in issues if not (
            (i.startswith("Homepage missing") and _top6_ok) or
            ("missing from archive.html" in i and articles <= archive_links) or
            (i.startswith("Homepage Latest Reels stale") and len(exp_latest) == 3 and _shown_reels[:3] == exp_latest))]

    ok = not issues and not broken_stories
    return ok, issues, fixed

def main():
    # Prevent overlapping cron runs
    lock_file = open(SITE / ".sync.lock", "w")
    try:
        fcntl.flock(lock_file, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except BlockingIOError:
        print("SYNC: another run in progress, exiting")
        return
    ARTICLES_DIR.mkdir(exist_ok=True)
    state = load_state()
    new = []
    new += sync_reels(state)
    new += sync_posts(state)
    # PARITY CHECK: recover articles built by earlier runs but never pushed
    recovery, verified = find_stranded_articles(
        state, exclude_slugs={a["slug"] for a in new})
    if recovery:
        print(f"PARITY: {len(recovery)} stranded article(s) to recover: "
              + ", ".join(a["slug"] for a in recovery))
    push_list = new + recovery
    if new:
        update_listings(new)
    if push_list:
        rebuild_rss()
    # TODAY PAGE (2026-11-28): rebuilt every run for the current Chicago
    # date — a slot flips from "coming up" to its embed/card as soon as
    # its publish_result.txt lands, and the date header rolls at
    # midnight CT even on a run with no new articles.
    today_changed = update_today()
    # SEARCH INDEX (2026-12-18): rebuilt every run from articles on disk
    # so the header search always covers the newest article. Only counts
    # as a change when the payload actually differs (see function).
    search_changed = build_search_index()
    # 404 LATEST (2026-12-18): keep the branded 404 page's Latest
    # Stories list current from the just-rebuilt search index.
    notfound_changed = update_404_latest()
    # CATEGORY PAGES (2026-12-18): /visa, /community, /politics,
    # /nri-hub regenerated from articles on disk + sitemap ensured.
    category_changed = build_category_pages()
    # BATCH-2 PAGES (2026-12-21): topic hubs, reels archive, events
    # calendar, corrections policy — regenerated from articles on disk.
    batch2_changed = (build_topic_hubs() or build_reels_page()
                      or build_events_page() or build_corrections_page())
    # NEWS SITEMAP + INDEXNOW (2026-12-18): last-48h Google News
    # sitemap from the search index; key file ensured for pings.
    sitemap_img_changed = rebuild_sitemap_images()
    news_changed = build_news_sitemap()
    key_changed = ensure_indexnow_key_file()
    if push_list:
        # Push from the site dir (sync.py writes directly to SITE)
        if push_to_github(push_list):
            live = set(state.get("live_articles", []))
            live.update(a["slug"] for a in push_list)
            state["live_articles"] = sorted(live)
            save_state(state)
            ping_indexnow(
                [f"https://manavideosmedia.com/articles/{a['slug']}" for a in push_list]
                + ["https://manavideosmedia.com/", "https://manavideosmedia.com/today"])
            print(f"SYNC COMPLETE: {len(new)} new articles"
                  + (f", {len(recovery)} stranded recovered" if recovery else ""))
        else:
            print("SYNC: push failed, state NOT saved (will retry next run)")
    elif today_changed or search_changed or notfound_changed or category_changed or batch2_changed or news_changed or key_changed or sitemap_img_changed:
        # Nothing new to publish, but the Today page, search index
        # and/or 404 latest list changed — push them on their own.
        if push_to_github():
            changed_urls = []
            if today_changed:
                changed_urls.append("https://manavideosmedia.com/today")
            if category_changed:
                changed_urls += [f"https://manavideosmedia.com/{p['slug']}"
                                 for p in CATEGORY_PAGES.values()]
            ping_indexnow(changed_urls)
            print("SYNC: today page / search index / 404 / category pages updated and pushed")
        else:
            print("SYNC: today/search/404/category push failed (will retry next run)")
        if verified:
            save_state(state)
    else:
        if verified:
            save_state(state)
        print("SYNC: nothing new")
    
    # SANITY CHECK: validate everything is in sync (user 2026-10-19)
    ok, issues, fixed = sanity_check()
    if fixed:
        print(f"SANITY: auto-fixed: {', '.join(fixed)}")
        # Push the fixes
        push_to_github()
    if not ok:
        print(f"SANITY FAIL: {len(issues)} issues:")
        for i in issues:
            print(f"  - {i}")
    else:
        print(f"SANITY OK: {len(set(f for f in os.listdir(SITE / 'articles') if f.endswith('.html')))} articles in sync")

if __name__ == "__main__":
    main()
