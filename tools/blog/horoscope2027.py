"""Generate the 2027 horoscope articles for every animal except the Ox
(the Ox article, tools/blog/articles/ox-2027-horoscope.html, is hand-written
and is the model for this layout).

    python3 tools/blog/horoscope2027.py && python3 tools/blog/build.py

Relations are computed from the branches; copy lives in the dicts below.
"""
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools/zodiac"))
from data import ANIMALS  # noqa: E402

OUT = ROOT / "tools/blog/articles"
LICHUN = json.loads((ROOT / "tools/zodiac/lichun.json").read_text())

BR = "子丑寅卯辰巳午未申酉戌亥"
STEMS = "甲乙丙丁戊己庚辛壬癸"
STEM_EL = ["wood", "wood", "fire", "fire", "earth", "earth", "metal", "metal", "water", "water"]
EL_HEX = {"wood": "#5E8A5C", "fire": "#A33A2C", "earth": "#5C3D24", "metal": "#22211F", "water": "#3B5B7A"}
GREEN, RED, BRONZE = "#5E8A5C", "#A33A2C", "#8A6A2E"
NAME = {a["br"]: a["name"] for a in ANIMALS}
YEAR = 7  # 未

SIX = {frozenset(p) for p in ["子丑", "寅亥", "卯戌", "辰酉", "巳申", "午未"]}
HARM = {frozenset(p) for p in ["子未", "丑午", "寅巳", "卯辰", "申亥", "酉戌"]}
BREAK = {frozenset(p) for p in ["子酉", "卯午", "辰丑", "未戌", "寅亥", "巳申"]}
TRI = ["申子辰", "亥卯未", "寅午戌", "巳酉丑"]
PUN = [set("寅巳申"), set("丑戌未"), set("子卯")]


def rel(a, b):
    """Relations between two different branches, strongest first."""
    out = []
    if (BR.index(a) - BR.index(b)) % 12 == 6:
        out.append("沖")
    if any(a in p and b in p for p in PUN):
        out.append("刑")
    if frozenset(a + b) in HARM:
        out.append("害")
    if frozenset(a + b) in SIX:
        out.append("六合")
    if any(a in t and b in t for t in TRI):
        out.append("三合")
    if frozenset(a + b) in BREAK:
        out.append("破")
    return out


# Months of 2027: branch, dates (CWA solar terms, Taiwan time).
MONTHS = [("寅", "4 Feb – 5 Mar"), ("卯", "6 Mar – 4 Apr"), ("辰", "5 Apr – 5 May"), ("巳", "6 May – 5 Jun"),
          ("午", "6 Jun – 6 Jul"), ("未", "7 Jul – 7 Aug"), ("申", "8 Aug – 7 Sep"), ("酉", "8 Sep – 7 Oct"),
          ("戌", "8 Oct – 6 Nov"), ("亥", "7 Nov – 6 Dec"), ("子", "7 Dec – 5 Jan"), ("丑", "6 Jan – 3 Feb 2028")]
# Neutral month notes, by month branch.
MONTH_NOTE = {
    "寅": "The Fire Goat year begins. Set one or two intentions.",
    "卯": "Spring growth. Good for plans and paperwork.",
    "辰": "Late spring. Steady work, small repairs.",
    "巳": "Early summer warmth. Good for visibility.",
    "午": "Midsummer, the brightest month. Keep a steady pace.",
    "未": "The Goat month: the year at full strength.",
    "申": "Early autumn. Harvest what the summer grew.",
    "酉": "Mid-autumn. Polish, finish, refine.",
    "戌": "Late autumn. Tidy up, look after home.",
    "亥": "Early winter. Rest and review.",
    "子": "Midwinter. Quiet planning for next year.",
    "丑": "Last month of the year. Close the books before the Monkey year.",
}

# How the year's stem 丁 meets the stem of your birth year.
STEM_CARD = {
    "wood": ("WOOD FEEDS FIRE", GREEN, "Your wood feeds the year's flame, so 2027 asks you to give: teach, create, show your work. Rewarding, but tiring. Guard your energy and say no to the extras."),
    "丙": ("FIRE MEETS FIRE", BRONZE, "Your big sun meets the year's candle: plenty of warmth, plenty of company. Easy to shine, easy to overheat. Pick one stage and own it."),
    "丁": ("SAME FLAME", BRONZE, "The year carries your own stem, 丁. Peers and rivals multiply, and so does your confidence. Good for changing circles, as long as you move towards something."),
    "earth": ("FIRE FEEDS EARTH", GREEN, "The year's fire feeds your earth: the most supported version of 2027. Expect help from teachers, elders and family, and a sense of solid ground."),
    "metal": ("FIRE TEMPERS METAL", BRONZE, "The year's fire works on your metal: pressure, deadlines, someone testing you. Like a blade in the forge, it sharpens if you let it."),
    "壬": ("丁壬合 STEMS COMBINE", GREEN, "Your 壬 water and the year's 丁 fire are a classic pair (丁壬合). Expect attraction: partnerships, offers and people who want to work with you."),
    "癸": ("丁癸沖 STEMS CLASH", RED, "Your water meets the year's candle head-on (丁癸沖). Moods swing and plans get tested. Keep a cushion of time and money, and look after your sleep."),
}

