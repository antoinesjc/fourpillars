"""Build /chinese-sayings and its articles (static HTML in public/chinese-sayings/).

    python3 tools/sayings/build.py

Text lives in tools/sayings/data.py, pictures in tools/sayings/scenes.mjs (run art.mjs after changing them). Page chrome (header, mountains, free-reading form, footer) comes
from tools/blog/build.py. After adding a saying, also run tools/sayings/font.py (brush characters),
and add new pages to public/sitemap.xml.
"""
import html
import importlib.util
import json
import pathlib
import re
import sys

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import data  # noqa: E402

spec = importlib.util.spec_from_file_location('blog_build', HERE.parent / 'blog/build.py')
blog = importlib.util.module_from_spec(spec)
spec.loader.exec_module(blog)

ROOT = blog.ROOT
SITE = blog.SITE
OUT = ROOT / 'public/chinese-sayings'
BASE = '/chinese-sayings'
DATE = '2026-12-23'
NUM = '一二三四五'
TOPICS = data.TOPICS
# size of the small picture next to each saying, as in tools/sayings/scenes.mjs
STEP = {'letting': (420, 150), 'missing': (220, 170), 'patience': (200, 250), 'change': (180, 180), 'behind': (420, 150), 'uncertainty': (450, 160)}
TAIL = blog.TAIL.replace('<script type="module" src="/js/home.js">', '<script type="module" src="/js/sayings.js"></script>\n<script type="module" src="/js/home.js">')


def head(*a, **k):
    return blog.head(*a, **k).replace('<link rel="stylesheet" href="/css/blog.css">',
                                      '<link rel="stylesheet" href="/css/blog.css">\n<link rel="stylesheet" href="/css/brush.css">\n<link rel="stylesheet" href="/css/sayings.css">')


def zh(s, cls='sy-zh'):
    n = max(len(x) for x in s['zh'])
    return f'<p class="{cls}{" is-long" if n > 5 else ""}" lang="zh-Hant">' + ''.join(f'<span>{x}</span>' for x in s['zh']) + '</p>'


def plain(s):
    # One sentence split over two lines only to fit (run_on) has no comma.
    return ('' if s.get('run_on') else '，').join(s['zh'])


def anchor(s):
    t = s['py'].lower()
    for a, b in zip('āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü', 'aaaaeeeeiiiioooouuuuuuuuu'):
        t = t.replace(a, b)
    return '-'.join(re.findall('[a-z]+', t)[:5])


def scene(name, alt, lazy=True):
    """A picture that moves by itself (tools/sayings/art.mjs)."""
    return (f'<img class="sy-scene" src="/img/sayings/{name}.svg" width="800" height="560" alt="{html.escape(alt)}"' + (' loading="lazy"' if lazy else '') + '>')


def yours(where):
    """The teaser for the personal saying: only shown for real on /account."""
    return f'''<section class="wb-dark sy-yours" id="yours" aria-labelledby="yours-{where}">
<div class="wb-wrap wb-sec">
<div class="wb-two">
<div class="sy-seal" aria-hidden="true"><i></i><i></i><i></i><i></i><b class="cjk" lang="zh-Hant">你</b></div>
<div class="sy-yours-text">
<p class="wb-label">ONE OF THEM IS YOURS</p>
<h2 id="yours-{where}">Which saying represents you?</h2>
<p class="wb-muted">We matched twenty sayings to the ten Day Masters of BaZi. Yours depends on the day you were born and on how strong that day is in your chart. Get your free reading, create a free account, and your saying is waiting there with its meaning and its story.</p>
<p><a class="wb-btn" href="#reading">Get my free reading</a></p>
<p class="sy-small">Already have your chart? <a href="/account?then=saying">Create your free account or log in →</a></p>
</div>
</div>
</div>
</section>'''


