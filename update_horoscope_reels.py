# RETIRED 2026-12-21: horoscope moved to manavideos.com/horoscope; do not run.
raise SystemExit("retired: horoscope moved to manavideos.com")
#!/usr/bin/env python3
"""
Auto-update horoscope.html RASHI_REELS from @manavideos_horoscope Instagram.
Fetches latest reels, parses Telugu captions for rashi + type, updates mapping.
Run manually or via cron. Only updates horoscope.html, does NOT upload.
"""
import json, re, subprocess, sys
from collections import defaultdict

ACCOUNT_ID = "17841416647903705"

RASHI_TE = {
    'మేష': 'Aries',
    'వృషభ': 'Taurus',
    'మిథున': 'Gemini',
    'కర్కాటక': 'Cancer',
    'సింహ': 'Leo',
    'కన్య': 'Virgo', 'కన్యా': 'Virgo',
    'తుల': 'Libra', 'తులా': 'Libra',
    'వృశ్చిక': 'Scorpio',
    'ధనుస్సు': 'Sagittarius', 'ధనస్సు': 'Sagittarius',
    'మకర': 'Capricorn',
    'కుంభ': 'Aquarius',
    'మీన': 'Pisces',
}

def get_reel_type(caption):
    """Determine reel type from caption text."""
    # Check for "MONTH YYYY" pattern (longer names first to avoid substring matches)
    import re
    month_match = re.search(r'(జనవరి|ఫిబ్రవరి|మార్చి|ఏప్రిల్|జూన్|జులై|ఆగస్టు|సెప్టెంబర్|అక్టోబర్|నవంబర్|డిసెంబర్)\s*(2026|2027)', caption)
    if month_match:
        return f"{month_match.group(1)} {month_match.group(2)}"
    # "మే" is too short and matches substrings, check it separately with word boundary
    if re.search(r'\bమే\s*(2026|2027)', caption):
        m = re.search(r'\bమే\s*(2026|2027)', caption)
        return f"మే {m.group(1)}"
    if 'పెళ్లి' in caption:
        return "Marriage Special"
    if 'టాప్ 3' in caption or 'టాప్3' in caption:
        return "Weekly Top 3"
    if 'వారం' in caption:
        return "Weekly"
    return "Special"

def main():
    print("Fetching reels from @manavideos_horoscope...")
    result = subprocess.run(
        ['instagram-cli', 'posts', '--account-id', ACCOUNT_ID, '--limit', '50'],
        capture_output=True, text=True, timeout=60
    )
    if result.returncode != 0:
        print(f"ERROR: instagram-cli failed: {result.stderr[:200]}")
        sys.exit(1)
    
    try:
        data = json.loads(result.stdout)
        posts = data.get('posts', data) if isinstance(data, dict) else data
    except json.JSONDecodeError:
        print("ERROR: Could not parse instagram-cli output")
        sys.exit(1)
    
    print(f"Found {len(posts)} posts")
    
    # Map rashi -> list of {url, label, created}
    rashi_reels = defaultdict(list)
    
    for post in posts:
        url = post.get('url', '')
        caption = post.get('post_caption', '') or ''
        created = post.get('created_at', '')
        if not url or 'reel' not in url:
            continue
        
        # Match rashi from FIRST LINE only (main subject, not compatibility mentions)
        first_line = caption.split('\n')[0]
        for te_name, en_name in RASHI_TE.items():
            if te_name + ' రాశి' in first_line:
                rtype = get_reel_type(caption)
                rashi_reels[en_name].append({
                    'url': url,
                    'label': rtype,
                    'created': created
                })
                break
    
    # Sort by date newest first, keep max 4 per rashi
    for rashi in rashi_reels:
        rashi_reels[rashi] = sorted(
            rashi_reels[rashi],
            key=lambda x: x['created'],
            reverse=True
        )[:4]
    
    print(f"\nMapped reels per rashi:")
    for r in ["Aries","Taurus","Gemini","Cancer","Leo","Virgo",
              "Libra","Scorpio","Sagittarius","Capricorn","Aquarius","Pisces"]:
        reels = rashi_reels.get(r, [])
        print(f"  {r}: {len(reels)} reels")
        for reel in reels:
            print(f"    - {reel['label']}: {reel['url']}")
    
    # Update horoscope.html
    with open('horoscope.html', encoding='utf-8') as f:
        html = f.read()
    
    # Build new RASHI_REELS JS
    new_js = 'const RASHI_REELS = {\n'
    for rashi in ["Aries","Taurus","Gemini","Cancer","Leo","Virgo",
                  "Libra","Scorpio","Sagittarius","Capricorn","Aquarius","Pisces"]:
        reels = rashi_reels.get(rashi, [])
        new_js += f'  "{rashi}": [\n'
        for r in reels:
            # Escape quotes in label
            label = r['label'].replace('"', "'")
            new_js += f'    {{"url": "{r["url"]}", "label": "{label}"}},\n'
        new_js += '  ],\n'
    new_js += '};'
    
    pattern = r'const RASHI_REELS = \{.*?\n\};'
    new_html, count = re.subn(pattern, new_js, html, flags=re.DOTALL)
    
    if count == 0:
        print("\nERROR: Could not find RASHI_REELS in horoscope.html")
        sys.exit(1)
    
    with open('horoscope.html', 'w', encoding='utf-8') as f:
        f.write(new_html)
    
    print(f"\nUpdated horoscope.html RASHI_REELS ({count} replacement)")

if __name__ == '__main__':
    main()