BRANCH_DESC = {
    "子": ("deep winter water", "The Rat is water at midwinter, holding pure 癸 water. Quiet on the surface, fast underneath."),
    "寅": ("early spring wood", "The Tiger is wood at the very start of spring, holding 甲 丙 戊: a tree, a sunrise and a mountain."),
    "卯": ("mid-spring wood", "The Rabbit is wood in full spring, holding pure 乙 wood: grass, vines and flowers."),
    "辰": ("wet spring earth", "The Dragon is damp earth in late spring, holding 戊 乙 癸. A storehouse of water."),
    "巳": ("early summer fire", "The Snake is fire as summer begins, holding 丙 戊 庚: sun, mountain and ore."),
    "午": ("midsummer fire", "The Horse is fire at the height of summer, holding 丁 己: the flame and the warm soil."),
    "未": ("dry summer earth", "The Goat is soil at the end of summer, holding 己 丁 乙: earth, flame and roots."),
    "申": ("early autumn metal", "The Monkey is metal as autumn begins, holding 庚 壬 戊: blade, river and mountain."),
    "酉": ("mid-autumn metal", "The Rooster is metal in full autumn, holding pure 辛 metal: jewellery, a fine edge."),
    "戌": ("dry autumn earth", "The Dog is dry earth in late autumn, holding 戊 辛 丁. A storehouse of fire."),
    "亥": ("early winter water", "The Pig is water as winter begins, holding 壬 甲: a lake with seeds of wood."),
}

