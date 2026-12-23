#!/usr/bin/env python3
"""
End-to-End QA Test Suite for manavideosmedia.com
Tests: HTML validity, CSS syntax, mobile responsiveness, content sync, links, images
Usage: python3 qa_test.py [--live] [--verbose]
"""
import re
import json
import os
import sys
from pathlib import Path
from html.parser import HTMLParser

SITE = Path(__file__).parent
VERBOSE = "--verbose" in sys.argv
LIVE = "--live" in sys.argv

class TestResult:
    def __init__(self):
        self.passed = 0
        self.failed = 0
        self.errors = []
    
    def ok(self, name):
        self.passed += 1
        if VERBOSE: print(f"  ✓ {name}")
    
    def fail(self, name, detail=""):
        self.failed += 1
        self.errors.append(f"{name}: {detail}")
        print(f"  ✗ {name}")
        if detail: print(f"    → {detail}")

result = TestResult()

class TagValidator(HTMLParser):
    """Validates HTML tag balance"""
    VOID = {'br','hr','img','input','meta','link','area','base','col','embed','source','track','wbr'}
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack = []
        self.errors = []
    def handle_starttag(self, tag, attrs):
        if tag not in self.VOID:
            self.stack.append((tag, self.getpos()))
    def handle_endtag(self, tag):
        if tag in self.VOID: return
        if not self.stack:
            self.errors.append(f"Closing </{tag}> with no open tag at {self.getpos()}")
            return
        # Find matching open tag
        for i in range(len(self.stack)-1, -1, -1):
            if self.stack[i][0] == tag:
                # Pop everything up to and including match
                unclosed = self.stack[i+1:]
                for t, pos in unclosed:
                    self.errors.append(f"Unclosed <{t}> opened at {pos}, closed by </{tag}> at {self.getpos()}")
                self.stack = self.stack[:i]
                return
        self.errors.append(f"Closing </{tag}> with no matching open at {self.getpos()}")

def test_html_validity():
    """Test 1: All HTML files have balanced tags"""
    print("\n[1] HTML Tag Balance")
    files = list(SITE.glob("*.html")) + list((SITE/"articles").glob("*.html"))
    for f in files:
        v = TagValidator()
        try:
            v.feed(f.read_text())
            # Check for unclosed tags remaining
            for tag, pos in v.stack:
                # Ignore html/body which might be closed implicitly
                if tag not in ('html', 'body'):
                    v.errors.append(f"Unclosed <{tag}> opened at {pos}")
            if v.errors:
                result.fail(f.name, "; ".join(v.errors[:3]))
            else:
                result.ok(f.name)
        except Exception as e:
            result.fail(f.name, str(e))

def test_css_syntax():
    """Test 2: All <style> blocks have balanced braces"""
    print("\n[2] CSS Brace Balance in <style> blocks")
    files = list(SITE.glob("*.html")) + list((SITE/"articles").glob("*.html"))
    for f in files:
        html = f.read_text()
        blocks = re.findall(r'<style[^>]*>(.*?)</style>', html, re.DOTALL)
        bad = []
        for i, css in enumerate(blocks):
            # Remove comments
            css_clean = re.sub(r'/\*.*?\*/', '', css, flags=re.DOTALL)
            opens = css_clean.count('{')
            closes = css_clean.count('}')
            if opens != closes:
                bad.append(f"block {i}: {opens} open vs {closes} close")
        if bad:
            result.fail(f.name, "; ".join(bad))
        elif blocks:
            result.ok(f"{f.name} ({len(blocks)} blocks)")

def test_content_sync():
    """Test 3: All articles in sync across disk/stories/archive"""
    print("\n[3] Content Sync (disk ↔ stories.html ↔ archive.html)")
    articles = set(f.name for f in (SITE/"articles").glob("*.html"))
    
    stories_html = (SITE/"stories.html").read_text()
    story_links = set(re.findall(r'articles/([a-z0-9_\-\.]+\.html)', stories_html))
    
    archive_html = (SITE/"archive.html").read_text()
    archive_links = set(re.findall(r'articles/([a-z0-9_\-\.]+\.html)', archive_html))
    
    # 2026-11-27 design: stories.html carries only the newest 48 cards;
    # archive.html is the complete index (checked just below).
    extra = story_links - articles
    if not extra and 0 < len(story_links) <= 48:
        result.ok(f"stories.html: {len(story_links)} newest cards (cap 48), 0 broken")
    else:
        result.fail("stories.html sync", f"cards={len(story_links)}, broken={len(extra)}")

    # Recency (2026-11-27): the cap must hold the TRUE newest 48. The old
    # sort parsed only MM/DD/YYYY (roundups), so static posts (YYYY-MM-DD)
    # sank to datetime.min and were silently dropped — 48/48 cards were
    # roundups. Fail if any article newer than the oldest shown card is absent.
    from datetime import datetime as _dt
    def _card_date(card):
        m = re.search(r'<div class="meta"><span>([^<]+)</span>', card)
        ds = m.group(1).strip() if m else ""
        for fmt in ('%m/%d/%Y', '%Y-%m-%d'):
            try: return _dt.strptime(ds, fmt)
            except: pass
        return _dt.min
    _cards = re.findall(r'<article class="card"[^>]*>.*?</article>', stories_html, re.DOTALL)
    _cdates = [_card_date(c) for c in _cards]
    if _cards and _cdates:
        _oldest = min(_cdates)
        _adates = dict((s, _dt.strptime(d, '%Y-%m-%d')) for d, s in
                       re.findall(r'<span class="archive-date">(\d{4}-\d{2}-\d{2})</span>\s*<a href="articles/([a-z0-9_\-\.]+\.html)"', archive_html))
        _newer_missing = [f for f in sorted(articles - story_links)
                          if f in _adates and _adates[f] > _oldest]
        if _newer_missing:
            result.fail("stories.html recency", f"{len(_newer_missing)} newer articles missing: {_newer_missing[:3]} (oldest shown {_oldest.date()})")
        else:
            result.ok(f"stories.html recency: all articles newer than oldest shown card ({_oldest.date()}) present")
    
    if articles == archive_links:
        result.ok(f"archive.html: {len(articles)} articles")
    else:
        missing = articles - archive_links
        result.fail("archive.html sync", f"missing={len(missing)}: {sorted(missing)[:3]}")

def test_homepage_latest():
    """Test 4: Homepage Latest Stories matches stories.html order"""
    print("\n[4] Homepage Latest Stories")
    stories_html = (SITE/"stories.html").read_text()
    story_order = []
    for m in re.finditer(r'articles/([a-z0-9_\-\.]+\.html)', stories_html):
        if m.group(1) not in story_order:
            story_order.append(m.group(1))
    
    index_html = (SITE/"index.html").read_text()
    # Find Latest Stories section
    ls_start = index_html.find("Latest Stories")
    if ls_start < 0:
        result.fail("Homepage", "Latest Stories section not found")
        return
    ls_section = index_html[ls_start:ls_start+60000]  # cards carry inline thumbs (~7 KB each) since 2026-11-27
    homepage_links = re.findall(r'articles/([a-z0-9_\-\.]+\.html)', ls_section)
    
    # Top 3 from stories should be in homepage Latest Stories
    for slug in story_order[:3]:
        if slug in homepage_links:
            result.ok(f"Homepage has {slug[:40]}")
        else:
            result.fail("Homepage Latest Stories", f"missing {slug}")

