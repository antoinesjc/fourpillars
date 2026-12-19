"""Birth-year pages: /zodiac/years (hub), /zodiac/<year> (1924-2043) and the 60
element-animal pages /zodiac/<element>-<animal> (static HTML in public/zodiac/).

    python3 tools/zodiac/years.py

Chrome (head, header, CTA, footer) comes from tools/zodiac/page.html, like hub.py.
Lunar New Year dates and the year's nayin are in lunar.json (from lunar-javascript);
Lichun times (China/Taiwan time, UTC+8) in lichun.json.
"""
import datetime
import html
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from build import svg, IDS, NAMES, ZH, BR, STEMS, SEL, COL, P  # noqa: E402
from data import ANIMALS, G27  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(HERE))
OUT = os.path.join(ROOT, 'public/zodiac')
SITE = 'https://fourpillarsastro.com'
LC = json.load(open(os.path.join(HERE, 'lichun.json')))
LU = json.load(open(os.path.join(HERE, 'lunar.json')))
FIRST, LAST = 1924, 2043
A_BY = {a['id']: a for a in ANIMALS}
MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
WD = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
EL_ZH = {'wood': '木', 'fire': '火', 'earth': '土', 'metal': '金', 'water': '水'}
PRODUCES = {'wood': 'fire', 'fire': 'earth', 'earth': 'metal', 'metal': 'water', 'water': 'wood'}
CONTROLS = {'wood': 'earth', 'earth': 'water', 'water': 'fire', 'fire': 'metal', 'metal': 'wood'}

STEM = {
    '甲': ('jiǎ', 'the tall tree'), '乙': ('yǐ', 'the vine and the flower'),
    '丙': ('bǐng', 'the sun'), '丁': ('dīng', 'the candle and the lamp'),
    '戊': ('wù', 'the mountain'), '己': ('jǐ', 'the field'),
    '庚': ('gēng', 'the axe and raw ore'), '辛': ('xīn', 'the jewel'),
    '壬': ('rén', 'the ocean and the great river'), '癸': ('guǐ', 'rain and dew'),
}
NAYIN = {
    '海中金': 'Gold in the sea', '爐中火': 'Fire in the furnace', '大林木': 'Wood of the great forest',
    '路旁土': 'Earth by the roadside', '劍鋒金': 'Metal of the sword blade', '山頭火': 'Fire on the mountain top',
    '澗下水': 'Water in the ravine', '城頭土': 'Earth on the city wall', '白蠟金': 'White wax metal',
    '楊柳木': 'Willow wood', '泉中水': 'Water from the spring', '屋上土': 'Earth on the roof',
    '霹靂火': 'Fire of the thunderbolt', '松柏木': 'Pine and cypress wood', '長流水': 'Water of the long river',
    '沙中金': 'Gold in the sand', '山下火': 'Fire at the foot of the mountain', '平地木': 'Wood of the open plain',
    '壁上土': 'Earth on the wall', '金箔金': 'Gold leaf', '覆燈火': 'Fire of the lamp',
    '天河水': 'Water of the Milky Way', '大驛土': 'Earth of the great highway', '釵釧金': 'Gold of the hairpin',
    '桑柘木': 'Mulberry wood', '大溪水': 'Water of the great stream', '沙中土': 'Earth in the sand',
    '天上火': 'Fire in the sky', '石榴木': 'Pomegranate wood', '大海水': 'Water of the great sea',
}
EL_NATURE = {
    'wood': 'growth, ideals and kindness',
    'fire': 'warmth, visibility and enthusiasm',
    'earth': 'steadiness, trust and care',
    'metal': 'clarity, principle and resolve',
    'water': 'wisdom, intuition and flow',
}
EL_PLUS = {
    'wood': (['Principled, grows steadily toward a goal', 'Generous with time and help'], 'Can bend too far to please, or dig in once set'),
    'fire': (['Warm, expressive, lights up a room', 'Quick to act on a good idea'], 'Burns hot, then needs rest; can be impatient'),
    'earth': (['Steady and trustworthy', 'Practical: sees a plan through'], 'Can worry, or hold on to the familiar too long'),
    'metal': (['Clear about right and wrong', 'Disciplined, finishes what it starts'], 'Can be sharp with words, or hard on itself'),
    'water': (['Perceptive, reads people well', 'Adaptable, finds a way round'], 'Can drift, or keep its feelings out of sight'),
}
LOVE = {
    'wood': 'grows a relationship like a garden: patiently, with shared plans. It needs a partner who believes in the same things.',
    'fire': 'loves openly and generously, and needs to feel appreciated in return. Passion comes easily; steadiness is the work.',
    'earth': 'shows love by looking after people: meals, help, being there. It needs loyalty and a home that feels safe.',
    'metal': 'is loyal and direct, with few words and kept promises. It needs respect, and room to say things plainly.',
    'water': 'is intuitive and deep, and often knows what a partner feels first. It needs trust, and a little freedom.',
}
WORK = {
    'wood': 'teaching, design, health, growing things and anything new: Wood likes to build from a seed.',
    'fire': 'media, sales, performance, hospitality and leadership: Fire does best where people can see it.',
    'earth': 'management, property, care, building and food: Earth holds things together.',
    'metal': 'law, engineering, finance, surgery and precise crafts: Metal likes rules and clean edges.',
    'water': 'research, trade, travel, writing and strategy: Water moves information and money.',
}
LUCKY = {
    'wood': ([('Green', '#5E8A5C'), ('Jade', '#7FA88A'), ('Teal', '#3F7F7A')], '3 and 8', 'east and southeast'),
    'fire': ([('Red', '#A33A2C'), ('Pink', '#D98C8C'), ('Purple', '#6E4A7E')], '2 and 7', 'south'),
    'earth': ([('Yellow', '#D9B45A'), ('Ochre', '#B98B5A'), ('Beige', '#E7DCC5')], '5 and 0', 'northeast and southwest'),
    'metal': ([('White', '#FFFFFF'), ('Gold', '#C8A24A'), ('Silver', '#BFC2C4')], '4 and 9', 'west and northwest'),
    'water': ([('Black', '#22211F'), ('Navy', '#2E3F5C'), ('Blue', '#3B5B7A')], '1 and 6', 'north'),
}
Y27 = {
    'wood': ('OUTPUT', 'Your Wood feeds the year\'s Fire. Ideas, creativity and visibility come easily in 2027, and so does tiredness: pace yourself and finish what you start.'),
    'fire': ('COMPANION', 'Fire meets Fire. Confidence, friends and allies are on your side in 2027, and so is competition: share the credit and watch your spending.'),
    'earth': ('SUPPORT', 'The year\'s Fire feeds your Earth. Help, study and mentors arrive in 2027: a good year to learn, rest and plan.'),
    'metal': ('PRESSURE', 'The year\'s Fire tests your Metal. Responsibility and deadlines grow in 2027; handled calmly, they bring recognition.'),
    'water': ('OPPORTUNITY', 'Your Water controls the year\'s Fire, which makes Fire your wealth element. Money and openings are there in 2027, but they take effort to catch.'),
}