# Copy by relation type. {A} = animal name, {a} = lower case.
TYPES = {
    "害": dict(
        glyph="害", glyph_bg=RED, flash=True, tag="害 FRICTION",
        title="{A} horoscope 2027: a year of small frictions (害太歲)",
        h1="{A} horoscope 2027: a year of small frictions",
        og="Why the Fire Goat rubs the {A} the wrong way, what it means for each {A} year, and the months to lean in or go slow.",
        answer="2027 is the <a href=\"/2027-fire-goat\">Fire Goat year</a>, <span class=\"cjk\" lang=\"zh-Hant\">丁未</span>, and the Goat and the {A} <strong>harm</strong> each other (<span class=\"cjk\" lang=\"zh-Hant\">害太歲</span>). That makes 2027 a year of <strong>small frictions</strong> for anyone born in <strong>{YEARS}</strong>. Not storms: misunderstandings, crossed wires, people who mean well and get it wrong. Say what you mean and it passes.",
        why_h="Why the Goat rubs the {A}",
        why_p="Harm (害) is the quietest of the difficult pairings. The Goat is the secret friend of the Horse, and the Horse clashes with the {A}, so the Goat takes the Horse's side. Nothing breaks; things just snag.",
        why_after="Harm years are about trust and small print. Promises made casually are remembered literally, and help can come with strings. The cure is old-fashioned: be clear, put it in writing, and don't take sides in other people's quarrels.",
        tai_sui=True,
        life=["Office politics rather than big changes. Keep your work visible and your emails clear, and don't sign on to someone else's fight.",
              "Small misunderstandings add up if left alone. Say the thing, kindly and early. Good for repairing an old friendship.",
              "Read the small print, avoid lending to friends, and watch shared costs. A good year to tidy up accounts.",
              "Stress shows up as tension and poor sleep. Keep routines steady and make time for rest."],
        trad=["<strong>Pay respects to Tai Sui</strong> (<span class=\"cjk\" lang=\"zh-Hant\">安太歲</span>) at a temple in the first lunar month, from 6 February.",
              "<strong>Say it plainly.</strong> Harm years reward clear agreements and punish assumptions.",
              "<strong>Wear a little red</strong>, and keep your secret friend close: tradition says your 六合 animal softens the year.",
              "<strong>Leave a margin</strong> in the months marked go slow: no rushed contracts, no big loans."],
        good="Not bad, but fiddly. The Goat and the {A} harm each other (害), so 2027 brings small frictions rather than big storms. Clear words and written agreements go a long way.",
        offend="Yes, mildly. Harm (害太歲) is one of the four ways to offend Tai Sui, alongside the Goat's own year, the Ox's clash and the Dog's punishment. Tradition suggests paying respects at a temple in the first lunar month.",
    ),
    "刑": dict(
        glyph="刑", glyph_bg=RED, flash=True, tag="刑 PUNISHMENT",
        title="{A} horoscope 2027: a year that tests the rules (刑太歲)",
        h1="{A} horoscope 2027: a year that tests the rules",
        og="Why the Fire Goat year 'punishes' the {A}, what it means for each {A} year, and the months to lean in or go slow.",
        answer="2027 is the <a href=\"/2027-fire-goat\">Fire Goat year</a>, <span class=\"cjk\" lang=\"zh-Hant\">丁未</span>, and the Goat and the {A} form a <strong>punishment</strong> (<span class=\"cjk\" lang=\"zh-Hant\">刑太歲</span>). For anyone born in <strong>{YEARS}</strong>, 2027 tests rules, contracts and pride. Play it straight, pick your battles, and it becomes a year of earned respect.",
        why_h="Why 2027 tests the {A}",
        why_p="The Dog, the Goat and the Ox make the 'bullying punishment' (恃勢之刑): three earth branches that each think they are in charge. When the Goat rules the year, the Dog is pulled into a contest of strength.",
        why_after="Punishment years are about authority and fairness. Disputes, paperwork and rules get louder; so does your sense of what's right. Stay on the right side of the rules, keep your temper, and let others overplay their hand.",
        tai_sui=True,
        life=["Rules, audits and hierarchy matter more than usual. Do things by the book and document your work. Good for earning a reputation for fairness.",
              "Pride can turn small arguments into standoffs. Choose kindness over being right, especially at home.",
              "Avoid lawsuits, risky guarantees and disputed money. Keep receipts. Steady savings beat bold bets this year.",
              "Tension and small injuries from rushing. Slow down, stretch, and take care with sharp tools and driving."],
        trad=["<strong>Pay respects to Tai Sui</strong> (<span class=\"cjk\" lang=\"zh-Hant\">安太歲</span>) at a temple in the first lunar month, from 6 February.",
              "<strong>Play by the rules.</strong> Paperwork done right is the best protection in a punishment year.",
              "<strong>Wear a little red</strong>, and keep your secret friend close: tradition says your 六合 animal softens the year.",
              "<strong>Avoid disputes</strong> in the months marked go slow: settle, don't sue."],
        good="Mixed. The Goat and the {A} form a punishment (刑), so 2027 tests rules, contracts and pride. Play it straight and it becomes a year of earned respect.",
        offend="Yes. Punishment (刑太歲) is one of the four ways to offend Tai Sui in 2027, with the Goat's own year, the Ox's clash and the Rat's harm. Tradition suggests paying respects at a temple in the first lunar month.",
    ),
    "本命": dict(
        glyph="本命", glyph_bg=RED, flash=True, tag="本命年 YOUR OWN YEAR",
        title="Goat horoscope 2027: your own year (本命年) · Four Pillars",
        h1="Goat horoscope 2027: your own year, 本命年",
        og="2027 is the Goat's own year. What 本命年 means, what it brings for each Goat year, and the months to lean in or go slow.",
        answer="2027 is the <a href=\"/2027-fire-goat\">Fire Goat year</a>, <span class=\"cjk\" lang=\"zh-Hant\">丁未</span>: <strong>your own year</strong> (<span class=\"cjk\" lang=\"zh-Hant\">本命年</span>) if you were born in <strong>{YEARS}</strong>. Tradition treats the year of your own animal as one to move carefully: you meet Tai Sui face to face. Wear a little red, finish what you start, and let it be a year of meeting yourself.",
        why_h="Why your own year matters",
        why_p="Every twelve years the ruling branch of the year is your own. You 'sit on Tai Sui' (值太歲): the year amplifies whatever you bring, good or bad.",
        why_after="Two Goats in a row means a double dose of the Goat: gentle, artistic, caring, and also anxious and stubborn. Own years tend to bring identity questions and life markers: a big birthday, a move, a new role. Go steadily and it becomes a year of growing into yourself.",
        tai_sui=True,
        life=["Responsibility arrives: a new role, a team, a project with your name on it. Take it, but don't take on everything.",
              "Feelings run deep and close to the surface. Good for commitment; give the people near you room to breathe.",
              "Money comes and goes in equal measure. Keep a buffer, avoid big speculation, spend on home and health.",
              "Earth on earth: digestion, sleep and worry. Routine, warm food and fresh air help."],
        trad=["<strong>Pay respects to Tai Sui</strong> (<span class=\"cjk\" lang=\"zh-Hant\">安太歲</span>) at a temple in the first lunar month, from 6 February.",
              "<strong>Wear red</strong> from Lunar New Year: socks, a red string or a scarf, ideally a gift from someone else.",
              "<strong>Finish before you start.</strong> Close old projects before you open new ones.",
              "<strong>Keep the Horse close</strong>: your secret friend (午未合) is said to steady your own year."],
        good="It's your own year (本命年). Tradition treats it as a year to move carefully rather than a bad one: the year amplifies whatever you bring to it.",
        offend="Yes, in the traditional sense: you 'sit on Tai Sui' (值太歲). Many Goats pay respects at a temple in the first lunar month and wear something red all year.",
    ),
    "六合": dict(
        glyph="合", glyph_bg=GREEN, flash=False, tag="六合 SECRET FRIEND",
        title="{A} horoscope 2027: the Goat is your secret friend (六合) · Four Pillars",
        h1="{A} horoscope 2027: the Goat is your secret friend",
        og="Why the Fire Goat year quietly supports the {A}, what it means for each {A} year, and the months to lean in or go slow.",
        answer="2027 is the <a href=\"/2027-fire-goat\">Fire Goat year</a>, <span class=\"cjk\" lang=\"zh-Hant\">丁未</span>, and the Goat is the {A}'s <strong>secret friend</strong> (<span class=\"cjk\" lang=\"zh-Hant\">午未合</span>). For anyone born in <strong>{YEARS}</strong>, 2027 brings quiet support: good partners, helpful introductions and help from unexpected places.",
        why_h="Why the Goat is on your side",
        why_p="The Horse and the Goat are a pair (六合): the midsummer fire and the warm summer earth beside it. When the Goat rules the year, it works for the {A} behind the scenes.",
        why_after="Secret-friend years are about the right people at the right time. You don't need to push as hard; say yes to introductions, collaborations and invitations. Fire feeds earth, and the Horse's fire is welcome all year.",
        tai_sui=False,
        life=["A partner, mentor or client opens a door. Collaborate rather than compete. A good year to join a team or a business partnership.",
              "One of the best love years in the cycle. Couples settle into something steadier; single Horses meet people through friends.",
              "Gains through other people: shared projects, referrals, a family hand. Share the credit and it keeps coming.",
              "Good energy, as long as you don't run on it. Fire years can overheat a Horse: water, sleep and slower evenings."],
        trad=["<strong>Say yes to introductions.</strong> Secret-friend years reward showing up.",
              "<strong>Help the Goats around you</strong>: it's their own year, and a good friend is the best charm.",
              "<strong>Make it official.</strong> Tradition favours weddings, partnerships and contracts in a 六合 year.",
              "<strong>Lean in</strong> in the green months; keep the red months for rest."],
        good="Yes, one of the friendliest years in the cycle. The Goat is the Horse's secret friend (六合), so 2027 brings quiet support, partnerships and help from unexpected places.",
        offend="No. The Horse doesn't offend Tai Sui in 2027. The four signs that do are the Goat (own year), Ox (clash), Rat (harm) and Dog (punishment).",
    ),
    "三合": dict(
        glyph="三合", glyph_bg=GREEN, flash=False, tag="三合 AFFINITY",
        title="{A} horoscope 2027: a year of affinity (三合) · Four Pillars",
        h1="{A} horoscope 2027: a year of affinity",
        og="Why the Fire Goat year works with the {A}, what it means for each {A} year, and the months to lean in or go slow.",
        answer="2027 is the <a href=\"/2027-fire-goat\">Fire Goat year</a>, <span class=\"cjk\" lang=\"zh-Hant\">丁未</span>, and the Goat belongs to the {A}'s <strong>triangle of affinity</strong> (<span class=\"cjk\" lang=\"zh-Hant\">亥卯未</span>). For anyone born in <strong>{YEARS}</strong>, 2027 is a year to build momentum and join forces.",
        why_h="Why the Goat works with the {A}",
        why_p="The Pig, the Rabbit and the Goat form the wood triangle (亥卯未三合): birth, peak and harvest of wood. When one of them rules the year, the other two are carried along.",
        why_after="Affinity years are about momentum. Projects you started find allies, teams pull in the same direction, and growth comes more easily than usual. The year's 丁 fire is fed by wood, so what you plant now shows.",
        tai_sui=False,
        life=["Good for growth: a promotion, a launch, a bigger team. Join forces rather than going alone; the triangle rewards teamwork.",
              "Friends of friends become more. A warm year for couples, and a good one to meet people through shared interests.",
              "Steady gains, especially from work that grows over time. Invest in skills and long projects rather than quick bets.",
              "Good energy overall. Wood feeds fire, so don't burn out: pace yourself through the summer months."],
        trad=["<strong>Start the big project</strong> early in the year; affinity years favour momentum.",
              "<strong>Work with the other two</strong> animals of your triangle: tradition says they're your natural allies.",
              "<strong>Help the Goats around you</strong>: it's their own year.",
              "<strong>Lean in</strong> in the green months; keep the red months for rest."],
        good="Yes. The Goat belongs to the {A}'s triangle of affinity (三合), so 2027 is a year of momentum, teamwork and growth.",
        offend="No. The {A} doesn't offend Tai Sui in 2027. The four signs that do are the Goat (own year), Ox (clash), Rat (harm) and Dog (punishment).",
    ),
    "和": dict(
        glyph="和", glyph_bg=GREEN, flash=False, tag="和 EASY COMPANY",
        title="{A} horoscope 2027: an easy, steady year · Four Pillars",
        h1="{A} horoscope 2027: an easy, steady year",
        og="How the Fire Goat year meets the {A}, what it means for each {A} year, and the months to lean in or go slow.",
        answer="2027 is the <a href=\"/2027-fire-goat\">Fire Goat year</a>, <span class=\"cjk\" lang=\"zh-Hant\">丁未</span>, and the Goat and the {A} <strong>get along easily</strong>: no clash, no harm. For anyone born in <strong>{YEARS}</strong>, 2027 is a calm, steady year to focus on what you care about.",
        why_h="How the Goat meets the {A}",
        why_p="The Goat and the {A} have no strong pull either way on the zodiac wheel. That leaves the elements to set the tone.",
        why_after=None,  # per animal, see FLAVOUR
        tai_sui=False,
        life=["No big shake-ups, so it's yours to steer. Choose one goal and work it steadily; small steps compound.",
              "A gentle year. Good for deepening what you have, and for meeting people through calm, regular routines.",
              "Steady rather than spectacular. Build savings, pay down debt and invest in skills.",
              "A good year to build habits. Fire-season months can run hot: rest in July and August."],
        trad=["<strong>Pick one thing to grow</strong> and write it down before 4 February.",
              "<strong>Help the Goats around you</strong>: it's their own year.",
              "<strong>Use the green months</strong> for launches and asks.",
              "<strong>Keep the red months</strong> for rest and maintenance."],
        good="Yes, calm and steady. The Goat and the {A} have no clash or harm, so 2027 is yours to steer. The months marked lean in are the best for big moves.",
        offend="No. The {A} doesn't offend Tai Sui in 2027. The four signs that do are the Goat (own year), Ox (clash), Rat (harm) and Dog (punishment).",
    ),
}