def test_no_broken_thumbnails():
    """Test 5: No broken image URLs in card thumbnails"""
    print("\n[5] Card Thumbnails (no broken images)")
    for page in ["index.html", "stories.html"]:
        html = (SITE/page).read_text()
        # Find img tags in thumbs pointing to non-existent URLs
        imgs = re.findall(r'<div class="thumb"><img src="([^"]+)"', html)
        broken = [u for u in imgs if 'og-image.png' in u or u.startswith('http') and 'manavideosmedia.com' in u]
        if broken:
            result.fail(page, f"{len(broken)} broken thumbnail URLs")
        else:
            result.ok(f"{page}: no broken thumbnails ({len(imgs)} imgs)")

def test_mobile_css():
    """Test 6: Mobile responsive CSS present and valid"""
    print("\n[6] Mobile Responsive CSS")
    # Check article reel sidebar mobile fix
    sample = (SITE/"articles"/"roundup-2026-10-19-morning.html").read_text()
    if '@media (max-width: 768px)' in sample and 'article-with-reel' in sample:
        result.ok("Article reel sidebar has mobile CSS")
    else:
        result.fail("Article mobile CSS", "missing @media for article-with-reel")
    
    # Check nav dropdown mobile fix (2026-10-22 mechanism: the tap script in the
    # page toggles .mobile-open; styles.css carries the @media .mobile-open overlay
    # rule; the old always-visible in-flow block must be gone from the page)
    index_html = (SITE/"index.html").read_text()
    styles_css = (SITE/"styles.css").read_text()
    # Regression (2026-12-23 user overlap report): the mobile single-column
    # rule must match the desktop rule's specificity + !important, else the
    # 360px sidebar column survives on phones and text clips off-screen.
    if '.article-page .container .article-with-reel {\n    grid-template-columns: 1fr !important;' in styles_css:
        result.ok("Article grid collapses to one column on mobile (specificity-safe)")
    else:
        result.fail("Article mobile grid", "single-column rule missing or loses specificity to desktop 1fr 360px !important rule")
    if 'styles.css?v=' in index_html:
        result.ok("Stylesheet link is versioned (forces fresh CSS on phones)")
    else:
        result.fail("Stylesheet versioning", "index.html links styles.css without a ?v= version")
    chrome_js = (SITE / "chrome.js").read_text(encoding="utf-8") if (SITE / "chrome.js").exists() else ""
    if ('.dropdown.mobile-open' in styles_css and 'mobile-open' in chrome_js
            and 'position: static !important' not in index_html):
        result.ok("Nav dropdown has mobile CSS")
    else:
        result.fail("Nav mobile CSS", "mobile-open rule/script missing, or old static block still present")

def test_reel_embeds():
    """Test 7: Roundup articles have Instagram reel embeds"""
    print("\n[7] Reel Embeds in Roundup Articles")
    roundups = [f for f in (SITE/"articles").glob("roundup-*.html")]
    checked = 0
    for f in roundups[-5:]:  # Check 5 most recent
        html = f.read_text()
        has_embed = 'instagram-media' in html or 'instgrm' in html
        has_url = 'instagram.com/reel/' in html
        if has_embed and has_url:
            result.ok(f.name[:50])
        else:
            result.fail(f.name[:50], f"embed={has_embed}, url={has_url}")
        checked += 1

def test_no_duplicate_articles():
    """Test 8: No duplicate article content"""
    print("\n[8] No Duplicate Articles")
    seen_titles = {}
    dups = []
    for f in (SITE/"articles").glob("*.html"):
        html = f.read_text()
        m = re.search(r'<title>([^<]+)</title>', html)
        title = m.group(1).split('|')[0].strip() if m else f.name
        if title in seen_titles:
            dups.append(f"{f.name} dup of {seen_titles[title]}")
        else:
            seen_titles[title] = f.name
    if dups:
        result.fail("Duplicates", "; ".join(dups[:3]))
    else:
        result.ok(f"No duplicates in {len(seen_titles)} articles")

def test_search():
    """Test 9: Header search wired on every page + index covers all articles"""
    print("\n[9] Header Search (search.js via navfix.js + search-index.json)")
    import json as _json
    navfix = (SITE / "navfix.js").read_text()
    if "/search.js?v=" in navfix and (SITE / "search.js").exists():
        result.ok("navfix.js loads versioned search.js")
    else:
        result.fail("search loader", "navfix.js does not load /search.js?v=...")
    # Every root page + article must load navfix.js (the search carrier)
    pages = [p for p in SITE.glob("*.html")
             if not p.name.startswith("google") and p.name not in ("channels.html","horoscope.html")] + \
            list((SITE / "articles").glob("*.html"))
    missing = [p.name for p in pages if "/navfix.js" not in p.read_text()]
    if not missing:
        result.ok(f"all {len(pages)} pages load navfix.js (header search)")
    else:
        result.fail("search coverage", f"{len(missing)} pages lack navfix.js: {missing[:3]}")
    try:
        index = _json.loads((SITE / "search-index.json").read_text())["articles"]
    except Exception as e:
        result.fail("search-index.json", str(e))
        return
    articles = {f.stem for f in (SITE / "articles").glob("*.html")}
    indexed = {a["u"].rsplit("/", 1)[-1] for a in index}
    if indexed == articles and all(a["t"] and a["d"] for a in index):
        result.ok(f"search-index.json: all {len(index)} articles, titled + dated")
    else:
        result.fail("search index sync",
                    f"indexed={len(indexed)} articles={len(articles)} "
                    f"missing={sorted(articles - indexed)[:3]}")
    # Sample queries must find stories (same AND-of-terms logic as search.js)
    def _norm(s):
        return re.sub(r"\s+", " ", re.sub(r"[^\w\s]", " ",
                      (s or "").lower().replace("-", " "))).strip()
    for q in ("H-1B", "recall", "Dallas"):
        terms = _norm(q).split()
        hits = [a for a in index
                if all(t in _norm(a["t"] + " " + a["c"] + " " + a["k"])
                       for t in terms)]
        if hits:
            result.ok(f"search '{q}': {len(hits)} results")
        else:
            result.fail(f"search '{q}'", "no results")

def test_language_toggle():
    """Test 10: EN | Telugu UI toggle wired on every page via navfix.js"""
    print("\n[10] Telugu UI Toggle (lang.js via navfix.js)")
    navfix = (SITE / "navfix.js").read_text()
    lang = SITE / "lang.js"
    if "/lang.js?v=" in navfix and lang.exists():
        result.ok("navfix.js loads versioned lang.js")
    else:
        result.fail("lang loader", "navfix.js does not load /lang.js?v=...")
        return
    src = lang.read_text()
    for needle, label in [("mvLang", "persists choice in localStorage"),
                          ("తెలుగు", "Telugu toggle label"),
                          ("article-body", "article body excluded from translation")]:
        if needle in src:
            result.ok(label)
        else:
            result.fail("lang.js", f"missing {label}")

