"""Rewrite the site footer on every static page: one link per topic hub.

    python3 tools/footer.py

Antoine (Dec 19 2026): the footer links each topic's hub page, never the subpages.
Generators copy the footer from existing pages (tools/blog/build.py reads
public/2027-fire-goat.html, tools/zodiac/*.py read tools/zodiac/page.html), so run
this after adding a hub, then rebuild. Idempotent.
"""
import glob
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HUBS = [
    ('/zodiac', 'Chinese zodiac', 'The twelve animals'),
    ('/zodiac/years', 'Birth years', 'Your animal and element by year'),
    ('/2027', 'The 2027 Fire Goat year', 'Horoscopes, CNY, Tai Sui, feng shui'),
    ('/compatibility', 'Compatibility', 'Calculator and all 78 pairs'),
    ('/day-masters', 'Day Masters', 'The ten Day Masters of BaZi'),
    ('/chinese-sayings', 'Chinese sayings', 'Old words and what they mean'),
    ('/blog', 'Guides', 'What is BaZi, yin and yang and more'),
    ('/#chart', 'Free reading', 'Your four pillars in seconds'),
    ('/shop', 'Shop', 'The Zodiac Collection'),
]
NAV = ('<nav class="ft-hubs" aria-label="Explore">'
       + ''.join(f'<a class="ft-hub" href="{h}"><b>{t}</b><span>{s}</span></a>' for h, t, s in HUBS)
       + '</nav>\n')
BOTTOM = '<div style="max-width: 1200px; margin: 0 auto; padding: 28px 32px; display: flex;'


def fix(t):
    i = t.find('<footer')
    if i < 0:
        return t
    j = t.index('>', i) + 1
    k = t.index(BOTTOM, j)
    return t[:j] + '\n' + NAV + t[k:]


def main():
    files = glob.glob(os.path.join(ROOT, 'public/**/*.html'), recursive=True) + [os.path.join(ROOT, 'tools/zodiac/page.html')]
    n = 0
    for f in files:
        t = open(f, encoding='utf-8').read()
        u = fix(t)
        if u != t:
            open(f, 'w', encoding='utf-8').write(u)
            n += 1
    print(f'footer updated in {n} files')


if __name__ == '__main__':
    main()