def esc(s):
    return html.escape(s, quote=True)


def cj(s):
    return f'<span class="cjk" lang="zh-Hant">{s}</span>'


def an(w):
    return ('an ' if w[0].lower() in 'aeiou' else 'a ') + w


def date(s):
    dt = datetime.date(*map(int, s[:10].split('-')))
    return dt


def dlong(dt, wd=False):
    return (WD[dt.weekday()] + ' ' if wd else '') + f'{dt.day} {MON[dt.month - 1]} {dt.year}'


def dshort(dt):
    return f'{dt.day} {MON[dt.month - 1][:3]} {dt.year}'


def year_info(y):
    i = (y - 4) % 12
    st = STEMS[(y - 4) % 10]
    el = SEL[(y - 4) % 10]
    a = IDS[i]
    lc = LC[str(y)]
    nxt = LC[str(y + 1)]
    return dict(y=y, i=i, a=a, name=NAMES[i], st=st, br=BR[i], el=el, pol='Yang' if (y - 4) % 2 == 0 else 'Yin',
                slug=f'{el}-{a}', kind=f'{el.title()} {NAMES[i]}', lichun=date(lc), lichun_t=lc[11:16],
                end=date(nxt) - datetime.timedelta(days=1), cny=date(LU[str(y)]['cny']), nayin=LU[str(y)]['nayin'])


def kinds():
    """The 60 pillars: slug -> dict with stem, branch, years."""
    out = {}
    for k in range(60):
        st, br = STEMS[k % 10], BR[k % 12]
        el, a = SEL[k % 10], IDS[k % 12]
        years = [y for y in range(1900, 2110) if (y - 4) % 60 == k]
        out[f'{el}-{a}'] = dict(k=k, st=st, br=br, el=el, a=a, i=k % 12, name=NAMES[k % 12], years=years,
                                kind=f'{el.title()} {NAMES[k % 12]}', pol='Yang' if k % 2 == 0 else 'Yin')
    return out


KINDS = kinds()


def relation(k):
    s, b = k['el'], A_BY[k['a']]['el']
    S, B, N = s.title(), b.title(), k['name']
    if s == b:
        return f'{S} over {S}: the stem and the animal share one element, so this is the most concentrated kind of {N}. Strong in its own lane, less flexible outside it.'
    if PRODUCES[s] == b:
        return f'{S} feeds {B}: the stem pours itself into the animal. A generous, expressive {N} that gives a lot, and should watch its own reserves.'
    if PRODUCES[b] == s:
        return f'{B} feeds {S}: the animal supports the stem above it. A well-rooted {N}, confident and resilient, that recovers quickly.'
    if CONTROLS[s] == b:
        return f'{S} controls {B}: the stem rides the animal. A determined {N} that takes charge, and can be hard on itself and others.'
    return f'{B} controls {S}: the animal tests the stem. Pressure shapes this {N}; it grows through challenges and is tougher than it looks.'


def rels(i):
    tri = [(i + 4) % 12, (i + 8) % 12]
    return dict(tri=tri, six=(1 - i) % 12, clash=(i + 6) % 12, harm=(7 - i) % 12)


def pair(a, b):
    a, b = sorted([a, b])
    return f'/compatibility/{IDS[a]}-{IDS[b]}'


def near_years(j, y):
    """The two years of animal j closest to year y."""
    ys = sorted((abs(z - y), z) for z in range(1900, 2100) if (z - 4) % 12 == j)
    return sorted(z for _, z in ys[:2])


# ---------- chrome from page.html ----------
T = open(os.path.join(HERE, 'page.html')).read()
HEAD0 = T[:T.index('<script type="application/ld+json">')]
HDR = T[T.index('<body>'):T.index('<main>')]
CTA = T[T.index('<section id="reading"'):T.index('</main>')]
TAIL = '</main>\n\n' + T[T.index('<footer'):]
MTN = P['mtn']
ENSO = P['enso'].replace('style="position: absolute; left: 50%; top: 50%; width: 92%; margin-left: -46%; margin-top: -46%; opacity: .22"', '')


def head(title, desc, url, og_title, og_desc, ld, og_type='article'):
    h = HEAD0
    h = re.sub(r'<title>.*?</title>', f'<title>{esc(title)}</title>', h)
    h = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{esc(desc)}">', h)
    h = h.replace('{{URL}}', url).replace('Year of the {{NAME}} {{ZH}} · Chinese zodiac', esc(og_title))
    h = h.replace('{{NAME}} years, the five kinds of {{NAME}}, best matches and the 2027 Fire Goat outlook.', esc(og_desc))
    h = h.replace('<meta property="og:type" content="article">', f'<meta property="og:type" content="{og_type}">')
    assert '{{' not in h
    return h + '<script type="application/ld+json">\n' + json.dumps(ld, ensure_ascii=False, indent=1) + '\n</script>\n</head>\n' + HDR


def crumbs(items):
    li = ''.join(f'<li><a href="{h}">{t}</a></li>' for t, h in items[:-1])
    return f'<nav aria-label="Breadcrumb"><ol class="wb-crumbs"><li><a href="/">HOME</a></li>{li}<li aria-current="page">{items[-1][0]}</li></ol></nav>'


def crumb_ld(items):
    el = [{"@type": "ListItem", "position": 1, "name": "Four Pillars", "item": SITE + "/"}]
    for n, (t, h) in enumerate(items):
        el.append({"@type": "ListItem", "position": n + 2, "name": t, "item": SITE + h})
    return {"@type": "BreadcrumbList", "itemListElement": el}


