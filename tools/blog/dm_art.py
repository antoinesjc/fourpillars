"""Pixel hero illustrations for the ten Day Master pages.

    from dm_art import svg; svg('甲')

Each one stands on (or rises from behind) the pixel mountains under the hero:
the bottom rows sink behind the mountain ridge. Frames (f1/f2/f3 groups) are
toggled by CSS (.dm-f*) for stepped animation.
"""
import math
import pathlib
import random

INK, CREAM, RED, GOLD, GREEN, BROWN, BLUE, GREY, PALE, PINK = (
    '#22211F', '#F2EEE6', '#A33A2C', '#C9A24A', '#5E8A5C', '#5C3D24', '#3B5B7A', '#8E918F', '#C9C3B9', '#D98A7A')


class Art:
    def __init__(self, w, h, frames=0):
        self.w, self.h = w, h
        self.base = {}
        self.frames = [dict() for _ in range(frames)]

    def put(self, x, y, c, f=None):
        x, y = int(round(x)), int(round(y))
        if 0 <= x < self.w and 0 <= y < self.h:
            (self.base if f is None else self.frames[f])[(x, y)] = c

    def get(self, x, y):
        return self.base.get((int(x), int(y)))

    def rect(self, x0, y0, x1, y1, c, f=None):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                self.put(x, y, c, f)

    def disc(self, cx, cy, r, c, f=None, outline=None):
        for y in range(int(cy - r - 1), int(cy + r + 2)):
            for x in range(int(cx - r - 1), int(cx + r + 2)):
                d = math.hypot(x - cx, y - cy)
                if d <= r:
                    self.put(x, y, outline if outline and d > r - 1.2 else c, f)

    def line(self, x0, y0, x1, y1, c, f=None):
        n = int(max(abs(x1 - x0), abs(y1 - y0))) + 1
        for i in range(n):
            t = i / max(1, n - 1)
            self.put(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, c, f)

    @staticmethod
    def _paths(cells):
        out = []
        for col in sorted(set(cells.values())):
            d = []
            ys = sorted({y for (x, y), c in cells.items() if c == col})
            for y in ys:
                xs = sorted(x for (x, yy), c in cells.items() if yy == y and c == col)
                i = 0
                while i < len(xs):
                    s = xs[i]
                    while i + 1 < len(xs) and xs[i + 1] == xs[i] + 1:
                        i += 1
                    d.append(f'M{s} {y}h{xs[i] - s + 1}v1h-{xs[i] - s + 1}z')
                    i += 1
            out.append(f'<path d="{"".join(d)}" fill="{col}"/>')
        return ''.join(out)

    def svg(self, cls='', label=''):
        body = self._paths(self.base)
        for i, f in enumerate(self.frames):
            body += f'<g class="dm-f dm-f{i + 1}-{len(self.frames)}">{self._paths(f)}</g>'
        return (f'<svg class="px dm-tree {cls}" viewBox="0 0 {self.w} {self.h}" style="--w:{self.w};--h:{self.h}" '
                f'shape-rendering="crispEdges" aria-hidden="true">{body}</svg>')


