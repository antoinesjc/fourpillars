"""Build the /blog hub and blog articles (static HTML in public/blog/).

    python3 tools/blog/build.py

Each article is tools/blog/articles/<slug>.html: a JSON head between
<!--META ... META--> followed by the article body (sections only).
Shared chrome (header, mountains, free-reading form, footer) is copied
from public/2027-fire-goat.html so the blog always matches the site.
"""
import html
import json
import pathlib
import re
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import dm_art  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parents[2]
SRC = ROOT / "tools/blog/articles"
OUT = ROOT / "public/blog"
SITE = "https://fourpillarsastro.com"
TEMPLATE = (ROOT / "public/2027-fire-goat.html").read_text()


def chunk(start, end, text=TEMPLATE):
    i = text.index(start)
    j = text.index(end, i) + len(end)
    return text[i:j]


HEADER = chunk('<header ', '</header>')
MOUNTAINS = chunk('<div role="img" aria-label="Pixel ink-wash mountains', '</svg>\n</div>')
FOOTER = chunk('<footer ', '</footer>')
CTA_FORM = chunk('<form action="/reading"', '</form>')


def sprite(animal, fill):
    """The pixel animal from the 2027 guide's sign list, recoloured."""
    li = chunk(f'<li class="fg-sign wb-pop" id="{animal}"', '</li>') if animal != 'goat' else \
        chunk('<li class="fg-sign wb-pop is-goat" id="goat"', '</li>')
    svg = re.search(r'<svg viewBox="([^"]+)"[^>]*><path d="([^"]+)"', li)
    return svg.group(1), svg.group(2), fill


def load(path):
    raw = path.read_text()
    m = re.match(r'\s*<!--META\s*(\{.*?\})\s*META-->\s*', raw, re.S)
    meta = json.loads(m.group(1))
    meta['slug'] = path.stem
    meta['body'] = raw[m.end():]
    return meta


def jsonld(a):
    url = f"{SITE}/blog/{a['slug']}"
    graph = [
        {
            "@type": "Article",
            "@id": url + "#article",
            "headline": a['headline'],
            "description": a['description'],
            "inLanguage": "en",
            "datePublished": a['date'],
            "dateModified": a.get('modified', a['date']),
            "mainEntityOfPage": url,
            "author": {"@type": "Organization", "name": "Four Pillars", "url": SITE + "/"},
            "publisher": {
                "@type": "Organization", "name": "Four Pillars", "url": SITE + "/",
                "logo": {"@type": "ImageObject", "url": SITE + "/img/four-pillars-logo.png"},
                "sameAs": ["https://www.instagram.com/fourpillars.astro/"],
            },
            "about": [{"@type": "Thing", "name": t} for t in a.get('about', [])],
        },
        {
            "@type": "BreadcrumbList",
            "itemListElement": [
                {"@type": "ListItem", "position": 1, "name": "Four Pillars", "item": SITE + "/"},
                {"@type": "ListItem", "position": 2, "name": "Blog", "item": SITE + "/blog"},
                {"@type": "ListItem", "position": 3, "name": a['crumb'], "item": url},
            ],
        },
    ]
    if a.get('faq'):
        graph.append({
            "@type": "FAQPage",
            "mainEntity": [
                {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": re.sub('<[^>]+>', '', ans)}}
                for q, ans in a['faq']
            ],
        })
    return json.dumps({"@context": "https://schema.org", "@graph": graph}, ensure_ascii=False, indent=1)


def head(title, description, url, og_title, og_desc, ld, og_type="article"):
    e = html.escape
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(title)}</title>
<meta name="description" content="{e(description)}">
<link rel="canonical" href="{url}">
<meta property="og:type" content="{og_type}">
<meta property="og:site_name" content="Four Pillars">
<meta property="og:url" content="{url}">
<meta property="og:title" content="{e(og_title)}">
<meta property="og:description" content="{e(og_desc)}">
<meta property="og:image" content="{SITE}/img/four-pillars-logo.png">
<meta name="twitter:card" content="summary">
<meta name="theme-color" content="#F2EEE6">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Pixelify+Sans:wght@400;500;600&amp;family=Noto+Sans+TC:wght@400;500&amp;family=DotGothic16&amp;display=swap" rel="stylesheet">
<link rel="stylesheet" href="/css/site.css">
<link rel="stylesheet" href="/css/bazi.css">
<link rel="stylesheet" href="/css/blog.css">
<script type="application/ld+json">
{ld}
</script>
</head>
<body>
<div class="wb">
<div class="px-dots" aria-hidden="true" style="position: absolute; inset: 0; opacity: .06; pointer-events: none"></div>

