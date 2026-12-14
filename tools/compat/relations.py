"""Traditional relations between the twelve earthly branches, and a pair score.

Branch index = zodiac order: 0 子 Rat ... 11 亥 Pig.
"""
IDS = ['rat', 'ox', 'tiger', 'rabbit', 'dragon', 'snake', 'horse', 'goat', 'monkey', 'rooster', 'dog', 'pig']
NAMES = [i.title() for i in IDS]
ZH = ['鼠', '牛', '虎', '兔', '龍', '蛇', '馬', '羊', '猴', '雞', '狗', '豬']
BR = '子丑寅卯辰巳午未申酉戌亥'
EL = ['water', 'earth', 'wood', 'wood', 'earth', 'fire', 'fire', 'earth', 'metal', 'metal', 'earth', 'water']
ELZH = {'wood': '木', 'fire': '火', 'earth': '土', 'metal': '金', 'water': '水'}
GEN = {'wood': 'fire', 'fire': 'earth', 'earth': 'metal', 'metal': 'water', 'water': 'wood'}
CTL = {'wood': 'earth', 'earth': 'water', 'water': 'fire', 'fire': 'metal', 'metal': 'wood'}

# 六合 six harmonies, with the element each pair "transforms" into
SIX = {frozenset(p): el for p, el in [((0, 1), 'earth'), ((2, 11), 'wood'), ((3, 10), 'fire'),
                                       ((4, 9), 'metal'), ((5, 8), 'water'), ((6, 7), 'fire')]}
# 三合 three harmonies (triangles of affinity)
TRINES = [((8, 0, 4), 'water'), ((11, 3, 7), 'wood'), ((2, 6, 10), 'fire'), ((5, 9, 1), 'metal')]
# 三會 seasonal (directional) groups
SEASONS = [((2, 3, 4), 'spring', 'east', 'wood'), ((5, 6, 7), 'summer', 'south', 'fire'),
           ((8, 9, 10), 'autumn', 'west', 'metal'), ((11, 0, 1), 'winter', 'north', 'water')]
HARM = {frozenset(p) for p in [(0, 7), (1, 6), (2, 5), (3, 4), (8, 11), (9, 10)]}
# 刑 punishments: kind -> pairs
PUNISH = {frozenset(p): k for p, k in [((2, 5), 'grace'), ((5, 8), 'grace'), ((2, 8), 'grace'),
                                        ((1, 10), 'power'), ((10, 7), 'power'), ((1, 7), 'power'),
                                        ((0, 3), 'rude')]}
SELF_PUNISH = {4, 6, 9, 11}
BREAK = {frozenset(p) for p in [(0, 9), (6, 3), (8, 5), (2, 11), (4, 1), (10, 7)]}


def partner(i):
    """The branch's 六合 partner."""
    return next(j for p in SIX for j in p if i in p and j != i)


def relations(a, b):
    """List of relation keys between branches a <= b, strongest first, and details."""
    out = []
    if a == b:
        out.append(('same', {}))
        if a in SELF_PUNISH:
            out.append(('selfpunish', {}))
        return out
    p = frozenset((a, b))
    if p in SIX:
        out.append(('six', {'el': SIX[p]}))
    for g, el in TRINES:
        if a in g and b in g:
            out.append(('trine', {'el': el, 'third': next(x for x in g if x not in (a, b)), 'group': g}))
    if (b - a) % 12 == 6:
        out.append(('clash', {}))
    if p in PUNISH:
        out.append(('punish', {'kind': PUNISH[p]}))
    if p in HARM:
        out.append(('harm', {'pa': partner(a), 'pb': partner(b)}))
    if p in BREAK:
        out.append(('break', {}))
    for g, season, dirn, el in SEASONS:
        if a in g and b in g:
            out.append(('season', {'season': season, 'dir': dirn, 'el': el, 'third': next(x for x in g if x not in (a, b)), 'group': g}))
    if not out:
        out.append(('neutral', {}))
    return out


def element_link(a, b):
    ea, eb = EL[a], EL[b]
    if ea == eb:
        return ('same', a, b)
    if GEN[ea] == eb:
        return ('gen', a, b)       # a feeds b
    if GEN[eb] == ea:
        return ('gen', b, a)
    if CTL[ea] == eb:
        return ('ctl', a, b)       # a controls b
    return ('ctl', b, a)


POINTS = {'six': 30, 'trine': 25, 'season': 8, 'same': 12, 'clash': -30, 'punish': -14,
          'selfpunish': -10, 'harm': -18, 'break': -6, 'neutral': 0}
EL_POINTS = {'gen': 5, 'same': 3, 'ctl': -4}


def score(a, b):
    a, b = sorted((a, b))
    s = 60 + sum(POINTS[k] for k, _ in relations(a, b))
    kind = element_link(a, b)[0]
    if a != b:
        s += EL_POINTS[kind]
    return max(25, min(98, s))


TIERS = [(85, 'Natural match', '#5E8A5C'), (70, 'Good match', '#7E9A6A'), (55, 'Easy company', '#B39A5E'),
         (40, 'Takes work', '#B86E4B'), (0, 'Challenging', '#A33A2C')]


def tier(s):
    return next((n, c) for t, n, c in TIERS if s >= t)


def slug(a, b):
    a, b = sorted((a, b))
    return f'{IDS[a]}-{IDS[b]}'