# 甲 Yang Wood: the tall pine (drawn Dec 14, approved by Antoine)
def jia():
    random.seed(7)
    a = Art(64, 120)
    xs = {}
    x = 32
    for y in range(119, 5, -1):
        t = (119 - y) / 120
        if y % 17 == 0 and 10 < y < 110:
            x += random.choice([-1, 0, 1])
        w = 4 if t < .15 else 3 if t < .55 else 2 if t < .85 else 1
        xs[y] = x
        for i in range(w):
            a.put(x - w // 2 + i, y, INK)
        if w >= 3 and y % 5 == 0:
            a.base.pop((x - w // 2 + 1, y), None)
    for dx, dy in [(-3, 0), (-4, 0), (-5, 1), (3, 0), (4, 0), (5, 1), (-6, 1), (6, 1)]:
        a.put(xs[119] + dx, 118 + dy, INK)
    for dx in range(-7, 8):
        a.put(xs[119] + dx, 119, INK)

    def pad(px, py, w, h):
        for yy in range(-h, 1):
            span = int(w * (1 - (yy / (h + .5)) ** 2) ** .5)
            for xx in range(-span, span + 1):
                edge = abs(xx) >= span - 1 or yy == -h
                if yy >= -1 or edge or (xx + yy) % 2 == 0 and random.random() < .8 or random.random() < .45:
                    a.put(px + xx, py + yy, INK)
        for _ in range(w // 3):
            a.put(px + random.randint(-w + 3, w - 3), py - h - 1, INK)

    def branch(y, side, length, rise):
        x, yy = xs[y], y
        for i in range(length):
            x += side
            if i % max(1, length // rise) == 0:
                yy -= 1
            a.put(x, yy, INK)
        return x, yy
    for y, s, L, pw, ph in [(96, -1, 13, 11, 5), (86, 1, 14, 12, 5), (74, -1, 13, 11, 5), (64, 1, 12, 10, 4), (53, -1, 11, 10, 4),
                            (44, 1, 10, 9, 4), (34, -1, 8, 8, 3), (26, 1, 8, 7, 3), (18, -1, 5, 6, 3)]:
        x, yy = branch(y, s, L, 4)
        pad(x, yy, pw, ph)
        pad(xs[y] + s * 3, y - 2, 5, 2)
        pad(x - s * 5, yy - 3, 5, 2)
    pad(xs[10], 11, 7, 4)
    pad(xs[10], 6, 4, 3)
    return a


# 乙 Yin Wood: a flowering vine climbing a bamboo stake
def yi():
    a = Art(48, 120, 2)
    a.rect(23, 12, 24, 119, GREY)               # bamboo stake
    for y in range(20, 119, 16):
        a.rect(22, y, 25, y, INK)
    for y in range(119, 6, -1):
        x = 23.5 + 8 * math.sin(y / 8)
        a.rect(int(x), y, int(x) + 1, y, INK)
        ph = math.cos(y / 8)
        if y % 10 == 0:                          # leaf, pointing away from the stake
            side = 1 if ph > 0 else -1
            lx = int(x) + (2 if side > 0 else -1)
            for i in range(9):
                hw = [0, 1, 2, 2, 3, 2, 2, 1, 0][i]
                for j in range(-hw, hw + 1):
                    a.put(lx + side * i, y + j - i // 3, GREEN)
                a.put(lx + side * i, y - i // 3, INK if 0 < i < 7 else GREEN)
        if y % 15 == 7:                          # blossom, opens and closes
            side = -1 if ph > 0 else 1
            fx, fy = int(x) + side * 6, y - 2
            a.line(int(x), y, fx, fy, INK)
            for dx, dy in [(-1, 0), (1, 0), (0, -1), (0, 1), (0, 0)]:
                a.put(fx + dx, fy + dy, RED, 1)
            for dx, dy in [(-2, 0), (2, 0), (0, -2), (0, 2), (-1, -1), (1, 1), (-1, 1), (1, -1)]:
                a.put(fx + dx, fy + dy, RED, 0)
            for dx, dy in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
                a.put(fx + dx, fy + dy, PINK, 0)
            a.put(fx, fy, GOLD, 0)
    for i in range(7):                           # tendril curl at the top
        a.put(24 + round(3 * math.cos(i * .9)), 6 - round(3 * math.sin(i * .9)), INK)
    return a


# 丙 Yang Fire: the sun rising behind the mountains, rays pulsing
def bing():
    a = Art(110, 110, 2)
    cx, cy = 55, 62
    a.disc(cx, cy, 30, RED)
    for y in range(int(cy - 30), int(cy + 31)):  # dithered highlight band
        for x in range(cx - 30, cx + 31):
            if a.get(x, y) == RED and (x + y) % 2 == 0 and x - cx + (y - cy) < -26:
                a.put(x, y, '#C4573F')
    for k in range(12):
        ang = k * math.pi / 6
        for r in range(35, 41):
            a.put(cx + r * math.cos(ang), cy + r * math.sin(ang), RED, 0)
        for r in range(37, 47):
            a.put(cx + r * math.cos(ang + math.pi / 12), cy + r * math.sin(ang + math.pi / 12), RED, 1)
    return a


# 丁 Yin Fire: a candle on a stand, flame flickering
def ding():
    a = Art(44, 120, 2)
    a.rect(14, 46, 29, 104, RED)                 # red new-year candle
    for y in range(46, 105):
        a.put(14, y, INK); a.put(29, y, INK)
        if (y // 3) % 2 == 0:
            a.put(16, y, '#C4573F')
    a.rect(14, 45, 29, 45, INK)
    for x, l in [(16, 8), (22, 14), (26, 6)]:   # gold drips
        a.rect(x, 46, x + 1, 46 + l, GOLD)
        a.rect(x, 47 + l, x + 1, 47 + l, INK)
    a.rect(21, 40, 22, 45, INK)                  # wick
    a.rect(6, 104, 37, 106, GOLD); a.rect(6, 107, 37, 107, INK)
    a.rect(19, 108, 24, 119, GOLD)
    a.rect(12, 112, 31, 113, GOLD)
    for f, (h, lean) in enumerate([(26, 0), (22, 1.5)]):
        for i in range(h):
            y = 40 - i
            w = int(7 * math.sin(math.pi * min(1, (i + 4) / (h + 2))) ** .7)
            sx = 21.5 + lean * (i / h) * 2
            for dx in range(-w, w + 1):
                c = CREAM if abs(dx) < w - 3 and i < h * .55 else GOLD if abs(dx) < w - 1 else INK
                a.put(sx + dx, y, c, f)
        a.put(21.5 + lean * 2, 40 - h, INK, f)
    return a


# 戊 Yang Earth: the great mountain, a peak with snow and pines
def wu():
    random.seed(5)
    a = Art(110, 110, 2)
    top = 14
    for y in range(top, 110):
        t = (y - top) / (110 - top)
        half = int(3 + t * 52 + 3 * math.sin(y / 3.1))
        cx = 55 + int(2 * math.sin(y / 9))
        for x in range(cx - half, cx + half + 1):
            right = x > cx + int(4 * math.sin(y / 5))
            c = INK if not right or (x + y) % 2 == 0 or x == cx + half else CREAM
            a.put(x, y, c)
        if y < top + 18:                          # snow cap
            for x in range(cx - half + 1, cx + half):
                if y < top + 11 or ((x * 3 + y) % 5) < 2:
                    a.put(x, y, CREAM)
            a.put(cx - half, y, INK); a.put(cx + half, y, INK)
    a.rect(52, top - 1, 58, top - 1, INK)
    for f in range(2):                           # mist band drifting
        for x in range(0, 110, 2):
            a.put(x + f, 58 + (x // 14) % 2, PALE, f)
            a.put(x + 1 - f, 76 + (x // 10) % 2, PALE, f)
    return a


# 己 Yin Earth: terraced fields with sprouts swaying
def ji():
    a = Art(110, 100, 2)
    for k in range(7):
        y0 = 26 + k * 11
        half = 16 + k * 7
        for y in range(y0, y0 + 11):
            for x in range(55 - half, 55 + half + 1):
                c = CREAM
                if y == y0 or x in (55 - half, 55 + half) or y >= y0 + 9:
                    c = INK
                elif (y - y0) % 3 == 2 and x % 2 == 0:
                    c = BROWN
                a.put(x, y, c)
        for x in range(55 - half + 3, 55 + half - 2, 4):   # rice sprouts swaying
            a.put(x, y0 - 1, GREEN); a.put(x, y0 - 2, GREEN)
            a.put(x - 1, y0 - 3, GREEN, 0); a.put(x - 2, y0 - 4, GREEN, 0)
            a.put(x + 1, y0 - 3, GREEN, 1); a.put(x + 2, y0 - 4, GREEN, 1)
    a.disc(55, 13, 7, GOLD, outline=INK)
    return a


# 庚 Yang Metal: a great sword driven into the mountain, red tassel, glint
def geng():
    a = Art(40, 120, 2)
    for y in range(22, 120):                     # blade
        a.put(16, y, INK); a.put(24, y, INK)
        for x in range(17, 24):
            a.put(x, y, '#B9BDBF' if x < 20 else GREY)
        a.put(20, y, INK if y % 2 else GREY)
    a.rect(8, 18, 32, 21, INK); a.rect(9, 19, 31, 20, GOLD)        # guard
    a.rect(18, 4, 22, 17, INK)                                     # grip
    for y in range(5, 17, 2):
        a.rect(19, y, 21, y, BROWN)
    a.disc(20, 3, 3, GOLD, outline=INK)                            # pommel
    for f, sw in enumerate([0, 2]):                                # tassel swing
        a.line(23, 3, 26 + sw, 8, RED, f)
        a.rect(25 + sw, 8, 28 + sw, 14, RED, f)
        a.rect(26 + sw, 15, 27 + sw, 17, RED, f)
    for f, gy in enumerate([40, 70]):                              # glint
        a.put(18, gy, CREAM, f); a.put(17, gy + 1, CREAM, f); a.put(19, gy - 1, CREAM, f)
    return a


# 辛 Yin Metal: a cut jewel floating above the peak, sparkling
def xin():
    a = Art(80, 100, 2)
    cx, top, crown, depth, wide = 40, 16, 12, 34, 28
    for y in range(top, top + crown + depth + 1):
        half = 12 + (y - top) * (wide - 12) / crown if y <= top + crown else wide * (1 - (y - top - crown) / depth)
        for x in range(int(cx - half), int(cx + half) + 1):
            dx = x - cx
            edge = abs(dx) >= half - 1 or y in (top, top + crown)
            if y < top + crown:
                facet = abs(dx) in (int(half * .45), 0)
            else:
                facet = abs(dx) == int(half * .45) or dx == 0
            c = INK if edge or facet else ('#E6E8E6' if dx < -half * .45 else CREAM if dx < 0 else '#B9BDBF' if dx < half * .45 else GREY)
            a.put(x, y, c)
    for f, pts in enumerate([[(12, 10), (68, 30), (20, 58)], [(66, 8), (14, 36), (62, 60)]]):
        for px, py in pts:
            a.put(px, py, CREAM, f)
            for d in (1, 2, 3):
                for ddx, ddy in [(d, 0), (-d, 0), (0, d), (0, -d)]:
                    a.put(px + ddx, py + ddy, GOLD if d > 1 else CREAM, f)
    for y in range(top + crown + depth + 3, 100, 3):   # light falling to the peak
        a.put(cx, y, GOLD)
    return a


# 壬 Yang Water: a great waterfall pouring between two cliffs
def ren():
    random.seed(9)
    a = Art(70, 120, 2)
    for y in range(8, 120):
        lw = 18 + int(3 * math.sin(y / 6)) + y // 12
        rw = 18 + int(3 * math.cos(y / 7)) + y // 12
        th = 6 + y // 10 + int(2 * math.sin(y / 4))
        for x in range(lw - th, lw):
            a.put(x, y, INK if x >= lw - 2 or x == lw - th or (x + y) % 2 == 0 else CREAM)
        th = 6 + y // 10 + int(2 * math.cos(y / 5))
        for x in range(70 - rw, 70 - rw + th):
            a.put(x, y, INK if x <= 70 - rw + 1 or x == 70 - rw + th - 1 or (x + y) % 2 == 0 else CREAM)
        for x in range(lw, 70 - rw):
            a.put(x, y, BLUE)
            for f in range(2):
                if (y + f * 3 + (x * 7) % 5) % 6 == 0:
                    a.put(x, y, CREAM, f)
    for x in range(14, 56):
        a.put(x, 7, INK)
    for f in range(2):
        for _ in range(26):
            a.put(random.randint(20, 50), random.randint(96, 112), CREAM, f)
    return a


# 癸 Yin Water: a rain cloud, drops falling
def gui():
    a = Art(80, 110, 3)
    for cx, cy, r in [(24, 22, 11), (40, 16, 14), (56, 22, 11), (34, 28, 10), (48, 28, 10)]:
        a.disc(cx, cy, r, PALE)
    for (x, y) in list(a.base):                  # outline + flat base
        if any((x + dx, y + dy) not in a.base for dx, dy in [(1, 0), (-1, 0), (0, 1), (0, -1)]):
            a.put(x, y, INK)
    a.rect(14, 33, 66, 33, INK)
    for (x, y), c in list(a.base.items()):
        if y > 33:
            a.base.pop((x, y))
    for f in range(3):
        for i, x in enumerate(range(18, 64, 6)):
            for y in range(40 + ((i * 7 + f * 8) % 24), 110, 24):
                a.rect(x, y, x, y + 3, BLUE, f)
    return a


ART = {'甲': jia, '乙': yi, '丙': bing, '丁': ding, '戊': wu, '己': ji, '庚': geng, '辛': xin, '壬': ren, '癸': gui}


def svg(stem):
    return ART[stem]().svg('is-sway' if stem in '甲乙' else '')


if __name__ == '__main__':
    out = pathlib.Path('/tmp/dmart'); out.mkdir(exist_ok=True)
    for k, fn in ART.items():
        (out / f'{k}.svg').write_text(fn().svg())
    print('ok')