def card(t):
    return (f'<li class="sy-card wb-pop"><a href="{BASE}/{t["slug"]}"><span class="sy-card-art">{scene(t["scene"], t["alt"])}</span>'
            f'<span class="wb-label"><span class="cjk" lang="zh-Hant">{t["zh"]}</span> {t["topic"]}</span>'
            f'<h3>{t["h1"]}</h3><p>{t["blurb"]}</p><span class="bl-more">READ →</span></a></li>')


def ld_article(t, url):
    return json.dumps({"@context": "https://schema.org", "@graph": [
        {"@type": "Article", "@id": url + "#article", "headline": t['h1'], "description": t['description'], "inLanguage": "en",
         "datePublished": DATE, "dateModified": DATE, "mainEntityOfPage": url,
         "author": {"@type": "Organization", "name": "Four Pillars", "url": SITE + "/"},
         "publisher": {"@type": "Organization", "name": "Four Pillars", "url": SITE + "/",
                       "logo": {"@type": "ImageObject", "url": SITE + "/img/four-pillars-logo.png"},
                       "sameAs": ["https://www.instagram.com/fourpillars.astro/"]},
         "about": [{"@type": "Thing", "name": n} for n in ("Chinese proverbs", "Chinese sayings", t['topic'])]},
        {"@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Four Pillars", "item": SITE + "/"},
            {"@type": "ListItem", "position": 2, "name": "Chinese sayings", "item": SITE + BASE},
            {"@type": "ListItem", "position": 3, "name": t['topic'], "item": url}]},
        faq_ld(t['faq'])]}, ensure_ascii=False, indent=1)