KICK = {"害": "子未害", "刑": "戌未刑", "六合": "午未合", "三合": "亥卯未", "本命": "本命年"}

FLAVOUR = {
    "tiger": "The Tiger is wood, and wood feeds the year's fire: 2027 asks the Tiger to give, teach and create. Generous and rewarding, as long as you refill the tank.",
    "dragon": "The Dragon and the Goat are both earth: the wet spring soil and the dry summer soil. Familiar ground, a year for building on what you already have.",
    "snake": "The Snake is fire, and 2027 is a Fire year: you're in your element. Confidence comes easily. The Snake, Horse and Goat also make the summer group (巳午未), so the year feels like home.",
    "monkey": "The Monkey is metal, and the year's fire tempers metal: some pressure, some deadlines, and skills sharpened by them. Earth also feeds metal, so support is there too.",
    "rooster": "The Rooster is fine metal, and the year's candle fire polishes it: a year of refining your craft under some pressure. Earth feeds metal, so effort is rewarded.",
}

FAQ_LUCKY = {"earth": "the {E} {A} ({Y}), because the year's fire feeds earth", "壬": "the Water {A} ({Y}), because 丁 and 壬 combine",
             "wood": "the Wood {A} ({Y}), who feeds the year's fire and gets to shine", "丙": "the Fire {A} ({Y}), who shares the year's element"}


