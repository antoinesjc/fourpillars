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


# ---- data placeholders for the 2027 guides ----
ORDER12 = ["rat", "ox", "tiger", "rabbit", "dragon", "snake", "horse", "goat", "monkey", "rooster", "dog", "pig"]
HEX = {"blue": "#3B5B7A", "gold": "#C8A24A", "green": "#5E8A5C", "white": "#FFFFFF", "yellow": "#D9B45A", "grey": "#9A958D",
       "orange": "#D9803A", "red": "#A33A2C", "pink": "#D98C8C", "purple": "#6E4A7E", "silver": "#BFC2C4",
       "light yellow": "#EBD891", "black": "#22211F", "brown": "#7A5636"}
# Traditional lucky colours and numbers of each animal.
LUCKY_SIGNS = {
    "rat": (["blue", "gold", "green"], "2, 3"), "ox": (["white", "yellow", "green"], "1, 4"),
    "tiger": (["blue", "grey", "orange"], "1, 3, 4"), "rabbit": (["red", "pink", "purple", "blue"], "3, 4, 6"),
    "dragon": (["gold", "silver", "grey"], "1, 6, 7"), "snake": (["red", "light yellow", "black"], "2, 8, 9"),
    "horse": (["yellow", "green"], "2, 3, 7"), "goat": (["brown", "red", "purple"], "2, 7"),
    "monkey": (["white", "blue", "gold"], "4, 9"), "rooster": (["gold", "brown", "yellow"], "5, 7, 8"),
    "dog": (["red", "green", "purple"], "3, 4, 9"), "pig": (["yellow", "grey", "brown", "gold"], "2, 5, 8"),
}
TAI_SUI_27 = {"goat": "own year", "ox": "clash", "dog": "punishment", "rat": "harm"}


def lucky_signs():
    out = []
    for a in ORDER12:
        cols, nums = LUCKY_SIGNS[a]
        sw = ''.join(f'<i style="background: {HEX[c]}" title="{c}"></i>' for c in cols)
        names = ', '.join(cols)
        ts = TAI_SUI_27.get(a)
        note = (f'<span class="lc-ts">TAI SUI · {ts.upper()}: ' + ('RED ALL YEAR' if 'red' in cols else 'ADD RED') + '</span>') if ts else ''
        out.append(f'<li class="lc-sign wb-pop"><a href="/zodiac/{a}">' + sprites_svg('{{SPRITE:%s:#22211F:}}' % a)
                   + f'<b>{a.title()}</b></a><span class="lc-dots">{sw}</span><span class="lc-names">{names}</span>'
                   f'<span class="lc-nums"><span class="wb-label">NUMBERS</span> {nums}</span>{note}'
                   f'<a class="lc-more" href="/blog/{a}-2027-horoscope">{a} in 2027 →</a></li>')
    return '\n'.join(out)


def sign_years(a):
    i = ORDER12.index(a)
    ys = [y for y in range(1924, 2028) if (y - 4) % 12 == i]
    return ' '.join(f'<a href="/zodiac/{y}">{y}</a><small>{2027 - y}</small>' if y < 2027 else f'<a href="/zodiac/{y}">{y}</a><small>born now</small>'
                    for y in reversed(ys))


FS = {"NW": (1, "is-good"), "N": (5, "is-bad"), "NE": (3, "is-bad"), "W": (2, "is-bad"), "C": (9, "is-good"),
      "E": (7, "is-bad"), "SW": (6, "is-good"), "S": (4, "is-good"), "SE": (8, "is-mid")}
FS_TAG = {"N": "五黃", "W": "三煞", "SW": "太歲", "NE": "歲破", "C": "九紫"}


def fs_grid(kind):
    cells = ''
    for d in ["NW", "N", "NE", "W", "C", "E", "SW", "S", "SE"]:
        n, cls = FS[d]
        tag = f'<span class="cjk" lang="zh-Hant">{FS_TAG[d]}</span>' if d in FS_TAG else ''
        cells += f'<li class="fs-sq {cls}{" is-c" if d == "C" else ""}"><span class="fs-dir">{"CENTRE" if d == "C" else d}</span><b>{n}</b>{tag}</li>'
    return f'<ol class="fs-grid fs-{kind}" style="list-style: none; margin: 0; padding: 0" aria-hidden="{"true" if kind == "hero" else "false"}">{cells}</ol>'


def fill(body):
    body = body.replace('{{LUCKYSIGNS}}', lucky_signs())
    body = re.sub(r'\{\{YEARS:(\w+)\}\}', lambda m: sign_years(m.group(1)), body)
    body = re.sub(r'\{\{FSGRID:(\w+)\}\}', lambda m: fs_grid(m.group(1)), body)
    return body