{HEADER}
'''


def cta(title, text):
    return f'''<section id="reading" class="wb-dark" aria-labelledby="cta-h">
<div class="wb-wrap wb-sec">
<div class="wb-two">
<div style="display: flex; flex-direction: column; gap: 18px">
<p class="wb-label" style="color: #E07A68">FREE · TAKES SECONDS</p>
<h2 id="cta-h">{title}</h2>
<p class="wb-muted">{text}</p>
</div>
{CTA_FORM}
</div>
</div>
</section>'''


TAIL = f'''
{FOOTER}
</div>

<script type="module" src="/js/home.js"></script>
<script type="module" src="/js/hit.js"></script>
</body>
</html>
'''


def faq_html(a):
    items = []
    for i, (q, ans) in enumerate(a.get('faq', [])):
        items.append(f'<details{" open" if i == 0 else ""}><summary>{q}</summary><div class="ans">{ans}</div></details>')
    return ''.join(items)


def sprites_svg(body):
    """Replace {{SPRITE:animal:#hex:class}} with inline pixel art."""
    def rep(m):
        vb, d, fill = sprite(m.group(1), m.group(2))
        return (f'<svg class="px {m.group(3)}" viewBox="{vb}" aria-hidden="true">'
                f'<path d="{d}" fill="{fill}" shape-rendering="crispEdges"/></svg>')
    return re.sub(r'\{\{SPRITE:(\w+):(#[0-9A-Fa-f]{6}):([\w -]*)\}\}', rep, body)


def article(a):
    url = f"{SITE}/blog/{a['slug']}"
    body = sprites_svg(a['body']).replace('{{MOUNTAINS}}', MOUNTAINS).replace('{{FAQ}}', faq_html(a))
    crumbs = (f'<nav aria-label="Breadcrumb"><ol class="wb-crumbs"><li><a href="/">HOME</a></li>'
              f'<li><a href="/blog">BLOG</a></li><li aria-current="page">{html.escape(a["crumb"].upper())}</li></ol></nav>')
    body = body.replace('{{CRUMBS}}', crumbs)
    body = re.sub(r'\{\{DMART:(.)\}\}', lambda m: dm_art.svg(m.group(1)), body)
    return (head(a['title'], a['description'], url, a['og_title'], a['og_desc'], jsonld(a))
            + '\n<main>\n<article>\n' + body + '\n</article>\n\n'
            + cta(a['cta_title'], a['cta_text']) + '\n</main>\n' + TAIL)


# Older guides that live outside /blog but belong in the list.
EXTRA = [
    {"href": "/2027-fire-goat", "kicker": "2027 · 丁未", "title": "2027 is the Year of the Fire Goat",
     "blurb": "Two dates to know, what 丁未 means, and how the Goat meets all twelve signs.", "date": "2026-12-12"},
    {"href": "/what-is-bazi", "kicker": "BAZI · 八字", "title": "What is BaZi?",
     "blurb": "The four pillars of your birth, the Day Master and the five elements, in ten minutes.", "date": "2026-12-12"},
    {"href": "/zodiac", "kicker": "生肖", "title": "The Chinese zodiac",
     "blurb": "Find your animal by the real solar date, then read its personality and matches.", "date": "2026-12-12"},
]


def hub(articles):
    url = SITE + "/blog"
    order = ["rat", "ox", "tiger", "rabbit", "dragon", "snake", "horse", "goat", "monkey", "rooster", "dog", "pig"]
    horo = {a['slug'].split('-')[0]: a for a in articles if a['slug'].endswith('-2027-horoscope')}
    tiles = '\n'.join(
        f'<li class="bl-tile wb-pop"><a href="/blog/{k}-2027-horoscope">'
        + sprites_svg('{{SPRITE:%s:#22211F:}}' % k)
        + f'<b>{k.title()}</b><span>{horo[k]["kicker"].split(" · ")[1]} · 2027</span></a></li>'
        for k in order if k in horo)
    cards = [{"href": f"/blog/{a['slug']}", "kicker": a['kicker'], "title": a['card_title'],
              "blurb": a['og_desc'], "date": a['date']} for a in articles if not a['slug'].endswith(('-2027-horoscope', '-day-master'))] + EXTRA
    cards.sort(key=lambda c: c['date'], reverse=True)
    dm_order = '甲乙丙丁戊己庚辛壬癸'
    dms = sorted([a for a in articles if a['slug'].endswith('-day-master')], key=lambda a: dm_order.index(a['kicker'][-1]))
    dm_tiles = '\n'.join(
        f'<li class="bl-tile wb-pop"><a href="/blog/{a["slug"]}"><span class="bl-dm cjk" lang="zh-Hant">{a["kicker"][-1]}</span>'
        f'<b>{a["crumb"].replace(" Day Master", "")}</b><span>{a["card_title"].split(": ")[1].upper()}</span></a></li>' for a in dms)
    li = '\n'.join(
        f'<li class="bl-card wb-pop"><a href="{c["href"]}"><span class="wb-label">{c["kicker"]}</span>'
        f'<h2>{c["title"]}</h2><p>{c["blurb"]}</p><span class="bl-more">READ →</span></a></li>'
        for c in cards)
    ld = json.dumps({"@context": "https://schema.org", "@type": "Blog", "name": "Four Pillars blog",
                     "url": url, "blogPost": [{"@type": "BlogPosting", "headline": a['headline'], "url": f"{SITE}/blog/{a['slug']}"} for a in articles]
                                + [{"@type": "BlogPosting", "headline": c['title'], "url": SITE + c['href']} for c in EXTRA]}, ensure_ascii=False, indent=1)
    body = f'''<div class="wb-wrap">