def test_matrimony():
    """Test 11: Matrimony polish — samples labeled, USD approx, pricing unchanged"""
    print("\n[11] Matrimony Page (samples, pricing, form, Telugu chrome)")
    html = (SITE / "matrimony.html").read_text()
    checks = [
        ("How It Works" in html, "how-it-works steps present"),
        (html.count("SAMPLE") >= 3 and "illustrative only" in html, "sample profiles clearly labeled SAMPLE"),
        ("₹4,999" in html and "₹14,999" in html and "₹0" in html, "plan rupee amounts unchanged"),
        ("approx. $54" in html and "approx. $162" in html and "₹92 = $1" in html, "USD approx equivalents with stated rate"),
        ("Common Questions" in html, "FAQ present"),
        ("mailto:manavideosmedia@gmail.com" in html, "form still mailto existing address"),
        ("mat-consent" in html, "consent checkbox present"),
    ]
    for ok, label in checks:
        result.ok(label) if ok else result.fail("matrimony", label)
    lang = (SITE / "lang.js").read_text()
    if "How It Works" in lang and ".mat-section" in lang:
        result.ok("Telugu toggle covers matrimony chrome")
    else:
        result.fail("matrimony lang", "lang.js missing matrimony strings/scope")


def test_security_headers():
    """Test 12: Security headers in _headers, CSP covers site dependencies"""
    print("\n[12] Security Headers (_headers / CSP)")
    h = (SITE / "_headers").read_text()
    checks = [
        ("Cache-Control: no-cache, must-revalidate" in h, "no-cache preserved"),
        ("Strict-Transport-Security: max-age=31536000" in h, "HSTS present"),
        ("X-Content-Type-Options: nosniff" in h, "nosniff present"),
        ("X-Frame-Options: SAMEORIGIN" in h and "frame-ancestors 'self'" in h, "frame protection present"),
        ("Referrer-Policy: strict-origin-when-cross-origin" in h, "referrer policy present"),
        ("Permissions-Policy:" in h and "camera=()" in h, "permissions policy present"),
        ("Content-Security-Policy:" in h and "default-src 'self'" in h and "object-src 'none'" in h, "CSP present, default self, no objects"),
        ("https://cloud.umami.is" in h, "CSP allows Umami"),
        ("connect-src" in h and "https://gateway.umami.is" in h.split("connect-src")[1].split(";")[0],
         "CSP connect-src allows Umami gateway (event posts, 2026-12-19)"),
        ("https://fonts.googleapis.com" in h and "https://fonts.gstatic.com" in h, "CSP allows Google Fonts"),
        ("https://www.instagram.com" in h and "frame-src https://www.instagram.com" in h, "CSP allows Instagram embeds"),
        ("img-src 'self' data:" in h, "CSP allows inline data images"),
        ("https://formsubmit.co" in h and "mailto:" in h, "CSP allows contact/matrimony forms"),
        ('"_headers"' in (SITE / "sync.py").read_text(), "sync.py push list includes _headers"),
    ]
    for ok, label in checks:
        result.ok(label) if ok else result.fail("security headers", label)


def test_no_broken_internal_links():
    """Test 13: every internal href/src, sitemap, RSS and search-index URL resolves"""
    print("\n[13] Broken-Link Audit (internal links/assets/sitemap/rss/search)")
    import html as _html, json as _json, urllib.parse as _up
    files = {str(f.relative_to(SITE)) for f in SITE.rglob("*") if f.is_file() and "__pycache__" not in str(f)}
    def exists(path):
        return (path == "" or path in files or path + ".html" in files
                or path.rstrip("/") + "/index.html" in files)
    pages = [f.name for f in SITE.glob("*.html")] + [f"articles/{f.name}" for f in (SITE / "articles").glob("*.html")]
    attr = re.compile(r"""(?:href|src|action|poster)\s*=\s*["']([^"']*)["']""", re.I)
    broken, checked = [], 0
    for page in pages:
        text = (SITE / page).read_text(errors="ignore")
        for u in attr.findall(text):
            u = _html.unescape(u.strip())
            if not u or u.startswith(("#", "data:", "javascript:", "mailto:", "tel:")):
                continue
            if u.startswith(("http://", "https://", "//")):
                parsed = _up.urlparse(u if not u.startswith("//") else "https:" + u)
                if parsed.netloc not in ("manavideosmedia.com", "www.manavideosmedia.com"):
                    continue
                path = _up.unquote(parsed.path).lstrip("/")
            else:
                parsed = _up.urlparse(u)
                path = _up.unquote(parsed.path)
                if not path:
                    continue
                if not path.startswith("/"):
                    base = str(Path(page).parent)
                    path = os.path.normpath(os.path.join(base, path)) if base != "." else os.path.normpath(path)
                else:
                    path = path.lstrip("/")
            checked += 1
            if not exists(path):
                broken.append(f"{page} -> {u}")
    if broken:
        result.fail("broken internal links", "; ".join(broken[:10]))
    else:
        result.ok(f"all {checked} internal links/assets resolve ({len(pages)} pages)")
    for name in ("sitemap.xml", "rss.xml"):
        urls = re.findall(r"https://manavideosmedia\.com([^<\s\"]*)", (SITE / name).read_text())
        bad = [u for u in urls if not exists(_up.unquote(u).lstrip("/"))]
        if bad:
            result.fail(f"{name} stale entries", "; ".join(bad[:10]))
        else:
            result.ok(f"{name}: all {len(urls)} URLs resolve")
    sm = (SITE / "sitemap.xml").read_text()
    missing = [f.name for f in (SITE / "articles").glob("*.html") if f"articles/{f.name}" not in sm]
    if missing:
        result.fail("sitemap missing articles", "; ".join(missing[:10]))
    else:
        result.ok("sitemap covers every article")
    idx = _json.loads((SITE / "search-index.json").read_text())
    items = idx if isinstance(idx, list) else idx.get("articles", idx.get("items", []))
    bad = []
    for it in items:
        u = it.get("url") or it.get("href") or it.get("slug", "")
        path = _up.urlparse(u).path.lstrip("/") if "://" in u else u.lstrip("/")
        if path and not path.startswith("articles/"):
            path = "articles/" + path
        if not exists(path):
            bad.append(u)
    if bad:
        result.fail("search-index stale entries", "; ".join(bad[:10]))
    else:
        result.ok(f"search-index: all {len(items)} entries resolve")