def article(a):
    url = f"{SITE}/blog/{a['slug']}"
    body = sprites_svg(a['body']).replace('{{MOUNTAINS}}', MOUNTAINS).replace('{{FAQ}}', faq_html(a))
    crumbs = (f'<nav aria-label="Breadcrumb"><ol class="wb-crumbs"><li><a href="/">HOME</a></li>'
              f'<li><a href="/blog">BLOG</a></li><li aria-current="page">{html.escape(a["crumb"].upper())}</li></ol></nav>')
    body = body.replace('{{CRUMBS}}', crumbs)
    body = re.sub(r'\{\{DMART:(.)\}\}', lambda m: dm_art.svg(m.group(1)), body)
    body = fill(body)
    return (head(a['title'], a['description'], url, a['og_title'], a['og_desc'], jsonld(a))
            + '\n<main>\n<article>\n' + body + '\n</article>\n\n'
            + cta(a['cta_title'], a['cta_text']) + '\n</main>\n' + TAIL)


# Older guides that live outside /blog but belong in the list.
EXTRA = [
    {"href": "/chinese-sayings", "kicker": "老話", "title": "Deep Chinese sayings",
     "blurb": "Letting go, missing someone, patience, change: old sayings with pinyin, meanings and origins.", "date": "2026-12-23"},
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


def horo_tiles(articles):
    horo = {a['slug'].split('-')[0]: a for a in articles if a['slug'].endswith('-2027-horoscope')}
    return '\n'.join(
        f'<li class="bl-tile wb-pop"><a href="/blog/{k}-2027-horoscope">'
        + sprites_svg('{{SPRITE:%s:#22211F:}}' % k)
        + f'<b>{k.title()}</b><span>{horo[k]["kicker"].split(" · ")[1]} · 2027</span></a></li>'
        for k in ORDER12 if k in horo)


def dm_tiles(articles):
    dm_order = '甲乙丙丁戊己庚辛壬癸'
    dms = sorted([a for a in articles if a['slug'].endswith('-day-master')], key=lambda a: dm_order.index(a['kicker'][-1]))
    return '\n'.join(
        f'<li class="bl-tile wb-pop"><a href="/blog/{a["slug"]}"><span class="bl-dm cjk" lang="zh-Hant">{a["kicker"][-1]}</span>'
        f'<b>{a["crumb"].replace(" Day Master", "")}</b><span>{a["card_title"].split(": ")[1].upper()}</span></a></li>' for a in dms), dms


def cards_html(cards):
    return '\n'.join(
        f'<li class="bl-card wb-pop"><a href="{c["href"]}"><span class="wb-label">{c["kicker"]}</span>'
        f'<h2>{c["title"]}</h2><p>{c["blurb"]}</p><span class="bl-more">READ →</span></a></li>'
        for c in cards)


def topic_page(path, crumb, kicker, h1, answer, sections, title, desc, og_title, og_desc, items, cta_t, cta_x):
    url = SITE + path
    ld = json.dumps({"@context": "https://schema.org", "@graph": [
        {"@type": "CollectionPage", "name": og_title, "url": url, "inLanguage": "en", "description": desc,
         "mainEntity": {"@type": "ItemList", "itemListElement": [{"@type": "ListItem", "position": n + 1, "name": nm, "url": SITE + h} for n, (nm, h) in enumerate(items)]}},
        {"@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Four Pillars", "item": SITE + "/"},
            {"@type": "ListItem", "position": 2, "name": og_title, "item": url}]}]}, ensure_ascii=False, indent=1)
    body = f'''<div class="wb-wrap">
<nav aria-label="Breadcrumb"><ol class="wb-crumbs"><li><a href="/">HOME</a></li><li aria-current="page">{crumb}</li></ol></nav>
<section class="wb-sec" style="padding-top: 24px" aria-labelledby="top">
<div class="wb-head">
<p class="wb-kicker">{kicker}</p>
<h1 id="top">{h1}</h1>
<div class="wb-answer" style="max-width: 860px"><span class="wb-label">THE SHORT ANSWER</span><p>{answer}</p></div>
</div>
{sections}
</section>
</div>
'''
    return (head(title, desc, url, og_title, og_desc, ld, og_type="website") + '\n<main>\n' + body + MOUNTAINS + '\n'
            + cta(cta_t, cta_x) + '\n</main>\n' + TAIL)