def faq_ld(faq):
    return {"@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in faq]}


def faq(items):
    return ('<section id="faq" class="wb-wrap wb-sec" aria-labelledby="faq-h">\n<div class="wb-head"><h2 id="faq-h">Good questions</h2></div>\n<div class="wb-faq">'
            + blog.faq_html({'faq': items}) + '</div>\n</section>')


def saying(t, s, i):
    words = ''.join(f'<li><b lang="zh-Hant">{a}</b><span>{b}</span></li>' for a, b in s['words'])
    return f'''<section class="sy-one{" is-alt" if i % 2 else ""}" id="{anchor(s)}" aria-labelledby="s{i + 1}">
<div class="wb-wrap sy-row">
<div class="sy-left">
{zh(s)}
<p class="sy-py">{s['py']}</p>
<img class="sy-step is-{t['scene']}" src="/img/sayings/{t['scene']}-{i + 1}.svg" width="{STEP[t['scene']][0]}" height="{STEP[t['scene']][1]}" alt="" loading="lazy">
</div>
<div class="sy-right">
<p class="wb-label">SAYING {i + 1} OF 5</p>
<h2 id="s{i + 1}">{s['en']}</h2>
{''.join(f'<p>{p}</p>' for p in s['means'])}
<ul class="sy-words" aria-label="Word by word">{words}</ul>
<dl class="sy-facts"><div><dt>Where it comes from</dt><dd>{s['origin']}</dd></div><div><dt>When to say it</dt><dd>{s['use']}</dd></div></dl>
</div>
</div>
</section>'''


def article(t):
    url = f"{SITE}{BASE}/{t['slug']}"
    toc = ''.join(f'<li><a href="#{anchor(s)}"><b lang="zh-Hant">{plain(s)}</b><span>{s["en"]}</span></a></li>' for s in t['sayings'])
    others = [x for x in TOPICS if x is not t]
    k = TOPICS.index(t)
    others = (TOPICS[k + 1:] + TOPICS[:k])[:3]
    return (head(t['title'], t['description'], url, t['h1'], t['og_desc'], ld_article(t, url)) + f'''
<main>
<article>
<div class="wb-wrap">
<nav aria-label="Breadcrumb"><ol class="wb-crumbs"><li><a href="/">HOME</a></li><li><a href="{BASE}">CHINESE SAYINGS</a></li><li aria-current="page">{t['topic'].upper()}</li></ol></nav>
<section class="wb-hero" aria-labelledby="top">
<div class="wb-hero-text">
<p class="wb-kicker"><span class="cjk" lang="zh-Hant">{t['zh']}</span> CHINESE SAYINGS</p>
<h1 id="top">{t['h1']}</h1>
<p class="sy-intro">{t['intro']}</p>
</div>
<div class="wb-hero-art sy-hero-art">{scene(t['scene'], t['alt'], lazy=False)}</div>
</section>
<nav class="sy-toc" aria-label="The five sayings"><ol>{toc}</ol></nav>
</div>
{''.join(saying(t, s, i) for i, s in enumerate(t['sayings']))}
</article>
{yours('a')}
<section class="wb-wrap wb-sec" aria-labelledby="more">
<div class="wb-head"><h2 id="more">More Chinese sayings</h2><p><a href="{BASE}">All the sayings →</a></p></div>
<ul class="sy-cards">{''.join(card(x) for x in others)}</ul>
</section>
{faq(t['faq'])}
''' + blog.cta(t['cta_title'], t['cta_text'] + ' Free, no sign-up.') + '\n</main>\n' + TAIL)


HUB_FAQ = [
    ["What is a chengyu?", "A chengyu (成語) is a set phrase, nearly always four characters long, and often the short form of an old story or a line from a classic. 塞翁失馬, “the old man loses his horse”, is one: four characters that stand for a whole tale."],
    ["What is the difference between a Chinese proverb and an idiom?", "An idiom (成語, chéng yǔ) is short, fixed and literary. A proverb (諺語, yàn yǔ) or common saying (俗語, sú yǔ) is a full sentence in everyday language, like “a melon twisted off the vine isn’t sweet”, and usually nobody knows who said it first."],
    ["What is the most famous Chinese saying?", "Outside China, probably “a journey of a thousand miles begins with a single step”, from the Daodejing: 千里之行，始於足下. The Chinese literally says the journey begins beneath your feet."],
    ["Are these sayings traditional or simplified Chinese?", "We write them in traditional characters, as used in Taiwan and Hong Kong. The pinyin shows how they sound in Mandarin, with the tone changes you hear in real speech."],
]


def hub():
    url = SITE + BASE
    alls = [(t, s) for t in TOPICS for s in t['sayings']]
    n = len(alls)
    title = 'Deep Chinese sayings and their meanings, with pinyin · Four Pillars'
    desc = f'{n} deep Chinese sayings about letting go, missing someone, patience, change and uncertainty, with characters, pinyin, plain-English meanings and where they come from.'
    ld = json.dumps({"@context": "https://schema.org", "@graph": [
        {"@type": "CollectionPage", "name": "Deep Chinese sayings", "url": url, "inLanguage": "en", "description": desc,
         "mainEntity": {"@type": "ItemList", "itemListElement": [{"@type": "ListItem", "position": i + 1, "name": t['h1'], "url": f"{url}/{t['slug']}"} for i, t in enumerate(TOPICS)]}},
        {"@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Four Pillars", "item": SITE + "/"},
            {"@type": "ListItem", "position": 2, "name": "Chinese sayings", "item": url}]},
        faq_ld(HUB_FAQ)]}, ensure_ascii=False, indent=1)
    pick = [(0, 4), (1, 0), (2, 0), (3, 1), (4, 3), (5, 2)]
    slides = ''
    for j, (a, b) in enumerate(pick):
        s = TOPICS[a]['sayings'][b]
        slides += (f'<a class="sy-slide{" on" if j == 0 else ""}" href="{BASE}/{TOPICS[a]["slug"]}#{anchor(s)}">{zh(s, "sy-zh sy-vert")}'
                   f'<span class="sy-py">{s["py"]}</span><span class="sy-slide-en">{s["en"]}</span></a>')
    index = ''
    for t in TOPICS:
        index += (f'<section class="sy-group" aria-labelledby="g-{t["slug"]}"><h3 id="g-{t["slug"]}"><a href="{BASE}/{t["slug"]}">{t["topic"]}</a></h3><ul>'
                  + ''.join(f'<li><a href="{BASE}/{t["slug"]}#{anchor(s)}"><b lang="zh-Hant">{plain(s)}</b><i>{s["py"]}</i><span>{s["en"]}</span></a></li>' for s in t['sayings'])
                  + '</ul></section>')
    kinds = [('成語', 'chéng yǔ', 'Set phrases', 'Four characters, usually with an old story folded inside. 塞翁失馬 is a whole tale about luck in four syllables.'),
             ('俗語', 'sú yǔ', 'Common sayings', 'Things people really say at the dinner table. They talk about melons, boats and bridges, and nobody knows who said them first.'),
             ('詩詞', 'shī cí', 'Lines of poetry', 'Two lines that outlived the rest of the poem. Su Shi’s moon and Wang Wei’s clouds are quoted by people who never studied either.'),
             ('經典', 'jīng diǎn', 'The classics', 'Confucius, the Daodejing, the Book of Changes. Written well over two thousand years ago, still used to calm a friend down.')]
    kinds_html = ''.join(f'<li><p class="sy-kind" lang="zh-Hant">{a}</p><p class="sy-py">{b}</p><h3>{c}</h3><p>{d}</p></li>' for a, b, c, d in kinds)
    return (head(title, desc, url, 'Deep Chinese sayings and what they mean', f'{n} Chinese sayings for the moments that are hard to put into words.', ld, og_type='website') + f'''
<main>
<div class="wb-wrap">
<nav aria-label="Breadcrumb"><ol class="wb-crumbs"><li><a href="/">HOME</a></li><li aria-current="page">CHINESE SAYINGS</li></ol></nav>
<section class="wb-hero sy-hub-hero" aria-labelledby="top">
<div class="wb-hero-text">
<p class="wb-kicker"><span class="cjk" lang="zh-Hant">老話</span> OLD WORDS</p>
<h1 id="top">Deep Chinese sayings, and what they really mean</h1>
<p class="sy-intro">Chinese has a saying for almost everything: the goodbye you didn’t want, the friend who lives too far away, the year when nothing seems to move. Here are <span class="sy-n">{n}</span> of them, with the characters, how to say them, what they mean in plain English and where they come from.</p>
<p><a class="wb-btn" href="#topics">Pick a feeling</a> <a class="sy-link" href="#yours">Or find the one that represents you →</a></p>
</div>
<div class="wb-hero-art sy-scroll-art"><div class="sy-scroll" data-scroll>{slides}</div></div>
</section>
</div>
{blog.MOUNTAINS}
<section class="wb-wrap wb-sec" id="topics" aria-labelledby="topics-h">
<div class="wb-head"><h2 id="topics-h">What are you going through?</h2><p class="wb-muted">Each page has five sayings, explained one by one.</p></div>
<ul class="sy-cards">{''.join(card(t) for t in TOPICS)}</ul>
</section>
{yours('h')}
<section class="wb-wrap wb-sec" id="all" aria-labelledby="all-h">
<div class="wb-head"><h2 id="all-h">All the sayings</h2><p class="wb-muted">Tap one for its meaning and its story.</p></div>
<div class="sy-index">{index}</div>
</section>
<section class="sy-kinds" aria-labelledby="kinds-h">
<div class="wb-wrap wb-sec">
<div class="wb-head"><h2 id="kinds-h">Four kinds of old words</h2><p class="wb-muted">In English they’re all “Chinese proverbs”. In Chinese each kind has its own name.</p></div>
<ul>{kinds_html}</ul>
</div>
</section>
{faq(HUB_FAQ)}
''' + blog.cta('Read your own eight characters.', 'The sayings are for everyone. Your birth chart is only yours: eight characters from the year, month, day and hour you were born. The free reading shows your four pillars, your Day Master and your element balance. Free, no sign-up.')
            + '\n</main>\n' + TAIL)


def main():
    OUT.mkdir(exist_ok=True)
    for t in TOPICS:
        (OUT / f"{t['slug']}.html").write_text(article(t))
    (OUT / 'index.html').write_text(hub())
    print(f'built {len(TOPICS)} articles + hub into {OUT}')


if __name__ == '__main__':
    main()
