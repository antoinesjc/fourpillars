"""Build /compatibility (calculator + 12x12 grid) and the 78 pair pages.

    python3 tools/compat/build.py            # all pages
    python3 tools/compat/build.py rabbit-dragon   # hub + one pair (mockups)

Relations and scores: tools/compat/relations.py. Copy: this file.
Chrome (header, footer, mountains, reading form) comes from tools/blog/build.py,
so pages always match the blog. CSS: public/css/blog.css + public/css/compat.css.
"""
import html
import json
import math
import pathlib
import sys

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path[:0] = [str(HERE), str(ROOT / 'tools/zodiac')]
import importlib.util  # noqa: E402
_spec = importlib.util.spec_from_file_location('blog_build', ROOT / 'tools/blog/build.py')
blog = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(blog)  # tools/blog/build.py
from data import ANIMALS  # noqa: E402  (tools/zodiac/data.py)
from relations import (IDS, NAMES, ZH, BR, EL, ELZH, relations, element_link, score, tier, slug)  # noqa: E402

OUT = ROOT / 'public/compatibility'
SITE = blog.SITE
DATE = '2026-12-14'
A = {a['id']: a for a in ANIMALS}
HOURS = ['11pm–1am', '1–3am', '3–5am', '5–7am', '7–9am', '9–11am', '11am–1pm', '1–3pm', '3–5pm', '5–7pm', '7–9pm', '9–11pm']
SEASON_WORD = {'spring': 'spring', 'summer': 'summer', 'autumn': 'autumn', 'winter': 'winter'}
EL_SPIRIT = {
    'water': 'ideas, strategy and reading people',
    'wood': 'kindness, growth and looking after others',
    'fire': 'passion, action and being seen',
    'metal': 'principles, precision and getting it right',
}
GEN_VERB = {'wood': 'Wood feeds Fire', 'fire': 'Fire makes Earth', 'earth': 'Earth bears Metal',
            'metal': 'Metal carries Water', 'water': 'Water feeds Wood'}
CTL_VERB = {'wood': 'Wood breaks up Earth', 'earth': 'Earth dams Water', 'water': 'Water puts out Fire',
            'fire': 'Fire melts Metal', 'metal': 'Metal cuts Wood'}
PUNISH_KIND = {
    'grace': ('無恩之刑', 'punishment of ingratitude', 'Tiger, Snake and Monkey',
              'favours get forgotten and help is taken for granted. Each side feels it gave more than it got back.'),
    'power': ('恃勢之刑', 'punishment of power', 'Ox, Goat and Dog',
              'both sides are sure they are right and pull rank. Pride, stubbornness and quiet power struggles.'),
    'rude': ('無禮之刑', 'punishment of rudeness', 'Rat and Rabbit',
             'too familiar, too fast. Boundaries get crossed and manners slip, usually without meaning to.'),
}
SEAL = {'six': '合', 'trine': '合', 'clash': '沖', 'punish': '刑', 'harm': '害', 'break': '破',
        'season': '會', 'same': '比', 'selfpunish': '刑', 'neutral': '和'}
REL_COL = {'six': '#3B5B7A', 'trine': '#5E8A5C', 'season': '#5E8A5C', 'same': '#3B5B7A', 'clash': '#A33A2C',
           'punish': '#8A6A2E', 'selfpunish': '#8A6A2E', 'harm': '#8A6A2E', 'break': '#8A6A2E', 'neutral': '#4F4B46'}
POSITIVE = {'six', 'trine', 'season', 'same', 'neutral'}


def e(s):
    return html.escape(s, quote=True)


def cjk(s):
    return f'<span class="cjk" lang="zh-Hant">{s}</span>'


def nm(i):
    return f'{NAMES[i]} {cjk(ZH[i])}'


def pair_link(i, j, text=None):
    return f'<a href="/compatibility/{slug(i, j)}">{text or NAMES[i] + " & " + NAMES[j]}</a>'


def low(s):
    return s[0].lower() + s[1:]


def dominant(rels):
    keys = [k for k, _ in rels]
    for k in ['six', 'clash', 'trine', 'punish', 'harm', 'same', 'season', 'break', 'neutral']:
        if k in keys:
            return k


# ---------------------------------------------------------------- relation cards
def rel_card(k, d, a, b):
    A_, B_ = NAMES[a], NAMES[b]
    if k == 'six':
        return ('六合', 'SECRET FRIENDS',
                f'The {A_} and the {B_} are one of the six harmony pairs (六合), the closest bond on the wheel. '
                f'Tradition says the two branches combine into {d["el"].title()} {cjk(ELZH[d["el"]])}: together they make something '
                f'neither has alone. Different temperaments that quietly complete each other, the classic pairing for marriage and partnership.')
    if k == 'trine':
        g = ''.join(BR[x] for x in d['group'])
        return ('三合', 'TRIANGLE OF AFFINITY',
                f'The {A_} and the {B_} sit four places apart: two corners of the {d["el"].title()} triangle ({cjk(g)}), '
                f'completed by the {pair_link(min(a, d["third"]), max(a, d["third"]), NAMES[d["third"]])}. Animals in one triangle share a way of seeing the world, '
                f'here {EL_SPIRIT[d["el"]]}. Natural allies who agree on what matters.')
    if k == 'season':
        g = ''.join(BR[x] for x in d['group'])
        return ('三會', 'SAME SEASON',
                f'Both belong to {SEASON_WORD[d["season"]]}, the seasonal group of the {d["dir"]} ({cjk(g)}) with the {NAMES[d["third"]]}. '
                f'Same season, same rhythm: you tend to want things at the same pace and in the same order.')
    if k == 'clash':
        return ('沖', 'CLASH',
                f'The {A_} and the {B_} sit directly opposite each other on the wheel: born six months apart in the solar year, '
                f'their hours twelve hours apart. A clash is the strongest pull on the wheel, attraction and friction at once. '
                f'Old matchmakers flagged it; read it today as a lively pair that needs space, not a doomed one.')
    if k == 'punish':
        zh, en, trio, txt = PUNISH_KIND[d['kind']]
        return ('刑', en.upper(),
                f'The {A_} and the {B_} form a {en} ({cjk(zh)}), from the group {trio}. When it shows, {txt}')
    if k == 'selfpunish':
        return ('自刑', 'SELF-PUNISHMENT',
                f'{cjk(BR[a])} is one of the four branches that "punish themselves" (自刑). Two {A_}s can get stuck in the same loop: '
                f'the same worry, the same habit, doubled. Notice it and step out of it together.')
    if k == 'harm':
        return ('害', 'HARM',
                f'The six harms (六害) come from a third party. The {B_} clashes with the {A_}\'s secret friend, the {NAMES[d["pa"]]}, '
                f'and the {A_} clashes with the {B_}\'s secret friend, the {NAMES[d["pb"]]}. So each one quietly gets in the way of the other\'s best ally. '
                f'Expect small misunderstandings and hurt feelings rather than big fights.')
    if k == 'break':
        return ('破', 'BREAK',
                f'A minor note: the {A_} and the {B_} also form a break (破). Plans changed at the last minute, small things left unfinished. '
                f'Easy to manage once you know it is there.')
    if k == 'same':
        return ('比和', 'SAME SIGN',
                f'Two {A_}s share the same branch, {cjk(BR[a])}: same season, same hour, same instincts. You understand each other '
                f'without explaining, and you share the same blind spots.')
    return ('和', 'NO STRONG TIE',
            f'The {A_} and the {B_} form no combination and no clash. The wheel neither pulls you together nor pushes you apart, '
            f'so the rest of your two charts decides how this goes. Usually: easy, friendly, unforced.')


