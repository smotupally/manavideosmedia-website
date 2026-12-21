# Mana Videos — manavideos.com

Parent-brand website: **watch / learn / play**. Entertainment + learning only.
News lives on manavideosmedia.com — this site must never carry news, visa,
politics, horoscope services or matrimony (see PLAN.md).

## Free-only architecture (hard rule)

- Plain HTML / CSS / JS. **No build step, no backend, no database,
  no paid APIs, fonts or services.**
- Hosts free on **Cloudflare Pages** (preferred, same as
  manavideosmedia.com) or GitHub Pages.
- Videos play inline via Instagram's free embed iframe.
- All video data lives in one editable file: `data.js`.
  Only add reel IDs verified live, with real titles. Never invent
  follower/view counts.

## Pages

| File | What it is |
|---|---|
| `index.html` | Hero + Netflix-style rows per entertainment channel |
| `watch.html` | Vertical swipe video feed, channel filter chips, share |
| `kids.html` | Kids Zone: Telugu alphabets + rhyme/story slide player |
| `learn.html` | Learn in 1 Minute: DevOps + Telugu phrase slide decks |
| `play.html` | Greeting maker, quiz, Telugu name-card maker (canvas) |
| `studio.html` | Brand story, channel grid, collab / media-kit |
| `404.html` | Not-found page |
| `_redirects` | Short links: `/kathalu /history /music /kitchen /beauty /automotive /devops /dj` + clean URLs |
| `_headers` | Security headers (CSP still allows instagram.com embeds) |

## Deploy — free, same repo as Media (owner decision 2026-12-21)

This site lives in the `manavideos/` subfolder of the existing
`smotupally/manavideosmedia-website` GitHub repo. It is a SEPARATE
Cloudflare Pages project from Mana Videos Media:

1. Cloudflare dashboard -> Workers & Pages -> Create -> Pages ->
   Connect to Git -> repo `smotupally/manavideosmedia-website`.
   - Root directory: **manavideos**
   - Build command: **(leave empty)**
   - Build output directory: **/** (the root directory itself)
   - Free plan is enough.
2. Verify the `*.pages.dev` preview on phone + desktop (Watch embeds).
3. Attach custom domains `manavideos.com` + `www.manavideos.com`,
   then disable the old 301 redirect rule manavideos.com ->
   manavideosmedia.com. Verify live + business-card QR.
4. Repo-root `_redirects` sends manavideosmedia.com/manavideos/*
   to manavideos.com/* so the subfolder never duplicates on Media.
5. Submit `https://manavideos.com/sitemap.xml` in Google Search Console.

Logo is inlined as WebP data URI in styles.css and favicon is SVG,
so the whole site pushes as text files (no binary upload approvals).

## Updating videos

Edit `data.js`: add `{ reel: "<shortcode>", title: "<real title>" }`
to the channel's `videos` array, newest first. Channels with an empty
array automatically show a "Preview" profile card. Commit + push —
Cloudflare Pages redeploys free, automatically.

## Local preview

```sh
cd manavideos-website
python3 -m http.server 8123
# open http://localhost:8123
```