def test_custom_404():
    """Test 14: branded 404.html — absolute paths, search, latest, sync wiring"""
    print("\n[14] Custom 404 Page")
    import json as _json
    page = (SITE / "404.html").read_text() if (SITE / "404.html").exists() else ""
    m = re.search(r"LATEST-404:START -->(.*?)<!-- LATEST-404:END", page, re.S)
    latest = re.findall(r'href="(/articles/[^"]+)"', m.group(1)) if m else []
    idx = _json.loads((SITE / "search-index.json").read_text())["articles"]
    newest = max(e["d"] for e in idx)
    checks = [
        (bool(page), "404.html exists at root (Cloudflare Pages serves it with 404 status)"),
        ('name="robots" content="noindex"' in page, "404 is noindex"),
        ('href="/styles.css?v=' in page and 'src="/navfix.js"' in page,
         "absolute asset paths (404 serves at any URL depth)"),
        ('class="mainnav"' in page and 'href="/today"' in page and 'href="/stories"' in page,
         "header/nav with Home/Today/Stories links"),
        ('action="/" method="get"' in page and 'name="q"' in page,
         "search prompt deep-links to header search (?q=)"),
        (len(latest) == 5, f"latest stories list has 5 entries ({len(latest)})"),
        (bool(latest) and all((SITE / (u.lstrip("/") + ".html")).exists() for u in latest),
         "latest story links resolve to articles"),
        (newest in (m.group(1) if m else ""), f"latest list is current (newest date {newest})"),
        ('"404.html"' in (SITE / "sync.py").read_text()
         and "update_404_latest" in (SITE / "sync.py").read_text(),
         "sync.py refreshes 404 latest list and pushes 404.html"),
        ("Page Not Found" in (SITE / "lang.js").read_text()
         and ".not-found" in (SITE / "lang.js").read_text(),
         "Telugu toggle covers 404 chrome"),
    ]
    for ok, label in checks:
        result.ok(label) if ok else result.fail("custom 404", label)

def test_accessibility():
    """Test 15: a11y.js wiring — skip link, focus, contrast, targets, motion"""
    print("\n[15] Accessibility")
    a11y = (SITE / "a11y.js").read_text() if (SITE / "a11y.js").exists() else ""
    navfix = (SITE / "navfix.js").read_text()
    sync = (SITE / "sync.py").read_text()
    checks = [
        (bool(a11y), "a11y.js exists"),
        ("/a11y.js?v=" in navfix, "navfix.js loads a11y.js on every page"),
        ('"a11y.js"' in sync, "sync.py pushes a11y.js"),
        ("mv-skip" in a11y and "Skip to content" in a11y, "skip-to-content link"),
        (":focus-visible" in a11y, "visible keyboard focus outlines"),
        ("prefers-reduced-motion" in a11y, "reduced-motion support"),
        ("#f6dc8f" in a11y and "#0f7a3d" in a11y and "#145dbf" in a11y,
         "AA contrast fixes (brand gold, share buttons)"),
        ("min-height: 44px" in a11y, "44px tap targets"),
        ("aria-current" in a11y and "aria-expanded" in a11y,
         "aria-current + mobile-menu aria-expanded"),
        ("aria-hidden" in a11y, "decorative images/logo hidden from AT"),
        ("mv-hfix" in a11y, "heading-order fix for footer/contact titles"),
        ("min-height:44px" in (SITE / "search.js").read_text()
         and "min-height:44px" in (SITE / "lang.js").read_text(),
         "search + language toggle 44px targets"),
    ]
    for ok, label in checks:
        result.ok(label) if ok else result.fail("accessibility", label)


def test_structured_data():
    """Test 16: JSON-LD structured data parses and covers articles/home/FAQ"""
    print("\n[16] Structured data")
    def graphs(path):
        out=[]
        for m in re.findall(r'<script type="application/ld\+json">(.*?)</script>',
                            path.read_text(errors="ignore"), re.DOTALL):
            d=json.loads(m)
            out += d.get("@graph",[d])
        return out
    arts=sorted((SITE/"articles").glob("*.html"))
    ok=0
    for fp in arts:
        try:
            nodes=graphs(fp)
            na=[n for n in nodes if n.get("@type")=="NewsArticle"]
            bc=[n for n in nodes if n.get("@type")=="BreadcrumbList"]
            if na and bc and na[0].get("headline") and na[0].get("publisher"):
                ok+=1
        except Exception:
            pass
    checks=[
        (ok==len(arts) and len(arts)>0, f"all {len(arts)} articles NewsArticle+BreadcrumbList ({ok})"),
        (any(n.get("@type")=="WebSite" and n.get("potentialAction",{}).get("@type")=="SearchAction"
             for n in graphs(SITE/"index.html")), "homepage WebSite SearchAction"),
        (any(n.get("@type")=="NewsMediaOrganization" for n in graphs(SITE/"index.html")),
         "homepage NewsMediaOrganization"),
        (any(n.get("@type")=="FAQPage" and len(n.get("mainEntity",[]))>=1
             for n in graphs(SITE/"matrimony.html")), "matrimony FAQPage"),
        ("article_structured_data" in (SITE/"sync.py").read_text(),
         "sync.py template emits structured data"),
    ]
    for good,label in checks:
        result.ok(label) if good else result.fail("structured data",label)


def test_related_stories():
    """Test 17: related stories — static block or related.js fallback on every article"""
    nav = (SITE / "navfix.js").read_text(encoding="utf-8")
    rel = (SITE / "related.js").read_text(encoding="utf-8") if (SITE / "related.js").exists() else ""
    sync = (SITE / "sync.py").read_text(encoding="utf-8")
    arts = list((SITE / "articles").glob("*.html"))
    static = sum(1 for a in arts if 'class="related-stories"' in a.read_text(encoding="utf-8", errors="ignore"))
    checks = [
        ("related.js?v=" in nav, "navfix loads related.js"),
        ("search-index.json" in rel and "related-card" in rel, "related.js builds cards from search index"),
        ("related.js" in sync, "sync.py pushes related.js"),
        (static > 100, f"static related blocks present ({static}/{len(arts)}), rest via related.js"),
    ]
    for good, label in checks:
        result.ok(label) if good else result.fail("related stories", label)


def test_back_to_top():
    """Test 18: back-to-top button — shared top.js on every page"""
    nav = (SITE / "navfix.js").read_text(encoding="utf-8")
    top = (SITE / "top.js").read_text(encoding="utf-8") if (SITE / "top.js").exists() else ""
    lang = (SITE / "lang.js").read_text(encoding="utf-8")
    sync = (SITE / "sync.py").read_text(encoding="utf-8")
    checks = [
        ("top.js?v=" in nav, "navfix loads top.js on every page"),
        ("mv-back-to-top" in top and "scrollY > 600" in top, "button appears after scroll"),
        ("width:48px" in top and "height:48px" in top, "48px tap target (>=44px)"),
        ("prefers-reduced-motion" in top and "behavior: reduced ? 'auto' : 'smooth'" in top,
         "smooth scroll, reduced-motion respected"),
        ("'Back to top':" in lang and "పైకి వెళ్లండి" in top, "aria-label EN/Telugu"),
        ('"top.js"' in sync, "sync.py pushes top.js"),
    ]
    for good, label in checks:
        result.ok(label) if good else result.fail("back to top", label)