def element_text(a, b):
    kind, x, y = element_link(a, b)
    ex, ey = EL[x], EL[y]
    if a == b:
        return (f'Both {EL[a].title()}', f'Double {EL[a]}. Your strengths add up, and so does your imbalance: '
                f'a pair of {EL[a].title()} signs needs the other elements from friends, work and surroundings.')
    if kind == 'same':
        return (f'Both {ex.title()}', f'The {NAMES[a]} and the {NAMES[b]} are both {ex.title()} signs. Shared instincts and an easy '
                f'understanding, with the same element missing from both of you.')
    if kind == 'gen':
        return (GEN_VERB[ex], f'In the five-element cycle {ex.title()} produces {ey.title()}, so the {NAMES[x]} supports the {NAMES[y]}: '
                f'the {NAMES[x]} gives, the {NAMES[y]} grows. A warm flow, as long as support goes both ways.')
    return (CTL_VERB[ex], f'In the five-element cycle {ex.title()} controls {ey.title()}, so the {NAMES[x]} tends to shape, lead or '
            f'correct the {NAMES[y]}. Useful structure for the {NAMES[y]}, as long as it does not turn into control.')


# ---------------------------------------------------------------- life areas and advice
def areas(dom, a, b):
    ta = low(A[IDS[a]]['traits'][0]); tb = low(A[IDS[b]]['traits'][0])
    if a == b:
        tb = low(A[IDS[b]]['traits'][1])
    A_, B_ = NAMES[a], NAMES[b]
    lines = {
        'six': (f'One of the most traditional marriage matches. The {A_} ({ta}) and the {B_} ({tb}) each cover what the other lacks. Say the kind things out loud so it never becomes a comfortable silence.',
                'The friend who just gets it. Long talks, easy loyalty, and a friendship that survives years apart.',
                'Complementary skills: one starts, the other finishes. A strong pair for a small business or a shared project.',
                'You plan well together. Give each one a clear role over the money and this pair saves easily.'),
        'trine': (f'Easy to fall for, easy to live with. The {A_} ({ta}) and the {B_} ({tb}) want the same things from life, so the big decisions rarely turn into fights.',
                  'Allies more than just friends: you back each other in public and tell the truth in private.',
                  'A pair that shares a vision. Good co-founders and teammates; add someone who handles the details you both skip.',
                  'Similar values around money. Watch that you do not both make the same mistake at the same time.'),
        'season': (f'A gentle match with a shared rhythm between the {A_} ({ta}) and the {B_} ({tb}). Small daily habits line up easily.',
                   'Comfortable company: same pace, same jokes, same idea of a good weekend.',
                   'You work at the same tempo, which makes deadlines easy. Bring in an outside view now and then.',
                   'Spending habits match. Fine in good times; agree on a cushion for lean ones.'),
        'same': (f'Two {A_}s fall in love fast: you recognise yourself. The risk is that neither one plays the other role, so take turns leading.',
                 'Instant understanding. You can be the best of friends or the fiercest rivals, sometimes in the same week.',
                 f'Two {A_}s double the strengths ({ta}) and double the blind spots. Bring in a third person who thinks differently.',
                 'The same instincts with money: great if they are good ones. Keep one shared rule you both respect.'),
        'clash': (f'Strong attraction, strong opinions. The {A_} ({ta}) and the {B_} ({tb}) see life from opposite ends, which keeps it exciting and sometimes exhausting. Give each other room.',
                  'Friends who argue and come back. You will push each other to try things neither would try alone.',
                  'Good for debate, hard for daily routine. Split the work into clear areas and meet in the middle on decisions.',
                  'Opposite money styles. Keep some accounts separate and agree before big purchases.'),
        'punish': (f'Real chemistry with a test built in. The {A_} ({ta}) and the {B_} ({tb}) both can get proud or hurt. Keep score of nothing.',
                   'Close, but touchy. Say thank you, return favours, and the friendship stays easy.',
                   'Clear roles and written agreements save this pair a lot of trouble. Avoid working for each other.',
                   'Lend carefully and write it down. Money is where small grudges start.'),
        'harm': (f'Warm, with small misunderstandings. The {A_} ({ta}) and the {B_} ({tb}) get on well; problems usually come from other people getting between you. Talk directly, not through friends.',
                 'Good company in small doses. Keep third parties out of your disagreements.',
                 'Fine as colleagues when goals are written down. Check that you both mean the same thing by "done".',
                 'Keep money talk plain and explicit. Most friction here is about assumptions.'),
        'break': (f'A pleasant match with a small crack between the {A_} ({ta}) and the {B_} ({tb}). Follow through on plans you make together.',
                  'Easy friendship; just confirm the plans.',
                  'Good collaborators who need a finish line. Agree on deadlines.',
                  'Fine with money once plans stop changing at the last minute.'),
        'neutral': (f'No strong pull either way, which leaves room to choose. The {A_} ({ta}) and the {B_} ({tb}): it works as well as you both make it.',
                    'Easy, relaxed company. A friendship that grows with time rather than in a rush.',
                    'Steady and professional. Clear roles help you find each other\'s strengths.',
                    'No particular friction around money. Agree on goals early.'),
    }
    return lines[dom]