def years_for(br):
    i = BR.index(br)
    first = 1956 + (i - 8) % 12  # 1956 is 申
    return [first + 12 * k for k in range(6)]


def stem_of(y):
    return STEMS[(y - 4) % 10]


def lichun_range(y):
    import datetime
    s = LICHUN[str(y)][:10]
    e = LICHUN[str(y + 1)][:10]
    f = lambda d: datetime.date.fromisoformat(d).strftime("%-d %b %Y").upper()
    end = datetime.date.fromisoformat(e) - datetime.timedelta(days=1)
    return f"{f(s)} – {end.strftime('%-d %b %Y').upper()}"


def month_rows(br):
    rows = []
    for mb, dates in MONTHS:
        mname = NAME[mb]
        if mb == br:
            rows.append(("", f"{mname} month", "Your own month. Steady, familiar ground." if br != "未" else "Your own month in your own year: the most intense stretch. Go gently."))
            if br == "未":
                rows[-1] = ("slow", f"{mname} month · GO SLOW", rows[-1][2])
            continue
        r = rel(br, mb)
        triple = br in "丑戌未" and mb in "丑戌未" and len({br, mb, "未"}) == 3
        bad = [x for x in r if x in ("沖", "刑", "害")]
        good = [x for x in r if x in ("六合", "三合")]
        if triple:
            others = [NAME[b] for b in "丑戌未" if b not in (br,)]
            rows.append(("slow", f"{mname} month · GO SLOW", f"{NAME[br]}, {' and '.join(others)} make a punishment (三刑). Avoid disputes and lawsuits."))
        elif bad and good:
            rows.append(("", f"{mname} month", f"Combine and {'clash' if '沖' in bad else 'punish' if '刑' in bad else 'harm'} at once ({'、'.join(good + bad)}): helpful people, tangled terms. Read before you sign."))
        elif "沖" in bad:
            rows.append(("slow", f"{mname} month · GO SLOW", "Clash (沖). Expect movement; travel and drive with care."))
        elif "刑" in bad:
            rows.append(("slow", f"{mname} month · GO SLOW", "Punishment (刑). Rules and pride collide; keep your temper."))
        elif "害" in bad:
            rows.append(("slow", f"{mname} month · GO SLOW", "Harm (害). Misunderstandings; say things plainly."))
        elif "六合" in good:
            rows.append(("go", f"{mname} month · LEAN IN", "Your secret friend (六合). Partnerships, help and good news."))
        elif "三合" in good:
            rows.append(("go", f"{mname} month · LEAN IN", "Affinity (三合). Pitch, launch, ask for help."))
        elif "破" in r:
            rows.append(("", f"{mname} month", "Small breaks and repairs (破). Check contracts twice."))
        else:
            rows.append(("", f"{mname} month", MONTH_NOTE[mb]))
        if mb == "未" and rows[-1][0] == "":
            rows[-1] = ("", rows[-1][1], "The Goat month: the year at full strength. Good momentum.")
    return rows


def kind(br):
    if br == "未":
        return "本命"
    r = rel(br, "未")
    for k in ("沖", "刑", "害", "六合", "三合"):
        if k in r:
            return k
    return "和"


def sixfriend(br):
    return next(NAME[b] for b in BR if b != br and frozenset(br + b) in SIX)