def test_reading_time_share():
    """Test 19: reading time computed + share row on every article"""
    nav = (SITE / "navfix.js").read_text(encoding="utf-8")
    share = (SITE / "share.js").read_text(encoding="utf-8") if (SITE / "share.js").exists() else ""
    sync = (SITE / "sync.py").read_text(encoding="utf-8")
    arts = list((SITE / "articles").glob("*.html"))
    with_share = sum(1 for a in arts if 'share-btn whatsapp' in a.read_text(encoding="utf-8", errors="ignore"))
    with_read = sum(1 for a in arts if 'min read' in a.read_text(encoding="utf-8", errors="ignore"))
    checks = [
        ("share.js?v=" in nav, "navfix loads share.js on every page"),
        ("words / 200" in share and "నిమిషాల చదువు" in share, "reading time computed from body, EN/Telugu"),
        ("navigator.share" in share, "native share button where supported"),
        ('"share.js"' in sync and "def reading_minutes" in sync, "sync.py pushes share.js + computes read_min"),
        (with_share == len(arts), f"share row on all articles ({with_share}/{len(arts)})"),
        (with_read == len(arts), f"reading time on all articles ({with_read}/{len(arts)})"),
    ]
    for good, label in checks:
        result.ok(label) if good else result.fail("reading time/share", label)


def test_print_stylesheet():
    """Test 20: print stylesheet — clean articles via shared print.js"""
    nav = (SITE / "navfix.js").read_text(encoding="utf-8")
    pr = (SITE / "print.js").read_text(encoding="utf-8") if (SITE / "print.js").exists() else ""
    sync = (SITE / "sync.py").read_text(encoding="utf-8")
    checks = [
        ("print.js?v=" in nav, "navfix loads print.js on every page"),
        ("@media print" in pr and "background:#fff" in pr and "color:#000" in pr,
         "black-on-white print rules"),
        (all(x in pr for x in [".mainnav", "#news-ticker", ".share",
                               ".related-stories", ".mv-top", "#mv-install"]),
         "nav/ticker/share/related/back-to-top/install hidden in print"),
        ('a[href^="http"]:not([href*="manavideosmedia.com"])::after' in pr,
         "external link URLs shown in print"),
        ("mv-print-attribution" in pr and "Mana Videos Media" in pr,
         "print attribution footer with URL"),
        ("break-inside:avoid" in pr and "orphans:3" in pr, "sensible page breaks"),
        ('"print.js"' in sync, "sync.py pushes print.js"),
    ]
    for good, label in checks:
        result.ok(label) if good else result.fail("print stylesheet", label)


def test_saved_bookmarks():
    """Test 21: save/bookmark articles — button, header link, saved page"""
    nav = (SITE / "navfix.js").read_text(encoding="utf-8")
    sv = (SITE / "saved.js").read_text(encoding="utf-8") if (SITE / "saved.js").exists() else ""
    page = (SITE / "saved.html").read_text(encoding="utf-8") if (SITE / "saved.html").exists() else ""
    sync = (SITE / "sync.py").read_text(encoding="utf-8")
    lang = (SITE / "lang.js").read_text(encoding="utf-8")
    checks = [
        ("saved.js?v=" in nav, "navfix loads saved.js on every page"),
        ("mvSaved" in sv and "localStorage" in sv, "saved list in localStorage, no account"),
        (".share-buttons" in sv and "articleButtons" in sv, "bookmark button in article share rows"),
        ("cardButtons" in sv and ".card" in sv, "bookmark button on story cards"),
        ("mv-saved-link" in sv and "mv-saved-count" in sv, "header Saved link with count"),
        ("aria-pressed" in sv and "min-height:44px" in sv, "44px toggle with aria-pressed"),
        ("mv-saved-remove" in sv and "mv-saved-clear" in sv, "remove + clear-all on saved page"),
        ("సేవ్" in sv, "Telugu save labels"),
        ('id="mv-saved-list"' in page and "Saved Stories" in page, "saved page renders list host"),
        ('"saved.js"' in sync and '"saved.html"' in sync, "sync.py pushes saved.js + saved.html"),
        ("Saved Stories" in lang, "Telugu dictionary covers saved page"),
    ]
    for good, label in checks:
        result.ok(label) if good else result.fail("saved bookmarks", label)


def test_consolidated_chrome():
    """Test 22: duplicate inline scripts consolidated into chrome.js"""
    print("\n[22] Consolidated Chrome (chrome.js, SW shell, llms.txt)")
    chrome = (SITE / "chrome.js").read_text(encoding="utf-8") if (SITE / "chrome.js").exists() else ""
    nav = (SITE / "navfix.js").read_text(encoding="utf-8")
    sync = (SITE / "sync.py").read_text(encoding="utf-8")
    sw = (SITE / "sw.js").read_text(encoding="utf-8")
    llms = (SITE / "llms.txt").read_text(encoding="utf-8")
    root = [p for p in SITE.glob("*.html") if not p.name.startswith("google") and p.name not in ("channels.html","horoscope.html")]
    dupes = [p.name for p in root if any(m in p.read_text(encoding="utf-8")
             for m in ("var teDays", "function startTicker", "Dropdown: hover"))]
    checks = [
        ("chrome.js?v=" in nav, "navfix loads chrome.js on every page"),
        (all(m in chrome for m in ("teDays", "startTicker", "has-dropdown", "read-progress", "serviceWorker")),
         "chrome.js carries date/ticker/dropdown/progress/SW"),
        ("back-to-top" not in chrome, "no dead inline back-to-top in chrome.js (top.js owns it)"),
        ("__mvChrome" in chrome and "aria-haspopup" in chrome, "double-init guards for existing articles"),
        (not dupes, f"no duplicated inline scripts in root pages {dupes}"),
        ('"chrome.js"' in sync and "teDays" not in sync, "sync.py templates clean + pushes chrome.js"),
        ("mvm-shell-v11" in sw and "styles.css?v=20261223a" in sw and "chrome.js" in sw,
         "SW shell refreshed (cache v2, current CSS/JS)"),
        ("9 AM and 6 PM" in llms and ".html" not in llms, "llms.txt times + clean URLs"),
    ]
    for good, label in checks:
        result.ok(label) if good else result.fail("consolidated chrome", label)