def hub_2027(articles):
    by = {a['slug']: a for a in articles}
    guides = [{"href": "/2027-fire-goat", "kicker": "2027 · 丁未", "title": "2027 is the Year of the Fire Goat",
               "blurb": "Two dates to know, what 丁未 means, and how the Goat meets all twelve signs."}]
    for s in ['chinese-new-year-2027', 'tai-sui-2027', 'lucky-colours-2027', 'feng-shui-2027']:
        if s in by:
            a = by[s]
            guides.append({"href": f"/blog/{s}", "kicker": a['kicker'], "title": a['card_title'], "blurb": a['og_desc']})
    guides.append({"href": "/zodiac/2027", "kicker": "BABIES · 2027", "title": "Born in 2027: the Fire Goat baby",
                   "blurb": "The dates, the Lichun cut-off on 4 February, and what the Fire Goat is like."})
    sections = f'''<h2 class="bl-sub" id="guides">Guides to the year</h2>
<ul class="bl-cards" style="list-style: none; margin: 0; padding: 0">
{cards_html(guides)}
</ul>
<h2 class="bl-sub" id="horoscopes">2027 horoscopes, sign by sign</h2>
<ul class="bl-tiles" style="list-style: none; margin: 0; padding: 0">
{horo_tiles(articles)}
</ul>'''
    items = [(g['title'], g['href']) for g in guides] + [(f'{k.title()} 2027 horoscope', f'/blog/{k}-2027-horoscope') for k in ORDER12]
    return topic_page('/2027', '2027', '<span class="cjk" lang="zh-Hant">丁未</span> THE YEAR 2027',
                      'The 2027 Fire Goat year, all in one place',
                      '2027 is <span class="cjk" lang="zh-Hant">丁未</span>, the Year of the <strong>Fire Goat</strong>. The BaZi year starts at Lichun on <strong>4 February 2027</strong> and Chinese New Year is <strong>Saturday 6 February</strong>. Here are the guides to the year, from Tai Sui to feng shui, and the horoscope for every sign.',
                      sections, '2027 Year of the Fire Goat: horoscopes, Chinese New Year, Tai Sui and feng shui · Four Pillars',
                      'Everything for 2027, the Year of the Fire Goat (丁未): the twelve 2027 horoscopes, Chinese New Year 2027, Tai Sui, lucky colours and the feng shui flying stars.',
                      '2027, the Year of the Fire Goat', 'The 2027 horoscopes and guides to the Fire Goat year, in one place.', items,
                      'See how 2027 meets your own chart.', 'The year meets all four of your pillars, not only your animal. The free reading shows your Day Master and your element balance. Free, no sign-up.')


def hub_dm(articles):
    tiles, dms = dm_tiles(articles)
    sections = f'''<h2 class="bl-sub" id="day-masters">The ten Day Masters</h2>
<ul class="bl-tiles bl-tiles-10" style="list-style: none; margin: 0; padding: 0">
{tiles}
</ul>
<div class="bl-dm-intro">
<p class="wb-muted">Each stem is one element in a Yang (outgoing) or Yin (inward) form: Wood is a tree or a vine, Fire the sun or a candle, Earth a mountain or a field, Metal an axe or a jewel, Water the ocean or the rain. Your Day Master is the stem of the day you were born, so you need your birth date, not only your year. <a href="/what-is-bazi">What is BaZi? →</a></p>
</div>'''
    items = [(a['crumb'], f"/blog/{a['slug']}") for a in dms]
    return topic_page('/day-masters', 'DAY MASTERS', '<span class="cjk" lang="zh-Hant">日主</span> BAZI · THE DAY MASTER',
                      'The ten Day Masters of BaZi',
                      'Your <strong>Day Master</strong> (<span class="cjk" lang="zh-Hant">日主</span>) is the heavenly stem of the day you were born, and the centre of your BaZi chart: it is <strong>you</strong>, and every other character is read against it. There are ten, from Yang Wood <span class="cjk" lang="zh-Hant">甲</span> to Yin Water <span class="cjk" lang="zh-Hant">癸</span>.',
                      sections, 'The ten Day Masters of BaZi: find yours and read its guide · Four Pillars',
                      'The ten BaZi Day Masters, from Yang Wood (甲) to Yin Water (癸): what each one is like, in love and at work, and how to find yours from your birth date.',
                      'The ten Day Masters', 'All ten BaZi Day Masters and how to find yours.', items,
                      'Find your Day Master.', 'It takes your birth date, and your birth time if you have it. The free reading shows your Day Master, your four pillars and your element balance. Free, no sign-up.')


def main():
    OUT.mkdir(exist_ok=True)
    articles = [load(p) for p in sorted(SRC.glob('*.html'))]
    for a in articles:
        (OUT / f"{a['slug']}.html").write_text(article(a))
    (OUT / "index.html").write_text(hub(articles))
    (ROOT / "public/2027.html").write_text(hub_2027(articles))
    (ROOT / "public/day-masters.html").write_text(hub_dm(articles))
    print(f"built {len(articles)} article(s) + hub into {OUT}")


if __name__ == '__main__':
    main()