def article_ld(url, headline, desc, about):
    return {"@type": "Article", "headline": headline, "description": desc, "inLanguage": "en",
            "datePublished": "2026-12-19", "dateModified": "2026-12-19", "mainEntityOfPage": url,
            "image": SITE + "/img/four-pillars-logo.png",
            "author": {"@type": "Organization", "name": "Four Pillars", "url": SITE + "/"},
            "publisher": {"@type": "Organization", "name": "Four Pillars", "url": SITE + "/",
                          "logo": {"@type": "ImageObject", "url": SITE + "/img/four-pillars-logo.png"}},
            "about": [{"@type": "Thing", "name": t} for t in about]}


def faq_block(faq):
    h = ''.join(f'<details{" open" if k == 0 else ""}><summary>{q}</summary><div class="ans">{a}</div></details>' for k, (q, a) in enumerate(faq))
    ld = {"@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": re.sub('<[^>]+>', '', a)}} for q, a in faq]}
    return h, ld


def hero_art(k, label):
    return (f'<div class="wb-hero-art zd-hero" role="img" aria-label="{esc(label)}">{ENSO}'
            f'<span class="zd-hero-br zy-hero-pillar cjk" aria-hidden="true">{k["st"]}{k["br"]}</span>'
            f'<div class="zd-hop">{svg(k["a"], COL[k["el"]], "zd-hero-animal")}</div><div class="zd-shadow" aria-hidden="true"></div>'
            f'<span class="zy-seal cjk" aria-hidden="true">{EL_ZH[k["el"]]}</span></div>')


def facts(items):
    return '<ul class="zd-facts" style="list-style: none; margin: 40px 0 0; padding: 0">' + ''.join(
        f'<li class="wb-pop"><span class="wb-label">{l}</span><span class="zd-big{" cjk" if c else ""}"{" lang=\"zh-Hant\"" if c else ""}>{b}</span><span>{s}</span></li>'
        for l, b, s, c in items) + '</ul>'


def swatches(el):
    cols, nums, dirs = LUCKY[el]
    sw = ''.join(f'<li><i style="background: {h}"></i>{n}</li>' for n, h in cols)
    return f'<ul class="zy-sw" style="list-style: none; margin: 0; padding: 0">{sw}</ul>', nums, dirs


def shop_links(a):
    name = NAMES[IDS.index(a)]
    return ''.join(
        f'<a class="zd-shop wb-pop" href="/shop/zodiac-{p}?animal={a}" data-product="{p}" data-colour="{col}" data-cam="{cam}" data-animal="{a}"><span class="zd-shop-img" style="background:{bg}"><img src="/merch/print/v1/animal-{a}/{f}" alt="{name} {lab} design" width="400" height="400" loading="lazy"></span><span class="zd-shop-name">{name} {lab}</span></a>'
        for p, f, lab, bg, col, cam in [('tote', 'tote-natural.png', 'tote', '#E9E1CF', 'natural', 'lifestyle-front'), ('tee', 'tee-black.png', 'tee', '#22211F', 'black', 'front'), ('print', 'print-paper-12x16.png', 'print', '#FAF8F3', 'paper', 'context-2'), ('mug', 'mug-white.png', 'mug', '#FFFFFF', 'white', 'right')])


def y2027(k, who):
    tag, tagen, tagcol, t27 = G27[k['a']] if k['a'] != 'rat' else A_BY['rat']['y2027']
    lab, txt = Y27[k['el']]
    return f'''<section id="y2027" class="wb-dark" aria-labelledby="y27-h">
<div class="wb-wrap wb-sec">
<div class="wb-two">
<div style="display: flex; flex-direction: column; gap: 18px">
<p class="wb-label" style="color: #E07A68">2027 · {cj("丁未")} · FROM 4 FEBRUARY</p>
<h2 id="y27-h">{who} in the Year of the Fire Goat</h2>
<p style="display: flex; flex-wrap: wrap; gap: 8px"><span class="zd-tag" style="--c: {tagcol}">{cj(tag) + " " if tag else ""}{tagen.upper()}</span><span class="zd-tag" style="--c: #3D3A36">{EL_ZH[k["el"]]}{cj("→")}{cj("火")} {lab}</span></p>
<p class="wb-muted"><strong style="color: #F2EEE6">The animal:</strong> {t27}</p>
<p class="wb-muted"><strong style="color: #F2EEE6">The element:</strong> {txt}</p>
<p style="display: flex; flex-wrap: wrap; gap: 14px"><a class="wb-btn" href="/blog/{k["a"]}-2027-horoscope" style="background: #F2EEE6; color: #22211F; border-color: #F2EEE6">▶ THE {k["name"].upper()} IN 2027</a><a href="/2027" style="color: #F2EEE6; align-self: center">everything about 2027 →</a></p>
</div>
<div class="zd-meet" aria-hidden="true">{svg(k["a"], "#F2EEE6", "zd-hero-animal")}<span class="zd-meet-tag cjk">{tag or "和"}</span>{svg("goat", "#A33A2C", "zd-goat")}</div>
</div>
</div>
</section>'''