def tips(dom, rels, a, b):
    t = {
        'six': ['Treat the bond as a strength, not a guarantee: keep making time for each other.',
                'Let each one lead in the area where they are strongest.'],
        'trine': ['Use the shared vision: set one big goal together each year.',
                  'Invite the third sign of your triangle into your circle; tradition says it completes the pair.'],
        'season': ['Change the routine now and then; a shared rhythm can turn into a rut.',
                   'Seek out friends from the opposite season for fresh ideas.'],
        'same': ['Take turns: one plans, the other decides, then swap.',
                 'Name your shared weak spot early so neither of you has to carry it alone.'],
        'clash': ['Give each other space: separate hobbies and time apart make the time together better.',
                  'Decide big things slowly. A clash is fast to react and slow to forgive.',
                  'Use the movement: travel, moves and new projects suit this pair better than standing still.'],
        'punish': ['Say thank you, often and specifically.',
                   'Avoid keeping score of favours, chores or money.',
                   'Settle disagreements in private and early.'],
        'harm': ['Talk to each other, not about each other.',
                 'Keep friends and family out of your disagreements.',
                 'Check assumptions: "what did you mean by that?" saves weeks.'],
        'break': ['Confirm plans the day before.', 'Finish what you start together before starting something new.'],
        'neutral': ['Build shared habits on purpose; nothing in the wheel does it for you.',
                    'Find one project you both care about.'],
    }[dom][:]
    return t


def shadow_line(a, b):
    sa = low(A[IDS[a]]['shadows'][0]); sb = low(A[IDS[b]]['shadows'][0])
    if a == b:
        return f'Watch the shared {NAMES[a]} shadow: {sa}.'
    return f'Know each other\'s shadow. {NAMES[a]}: {sa}. {NAMES[b]}: {sb}.'


# ---------------------------------------------------------------- wheel
def wheel(a, b, rels):
    keys = dict(rels)
    pts = {}
    for j in range(12):
        ang = math.radians(-90 + 30 * j)
        pts[j] = (50 + 40 * math.cos(ang), 50 + 40 * math.sin(ang))
    lines = ''
    for k, d in rels:
        if k in ('trine', 'season'):
            g = d['group']
            dash = ' stroke-dasharray="2 1.5"' if k == 'season' else ''
            for x, y in [(g[0], g[1]), (g[1], g[2]), (g[2], g[0])]:
                (x1, y1), (x2, y2) = pts[x], pts[y]
                lines += f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{REL_COL[k]}" stroke-width=".9" opacity=".55"{dash}/>'
        if k == 'harm':
            for x, y in [(a, d['pa']), (b, d['pb'])]:
                (x1, y1), (x2, y2) = pts[x], pts[y]
                lines += f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="#3B5B7A" stroke-width=".8" stroke-dasharray="1.5 1.5"/>'
    if a != b:
        (x1, y1), (x2, y2) = pts[a], pts[b]
        lines += f'<line class="cp-main" x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{REL_COL[dominant(rels)]}" stroke-width="2" pathLength="100"/>'
    third = {d['third'] for k, d in rels if 'third' in d}
    if 'harm' in keys:
        third |= {keys['harm']['pa'], keys['harm']['pb']}
    nodes = ''
    for j in range(12):
        x, y = pts[j]
        cls = 'cp-n' + (' is-a' if j == a else '') + (' is-b' if j == b and a != b else '') + (' is-third' if j in third else '')
        nodes += (f'<a class="{cls}" href="/zodiac/{IDS[j]}" style="left:{x:.1f}%;top:{y:.1f}%" aria-label="{NAMES[j]}">'
                  + blog.sprites_svg('{{SPRITE:%s:%s:}}' % (IDS[j], '#F2EEE6' if j in (a, b) else '#22211F')) + '</a>')
    return (f'<div class="cp-wheel"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="40" fill="none" stroke="#BDB6AB" '
            f'stroke-width=".5" stroke-dasharray="1.5 1.5"/>{lines}</svg>{nodes}</div>')


# ---------------------------------------------------------------- hero options
HERO = 'cards'


def hero_thread(a, b, dom, s, tcol):
    """Red thread of fate (紅線) tying the two animals, inside a ring of the twelve branches."""
    ring = ''
    for j in range(12):
        ang = math.radians(-90 + 30 * j)
        x, y = 50 + 46 * math.cos(ang), 50 + 46 * math.sin(ang)
        cls = ' is-a' if j == a else (' is-b' if j == b else '')
        ring += f'<span class="cp-ring-c{cls}" style="left:{x:.1f}%;top:{y:.1f}%">{BR[j]}</span>'
    # sagging thread, sampled on a 2-unit grid so it reads as pixels
    pts = []
    for k in range(0, 41):
        x = 28 + k * 1.1
        t = (x - 28) / 44
        y = 58 + 14 * math.sin(math.pi * t)
        pts.append(f'{round(x / 1.1) * 1.1:.1f},{round(y / 1.1) * 1.1:.1f}')
    seal = SEAL[dom]
    same = a == b
    return (f'<div class="wb-hero-art cp-thread" role="img" aria-label="A pixel {NAMES[a]} and a red pixel {NAMES[b]} tied by a red thread, inside the ring of the twelve branches">'
            f'<div class="cp-ring cjk" lang="zh-Hant" aria-hidden="true">{ring}</div>'
            f'<svg class="cp-string" viewBox="0 0 100 100" aria-hidden="true"><polyline points="{" ".join(pts)}" fill="none" stroke="#A33A2C" stroke-width="1.3" shape-rendering="crispEdges" pathLength="100"/></svg>'
            f'<div class="cp-th-a">{blog.sprites_svg("{{SPRITE:%s:#22211F:cp-bob}}" % IDS[a])}</div>'
            f'<div class="cp-th-b">{blog.sprites_svg("{{SPRITE:%s:#A33A2C:cp-bob cp-flip}}" % IDS[b])}</div>'
            f'<div class="cp-th-knot"><i class="mo mo-knot" style="--s:2" aria-hidden="true"></i>'
            f'<span class="cp-th-seal cjk" lang="zh-Hant" style="background:{REL_COL[dom]}">{seal}</span></div>'
            '</div>')