def test_category_pages():
    """Test 23: category landing pages /visa /community /politics /nri-hub"""
    print("\n[23] Category Landing Pages")
    import json as _json
    sync = (SITE / "sync.py").read_text(encoding="utf-8")
    sitemap = (SITE / "sitemap.xml").read_text(encoding="utf-8")
    chrome = (SITE / "chrome.js").read_text(encoding="utf-8")
    lang = (SITE / "lang.js").read_text(encoding="utf-8")
    pages = {"visa": "Visa &amp; Immigration", "community": "Community News",
             "politics": "Politics", "nri-hub": "NRI Hub"}
    checks = []
    for slug, label in pages.items():
        fp = SITE / f"{slug}.html"
        page = fp.read_text(encoding="utf-8") if fp.exists() else ""
        checks.append((bool(page) and f"<h1>{label}</h1>" in page,
                       f"/{slug} exists with category h1"))
        checks.append((f'rel="canonical" href="https://manavideosmedia.com/{slug}"' in page
                       and 'name="description"' in page,
                       f"/{slug} canonical + meta description"))
        checks.append(('"CollectionPage"' in page and '"ItemList"' in page
                       and '"BreadcrumbList"' in page,
                       f"/{slug} CollectionPage/ItemList/Breadcrumb schema"))
        try:
            m = re.search(r'<script type="application/ld\+json">(.*?)</script>', page, re.S)
            _json.loads(m.group(1)); schema_ok = True
        except Exception:
            schema_ok = False
        checks.append((schema_ok, f"/{slug} JSON-LD parses"))
        cards = page.count('class="card"')
        checks.append((cards >= 10 and 'href="/articles/' in page,
                       f"/{slug} lists article cards ({cards})"))
        checks.append((f"<loc>https://manavideosmedia.com/{slug}</loc>" in sitemap,
                       f"/{slug} in sitemap"))
        checks.append((f'"{slug}.html"' in sync, f"sync.py pushes {slug}.html"))
    checks += [
        ("build_category_pages" in sync and "category_changed = build_category_pages()" in sync,
         "sync.py regenerates category pages every run"),
        ("?cat=" in chrome and "'/nri-hub'" in chrome,
         "chrome.js rewrites legacy ?cat= links on existing articles"),
        (".category-intro" in lang and "వార్తలు" in lang,
         "Telugu chrome for category intro/count"),
        (all(f'href="/{s}"' in (SITE / "index.html").read_text(encoding="utf-8")
             for s in pages),
         "homepage nav/footer link to category pages"),
    ]
    for good, label in checks:
        result.ok(label) if good else result.fail("category pages", label)


def test_font_size_toggle():
    """Test 24: A-/A+ article text-size toggle (fontsize.js)"""
    print("\n[24] Font-Size Toggle")
    js = (SITE / "fontsize.js").read_text(encoding="utf-8") if (SITE / "fontsize.js").exists() else ""
    nav = (SITE / "navfix.js").read_text(encoding="utf-8")
    sync = (SITE / "sync.py").read_text(encoding="utf-8")
    sw = (SITE / "sw.js").read_text(encoding="utf-8")
    checks = [
        ("fontsize.js?v=" in nav, "navfix loads fontsize.js on every page"),
        ("mvFontScale" in js and "[90, 100, 110, 120, 130]" in js,
         "steps 90-130% persisted in localStorage mvFontScale"),
        ("--mv-font-scale" in js and ".article-body{font-size:calc(16px" in js,
         "scales article body only (16px base = unchanged at 100%)"),
        ("mv-font-body" in js, "fallback for oldest articles without .article-body"),
        ("min-width:44px" in js and "min-height:44px" in js, "44px tap targets"),
        ("Decrease text size" in js and "అక్షరాలు పెద్దవి చేయండి" in js
         and "అక్షరాల పరిమాణం" in js, "EN + Telugu aria labels"),
        ("aria-live" in js and "disabled" in js, "aria-live % + disabled at step ends"),
        ('"fontsize.js"' in sync, "sync.py pushes fontsize.js"),
        ("fontsize.js" in sw, "service worker shell precaches fontsize.js"),
    ]
    for good, label in checks:
        result.ok(label) if good else result.fail("font-size toggle", label)


def test_news_sitemap_indexnow():
    """Test 25: Google News sitemap (48h) + IndexNow ping on sync"""
    print("\n[25] News Sitemap + IndexNow")
    import xml.etree.ElementTree as ET
    from datetime import datetime as _dt, timedelta as _td
    sync = (SITE / "sync.py").read_text(encoding="utf-8")
    robots = (SITE / "robots.txt").read_text(encoding="utf-8")
    ns = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9",
          "news": "http://www.google.com/schemas/sitemap-news/0.9"}
    urls, dates, titles_ok = [], [], True
    try:
        root = ET.parse(SITE / "news-sitemap.xml").getroot()
        for u in root.findall("sm:url", ns):
            urls.append(u.findtext("sm:loc", "", ns))
            dates.append(u.findtext("news:news/news:publication_date", "", ns))
            if not u.findtext("news:news/news:title", "", ns):
                titles_ok = False
            if u.findtext("news:news/news:publication/news:name", "", ns) != "Mana Videos Media":
                titles_ok = False
            if u.findtext("news:news/news:publication/news:language", "", ns) != "en":
                titles_ok = False
        xml_ok = True
    except Exception:
        xml_ok = False
    try:
        from zoneinfo import ZoneInfo
        cutoff = (_dt.now(ZoneInfo("America/Chicago")) - _td(hours=48)).strftime("%Y-%m-%d")
    except Exception:
        cutoff = (_dt.now() - _td(hours=48)).strftime("%Y-%m-%d")
    m = re.search(r'INDEXNOW_KEY = "([0-9a-f]{32})"', sync)
    key = m.group(1) if m else ""
    key_file = SITE / f"{key}.txt" if key else None
    checks = [
        (xml_ok and len(urls) >= 1, f"news-sitemap.xml parses with {len(urls)} recent articles"),
        (all(u.startswith("https://manavideosmedia.com/articles/") for u in urls),
         "news sitemap URLs are article URLs"),
        (bool(dates) and all(d >= cutoff for d in dates),
         f"all publication_dates inside 48h window (cutoff {cutoff})"),
        (titles_ok, "news:title + publication name/language on every entry"),
        ("Sitemap: https://manavideosmedia.com/news-sitemap.xml" in robots,
         "robots.txt points at news sitemap"),
        ("build_news_sitemap" in sync and "news_changed = build_news_sitemap()" in sync,
         "sync.py regenerates news sitemap every run"),
        ('"news-sitemap.xml"' in sync and '"robots.txt"' in sync,
         "sync.py pushes news-sitemap.xml + robots.txt"),
        (bool(key) and key_file.exists() and key_file.read_text().strip() == key,
         "IndexNow key file self-hosted and matches sync.py key"),
        ("ping_indexnow" in sync and "api.indexnow.org/indexnow" in sync
         and "keyLocation" in sync, "sync.py pings IndexNow with keyLocation"),
        ("timeout=10" in sync and "non-blocking" in sync,
         "IndexNow ping is timeout-bounded and non-blocking"),
    ]
    for good, label in checks:
        result.ok(label) if good else result.fail("news sitemap/indexnow", label)