# ---------- element-animal page ----------
def kind_page(slug):
    k = KINDS[slug]
    A = A_BY[k['a']]
    i, N, K = k['i'], k['name'], k['kind']
    url = f'{SITE}/zodiac/{slug}'
    py_st, img = STEM[k['st']]
    ys = [y for y in k['years'] if FIRST <= y <= LAST]
    past = [y for y in k['years'] if y <= 2026]
    nxt = [y for y in k['years'] if y > 2026][0]
    ny = LU[str(ys[0])]['nayin']
    r = rels(i)
    plus, minus = EL_PLUS[k['el']]
    years_txt = ' and '.join(str(y) for y in past[-2:]) if len(past) >= 2 else str(past[-1])
    lede = A['types'][k['el']]
    title = f'{K} ({k["st"]}{k["br"]}): {years_txt} Chinese zodiac personality, love and 2027 · Four Pillars'
    desc = f'The {K} ({k["st"]}{k["br"]}) is the Chinese zodiac sign for people born in {years_txt}. {lede} Personality, love, work, lucky colours, best matches and the 2027 outlook.'
    rows = ''
    for y in ys:
        yi = year_info(y)
        rows += (f'<tr><td><a href="/zodiac/{y}"><strong>{y}</strong></a></td><td>{dshort(yi["lichun"])} – {dshort(yi["end"])}</td>'
                 f'<td>{dshort(yi["cny"])}</td><td>{"turns " + str(2027 - y) + " in 2027" if y <= 2027 else "not born yet"}</td></tr>')
    sw, nums, dirs = swatches(k['el'])

    def mate(j):
        return f'<a href="/zodiac/{IDS[j]}">{NAMES[j]} {cj(ZH[j])}</a>'
    relhtml = f'''<li class="zd-rel wb-pop" style="--c:#5E8A5C"><span class="zd-tag">{cj("三合")} TRIANGLE OF AFFINITY</span><p class="zd-mates">{mate(r["tri"][0])} · {mate(r["tri"][1])}</p><p>Easy teamwork and a shared rhythm. <a href="{pair(i, r["tri"][0])}">{N} and {NAMES[r["tri"][0]]}</a> · <a href="{pair(i, r["tri"][1])}">{N} and {NAMES[r["tri"][1]]}</a></p></li>
<li class="zd-rel wb-pop" style="--c:#3B5B7A"><span class="zd-tag">{cj("六合")} SECRET FRIEND</span><p class="zd-mates">{mate(r["six"])}</p><p>Quietly completes the {N}. <a href="{pair(i, r["six"])}">{N} and {NAMES[r["six"]]} compatibility</a></p></li>
<li class="zd-rel wb-pop" style="--c:#A33A2C"><span class="zd-tag">{cj("沖")} CLASH</span><p class="zd-mates">{mate(r["clash"])}</p><p>The opposite sign: strong pull or strong friction. <a href="{pair(i, r["clash"])}">{N} and {NAMES[r["clash"]]} compatibility</a></p></li>'''
    others = ''.join(
        f'<a class="zd-other{" is-me" if el == k["el"] else ""}" href="/zodiac/{el}-{k["a"]}"{" aria-current=\"page\"" if el == k["el"] else ""}>{svg(k["a"], "#F2EEE6" if el == k["el"] else COL[el])}<span>{el}</span></a>'
        for el in ['wood', 'fire', 'earth', 'metal', 'water'])
    faq = [
        (f'What years are {K} years?', f'{", ".join(str(y) for y in past)} and next {nxt}. The pillar {k["st"]}{k["br"]} comes round every 60 years. Each {K} year starts at Lichun, around 4 February.'),
        (f'What is the {K} personality like?', f'{lede} The {N} brings {A["lede"].split(",")[0]} qualities; {k["el"].title()} adds {EL_NATURE[k["el"]]}.'),
        (f'What is the {K}\'s nayin element?', f'{ny} ({NAYIN[ny]}). Nayin (納音) is a traditional "sound" element for each pair of years in the 60-year cycle. It is a poetic image, separate from the five elements of the pillar itself.'),
        (f'Who is the {K} most compatible with?', f'Traditionally the {NAMES[r["tri"][0]]} and {NAMES[r["tri"][1]]} (triangle of affinity) and the {NAMES[r["six"]]} (secret friend). The {NAMES[r["clash"]]} is the {N}\'s opposite.'),
        (f'What are the {K}\'s lucky colours and numbers?', f'The colours of {k["el"].title()} are {", ".join(c for c, _ in LUCKY[k["el"]][0]).lower()}, and its numbers are {nums}. Your own lucky colours come from your whole chart, not your birth year: a free account works them out.'),
        (f'Is 2027 a good year for the {K}?', f'2027 is the Fire Goat year (丁未). {Y27[k["el"]][1]}'),
    ]
    fh, fld = faq_block(faq)
    items = [('CHINESE ZODIAC', '/zodiac'), ('BIRTH YEARS', '/zodiac/years'), (K.upper(), f'/zodiac/{slug}')]
    ld = {"@context": "https://schema.org", "@graph": [
        article_ld(url, f'The {K} ({k["st"]}{k["br"]}): personality, years and compatibility', desc, [K, f'Year of the {N}', 'Chinese zodiac']),
        crumb_ld([('Chinese zodiac', '/zodiac'), ('Birth years', '/zodiac/years'), (K, f'/zodiac/{slug}')]), fld]}
    body = f'''<main>
<article>
<div class="wb-wrap">
{crumbs(items)}
<section class="wb-hero" aria-labelledby="top">
<div class="wb-hero-text">
<p class="wb-kicker">{cj(k["st"] + k["br"])} CHINESE ZODIAC · {K.upper()}</p>
<h1 id="top">The {K} <span class="cjk" lang="zh-Hant" style="white-space: nowrap">{k["st"] + k["br"]}</span></h1>
<div class="wb-answer">
<span class="wb-label">THE SHORT ANSWER</span>
<p>The <strong>{K}</strong> is the pillar {cj(k["st"] + k["br"])} ({py_st} {A["py"]}): {k["pol"]} {k["el"].title()}, {img}, over the <a href="/zodiac/{k["a"]}">{N}</a>. People born in <strong>{years_txt}</strong> are {K}s; the next {K} year is <strong>{nxt}</strong>. {lede}</p>
</div>
<nav aria-label="On this page"><ul class="wb-toc">
<li><a href="#years">years</a></li><li><a href="#personality">personality</a></li><li><a href="#love-work">love &amp; work</a></li><li><a href="#colours">lucky colours</a></li><li><a href="#compatibility">compatibility</a></li><li><a href="#y2027">2027</a></li><li><a href="#faq">faq</a></li>
</ul></nav>
</div>
{hero_art(k, f"A pixel {N} in {k['el']} colours in front of the characters {k['st']}{k['br']}")}
</section>
{facts([("PILLAR", k["st"] + k["br"], f"{py_st} {A['py']}", True), ("STEM", f"{k['pol']} {k['el'].title()}", img, False), ("ANIMAL", f"{N}", f"{A['pol']} {A['el'].title()} {cj(k['br'])}", False), ("NAYIN", ny, NAYIN[ny].lower(), True), ("YEARS", years_txt, "and every 60 years", False), ("NEXT", str(nxt), "the next one", False)])}
</div>

{MTN}

<section id="years" class="wb-wrap wb-sec" aria-labelledby="years-h">
<div class="wb-head">
<h2 id="years-h">{K} years</h2>
<p class="wb-muted">In BaZi the year turns at <strong>Lichun {cj("立春")}</strong>, around 4 February, not at Lunar New Year. Born in January or early February? Check the first column: before it, you are the animal of the year before.</p>
</div>
<div class="wb-table-wrap">
<table class="wb-table zd-table">
<thead><tr><th scope="col">YEAR</th><th scope="col">BAZI YEAR RUNS</th><th scope="col">LUNAR NEW YEAR</th><th scope="col">IN 2027</th></tr></thead>
<tbody>{rows}</tbody>
</table>
</div>
</section>

<section id="personality" class="wb-dark" aria-labelledby="pers-h">
<div class="wb-wrap wb-sec">
<div class="wb-head">
<h2 id="pers-h">The {K} personality</h2>
<p class="wb-muted">{relation(k)} {k["el"].title()} is the element of {EL_NATURE[k["el"]]}; the {N} is {A["lede"]}.</p>
</div>
<div class="zd-cols">
<div class="zd-list wb-pop"><h3>STRENGTHS</h3><ul>{"".join(f"<li>{x}</li>" for x in A["traits"][:2] + plus)}</ul></div>
<div class="zd-list wb-pop"><h3>WATCH FOR</h3><ul>{"".join(f"<li>{x}</li>" for x in A["shadows"][:2] + [minus])}</ul></div>
<div class="zd-list wb-pop zd-el" style="--c: {COL[k["el"]]}"><h3>{k["pol"].upper()} {k["el"].upper()} {cj(k["st"])}</h3><p>{A["types"][k["el"]]} The stem {cj(k["st"])} is {img}.</p></div>
</div>
<p class="wb-muted" style="font-size: 20px">Your birth year is one pillar of four. Your month, day and hour change the picture, and your Day Master matters most: <a href="#reading" style="color: #F2EEE6">see all eight characters</a>.</p>
</div>
</section>

<section id="love-work" class="wb-wrap wb-sec" aria-labelledby="lw-h">
<div class="wb-head">
<h2 id="lw-h">The {K} in love and at work</h2>
</div>
<div class="zy-two">
<div class="zy-card wb-pop"><span class="wb-label wb-red">LOVE</span><h3>How the {K} loves</h3><p>The {K} {LOVE[k["el"]]} Best matches: the {NAMES[r["tri"][0]]}, {NAMES[r["tri"][1]]} and {NAMES[r["six"]]}.</p></div>
<div class="zy-card wb-pop"><span class="wb-label wb-red">WORK</span><h3>Where the {K} shines</h3><p>{WORK[k["el"]][0].upper() + WORK[k["el"]][1:]} The {N} adds its own style: {A["traits"][0].lower()}, {A["traits"][2].lower()}.</p></div>
</div>
</section>

<section id="colours" style="border-top: 3px solid #22211F; border-bottom: 3px solid #22211F; background: #E6E1D8" aria-labelledby="col-h">
<div class="wb-wrap wb-sec">
<div class="wb-two">
<div style="display: flex; flex-direction: column; gap: 18px">
<h2 id="col-h">{K} lucky colours and numbers</h2>
<p class="wb-muted">The {K} carries {k["el"].title()} {cj(EL_ZH[k["el"]])} in its stem. These are the traditional colours, numbers (from the He Tu {cj("河圖")}) and directions of {k["el"].title()}.</p>
{sw}
<p class="zy-nums"><span class="wb-label">NUMBERS</span> <b>{nums}</b> <span class="wb-label" style="margin-left: 18px">DIRECTIONS</span> <b>{dirs}</b></p>
</div>
<div class="zy-card wb-pop" style="align-self: center"><span class="wb-label wb-red">YOUR OWN LUCKY COLOURS</span><h3>Your chart, not your year</h3><p>In BaZi your lucky colours come from the element your whole chart needs, which is often not your year's element. A free account works out yours, with your numbers and directions.</p><p><a href="/account" class="wb-btn">▶ FIND MY LUCKY COLOURS</a></p></div>
</div>
</div>
</section>

<section id="compatibility" class="wb-wrap wb-sec" aria-labelledby="comp-h">
<div class="wb-head">
<h2 id="comp-h">{K} compatibility</h2>
<p class="wb-muted">Compatibility in the Chinese zodiac follows the animal, so every {N} shares these matches. <a href="/zodiac/{k["a"]}#compatibility">The full {N} wheel →</a></p>
</div>
<ul class="zd-rels" style="list-style: none; margin: 0; padding: 0">{relhtml}</ul>
</section>

{y2027(k, f"The {K}")}

<section id="shop" class="wb-wrap wb-sec" aria-labelledby="shop-h">
<div class="wb-head">
<h2 id="shop-h">The {N} in the Zodiac Collection</h2>
<p class="wb-muted">The pixel {N} and its character {cj(ZH[i])}, printed to order on totes, tees, prints and mugs.</p>
</div>
<div class="zd-shops">{shop_links(k["a"])}</div>
</section>

<section id="faq" class="wb-wrap wb-sec" style="padding-top: 0" aria-labelledby="faq-h">
<h2 id="faq-h">Questions about the {K}</h2>
<div class="wb-faq">{fh}</div>
</section>

<nav class="wb-wrap" aria-labelledby="others-h" style="padding-bottom: 96px; display: flex; flex-direction: column; gap: 20px">
<h2 id="others-h" style="font-size: 30px">The five kinds of {N}</h2>
<div class="zd-others zy-five">{others}</div>
<p class="wb-muted"><a href="/zodiac/years">Every birth year from {FIRST} to {LAST} →</a></p>
</nav>
</article>

{CTA}'''
    return head(title, desc, url, f'The {K} {k["st"]}{k["br"]} · Chinese zodiac', f'{K} years ({years_txt}), personality, love, lucky colours and the 2027 outlook.', ld) + body + TAIL