def article(a):
    br, A = a["br"], a["name"]
    k = kind(br)
    T = TYPES[k]
    ys = years_for(br)
    years_txt = ", ".join(map(str, ys[:-1])) + " or " + str(ys[-1])
    fmt = lambda s: s.replace("{A}", A).replace("{a}", A.lower()).replace("{YEARS}", years_txt)
    slug = f"{a['id']}-2027-horoscope"

    # Cards: one per stem (the stem that repeats after 60 years gets both years).
    groups = {}
    for y in ys:
        groups.setdefault(stem_of(y), []).append(y)
    cards, best = [], None
    for s, yy in sorted(groups.items(), key=lambda kv: kv[1][0]):
        el = STEM_EL[STEMS.index(s)]
        key = s if s in STEM_CARD else el
        tag, col, text = STEM_CARD[key]
        hl = ""
        if s == "癸" and k == "沖":
            tag, hl = "天剋地沖 DOUBLE CLASH", ' style="box-shadow: 6px 6px 0 #A33A2C"'
        elif s == "癸":
            hl = ' style="box-shadow: 6px 6px 0 #A33A2C"'
        if s == "丁" and br == "未":
            tag = "伏吟 SAME PILLAR"
            text = "Born in 丁未, you meet your exact pillar again (伏吟), sixty years on. A milestone year: tradition says to slow down, celebrate and let the young ones carry the load."
        if key in FAQ_LUCKY and (best is None or list(FAQ_LUCKY).index(key) < list(FAQ_LUCKY).index(best[0])):
            best = (key, el, yy)
        t_tag = tag
        if " " in tag and any("一" <= c <= "鿿" for c in tag.split(" ")[0]):
            zh, en = tag.split(" ", 1)
            t_tag = f'<span class="cjk" lang="zh-Hant">{zh}</span> {en}'
        extra = " For children born in %d, read it for the family around them." % yy[-1] if yy[-1] >= 2014 else ""
        dates = " · ".join(lichun_range(y) for y in yy)
        cards.append(f'''<li class="fg-sign wb-pop"{hl}>
<div class="fg-sign-top">{{{{SPRITE:{a["id"]}:{EL_HEX[el]}:}}}}<div><span class="wb-label">BORN {" &amp; ".join(map(str, yy))}</span><h3>{el.title()} {A} <span class="cjk" lang="zh-Hant">{s}{br}</span></h3><span class="fg-tag" style="background:{col}">{t_tag}</span></div></div>
<p>{text}{extra}</p>
<p class="fg-years">{dates}</p>
</li>''')
    cards.append(f'''<li class="fg-sign wb-pop" style="background: #E6E1D8">
<div class="fg-sign-top">{{{{SPRITE:goat:#A33A2C:}}}}<div><h3>Not a {A}?</h3><span class="fg-tag fg-tag-plain">ALL 12 SIGNS</span></div></div>
<p>Each animal meets the Fire Goat differently: a clash for the Ox, a secret friend for the Horse, affinity for the Rabbit and Pig.</p>
<p><a href="/2027-fire-goat#signs" class="fg-link">2027 FOR EVERY SIGN →</a></p>
</li>''')

    # Months
    mrows = []
    for (mb, dates), (cls, label, note) in zip(MONTHS, month_rows(br)):
        c = f" is-{cls}" if cls else ""
        mrows.append(f'<li class="bl-month wb-pop{c}"><span class="cjk" lang="zh-Hant">{mb}</span><div><b>{dates}</b><span>{label}</span><p>{note}</p></div></li>')
    best_months = [label.split(" month")[0] + f" month ({dates.replace(' – ', ' to ')})" for (mb, dates), (cls, label, note) in zip(MONTHS, month_rows(br)) if cls == "go"]
    slow_months = [label.split(" month")[0] for (cls, label, note) in month_rows(br) if cls == "slow"]

    # Hero
    flash = "" if T["flash"] else " is-calm"
    mid_bg = "" if T["flash"] else f' style="background: {T["glyph_bg"]}"'
    if br == "未":
        hero_left = f'{{{{SPRITE:goat:#22211F:bl-vs-ox}}}}<span class="cjk" lang="zh-Hant">未</span>'
    else:
        hero_left = f'{{{{SPRITE:{a["id"]}:#22211F:bl-vs-ox}}}}<span class="cjk" lang="zh-Hant">{br}</span>'
    glyph = T["glyph"]
    mid_cls = "bl-vs-mid" + (" is-two" if len(glyph) > 1 else "")

    # Why section
    if k == "和":
        after = FLAVOUR[a["id"]]
    else:
        after = T["why_after"]
    mine_t, mine_p = BRANCH_DESC.get(br, ("dry summer earth", ""))
    if br == "未":
        mine_t, mine_p = "dry summer earth", "Your branch is the year's branch: the Goat meets the Goat. Everything the Goat is, 2027 has twice."

    # FAQ
    six = sixfriend(br)
    nxt = ys[3] + 1 if ys[3] + 1 <= 2026 else ys[2] + 1
    faq = [
        [f"Is 2027 a good year for the {A}?", fmt(T["good"])],
        [f"Does the {A} offend Tai Sui in 2027?", fmt(T["offend"])],
        [f"What are the best months for the {A} in 2027?",
         (f"The {', the '.join(best_months[:-1]) + ' and the ' + best_months[-1] if len(best_months) > 1 else best_months[0]}. " if best_months else "There are no strongly supportive months; the steady ones are best for big moves. ")
         + (f"Go slower in the {', '.join(slow_months[:-1]) + ' and ' + slow_months[-1] if len(slow_months) > 1 else slow_months[0]} months." if slow_months else "")],
    ]
    if best:
        key, el, yy = best
        faq.append([f"Which {A} has the best 2027?", fmt(FAQ_LUCKY[key]).replace("{E}", el.title()).replace("{Y}", " and ".join(map(str, yy)))[0].upper() + fmt(FAQ_LUCKY[key]).replace("{E}", el.title()).replace("{Y}", " and ".join(map(str, yy)))[1:] + ". Your full chart matters more than your year, though."])
    else:
        faq.append([f"Which {A} has the hardest 2027?", "Whoever has 癸 in the year pillar, because 丁 and 癸 clash. Your full chart matters more than your year, though."])
    faq.append([f"I was born in January {nxt}. Am I a {A}?",
                f"Yes. In BaZi the year turns at Lichun, around 4 February, not on 1 January. Anyone born from {lichun_range(nxt - 1).split(' – ')[0].title()} to {lichun_range(nxt - 1).split(' – ')[1].title()} is {"an" if STEM_EL[STEMS.index(stem_of(nxt - 1))] == "earth" else "a"} {STEM_EL[STEMS.index(stem_of(nxt - 1))].title()} {A} ({stem_of(nxt - 1)}{br}). The free reading works this out to the minute."])
    faq.append([f"Who is the {A}'s secret friend?",
                f"The {six} (六合). Tradition says a {six} friend, charm or partner brings the {A} quiet support in any year."])

    meta = {
        "title": fmt(T["title"]) if "· Four Pillars" in T["title"] else fmt(T["title"]) + " · Four Pillars",
        "description": fmt(f"2027 is the Fire Goat year. What it means for the {{A}}: each {{A}} year ({years_txt}), work, love, money and health, month by month, and what tradition says to do."),
        "headline": fmt(T["h1"]),
        "og_title": fmt(T["h1"]),
        "og_desc": fmt(T["og"]),
        "crumb": f"{A} in 2027",
        "kicker": f"2027 · {br}",
        "card_title": fmt(T["h1"]).replace(f"{A} horoscope 2027: ", f"{A} 2027: "),
        "date": "2026-12-14",
        "about": [f"Year of the {A}", "Chinese horoscope 2027", "Tai Sui", "BaZi"],
        "cta_title": "Read 2027 against your whole chart.",
        "cta_text": f"Your year animal is one of eight characters. The free reading checks the Fire Goat year against all four of your pillars, so a {A} month, day or hour counts too. Free, no sign-up.",
        "faq": faq,
    }
    areas = "".join(
        f'<div class="bl-area wb-pop"><div class="bl-area-top"><span class="bl-area-zh cjk" lang="zh-Hant">{zh}</span><i class="mo mo-{mo}" style="--s:2.5" aria-hidden="true"></i></div><h3>{h}</h3><p>{fmt(p)}</p></div>\n'
        for (zh, mo, h), p in zip([("業", "bamboo", "WORK"), ("情", "knot", "LOVE"), ("財", "coin", "MONEY"), ("身", "teapot", "HEALTH")], T["life"]))
    trad = "\n".join(f"<li>{fmt(t)}</li>" for t in T["trad"])

    body = f'''<!--META
{json.dumps(meta, ensure_ascii=False, indent=1)}
META-->
<div class="wb-wrap">
{{{{CRUMBS}}}}

<section class="wb-hero" aria-labelledby="top">
<div class="bl-sky" aria-hidden="true"><i class="bl-c" style="--y:2%;--w:192px;--t:95s;--d:-10s"></i><i class="bl-c" style="--y:4%;--w:128px;--t:95s;--d:-58s"></i><i class="bl-c" style="--y:36%;--w:96px;--t:70s;--d:-30s"></i><i class="bl-c" style="--y:40%;--w:160px;--t:70s;--d:-65s"></i><i class="bl-c" style="--y:70%;--w:224px;--t:120s;--d:-80s"></i><i class="bl-c" style="--y:74%;--w:128px;--t:120s;--d:-20s"></i></div>
<div class="wb-hero-text">
<p class="wb-kicker"><span class="cjk" lang="zh-Hant">{KICK.get(k, br + " · 未")}</span> 2027 HOROSCOPE · {A.upper()}</p>
<h1 id="top">{fmt(T["h1"])}</h1>
<div class="wb-answer">
<span class="wb-label">THE SHORT ANSWER</span>
<p>{fmt(T["answer"])}</p>
</div>
<nav aria-label="On this page"><ul class="wb-toc">
<li><a href="#why">why</a></li><li><a href="#your-{a["id"]}">your {A.lower()} year</a></li><li><a href="#life">work, love, money</a></li><li><a href="#months">month by month</a></li><li><a href="#tradition">what to do</a></li><li><a href="#faq">faq</a></li>
</ul></nav>
</div>
<div class="wb-hero-art bl-vs{flash}" role="img" aria-label="A pixel {A} and a red pixel Goat on either side of the character {glyph}, under two swaying lanterns">
<i class="mo mo-lantern bl-lan bl-lan-l" style="--s:3" aria-hidden="true"></i><i class="mo mo-lantern bl-lan bl-lan-r" style="--s:3" aria-hidden="true"></i>
<div class="bl-vs-side">{hero_left}</div>
<span class="{mid_cls} cjk" lang="zh-Hant"{mid_bg}>{glyph}</span>
<div class="bl-vs-side">{{{{SPRITE:goat:#A33A2C:bl-vs-goat}}}}<span class="cjk" lang="zh-Hant" style="color: #A33A2C">未</span></div>
</div>
</section>
</div>

{{{{MOUNTAINS}}}}

<section id="why" class="wb-dark" aria-labelledby="why-h">
<div class="wb-wrap wb-sec">
<div class="wb-head">
<h2 id="why-h">{fmt(T["why_h"])}</h2>
<p class="wb-muted">{fmt(T["why_p"])}</p>
</div>
<div class="fg-dates">
<div class="fg-date wb-pop"><span class="wb-label">YOUR BRANCH</span><span class="fg-day"><span class="cjk" lang="zh-Hant">{br}</span> {A}</span><span class="fg-zh">{mine_t}</span><p>{mine_p}</p></div>
<div class="fg-date is-red wb-pop"><span class="wb-label">THE YEAR'S BRANCH · TAI SUI</span><span class="fg-day"><span class="cjk" lang="zh-Hant">未</span> Goat</span><span class="fg-zh">dry summer earth</span><p>The Goat is soil at the height of summer, holding fire and roots (<span class="cjk" lang="zh-Hant">己 丁 乙</span>). Warm, open, growing.</p></div>
</div>
<p class="wb-muted">{after}</p>
</div>
</section>

<section id="your-{a["id"]}" class="wb-wrap wb-sec" aria-labelledby="your-h">
<div class="wb-head">
<h2 id="your-h">Your 2027 by {A} year</h2>
<p class="wb-muted">Every {A} shares the branch <span class="cjk" lang="zh-Hant">{br}</span>. The stem above it changes, and that changes how 2027's <span class="cjk" lang="zh-Hant">丁</span> fire lands. Years run from about 4 February, not 1 January.</p>
</div>
<ul class="fg-signs" style="list-style: none; margin: 0; padding: 0">
{chr(10).join(cards)}
</ul>
</section>

<section id="life" style="border-top: 3px solid #22211F; border-bottom: 3px solid #22211F; background: #E6E1D8" aria-labelledby="life-h">
<div class="wb-wrap wb-sec">
<div class="wb-head">
<h2 id="life-h">Work, love, money and health</h2>
<p class="wb-muted">Where 2027 tends to show up for a {A}, and how to use it.</p>
</div>
<div class="bl-areas">
{areas}</div>
</div>
</section>

<section id="months" class="wb-wrap wb-sec" aria-labelledby="months-h">
<div class="wb-head">
<h2 id="months-h">{A} 2027, month by month</h2>
<p class="wb-muted">BaZi months start on solar terms, not on the 1st. Dates are Taiwan time from the Central Weather Administration. <span class="bl-key is-go">LEAN IN</span> months support the {A}; <span class="bl-key is-slow">GO SLOW</span> months bring friction.</p>
</div>
<ol class="bl-months" style="list-style: none; margin: 0; padding: 0">
{chr(10).join(mrows)}
</ol>
</section>

<section id="tradition" style="border-top: 3px solid #22211F; background: #E6E1D8" aria-labelledby="trad-h">
<div class="wb-wrap wb-sec">
<div class="wb-two">
<div style="display: flex; flex-direction: column; gap: 18px">
<div class="bl-trad-head"><i class="mo mo-incense-d" style="--s:.62" aria-hidden="true"></i><div><p class="wb-label wb-red">BEFORE AND DURING 2027</p>
<h2 id="trad-h">What tradition says to do</h2></div></div>
<ol class="fg-list">
{trad}
</ol>
</div>
<div class="fg-shop wb-pop">
<span class="wb-label">FOR THE {A.upper()}</span>
{{{{SPRITE:{a["id"]}:#22211F:bl-shop-ox}}}}
<h3>The {A}, in pixels</h3>
<p>Tees, prints and mugs with the Four Pillars pixel {A}. A good-luck gift for the {A} in your life in 2027.</p>
<p style="display: flex; flex-wrap: wrap; gap: 14px"><a href="/zodiac/{a["id"]}#shop" class="wb-btn">▶ {A.upper()} MERCH</a><a href="/zodiac/{a["id"]}" class="fg-link" style="color: #22211F">all about the {A.lower()} →</a></p>
</div>
</div>
</div>
</section>

<section id="faq" class="wb-wrap wb-sec" aria-labelledby="faq-h">
<h2 id="faq-h">Questions about the {A} in 2027</h2>
<div class="wb-faq">{{{{FAQ}}}}</div>
<p class="wb-muted">This is the traditional reading of your year animal, for reflection, not prediction. Your animal is one pillar of four: <a href="#reading">check 2027 against your whole chart</a>.</p>
</section>

<div class="bl-river" role="img" aria-label="A pixel boat sailing past under drifting clouds">
<div class="bl-river-sky" aria-hidden="true"><i class="bl-c" style="--y:4%;--w:128px;--t:60s;--d:-5s"></i><i class="bl-c" style="--y:8%;--w:96px;--t:60s;--d:-35s"></i><i class="bl-c" style="--y:26%;--w:128px;--t:80s;--d:-20s"></i><i class="bl-c" style="--y:30%;--w:96px;--t:80s;--d:-50s"></i><i class="bl-c" style="--y:28%;--w:96px;--t:80s;--d:-72s"></i><i class="bl-c" style="--y:52%;--w:96px;--t:50s;--d:-12s"></i><i class="bl-c" style="--y:50%;--w:96px;--t:50s;--d:-38s"></i></div>
<div class="bl-river-boat" aria-hidden="true"><i class="mo mo-boat" style="--s:3"></i></div>
</div>
'''
    (OUT / f"{slug}.html").write_text(body)
    return slug, k


if __name__ == "__main__":
    for a in ANIMALS:
        if a["id"] == "ox":
            continue
        print(article(a))