def test_mobile_nav_single_row():
    """Test 26: mobile nav single row (2026-12-18 user screenshot).

    The a11y 44px tap-target rule (.mainnav .navlinks a display:
    inline-flex) outranked styles.css hiding the desktop News/Services
    link on mobile, so link + .mnav-label both showed stacked in two
    rows and EN/Telugu + search + saved squeezed the links. Guard the
    override, the compact controls, and the toggle's topbar placement.
    """
    print("\n[26] Mobile Nav Single Row (no duplicate News/Services)")
    a11y = (SITE / "a11y.js").read_text()
    lang = (SITE / "lang.js").read_text()
    nav = (SITE / "navfix.js").read_text()
    sw = (SITE / "sw.js").read_text()
    checks = [
        (".navlinks .has-dropdown > a { display: none !important; }" in a11y,
         "desktop dropdown link hidden again on mobile/touch (no duplicate)"),
        (".mainnav .navlinks { flex: 1 1 auto; min-width: 0;" in a11y
         and "flex-wrap: nowrap" in a11y,
         "nav links are one shrinkable scroll row"),
        (".mv-search-btn, .mv-saved-link" in a11y and "min-width: 38px" in a11y,
         "search + saved compact 38px circles on mobile"),
        (".topbar .social { display: none; }" in a11y,
         "topbar social links hidden on mobile (room for language toggle)"),
        ("matchMedia('(max-width: 768px)')" in lang
         and "'.topbar .container'" in lang,
         "language toggle moves to topbar on phones, nav on desktop"),
        ("/a11y.js?v=20261219a" in nav and "/lang.js?v=20261221b" in nav,
         "navfix loads bumped a11y/lang versions"),
        ("mvm-shell-v11" in sw and "a11y.js?v=20261219a" in sw
         and "lang.js?v=20261221b" in sw,
         "service worker shell v10 precaches bumped scripts"),
        (".section-head h2 { min-width: 0; flex-wrap: wrap; }" in a11y
         and ".section-head .more { flex: 0 0 auto; }" in a11y,
         "section-head shrinks/wraps at 360px (no View-all overflow)"),
    ]
    for good, label in checks:
        result.ok(label) if good else result.fail("mobile nav", label)


def test_enhancements_20261221():
    """Six enhancements approved 2026-12-21: RSS enrichment, page
    weight, recently viewed, prev/next, visa-help, search filters."""
    print("\n[Enhancements 2026-12-21]")
    import xml.etree.ElementTree as ET
    try:
        root = ET.parse(SITE / "rss.xml").getroot()
        items = root.findall("./channel/item")
        ok = bool(items) and all(
            it.findtext("description") and it.findtext("category") and
            it.find("{http://search.yahoo.com/mrss/}content") is not None
            for it in items)
        if ok: result.ok(f"RSS items carry description+category+media ({len(items)})")
        else: result.fail("RSS items carry description+category+media")
    except Exception as e:
        result.fail("RSS parses", str(e))
    for name, cap in [("stories.html", 290000), ("community.html", 125000),
                      ("index.html", 115000)]:
        size = (SITE / name).stat().st_size
        (result.ok if size <= cap else result.fail)(
            f"{name} page weight {size} <= {cap}")
    recent = (SITE / "recent.js").read_text()
    navfix = (SITE / "navfix.js").read_text()
    ok = "mvRecent" in recent and "Continue Reading" in recent and "recent.js" in navfix
    (result.ok if ok else result.fail)("recently viewed strip wired via navfix")
    related = (SITE / "related.js").read_text()
    ok = "mv-prevnext" in related and "Newer Story" in related and "Older Story" in related
    (result.ok if ok else result.fail)("prev/next article links in related.js")
    vh = SITE / "visa-help.html"
    ok = vh.exists() and "cgihouston.gov.in" in vh.read_text() and \
        "visa-help" in (SITE / "visa.html").read_text() and \
        "visa-help" in (SITE / "sitemap.xml").read_text()
    (result.ok if ok else result.fail)("visa-help page + links + sitemap")
    search = (SITE / "search.js").read_text()
    ok = "mv-chip" in search and "mv-search-sort" in search and "activeCat" in search
    (result.ok if ok else result.fail)("search category chips + sort")
    sw = (SITE / "sw.js").read_text()
    (result.ok if "mvm-shell-v11" in sw and "recent.js" in sw else result.fail)(
        "service worker shell v10 includes recent.js")


def test_enhancements_batch2_20261221():
    """Batch 2 (2026-12-21): listen, topic hubs, reels archive,
    events calendar, corrections policy, offline saved reading."""
    print("\n[Enhancements batch 2 2026-12-21]")
    listen = (SITE / "listen.js").read_text()
    navfix = (SITE / "navfix.js").read_text()
    ok = ("speechSynthesis" in listen and "mv-listen" in listen
          and "te-IN" in listen and "listen.js" in navfix)
    (result.ok if ok else result.fail)("listen-to-article wired via navfix")
    sitemap = (SITE / "sitemap.xml").read_text()
    for slug, minimum in [("topic-h1b", 20), ("topic-opt", 5), ("topic-houston", 5)]:
        fp = SITE / f"{slug}.html"
        n = fp.read_text().count('class="card"') if fp.exists() else 0
        ok = fp.exists() and n >= minimum and slug in sitemap
        (result.ok if ok else result.fail)(f"{slug} hub cards={n} + sitemap")
    reels = (SITE / "reels.html").read_text() if (SITE / "reels.html").exists() else ""
    import re as _re
    reel_urls = set(_re.findall(r"instagram\.com/reel/[A-Za-z0-9_-]+", reels))
    ok = len(reel_urls) >= 100 and "reels" in sitemap and "/reels" in (SITE / "index.html").read_text()
    (result.ok if ok else result.fail)(f"reels archive real URLs={len(reel_urls)} + homepage link")
    events = (SITE / "events.html").read_text() if (SITE / "events.html").exists() else ""
    ok = bool(events) and "events" in sitemap and "/events" in (SITE / "community.html").read_text()
    (result.ok if ok else result.fail)("events page + community link + sitemap")
    corr = (SITE / "corrections.html").read_text() if (SITE / "corrections.html").exists() else ""
    ok = ("AI-generated Telugu voice" in corr and "manavideosmedia@gmail.com" in corr
          and "/corrections" in (SITE / "about.html").read_text()
          and "corrections" in sitemap)
    (result.ok if ok else result.fail)("corrections policy + about link + sitemap")
    sw = (SITE / "sw.js").read_text()
    saved = (SITE / "saved.js").read_text()
    ok = ("mvm-saved-v1" in sw and "MV_CACHE_SAVED" in sw
          and "MV_CACHE_SAVED" in saved and "offline" in saved.lower()
          and "listen.js" in sw)
    (result.ok if ok else result.fail)("offline saved cache in SW + saved.js")
    sync = (SITE / "sync.py").read_text()
    ok = all(fn in sync for fn in ("build_topic_hubs", "build_reels_page",
                                   "build_events_page", "build_corrections_page"))
    (result.ok if ok else result.fail)("batch-2 builders folded into sync.py")