# ---------- year page ----------
def year_page(y):
    yi = year_info(y)
    k = KINDS[yi['slug']]
    A = A_BY[yi['a']]
    prev = year_info(y - 1)
    i, N, K = yi['i'], yi['name'], yi['kind']
    url = f'{SITE}/zodiac/{y}'
    r = rels(i)
    ny = yi['nayin']
    age = 2027 - y
    title = f'{y} Chinese zodiac: the {K} ({yi["st"]}{yi["br"]}) · Four Pillars'
    desc = (f'{y} is the Year of the {K} ({yi["st"]}{yi["br"]}), from {dshort(yi["lichun"])} to {dshort(yi["end"])}. '
            f'Born in January {y}? You may be {an(prev["kind"])}. Personality, compatibility, lucky colours and {y}\'s 2027 outlook.')
    plus, minus = EL_PLUS[yi['el']]
    sw, nums, dirs = swatches(yi['el'])

    def mates(j):
        ny_ = near_years(j, y)
        return f'<a href="/zodiac/{IDS[j]}">{NAMES[j]}</a> <span class="zy-yrs">({", ".join(f"<a href=\"/zodiac/{z}\">{z}</a>" if FIRST <= z <= LAST else str(z) for z in ny_)})</span>'
    same = [z for z in range(FIRST, LAST + 1) if (z - 4) % 12 == i]
    same_links = ''.join(f'<a class="zy-chip{" is-me" if z == y else ""}" href="/zodiac/{z}"{" aria-current=\"page\"" if z == y else ""}>{z}</a>' for z in same)
    if y < 2027:
        when27 = f'In 2027 a {y} {N} turns {age}.'
    elif y == 2027:
        when27 = 'Babies born in 2027 are Fire Goats themselves: 2027 is their own year.'
    else:
        when27 = f'{y} is still to come.'
    faq = [
        (f'What Chinese zodiac animal is {y}?', f'The {N}. {y} is {yi["st"]}{yi["br"]}, the Year of the {K}. In BaZi it runs from Lichun on {dlong(yi["lichun"])} to {dlong(yi["end"])}.'),
        (f'What element is {y}?', f'{yi["pol"]} {yi["el"].title()}, from the year\'s stem {yi["st"]}. The {N} itself, the branch {yi["br"]}, is {A["pol"]} {A["el"].title()}. Its nayin is {ny}, {NAYIN[ny].lower()}.'),
        (f'I was born in January {y}. What is my Chinese zodiac?', f'You are {an(prev["kind"])} ({prev["st"]}{prev["br"]}), the sign of {y - 1}. The {y} {N} year only starts at Lichun on {dlong(yi["lichun"])}. Born on {yi["lichun"].day} February itself? It depends on the hour: Lichun was at {yi["lichun_t"]} China time.'),
        (f'When was Chinese New Year {y}?', f'{dlong(yi["cny"], True)}. If you go by the lunar calendar, people born from that date are {N}s. BaZi uses Lichun ({dshort(yi["lichun"])}) instead, so births between the two dates can differ.'),
        (f'Who is a {y} {N} compatible with?', f'The {NAMES[r["tri"][0]]} and {NAMES[r["tri"][1]]} (triangle of affinity) and the {NAMES[r["six"]]} (secret friend). The {NAMES[r["clash"]]} is the {N}\'s opposite.'),
        (f'What are the lucky colours for people born in {y}?', f'The colours of {yi["el"].title()}, the year\'s element: {", ".join(c for c, _ in LUCKY[yi["el"]][0]).lower()}, with the numbers {nums}. Your personal lucky colours come from your whole chart: a free account works them out.'),
    ]
    fh, fld = faq_block(faq)
    items = [('CHINESE ZODIAC', '/zodiac'), ('BIRTH YEARS', '/zodiac/years'), (str(y), f'/zodiac/{y}')]
    ld = {"@context": "https://schema.org", "@graph": [
        article_ld(url, f'{y} Chinese zodiac: the {K} ({yi["st"]}{yi["br"]})', desc, [f'{y} Chinese zodiac', K, f'Year of the {N}']),
        crumb_ld([('Chinese zodiac', '/zodiac'), ('Birth years', '/zodiac/years'), (str(y), f'/zodiac/{y}')]), fld]}
    nav_prev = f'<a href="/zodiac/{y - 1}" class="zy-step">← {y - 1} · {prev["kind"]}</a>' if y > FIRST else '<span></span>'
    nxt = year_info(y + 1)
    nav_next = f'<a href="/zodiac/{y + 1}" class="zy-step">{y + 1} · {nxt["kind"]} →</a>' if y < LAST else '<span></span>'
    body = f'''<main>
<article>
<div class="wb-wrap">
{crumbs(items)}
<section class="wb-hero" aria-labelledby="top">
<div class="wb-hero-text">
<p class="wb-kicker">{cj(yi["st"] + yi["br"])} CHINESE ZODIAC · {y}</p>
<h1 id="top">{y} Chinese zodiac: the {K} <span class="cjk" lang="zh-Hant" style="white-space: nowrap">{yi["st"] + yi["br"]}</span></h1>
<div class="wb-answer">
<span class="wb-label">THE SHORT ANSWER</span>
<p>People born between <strong>{dlong(yi["lichun"])}</strong> and <strong>{dlong(yi["end"])}</strong> are <strong>{N}s</strong>, and their element is <strong>{yi["el"].title()}</strong>: the <a href="/zodiac/{yi["slug"]}">{K}</a>, {cj(yi["st"] + yi["br"])}. Born from 1 January to {yi["lichun"].day - 1} February {y}? You are {an(prev["kind"])}, the sign of <a href="/zodiac/{y - 1}">{y - 1}</a>.</p>
</div>
<nav aria-label="On this page"><ul class="wb-toc">
<li><a href="#dates">dates</a></li><li><a href="#personality">personality</a></li><li><a href="#compatibility">compatibility</a></li><li><a href="#colours">lucky colours</a></li><li><a href="#y2027">2027</a></li><li><a href="#faq">faq</a></li>
</ul></nav>
</div>
{hero_art(k, f"A pixel {N} in {yi['el']} colours in front of the characters {yi['st']}{yi['br']}")}
</section>
{facts([("ANIMAL", N, f"{cj(ZH[i] + ' · ' + yi['br'])}", False), ("ELEMENT", yi["el"].title(), f"{yi['pol']} · stem {cj(yi['st'])}", False), ("PILLAR", yi["st"] + yi["br"], f"{STEM[yi['st']][0]} {A['py']}", True), ("NAYIN", ny, NAYIN[ny].lower(), True), ("STARTS", dshort(yi["lichun"]), f"Lichun, {yi['lichun_t']} China time", False), ("IN 2027", f"turns {age}" if age > 0 else ("born now" if age == 0 else "later"), "the Fire Goat year", False)])}
</div>

{MTN}

<section id="dates" class="wb-wrap wb-sec" aria-labelledby="dates-h">
<div class="wb-head">
<h2 id="dates-h">When does the {y} zodiac year start?</h2>
<p class="wb-muted">Two calendars give two start dates. Chinese astrology and BaZi turn the year at <strong>Lichun {cj("立春")}</strong>, the solar start of spring. The lunar calendar, and the celebrations, turn at <strong>Chinese New Year</strong>. Most of the year is the same either way; only births between the two dates differ.</p>
</div>
<ol class="zy-line" style="list-style: none; margin: 0; padding: 0">
<li class="wb-pop"><span class="wb-label">1 JAN – {yi["lichun"].day - 1} FEB {y}</span><b><a href="/zodiac/{prev["slug"]}">{prev["kind"]}</a></b><span>{cj(prev["st"] + prev["br"])} · the sign of {y - 1}</span></li>
<li class="wb-pop is-red"><span class="wb-label">FROM {dshort(yi["lichun"]).upper()} · {yi["lichun_t"]}</span><b><a href="/zodiac/{yi["slug"]}">{K}</a></b><span>Lichun: the BaZi year {cj(yi["st"] + yi["br"])} begins</span></li>
<li class="wb-pop"><span class="wb-label">{dshort(yi["cny"]).upper()}</span><b>Chinese New Year</b><span>{WD[yi["cny"].weekday()]}: the lunar year begins</span></li>
<li class="wb-pop"><span class="wb-label">UNTIL {dshort(yi["end"]).upper()}</span><b>{K}</b><span>then the {nxt["kind"]} of {y + 1}</span></li>
</ol>
<p class="wb-muted">Lichun times are China and Taiwan time (UTC+8). Born on Lichun day itself, or abroad? The <a href="#reading">free reading</a> checks the exact minute for your birthplace.</p>
</section>

<section id="personality" class="wb-dark" aria-labelledby="pers-h">
<div class="wb-wrap wb-sec">
<div class="wb-head">
<h2 id="pers-h">The {y} {K} personality</h2>
<p class="wb-muted">{A["types"][yi["el"]]} {relation(k)}</p>
</div>
<div class="zd-cols">
<div class="zd-list wb-pop"><h3>STRENGTHS</h3><ul>{"".join(f"<li>{x}</li>" for x in A["traits"][:2] + plus[:1])}</ul></div>
<div class="zd-list wb-pop"><h3>WATCH FOR</h3><ul>{"".join(f"<li>{x}</li>" for x in A["shadows"][:1] + [minus])}</ul></div>
<div class="zd-list wb-pop zd-el" style="--c: {COL[yi["el"]]}"><h3>LOVE</h3><p>The {K} {LOVE[yi["el"]]}</p></div>
</div>
<p class="wb-muted" style="font-size: 20px"><a href="/zodiac/{yi["slug"]}" style="color: #F2EEE6">The full {K} guide: love, work and every {K} year →</a></p>
</div>
</section>

<section id="compatibility" class="wb-wrap wb-sec" aria-labelledby="comp-h">
<div class="wb-head">
<h2 id="comp-h">Who a {y} {N} gets along with</h2>
<p class="wb-muted">Compatibility follows the animal. Nearby years shown for each sign.</p>
</div>
<ul class="zd-rels" style="list-style: none; margin: 0; padding: 0">
<li class="zd-rel wb-pop" style="--c:#5E8A5C"><span class="zd-tag">{cj("三合")} TRIANGLE OF AFFINITY</span><p class="zd-mates">{mates(r["tri"][0])} · {mates(r["tri"][1])}</p></li>
<li class="zd-rel wb-pop" style="--c:#3B5B7A"><span class="zd-tag">{cj("六合")} SECRET FRIEND</span><p class="zd-mates">{mates(r["six"])}</p></li>
<li class="zd-rel wb-pop" style="--c:#A33A2C"><span class="zd-tag">{cj("沖")} CLASH</span><p class="zd-mates">{mates(r["clash"])}</p></li>
</ul>
<p class="wb-muted"><a href="/compatibility">Check any two signs in the compatibility calculator →</a></p>
</section>

<section id="colours" style="border-top: 3px solid #22211F; border-bottom: 3px solid #22211F; background: #E6E1D8" aria-labelledby="col-h">
<div class="wb-wrap wb-sec">
<div class="wb-two">
<div style="display: flex; flex-direction: column; gap: 18px">
<h2 id="col-h">Lucky colours for {y}</h2>
<p class="wb-muted">The traditional colours, numbers and directions of {yi["el"].title()} {cj(EL_ZH[yi["el"]])}, the element of {y}.</p>
{sw}
<p class="zy-nums"><span class="wb-label">NUMBERS</span> <b>{nums}</b> <span class="wb-label" style="margin-left: 18px">DIRECTIONS</span> <b>{dirs}</b></p>
</div>
<div class="zy-card wb-pop" style="align-self: center"><span class="wb-label wb-red">YOUR OWN LUCKY COLOURS</span><h3>Your chart, not your year</h3><p>BaZi picks your lucky colours from the element your whole chart needs, which is often not your year's element. A free account works out yours.</p><p><a href="/account" class="wb-btn">▶ FIND MY LUCKY COLOURS</a></p></div>
</div>
</div>
</section>

{y2027(k, f"A {y} {N}").replace('<p class="wb-muted"><strong style="color: #F2EEE6">The animal:', f'<p class="wb-muted">{when27}</p>\n<p class="wb-muted"><strong style="color: #F2EEE6">The animal:', 1)}

<section id="faq" class="wb-wrap wb-sec" aria-labelledby="faq-h">
<h2 id="faq-h">Questions about {y}</h2>
<div class="wb-faq">{fh}</div>
</section>

<nav class="wb-wrap" aria-labelledby="others-h" style="padding-bottom: 96px; display: flex; flex-direction: column; gap: 20px">
<h2 id="others-h" style="font-size: 30px">Other {N} years</h2>
<div class="zy-chips">{same_links}</div>
<div class="zy-steps">{nav_prev}<a href="/zodiac/years" class="zy-step">all years</a>{nav_next}</div>
</nav>
</article>

{CTA}'''
    return head(title, desc, url, f'{y} Chinese zodiac: the {K} {yi["st"]}{yi["br"]}', f'Dates, personality, compatibility and lucky colours for people born in {y}.', ld) + body + TAIL