def hero_cards(a, b, dom, s, tcol):
    """Two name-plate cards leaning in, stamped with the score seal."""
    def card(i, fill, cls):
        return (f'<div class="cp-card {cls}"><span class="cp-card-top cjk" lang="zh-Hant">{ZH[i]} · {BR[i]}</span>'
                + blog.sprites_svg('{{SPRITE:%s:%s:}}' % (IDS[i], fill))
                + f'<b>{NAMES[i]}</b><span class="cp-card-el">{A[IDS[i]]["pol"].upper()} {EL[i].upper()} {ELZH[EL[i]]}</span></div>')
    return (f'<div class="wb-hero-art cp-cards" role="img" aria-label="Two cards, a pixel {NAMES[a]} and a pixel {NAMES[b]}, stamped with a seal reading {s}">'
            + card(a, '#22211F', 'cp-card-l') + card(b, '#A33A2C', 'cp-card-r')
            + f'<div class="cp-stamp" style="--c:{REL_COL[dom]}"><span class="cjk" lang="zh-Hant">{SEAL[dom]}</span><b>{s}</b></div>'
            '</div>')


# ---------------------------------------------------------------- shared bits
SKY = ('<div class="bl-sky" aria-hidden="true"><i class="bl-c" style="--y:2%;--w:192px;--t:95s;--d:-10s"></i><i class="bl-c" style="--y:4%;--w:128px;--t:95s;--d:-58s"></i>'
       '<i class="bl-c" style="--y:36%;--w:96px;--t:70s;--d:-30s"></i><i class="bl-c" style="--y:40%;--w:160px;--t:70s;--d:-65s"></i>'
       '<i class="bl-c" style="--y:70%;--w:224px;--t:120s;--d:-80s"></i><i class="bl-c" style="--y:74%;--w:128px;--t:120s;--d:-20s"></i></div>')
RIVER = ('<div class="bl-river" role="img" aria-label="A pixel boat sailing past under drifting clouds">'
         '<div class="bl-river-sky" aria-hidden="true"><i class="bl-c" style="--y:4%;--w:128px;--t:60s;--d:-5s"></i><i class="bl-c" style="--y:8%;--w:96px;--t:60s;--d:-35s"></i>'
         '<i class="bl-c" style="--y:26%;--w:128px;--t:80s;--d:-20s"></i><i class="bl-c" style="--y:30%;--w:96px;--t:80s;--d:-50s"></i><i class="bl-c" style="--y:28%;--w:96px;--t:80s;--d:-72s"></i>'
         '<i class="bl-c" style="--y:52%;--w:96px;--t:50s;--d:-12s"></i><i class="bl-c" style="--y:50%;--w:96px;--t:50s;--d:-38s"></i></div>'
         '<div class="bl-river-boat" aria-hidden="true"><i class="mo mo-boat" style="--s:3"></i></div></div>')


def meter(s, col):
    full = round(s / 10)
    cells = ''.join(f'<i{" class=\"on\"" if k < full else ""}></i>' for k in range(10))
    return f'<span class="cp-meter" style="--c:{col}" aria-hidden="true">{cells}</span>'


def head(title, desc, url, ogt, ogd, ld, og_type='article'):
    return blog.head(title, desc, url, ogt, ogd, ld, og_type).replace(
        '<link rel="stylesheet" href="/css/blog.css">',
        '<link rel="stylesheet" href="/css/blog.css">\n<link rel="stylesheet" href="/css/compat.css">')


def crumbs(*items):
    li = '<li><a href="/">HOME</a></li>'
    for k, (label, href) in enumerate(items):
        li += f'<li><a href="{href}">{e(label)}</a></li>' if href else f'<li aria-current="page">{e(label)}</li>'
    return f'<nav aria-label="Breadcrumb"><ol class="wb-crumbs">{li}</ol></nav>'