def test_enhancements_batch3_20261221():
    """Batch 3 (2026-12-21): TL;DR, dark/light, category RSS,
    weather strip, lightbox, lite mode."""
    print("\n--- Enhancements batch 3 (2026-12-21) ---")
    navfix = (SITE / "navfix.js").read_text()
    article = (SITE / "article.js").read_text() if (SITE / "article.js").exists() else ""
    ok = ("mv-tldr" in article and "Key Points" in article
          and "ముఖ్యాంశాలు" in article and "article.js" in navfix)
    (result.ok if ok else result.fail)("TL;DR extractive key-points wired")
    ok = ("mv-lightbox" in article and "Escape" in article
          and "aria-modal" in article)
    (result.ok if ok else result.fail)("image lightbox with Esc/aria")
    theme = (SITE / "theme.js").read_text() if (SITE / "theme.js").exists() else ""
    index = (SITE / "index.html").read_text()
    styles = (SITE / "styles.css").read_text()
    ok = ("mvThemeChoice" in theme and "mvThemeChoice" in index
          and "prefers-color-scheme" not in index
          and "dataset.theme" in index and 'html[data-theme="light"]' in styles
          and "styles.css?v=20261223a" in index and "theme.js" in navfix)
    (result.ok if ok else result.fail)("dark/light toggle + early script + light CSS")
    ok = ("mvLite" in theme and "mv-lite" in theme and "mv-lite" in index)
    (result.ok if ok else result.fail)("lite text-only mode persisted")
    import xml.etree.ElementTree as ET
    feeds_ok = True
    for cat, page in [("visa", "visa.html"), ("community", "community.html"),
                      ("politics", "politics.html"), ("nri", "nri-hub.html")]:
        fp = SITE / f"rss-{cat}.xml"
        try:
            items = ET.parse(fp).getroot().findall(".//item")
            feeds_ok = feeds_ok and len(items) >= 5 and \
                items[0].find("description") is not None and \
                f"rss-{cat}.xml" in (SITE / page).read_text()
        except Exception:
            feeds_ok = False
    (result.ok if feeds_ok else result.fail)("category RSS feeds parse + autodiscovery")
    weather = (SITE / "weather.js").read_text() if (SITE / "weather.js").exists() else ""
    headers = (SITE / "_headers").read_text()
    ok = ("api.open-meteo.com" in weather and "Hyderabad" in weather
          and "mvWeather" in weather and "weather.js" in navfix
          and "https://api.open-meteo.com" in headers)
    (result.ok if ok else result.fail)("weather strip + CSP connect-src")
    sw = (SITE / "sw.js").read_text()
    ok = ("mvm-shell-v11" in sw and "theme.js" in sw and "article.js" in sw
          and "weather.js" in sw)
    (result.ok if ok else result.fail)("SW shell v10 precaches batch-3 JS")
    sync = (SITE / "sync.py").read_text()
    ok = ("rss-{cat}.xml" in sync and "mvThemeChoice" in sync
          and "prefers-color-scheme" not in sync
          and "styles.css?v=20261223a" in sync)
    (result.ok if ok else result.fail)("batch-3 folded into sync.py")

def test_enhancements_batch4_20261221():
    """Batch 4 (2026-12-21): WhatsApp digest, popular topics,
    saved tags, Umami events, image sitemap + FAQ schema."""
    print("\n--- Enhancements batch 4 (2026-12-21) ---")
    navfix = (SITE / "navfix.js").read_text()
    digest = (SITE / "digest.js").read_text() if (SITE / "digest.js").exists() else ""
    ok = ("wa.me" in digest and "search-index.json" in digest
          and "digest.js" in navfix and "whatsapp-digest" in digest)
    (result.ok if ok else result.fail)("WhatsApp daily digest wired")
    search = (SITE / "search.js").read_text()
    ok = ("Popular topics" in search and "mv-popular-chip" in search
          and ">= 5" in search)
    (result.ok if ok else result.fail)("popular topics chips count-based")
    saved = (SITE / "saved.js").read_text()
    ok = ("tagsFor" in saved and "mv-saved-tags" in saved and "activeTag" in saved)
    (result.ok if ok else result.fail)("saved article auto-tags + filter")
    track = (SITE / "track.js").read_text() if (SITE / "track.js").exists() else ""
    events = all(x in (SITE / f).read_text() for f, x in [
        ("listen.js", "listen-play"), ("saved.js", "mvTrack('save')"),
        ("share.js", "mvTrack('share'"), ("search.js", "search-submit"),
        ("theme.js", "theme-toggle"), ("theme.js", "lite-toggle"),
        ("weather.js", "weather-tap")])
    headers = (SITE / "_headers").read_text()
    ok = ("umami.track" in track and "track.js" in navfix and events
          and "https://gateway.umami.is" in headers)
    (result.ok if ok else result.fail)("Umami click events guarded + CSP")
    import xml.etree.ElementTree as ET
    ns = {"s": "http://www.sitemaps.org/schemas/sitemap/0.9",
          "i": "http://www.google.com/schemas/sitemap-image/1.1"}
    root = ET.parse(SITE / "sitemap.xml").getroot()
    imgs = root.findall(".//i:image", ns)
    ok = len(imgs) >= 300
    (result.ok if ok else result.fail)(f"image sitemap entries={len(imgs)}")
    import json as _json, re as _re
    faq_ok = True
    for page in ("visa-help.html", "corrections.html"):
        html = (SITE / page).read_text()
        if "Frequently asked questions" not in html:
            faq_ok = False
        found = False
        for b in _re.findall(r'<script type="application/ld\+json">(.*?)</script>', html, _re.S):
            d = _json.loads(b)
            types = [d.get("@type")] + [x.get("@type") for x in d.get("@graph", [])]
            if "FAQPage" in types:
                found = True
        faq_ok = faq_ok and found
    (result.ok if faq_ok else result.fail)("FAQ visible + FAQPage schema visa-help/corrections")
    sw = (SITE / "sw.js").read_text()
    ok = ("mvm-shell-v11" in sw and "track.js" in sw and "digest.js" in sw)
    (result.ok if ok else result.fail)("SW shell v10 precaches batch-4 JS")
    sync = (SITE / "sync.py").read_text()
    ok = ("rebuild_sitemap_images" in sync and "FAQPage" in sync
          and "track.js" in sync and "digest.js" in sync)
    (result.ok if ok else result.fail)("batch-4 folded into sync.py")


def main():
    print("=" * 60)
    print("MANAVIDEOSMEDIA.COM — END-TO-END QA TEST SUITE")
    print("=" * 60)
    
    test_html_validity()
    test_css_syntax()
    test_content_sync()
    test_homepage_latest()
    test_no_broken_thumbnails()
    test_mobile_css()
    test_reel_embeds()
    test_no_duplicate_articles()
    test_search()
    test_language_toggle()
    test_matrimony()
    test_security_headers()
    test_no_broken_internal_links()
    test_custom_404()
    test_accessibility()
    test_structured_data()
    test_related_stories()
    test_back_to_top()
    test_reading_time_share()
    test_print_stylesheet()
    test_saved_bookmarks()
    test_consolidated_chrome()
    test_category_pages()
    test_font_size_toggle()
    test_news_sitemap_indexnow()
    test_mobile_nav_single_row()
    test_enhancements_20261221()
    test_enhancements_batch2_20261221()
    test_enhancements_batch3_20261221()
    test_enhancements_batch4_20261221()
    
    print("\n" + "=" * 60)
    print(f"RESULTS: {result.passed} passed, {result.failed} failed")
    print("=" * 60)
    if result.failed:
        print("\nFAILURES:")
        for e in result.errors:
            print(f"  • {e}")
        sys.exit(1)
    else:
        print("\nALL TESTS PASSED ✓")

if __name__ == "__main__":
    main()