# ---------- hub ----------
def hub():
    url = SITE + '/zodiac/years'
    rows = ''
    for y in range(FIRST, LAST + 1):
        yi = year_info(y)
        cyc = ' class="zy-new"' if (y - 4) % 12 == 0 else ''
        rows += (f'<tr{cyc}><td><a href="/zodiac/{y}"><strong>{y}</strong></a></td>'
                 f'<td><a href="/zodiac/{yi["a"]}" class="zy-an">{svg(yi["a"], COL[yi["el"]])}{yi["name"]}</a></td>'
                 f'<td><i class="sw el-{yi["el"]}" aria-hidden="true"></i><a href="/zodiac/{yi["slug"]}">{yi["kind"]}</a></td>'
                 f'<td class="cjk" lang="zh-Hant">{yi["st"]}{yi["br"]}</td><td>{dshort(yi["lichun"])}</td><td>{dshort(yi["cny"])}</td></tr>')
    grid = ''
    for el in ['wood', 'fire', 'earth', 'metal', 'water']:
        cells = ''
        for j, a in enumerate(IDS):
            if f'{el}-{a}' in KINDS:
                kk = KINDS[f'{el}-{a}']
                cells += f'<a class="zy-cell wb-pop" href="/zodiac/{el}-{a}">{svg(a, COL[el])}<b>{el.title()} {NAMES[j]}</b><span class="cjk" lang="zh-Hant">{kk["st"]}{kk["br"]}</span></a>'
        grid += f'<h3 class="zy-row-h" style="color: {COL[el]}">{el.upper()} {cj(EL_ZH[el])}</h3><div class="zy-grid">{cells}</div>'
    faq = [
        ('How do I find my Chinese zodiac animal by year?', 'Find your birth year in the table. If you were born in January or early February, check the Starts column: before that date you belong to the year before.'),
        ('Why does the Chinese zodiac year start on 4 February?', 'BaZi and Chinese astrology follow the solar calendar: the year turns at Lichun (立春), the start of spring, on 3, 4 or 5 February. Lunar New Year moves between 21 January and 20 February, and many websites use it instead.'),
        ('What are the five elements of the Chinese zodiac years?', 'Wood, Fire, Earth, Metal and Water, from the year\'s heavenly stem. Each element covers two years in a row, so every animal comes in five kinds, and each pair repeats every 60 years.'),
        ('What is the Chinese zodiac for 2027?', 'The Fire Goat (丁未), from Lichun on 4 February 2027. Chinese New Year is on 6 February 2027.'),
    ]
    fh, fld = faq_block(faq)
    ld = {"@context": "https://schema.org", "@graph": [
        {"@type": "CollectionPage", "name": "Chinese zodiac years", "url": url, "inLanguage": "en",
         "description": f'Every Chinese zodiac year from {FIRST} to {LAST}, with its animal, element and start date.'},
        crumb_ld([('Chinese zodiac', '/zodiac'), ('Birth years', '/zodiac/years')]), fld]}
    body = f'''<main>
<div class="wb-wrap">
{crumbs([('CHINESE ZODIAC', '/zodiac'), ('BIRTH YEARS', '/zodiac/years')])}
<section class="wb-sec" style="padding-top: 24px" aria-labelledby="top">
<div class="wb-head">
<p class="wb-kicker">{cj("年份")} CHINESE ZODIAC · BIRTH YEARS</p>
<h1 id="top">Chinese zodiac years: your animal and element by birth year</h1>
<div class="wb-answer" style="max-width: 860px">
<span class="wb-label">THE SHORT ANSWER</span>
<p>Each year has an <strong>animal</strong> (one of twelve) and an <strong>element</strong> (one of five), together a pillar like {cj("庚午")}, the Metal Horse. The year starts at <strong>Lichun</strong>, around 4 February, so January births belong to the year before. Find your year below, or jump to the <a href="#kinds">60 element animals</a>.</p>
</div>
</div>
<p class="wb-muted" style="display: flex; flex-wrap: wrap; gap: 10px 18px">{" ".join(f'<a href="#y{d}">{d}s</a>' for d in range(1920, LAST + 1, 10))}</p>
<div class="wb-table-wrap">
<table class="wb-table zd-table zy-table">
<caption class="wb-label" style="text-align: left; padding: 12px 16px">Every Chinese zodiac year from {FIRST} to {LAST}</caption>
<thead><tr><th scope="col">YEAR</th><th scope="col">ANIMAL</th><th scope="col">KIND</th><th scope="col">PILLAR</th><th scope="col">STARTS (LICHUN)</th><th scope="col">LUNAR NEW YEAR</th></tr></thead>
<tbody>{rows}</tbody>
</table>
</div>
</section>
</div>

{MTN}

<section id="kinds" class="wb-wrap wb-sec" aria-labelledby="kinds-h">
<div class="wb-head">
<h2 id="kinds-h">The 60 element animals</h2>
<p class="wb-muted">Five elements times twelve animals, but only sixty pairs exist: Yang stems go with Yang animals, Yin with Yin. That is the 60-year cycle ({cj("六十甲子")}).</p>
</div>
{grid}
</section>

<section id="faq" class="wb-wrap wb-sec" style="padding-top: 0" aria-labelledby="faq-h">
<h2 id="faq-h">Questions about zodiac years</h2>
<div class="wb-faq">{fh}</div>
</section>
</main>
'''
    body = body.replace('</main>\n', '')
    # decade anchors on the first row of each decade
    for d in range(1920, LAST + 1, 10):
        yy = max(d, FIRST)
        body = body.replace(f'<tr><td><a href="/zodiac/{yy}">', f'<tr id="y{d}"><td><a href="/zodiac/{yy}">', 1).replace(f'<tr class="zy-new"><td><a href="/zodiac/{yy}">', f'<tr id="y{d}" class="zy-new"><td><a href="/zodiac/{yy}">', 1)
    return head('Chinese zodiac years: find your animal and element by birth year (1924–2043) · Four Pillars',
                f'Every Chinese zodiac year from {FIRST} to {LAST}: the animal, the element, the exact start date (Lichun) and Lunar New Year, plus all 60 element animals from Wood Rat to Water Pig.',
                url, 'Chinese zodiac years, 1924 to 2043', 'Find your animal and element by birth year.', ld, og_type='website') + body + CTA + TAIL


def main():
    n = 0
    for slug in KINDS:
        open(os.path.join(OUT, f'{slug}.html'), 'w').write(kind_page(slug))
        n += 1
    for y in range(FIRST, LAST + 1):
        open(os.path.join(OUT, f'{y}.html'), 'w').write(year_page(y))
        n += 1
    open(os.path.join(OUT, 'years.html'), 'w').write(hub())
    print(f'built {n} pages + /zodiac/years')


if __name__ == '__main__':
    main()