def ld_graph(url, headline, desc, crumb_items, faq, about):
    graph = [{
        "@type": "Article", "@id": url + "#article", "headline": headline, "description": desc, "inLanguage": "en",
        "datePublished": DATE, "dateModified": DATE, "mainEntityOfPage": url,
        "author": {"@type": "Organization", "name": "Four Pillars", "url": SITE + "/"},
        "publisher": {"@type": "Organization", "name": "Four Pillars", "url": SITE + "/",
                      "logo": {"@type": "ImageObject", "url": SITE + "/img/four-pillars-logo.png"},
                      "sameAs": ["https://www.instagram.com/fourpillars.astro/"]},
        "about": [{"@type": "Thing", "name": t} for t in about],
    }, {
        "@type": "BreadcrumbList",
        "itemListElement": [{"@type": "ListItem", "position": k + 1, "name": n, "item": SITE + h} for k, (n, h) in enumerate(crumb_items)],
    }]
    if faq:
        graph.append({"@type": "FAQPage", "mainEntity": [
            {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": strip(ans)}} for q, ans in faq]})
    return json.dumps({"@context": "https://schema.org", "@graph": graph}, ensure_ascii=False, indent=1)


def strip(s):
    import re
    return re.sub('<[^>]+>', '', s)


def faq_html(faq):
    return ''.join(f'<details{" open" if k == 0 else ""}><summary>{q}</summary><div class="ans">{a}</div></details>' for k, (q, a) in enumerate(faq))


def best_of(i):
    """Best and hardest matches for one sign, by score."""
    others = sorted((j for j in range(12) if j != i), key=lambda j: -score(i, j))
    return others[:3], others[-1]


def sign_row(i, cur):
    """One sign with every other sign: 12 linked tiles with scores."""
    tiles = ''
    for j in range(12):
        s = score(i, j); name, col = tier(s)
        is_cur = slug(i, j) == cur
        tiles += (f'<li class="cp-tile{" is-cur" if is_cur else ""}"><a href="/compatibility/{slug(i, j)}"{" aria-current=\"page\"" if is_cur else ""}>'
                  + blog.sprites_svg('{{SPRITE:%s:#22211F:}}' % IDS[j])
                  + f'<b>{NAMES[j]}</b><span class="cp-score" style="background:{col}">{s}</span></a></li>')
    return f'<ul class="cp-tiles" style="list-style: none; margin: 0; padding: 0">{tiles}</ul>'


# ---------------------------------------------------------------- pair page
def pair_page(a, b):
    a, b = sorted((a, b))
    s = score(a, b); tname, tcol = tier(s)
    rels = relations(a, b); dom = dominant(rels)
    A_, B_ = NAMES[a], NAMES[b]
    same = a == b
    sl = slug(a, b)
    url = f'{SITE}/compatibility/{sl}'
    title_pair = f'{A_} and {A_}' if same else f'{A_} and {B_}'
    cards = [rel_card(k, d, a, b) for k, d in rels]
    rel_names = [c[1].lower() for c in cards if c[1] != 'NO STRONG TIE']
    rel_zh = [c[0] for c in cards if c[0] != '和']
    eh, etext = element_text(a, b)

    # short answer
    ART = {'secret friends': 'a secret-friend pair', 'triangle of affinity': 'a triangle of affinity', 'same season': 'a same-season pair'}
    parts = [f'{ART.get(n, "a " + n)} ({cjk(z)})' for n, z in zip(rel_names, rel_zh)]
    rel_phrase = (', '.join(parts[:-1]) + ' and ' + parts[-1] if len(parts) > 1 else parts[0]) if parts else 'no strong combination or clash'
    if same:
        answer = (f'Two {A_}s score <strong>{s}/100</strong>: <strong>{tname.lower()}</strong>. Same branch, same instincts: '
                  f'{"a quick understanding, with a shared weak spot to watch" if "selfpunish" not in dict(rels) else "a deep understanding, and a habit of getting stuck in the same loop"}.')
    else:
        answer = (f'The {A_} {cjk(ZH[a])} and the {B_} {cjk(ZH[b])} score <strong>{s}/100</strong>: <strong>{tname.lower()}</strong>. '
                  f'On the zodiac wheel the two form {rel_phrase}. In the elements, {eh.replace("Both ", "both are ") + " signs" if eh.startswith("Both") else eh}.')
    love, friend, work, money = areas(dom, a, b)
    advice = tips(dom, rels, a, b) + [shadow_line(a, b)]

    # faq
    ba, wa = best_of(a); bb, wb = best_of(b)
    faq = [
        (f'Are {title_pair} compatible?', strip(answer)),
        (f'Is {title_pair} a good match for marriage?',
         f'{strip(love)} Traditional matchmaking (合婚) never stopped at the year animal: it compares both full charts, especially the two Day Masters.'),
        (f'Who is the {A_}\'s best match?',
         f'By the year animal alone: the {", the ".join(NAMES[j] for j in ba[:2])} and the {NAMES[ba[2]]}. The hardest is usually the {NAMES[wa]}.'),
    ]
    if not same:
        faq.append((f'Who is the {B_}\'s best match?',
                    f'By the year animal alone: the {", the ".join(NAMES[j] for j in bb[:2])} and the {NAMES[bb[2]]}. The hardest is usually the {NAMES[wb]}.'))
    if dom in ('clash', 'punish', 'harm'):
        faq.append((f'Does a {cards[[k for k, _ in rels].index(dom)][1].lower()} mean we should not be together?',
                    'No. Clashes, harms and punishments describe the kind of friction to expect, not a verdict. Plenty of happy couples clash on the wheel; '
                    'they tend to do best with space, clear words and shared goals. Your full charts say much more than two animals.'))
    faq.append(('How do I find our real compatibility?',
                'Your year animal is one of eight characters in your BaZi chart. A real reading compares both Day Masters, the elements each chart needs, '
                'and how the month, day and hour branches meet. Start with your <a href="#reading">free reading</a>, then compare it with your partner\'s.'))

    seal = SEAL[dom]
    calm = '' if dom in ('clash', 'punish', 'harm') else ' is-calm'
    hop = 'cp-hop' if dom in POSITIVE else 'bl-vs-ox'
    hop_b = 'cp-hop-r' if dom in POSITIVE else 'bl-vs-goat'
    hero_art = (f'<div class="wb-hero-art bl-vs{calm}" role="img" aria-label="A pixel {A_} and a red pixel {B_} facing each other across the character {seal}">'
                '<i class="mo mo-lantern bl-lan bl-lan-l" style="--s:3" aria-hidden="true"></i><i class="mo mo-lantern bl-lan bl-lan-r" style="--s:3" aria-hidden="true"></i>'
                f'<div class="bl-vs-side">{blog.sprites_svg("{{SPRITE:%s:#22211F:%s}}" % (IDS[a], hop))}{cjk(BR[a])}</div>'
                f'<span class="bl-vs-mid cjk" lang="zh-Hant" style="background:{REL_COL[dom]}">{seal}</span>'
                f'<div class="bl-vs-side">{blog.sprites_svg("{{SPRITE:%s:#A33A2C:%s}}" % (IDS[b], hop_b))}<span class="cjk" lang="zh-Hant" style="color: #A33A2C">{BR[b]}</span></div>'
                '</div>')
    if HERO == 'thread':
        hero_art = hero_thread(a, b, dom, s, tcol)
    elif HERO == 'cards':
        hero_art = hero_cards(a, b, dom, s, tcol)
    rel_html = ''.join(
        f'<li class="cp-rel wb-pop" style="--c:{REL_COL[k]}"><span class="zd-tag cp-tag">{cjk(z)} {t}</span><p>{txt}</p></li>'
        for (k, _), (z, t, txt) in zip(rels, cards))
    other_sign = '' if same else f'''
<h3 class="cp-row-h">{nm(b)} with every sign</h3>
{sign_row(b, sl)}'''
    body = f'''<div class="wb-wrap">
{crumbs(("COMPATIBILITY", "/compatibility"), (f"{A_} & {B_}".upper(), None))}

<section class="wb-hero" aria-labelledby="top">
{SKY}
<div class="wb-hero-text">
<p class="wb-kicker">{cjk(ZH[a] + ZH[b])} ZODIAC COMPATIBILITY</p>
<h1 id="top">{title_pair} compatibility</h1>
<div class="wb-answer">
<span class="wb-label">THE SHORT ANSWER</span>
<div class="cp-scoreline"><span class="cp-big" style="color:{tcol}">{s}</span><span class="cp-of">/100</span>{meter(s, tcol)}<span class="cp-tier" style="background:{tcol}">{tname.upper()}</span></div>
<p>{answer}</p>
</div>
<nav aria-label="On this page"><ul class="wb-toc">
<li><a href="#wheel">the wheel</a></li><li><a href="#elements">elements</a></li><li><a href="#life">love, work, money</a></li><li><a href="#advice">make it work</a></li><li><a href="#matches">other matches</a></li><li><a href="#faq">faq</a></li>
</ul></nav>
<p class="cp-again"><a href="/compatibility" class="fg-link">← TRY ANOTHER PAIR</a></p>
</div>
{hero_art}
</section>
</div>

{blog.MOUNTAINS}

<section id="wheel" class="wb-dark" aria-labelledby="wheel-h">
<div class="wb-wrap wb-sec">
<div class="wb-head">
<h2 id="wheel-h">What the zodiac wheel says</h2>
<p class="wb-muted">The twelve animals are the twelve earthly branches, set on a wheel like a clock. Where two animals sit relative to each other decides the traditional relation between them. {"Two of the same sign share one spot." if same else f"The {A_} is {cjk(BR[a])}, the {B_} is {cjk(BR[b])}."}</p>
</div>
<div class="wb-two" style="align-items: center">
{wheel(a, b, rels)}
<ul class="cp-rels" style="list-style: none; margin: 0; padding: 0">{rel_html}</ul>
</div>
</div>
</section>

<section id="elements" class="wb-wrap wb-sec" aria-labelledby="el-h">
<div class="wb-head">
<h2 id="el-h">{eh}</h2>
<p class="wb-muted">{etext}</p>
</div>
<div class="cp-els">
<div class="cp-el wb-pop">{blog.sprites_svg("{{SPRITE:%s:#22211F:}}" % IDS[a])}<div><span class="wb-label">{A_.upper()} · {cjk(BR[a])}</span><h3>{A[IDS[a]]["pol"]} {EL[a].title()} {cjk(ELZH[EL[a]])}</h3><p>{A[IDS[a]]["season"].capitalize()}, born {A[IDS[a]]["month"]}. Hour: {HOURS[a]}.</p></div></div>
{"" if same else f'<div class="cp-el wb-pop">{blog.sprites_svg("{{SPRITE:%s:#A33A2C:}}" % IDS[b])}<div><span class="wb-label">{B_.upper()} · {cjk(BR[b])}</span><h3>{A[IDS[b]]["pol"]} {EL[b].title()} {cjk(ELZH[EL[b]])}</h3><p>{A[IDS[b]]["season"].capitalize()}, born {A[IDS[b]]["month"]}. Hour: {HOURS[b]}.</p></div></div>'}
</div>
</section>

<section id="life" style="border-top: 3px solid #22211F; border-bottom: 3px solid #22211F; background: #E6E1D8" aria-labelledby="life-h">
<div class="wb-wrap wb-sec">
<div class="wb-head">
<h2 id="life-h">{title_pair} in love, friendship, work and money</h2>
</div>
<div class="bl-areas">
<div class="bl-area wb-pop"><div class="bl-area-top"><span class="bl-area-zh cjk" lang="zh-Hant">情</span><i class="mo mo-knot" style="--s:2.5" aria-hidden="true"></i></div><h3>LOVE</h3><p>{love}</p></div>
<div class="bl-area wb-pop"><div class="bl-area-top"><span class="bl-area-zh cjk" lang="zh-Hant">友</span><i class="mo mo-teapot" style="--s:2.5" aria-hidden="true"></i></div><h3>FRIENDSHIP</h3><p>{friend}</p></div>
<div class="bl-area wb-pop"><div class="bl-area-top"><span class="bl-area-zh cjk" lang="zh-Hant">業</span><i class="mo mo-bamboo" style="--s:2.5" aria-hidden="true"></i></div><h3>WORK</h3><p>{work}</p></div>
<div class="bl-area wb-pop"><div class="bl-area-top"><span class="bl-area-zh cjk" lang="zh-Hant">財</span><i class="mo mo-coin" style="--s:2.5" aria-hidden="true"></i></div><h3>MONEY</h3><p>{money}</p></div>
</div>
</div>
</section>

<section id="advice" class="wb-wrap wb-sec" aria-labelledby="adv-h">
<div class="wb-two">
<div style="display: flex; flex-direction: column; gap: 18px">
<div class="bl-trad-head"><i class="mo mo-incense-d" style="--s:.62" aria-hidden="true"></i><div><p class="wb-label wb-red">{cjk(ZH[a] + ZH[b])} · ADVICE</p>
<h2 id="adv-h">How to make it work</h2></div></div>
<ol class="fg-list">{"".join(f"<li>{t}</li>" for t in advice)}</ol>
</div>
<div class="fg-shop wb-pop cp-beyond">
<span class="wb-label">BEYOND TWO ANIMALS</span>
<div class="cp-beyond-art">{blog.sprites_svg("{{SPRITE:%s:#22211F:}}" % IDS[a])}<span class="cjk" lang="zh-Hant">八字</span>{blog.sprites_svg("{{SPRITE:%s:#A33A2C:}}" % IDS[b])}</div>
<h3>Your animal is one character of eight</h3>
<p>Real compatibility (合婚) compares two whole charts: both Day Masters, the elements each one lacks, and the month, day and hour branches. A "clash" in the year can be a perfect match in the day.</p>
<a href="#reading" class="fg-link">GET YOUR FREE CHART →</a>
</div>
</div>
</section>

<section id="matches" style="border-top: 3px solid #22211F; border-bottom: 3px solid #22211F; background: #E6E1D8" aria-labelledby="m-h">
<div class="wb-wrap wb-sec">
<div class="wb-head">
<h2 id="m-h">Other matches</h2>
<p class="wb-muted">Every pair, scored the same way. Tap one to read it, or read the <a href="/zodiac/{IDS[a]}">{A_}</a>{"" if same else f' and <a href="/zodiac/{IDS[b]}">{B_}</a>'} sign page{"" if same else "s"}.</p>
</div>
<h3 class="cp-row-h">{nm(a)} with every sign</h3>
{sign_row(a, sl)}{other_sign}
</div>
</section>

<section id="faq" class="wb-wrap wb-sec" aria-labelledby="faq-h">
<h2 id="faq-h">Questions about the {A_} and {"the " + A_ if same else "the " + B_}</h2>
<div class="wb-faq">{faq_html(faq)}</div>
</section>

{RIVER}
'''
    desc = (f'{title_pair} compatibility in Chinese astrology: {s}/100, {tname.lower()}. '
            f'{"Same sign" if same else strip(rel_phrase).capitalize()}, {eh}. Love, friendship, work and how to make it work.')
    ld = ld_graph(url, f'{title_pair} compatibility', desc,
                  [("Four Pillars", "/"), ("Compatibility", "/compatibility"), (f'{A_} & {B_}', f'/compatibility/{sl}')], faq,
                  [f'Year of the {A_}', f'Year of the {B_}', 'Chinese zodiac compatibility', 'BaZi'])
    cta = blog.cta('Compare your whole charts, not just two animals.',
                   'The free reading shows your four pillars, your Day Master and your element balance. Read yours, then your partner\'s, and see where the eight characters meet. Free, no sign-up.')
    return (head(f'{title_pair} compatibility: {s}/100, {tname.lower()} · Four Pillars', desc, url,
                 f'{title_pair}: {tname} ({s}/100)', f'What the zodiac wheel says about the {A_} and the {B_}: {strip(rel_phrase)}.', ld)
            + '\n<main>\n<article>\n' + body + '\n</article>\n\n' + cta + '\n</main>\n' + blog.TAIL)


# ---------------------------------------------------------------- hub / calculator
REL_GUIDE = [
    ('六合', 'SECRET FRIENDS', '#3B5B7A', 'Six pairs that combine: Rat–Ox, Tiger–Pig, Rabbit–Dog, Dragon–Rooster, Snake–Monkey, Horse–Goat. The closest bond.'),
    ('三合', 'TRIANGLES OF AFFINITY', '#5E8A5C', 'Animals four apart share an element and a way of seeing the world: Rat–Dragon–Monkey, Ox–Snake–Rooster, Tiger–Horse–Dog, Rabbit–Goat–Pig.'),
    ('三會', 'SAME SEASON', '#5E8A5C', 'The three animals of one season: same rhythm, same pace.'),
    ('沖', 'CLASH', '#A33A2C', 'Opposites on the wheel, six apart. Strong pull, strong friction; a lively match that needs space.'),
    ('刑', 'PUNISHMENT', '#8A6A2E', 'Tiger–Snake–Monkey, Ox–Goat–Dog, Rat–Rabbit: pride, ingratitude or crossed boundaries.'),
    ('害', 'HARM', '#8A6A2E', 'Each one clashes with the other\'s secret friend: small misunderstandings, often through third people.'),
    ('破', 'BREAK', '#8A6A2E', 'A minor crack: changed plans, unfinished things.'),
]


def hub():
    url = SITE + '/compatibility'
    pick = lambda side: ''.join(  # noqa: E731
        f'<label class="cp-pick"><input type="radio" name="{side}" value="{IDS[j]}" required>'
        + blog.sprites_svg('{{SPRITE:%s:#22211F:}}' % IDS[j])
        + f'<b>{NAMES[j]}</b>{cjk(ZH[j])}</label>' for j in range(12))
    head_row = '<th scope="col"><span class="sr">sign</span></th>' + ''.join(
        f'<th scope="col"><a href="/zodiac/{IDS[j]}" title="{NAMES[j]}">' + blog.sprites_svg('{{SPRITE:%s:#22211F:}}' % IDS[j]) + f'<span>{NAMES[j]}</span></a></th>' for j in range(12))
    rows = ''
    for i in range(12):
        cells = ''
        for j in range(12):
            s = score(i, j); _, col = tier(s)
            cells += f'<td><a href="/compatibility/{slug(i, j)}" style="background:{col}" title="{NAMES[i]} & {NAMES[j]}: {s}">{s}</a></td>'
        rows += f'<tr><th scope="row"><a href="/zodiac/{IDS[i]}">' + blog.sprites_svg('{{SPRITE:%s:#22211F:}}' % IDS[i]) + f'<span>{NAMES[i]}</span></a></th>{cells}</tr>'
    legend = ''.join(f'<li><i style="background:{c}"></i>{n} {t}+</li>' if t else f'<li><i style="background:{c}"></i>{n}</li>'
                     for t, n, c in __import__('relations').TIERS)
    guide = ''.join(f'<li class="cp-rel wb-pop" style="--c:{c}"><span class="zd-tag cp-tag">{cjk(z)} {t}</span><p>{txt}</p></li>' for z, t, c, txt in REL_GUIDE)
    best = ''.join(
        f'<li><a href="/compatibility/{slug(i, best_of(i)[0][0])}">' + blog.sprites_svg('{{SPRITE:%s:#22211F:}}' % IDS[i])
        + f'<span><b>{NAMES[i]}</b> best with the {NAMES[best_of(i)[0][0]]} and {NAMES[best_of(i)[0][1]]}</span></a></li>' for i in range(12))
    faq = [
        ('How does Chinese zodiac compatibility work?',
         'The twelve animals are the twelve earthly branches, placed on a wheel. Traditional relations between their positions, the six harmonies (六合), the triangles of affinity (三合), clashes (沖), punishments (刑), harms (害) and breaks (破), describe how two signs tend to get along. The five elements of each branch add a second layer.'),
        ('Which Chinese zodiac signs are most compatible?',
         'The six secret-friend pairs (六合): Rat and Ox, Tiger and Pig, Rabbit and Dog, Dragon and Rooster, Snake and Monkey, Horse and Goat. Signs in the same triangle of affinity, such as Rat, Dragon and Monkey, are next.'),
        ('Which signs clash?',
         'Opposites on the wheel: Rat and Horse, Ox and Goat, Tiger and Monkey, Rabbit and Rooster, Dragon and Dog, Snake and Pig. A clash means strong pull and strong friction, not an impossible match.'),
        ('How is the score calculated?',
         'Every pair starts at 60. Secret friends add 30, a shared triangle 25, the same season 8, the same sign 12. A clash takes off 30, a harm 18, a punishment 14, self-punishment 10, a break 6. The five elements adjust by a few points. Scores show the year animals only.'),
        ('I was born in January or early February. Which animal am I?',
         'Probably the previous year\'s. In BaZi the zodiac year starts at Lichun, around 4 February. If you type your birth year above, check the date: births before about 4 February belong to the year before.'),
        ('Is the year animal enough to judge compatibility?',
         'No. It is one of eight characters in your chart. Traditional matchmaking (合婚) compares the two Day Masters and the full charts. Your <a href="#reading">free reading</a> is the place to start.'),
    ]
    ld = ld_graph(url, 'Chinese zodiac compatibility calculator', 'Pick two signs and read their compatibility.',
                  [("Four Pillars", "/"), ("Compatibility", "/compatibility")], faq, ['Chinese zodiac compatibility', 'BaZi'])
    body = f'''<div class="wb-wrap">
{crumbs(("COMPATIBILITY", None))}

<section class="wb-hero cp-hub-hero" aria-labelledby="top">
{SKY}
<div class="wb-hero-text">
<p class="wb-kicker">{cjk("生肖配對")} ZODIAC COMPATIBILITY</p>
<h1 id="top">Chinese zodiac compatibility calculator</h1>
<p class="wb-muted">Pick your animal and theirs. The twelve signs sit on a wheel, and where two of them sit decides how they get along: secret friends, allies, opposites. All 78 pairs, read the traditional way.</p>
</div>
</section>

<form class="cp-calc wb-pop" action="/compatibility" method="get" id="calc" aria-label="Compatibility calculator">
<fieldset><legend><span class="wb-label">1 · YOUR SIGN</span><span class="cp-year">or birth year <input type="number" inputmode="numeric" min="1900" max="2100" data-for="a" aria-label="Your birth year"></span></legend>
<div class="cp-picks">{pick("a")}</div></fieldset>
<fieldset><legend><span class="wb-label">2 · THEIR SIGN</span><span class="cp-year">or birth year <input type="number" inputmode="numeric" min="1900" max="2100" data-for="b" aria-label="Their birth year"></span></legend>
<div class="cp-picks">{pick("b")}</div></fieldset>
<div class="cp-go"><p class="cp-note" id="cp-note">Born in January or early February? You are probably the year before's animal: the zodiac year starts around 4 February.</p>
<button type="submit" class="cp-btn" disabled>CALCULATE <span aria-hidden="true">→</span></button></div>
</form>
</div>

{blog.MOUNTAINS}

<section id="relations" class="wb-dark" aria-labelledby="rel-h">
<div class="wb-wrap wb-sec">
<div class="wb-head">
<h2 id="rel-h">How the wheel decides</h2>
<p class="wb-muted">Seven traditional relations between the twelve branches. Most pairs have one or two; some have none and rely on the rest of the chart.</p>
</div>
<ul class="cp-rels cp-rels-hub" style="list-style: none; margin: 0; padding: 0">{guide}</ul>
</div>
</section>

<section id="grid" class="wb-wrap wb-sec" aria-labelledby="grid-h">
<div class="wb-head">
<h2 id="grid-h">All 78 pairs at a glance</h2>
<p class="wb-muted">Find your sign on the left, theirs along the top. Tap a score to read the pair.</p>
</div>
<div class="cp-grid-wrap"><table class="cp-grid"><thead><tr>{head_row}</tr></thead><tbody>{rows}</tbody></table></div>
<ul class="cp-legend" style="list-style: none; margin: 0; padding: 0">{legend}</ul>
</section>

<section id="best" style="border-top: 3px solid #22211F; border-bottom: 3px solid #22211F; background: #E6E1D8" aria-labelledby="best-h">
<div class="wb-wrap wb-sec">
<div class="wb-head"><h2 id="best-h">Best match for each sign</h2></div>
<ul class="cp-best" style="list-style: none; margin: 0; padding: 0">{best}</ul>
</div>
</section>

<section id="faq" class="wb-wrap wb-sec" aria-labelledby="faq-h">
<h2 id="faq-h">Questions about zodiac compatibility</h2>
<div class="wb-faq">{faq_html(faq)}</div>
</section>

{RIVER}
'''
    cta = blog.cta('Compare your whole charts, not just two animals.',
                   'Your animal is one of eight characters. The free reading shows all four pillars, your Day Master and your element balance. Free, no sign-up.')
    tail = blog.TAIL.replace('<script type="module" src="/js/hit.js"></script>',
                             '<script type="module" src="/js/hit.js"></script>\n<script type="module" src="/js/compat.js"></script>')
    return (head('Chinese zodiac compatibility calculator: all 78 pairs · Four Pillars',
                 'Pick your Chinese zodiac sign and theirs to read your compatibility: secret friends, triangles of affinity, clashes and harms, with a score for all 78 pairs.',
                 url, 'Chinese zodiac compatibility calculator', 'Pick two signs and see how the zodiac wheel pairs them.', ld, og_type='website')
            + '\n<main>\n' + body + '\n' + cta + '\n</main>\n' + tail)


def main(only=None):
    global HERO
    if only and any(o.startswith('hero=') for o in only):
        HERO = next(o for o in only if o.startswith('hero='))[5:]; only = {o for o in only if not o.startswith('hero=')}
    OUT.mkdir(exist_ok=True)
    (OUT / 'index.html').write_text(hub())
    n = 0
    for a in range(12):
        for b in range(a, 12):
            if only and slug(a, b) not in only:
                continue
            (OUT / f'{slug(a, b)}.html').write_text(pair_page(a, b)); n += 1
    print(f'built hub + {n} pair page(s) into {OUT}')


if __name__ == '__main__':
    main(set(sys.argv[1:]) or None)