<nav aria-label="Breadcrumb"><ol class="wb-crumbs"><li><a href="/">HOME</a></li><li aria-current="page">BLOG</li></ol></nav>
<section class="wb-sec" style="padding-top: 24px" aria-labelledby="top">
<div class="wb-head">
<h1 id="top">The Four Pillars blog</h1>
<p class="wb-muted">Guides to BaZi and the Chinese zodiac: the year ahead, your animal, your elements. Every one ends with a free reading of your own chart.</p>
</div>
<h2 class="bl-sub" id="horoscopes">2027 horoscopes, sign by sign</h2>
<ul class="bl-tiles" style="list-style: none; margin: 0; padding: 0">
{tiles}
</ul>
<h2 class="bl-sub" id="day-masters">The ten Day Masters</h2>
<ul class="bl-tiles bl-tiles-10" style="list-style: none; margin: 0; padding: 0">
{dm_tiles}
</ul>
<h2 class="bl-sub">Guides</h2>
<ul class="bl-cards" style="list-style: none; margin: 0; padding: 0">
{li}
</ul>
</section>
</div>
'''
    return (head("Blog: BaZi and Chinese zodiac guides · Four Pillars",
                 "2027 Chinese horoscopes for all twelve signs, the ten Day Masters, Chinese New Year 2027, and guides to BaZi and the Chinese zodiac.",
                 url, "The Four Pillars blog", "Guides to BaZi and the Chinese zodiac.", ld, og_type="website")
            + '\n<main>\n' + body + MOUNTAINS + '\n'
            + cta("Read your own four pillars.", "Your animal is one of eight characters. The free reading shows all four pillars, your Day Master and your element balance. Free, no sign-up.")
            + '\n</main>\n' + TAIL)


def main():
    OUT.mkdir(exist_ok=True)
    articles = [load(p) for p in sorted(SRC.glob('*.html'))]
    for a in articles:
        (OUT / f"{a['slug']}.html").write_text(article(a))
    (OUT / "index.html").write_text(hub(articles))
    print(f"built {len(articles)} article(s) + hub into {OUT}")


if __name__ == '__main__':
    main()
