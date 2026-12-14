"""Pixel hero illustrations for the ten Day Master pages.

    from dm_art import svg; svg('甲')

Each one stands on (or rises from behind) the pixel mountains under the hero:
the bottom rows sink behind the mountain ridge. Frames (f1/f2/f3 groups) are
toggled by CSS (.dm-f*) for stepped animation.
"""
import math
import pathlib
import random

from dm_art_traced import MOUNTAIN, RICE, RIVER

DGREEN, LGREEN, DRED, RUBY = '#3E6B45', '#8DB07F', '#6E2219', '#C4573F'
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
            if '/' in col:
                hexc, op = col.split('/')
                out.append(f'<path d="{"".join(d)}" fill="{hexc}" fill-opacity="{op}"/>')
            else:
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
                if yy >= -1:
                    a.put(px + xx, py + yy, DGREEN)
                elif edge or (xx + yy) % 2 == 0 and random.random() < .8 or random.random() < .45:
                    a.put(px + xx, py + yy, GREEN if random.random() < .8 else DGREEN)
                elif a.get(px + xx, py + yy) is None:
                    a.put(px + xx, py + yy, LGREEN)
        for _ in range(w // 3):
            a.put(px + random.randint(-w + 3, w - 3), py - h - 1, GREEN)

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
        x, yy = x, yy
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
    a = Art(110, 110)
    cx, cy = 55, 62
    a.disc(cx, cy, 30, RED)
    for y in range(int(cy - 30), int(cy + 31)):  # dithered highlight band
        for x in range(cx - 30, cx + 31):
            if a.get(x, y) == RED and (x + y) % 2 == 0 and x - cx + (y - cy) < -26:
                a.put(x, y, RUBY)
    return a


def bing_rays():
    """Long pixel rays for the sun, fading with distance; drawn behind the page."""
    n, c = 300, 150
    a = Art(n, n, 2)
    for k in range(24):
        ang = k * math.pi / 12
        f = k % 2
        for r in range(36, 148):
            y = c + r * math.sin(ang)
            if y > c + 40:
                break
            fade = 1 - (r - 36) / 112
            if (r // 3) % 2 and fade < .6:
                continue
            op = round(.15 + .75 * fade ** 1.5, 2)
            col = f'{RED}/{op:.2f}'
            for w in (0, 1) if r < 90 else (0,):
                a.put(c + r * math.cos(ang) - w * math.sin(ang), y + w * math.cos(ang), col, f)
    return a


# 丁 Yin Fire: a candle on a stand, flame flickering
def ding():
    a = Art(48, 150, 2)
    cx = 23.5
    a.rect(16, 50, 31, 149, RED)                 # red candle, down behind the mountains
    for y in range(50, 150):
        a.put(16, y, INK); a.put(31, y, INK)
        if (y // 3) % 2 == 0:
            a.put(18, y, RUBY)
    a.rect(16, 49, 31, 49, INK)
    for x, l in [(18, 9), (24, 16), (28, 6)]:   # gold drips
        a.rect(x, 50, x + 1, 50 + l, GOLD)
        a.rect(x, 51 + l, x + 1, 51 + l, INK)
    a.rect(23, 44, 24, 49, INK)                  # wick
    for f, grow in enumerate([0, 2]):            # glow around the flame
        for y in range(4, 50):
            for x in range(0, 48):
                d = math.hypot((x - cx) / 1.0, (y - 30) / 1.35)
                if d < 9 + grow or d > 21 + grow:
                    continue
                band = (d - 9 - grow) / 12
                if (x + y + f) % 2 == 0 and (band < .45 or (x * 3 + y) % 4 == 0):
                    a.put(x, y, f'{GOLD}/{0.55 - band * .4:.2f}', f)
    for f, (h, lean) in enumerate([(26, 0), (22, 1.5)]):
        for i in range(h):
            y = 44 - i
            w = int(7 * math.sin(math.pi * min(1, (i + 4) / (h + 2))) ** .7)
            sx = cx + lean * (i / h) * 2
            for dx in range(-w, w + 1):
                c = CREAM if abs(dx) < w - 3 and i < h * .55 else GOLD if abs(dx) < w - 1 else RED
                a.put(sx + dx, y, c, f)
    return a


# 戊 Yang Earth: the great mountain, a peak with snow and pines
def wu():
    """Antoine's ink mountain with pavilion and pine (traced); its foot runs on down behind the ridge."""
    rows = MOUNTAIN.strip('\n').split('\n')[:-1]   # drop the flat ground line
    W, extra = len(rows[0]), 26
    a = Art(W + 16, len(rows) + extra, 2)
    o = 8                                        # room for the slopes to widen
    for y, row in enumerate(rows):
        ink = [x for x, ch in enumerate(row) if ch == '#']
        if not ink:
            continue
        lo = min(x for x in ink if x > 20) if y < 26 else ink[0]
        for x in range(lo, ink[-1] + 1):
            a.put(o + x, y, CREAM)
        for x in ink:
            c = INK
            if 26 <= y <= 31 and x < 26:
                c = DGREEN                        # the little pine
            if 37 <= y <= 45 and 38 <= x <= 50:
                c = RED if y <= 40 or y == 44 else INK   # pavilion roof
            a.put(o + x, y, c)
    last = rows[-1]
    ink = [x for x, ch in enumerate(last) if ch == '#']
    lx, rx = o + ink[0], o + ink[-1]
    for i in range(extra):                       # the foot of the mountain, widening
        y = len(rows) + i
        lx2, rx2 = lx - (i + 1), rx + (i + 1) // 2
        for x in range(max(0, lx2), min(W + 15, rx2) + 1):
            a.put(x, y, CREAM)
        a.put(lx2, y, INK); a.put(lx2 + 1, y, INK)
        for x in range(rx2 - 3, rx2 + 1):        # dark right flank
            a.put(x, y, INK)
        if i % 7 == 3:                           # a few ground strokes
            a.rect(lx2 + 6, y, lx2 + 12, y, INK)
    for f in range(2):
        for x in range(0, W + 16, 2):
            for xx, yy in ((x + f, 34 + (x // 12) % 2), (x + 1 - f, 50 + (x // 9) % 2), (x + f, 64 + (x // 11) % 2)):
                if a.get(xx, yy) == CREAM:
                    a.put(xx, yy, PALE, f)
    return a


# 己 Yin Earth: terraced fields with sprouts swaying
def ji():
    """Antoine's floating rice terrace (traced), doubled: green rice rows, brown earth below."""
    random.seed(4)
    rows = [list(r) for r in RICE.strip('\n').split('\n')]
    plant = [(3, 0), (2, 1), (0, 2), (2, 2), (0, 3), (2, 3), (1, 4), (2, 4), (1, 5), (2, 5)]   # his rice plant
    for bx, by in [(12, 6), (21, 6), (29, 6), (37, 6), (4, 6)]:
        for dx, dy in plant:
            rows[by + dy][bx + dx] = '#'
    rows = [''.join(r) for r in rows]
    a = Art(len(rows[0]) * 2, len(rows) * 2 + 34, 2)
    for y, row in enumerate(rows):
        ink = [x for x, ch in enumerate(row) if ch == '#']
        for x, ch in enumerate(row):
            if ch == '#':
                sprout = y < 3 or (3 < y < 13 and x not in (ink[0], ink[-1]))
                c = GREEN if sprout else INK
                if y >= 18:                       # floating earth underneath
                    c = INK if x in (ink[0], ink[-1]) or y == len(rows) - 1 else (BROWN if (x + y) % 3 else '#7A5636')
                a.rect(2 * x, 2 * y, 2 * x + 1, 2 * y + 1, c)
            elif 3 < y < 18 and ink and ink[0] < x < ink[-1]:
                a.rect(2 * x, 2 * y, 2 * x + 1, 2 * y + 1, CREAM)
    for f in range(2):                           # sprout tips sway
        for x, ch in enumerate(rows[0]):
            if ch == '#':
                a.rect(2 * x + (2 if f else -2), 0, 2 * x + (3 if f else -1), 1, DGREEN, f)
    return a


# 庚 Yang Metal: a great sword driven into the mountain, red tassel, glint
def geng():
    up = Art(40, 120)
    for y in range(26, 118):                     # blade, tapering to a point
        hw = 4 if y < 106 else max(0, 4 - (y - 106) // 3)
        for x in range(20 - hw, 21 + hw):
            c = INK if abs(x - 20) == hw else ('#D7DADB' if x < 20 else GREY)
            if x == 20 and hw > 1:
                c = INK if y % 2 else GREY
            up.put(x, y, c)
    up.rect(8, 21, 32, 25, INK); up.rect(9, 22, 31, 24, GOLD)
    up.rect(18, 7, 22, 20, INK)
    for y in range(8, 20, 2):
        up.rect(19, y, 21, y, BROWN)
    up.disc(20, 5, 3, GOLD, outline=INK)
    a = Art(100, 132, 2)
    ang = math.radians(32)
    ca, sa = math.cos(ang), math.sin(ang)
    for y in range(120):                         # rotate, nearest neighbour
        for x in range(100):
            ux = (x - 50) * ca + (y - 52) * sa + 20
            uy = -(x - 50) * sa + (y - 52) * ca + 62
            col = up.get(round(ux), round(uy))
            if col:
                a.put(x, y, col)
    px = 50 + (20 - 20) * ca - (5 - 62) * sa     # pommel position after rotation
    py = 52 + (20 - 20) * sa + (5 - 62) * ca
    for f, sw in enumerate([0, 3]):              # big red tassel hanging from the pommel
        a.line(px, py + 2, px + sw, py + 10, GOLD, f)
        a.disc(px + sw, py + 12, 2.5, RED, f, outline=INK)
        for i in range(14):
            w = 3 + i // 4
            for dx in range(-w, w + 1):
                c = RED if abs(dx) < w else DRED
                if i == 13 and dx % 2:
                    continue
                a.put(px + sw + dx + (sw * i) // 14, py + 15 + i, c, f)
    for f, t in enumerate([.3, .7]):             # glint travelling along the blade
        gx, gy = 50 + ((t * 80 + 26) - 62) * -sa, 52 + ((t * 80 + 26) - 62) * ca
        for dx, dy in [(0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)]:
            a.put(gx + dx - 2, gy + dy, CREAM, f)
    return a


# 辛 Yin Metal: a cut jewel floating above the peak, sparkling
def xin():
    """A long ruby crystal, two pyramids meeting at the girdle."""
    a = Art(60, 100, 2)
    ox, oy = 12, 10
    A, L, R, M1, M2, B = (18, 0), (0, 24), (36, 24), (12, 26), (27, 26), (17, 66)
    faces = [((A, L, M1), '#8E2B3A'), ((A, M1, M2), '#E59AA6'), ((A, M2, R), '#B0485E'),
             ((L, M1, B), '#C2304A'), ((M1, M2, B), '#6E1E2A'), ((M2, R, B), '#8A3C63')]

    def inside(p, t):
        (x1, y1), (x2, y2), (x3, y3) = t
        d = (y2 - y3) * (x1 - x3) + (x3 - x2) * (y1 - y3)
        l1 = ((y2 - y3) * (p[0] - x3) + (x3 - x2) * (p[1] - y3)) / d
        l2 = ((y3 - y1) * (p[0] - x3) + (x1 - x3) * (p[1] - y3)) / d
        return l1 >= -.02 and l2 >= -.02 and 1 - l1 - l2 >= -.02
    for y in range(0, 67):
        for x in range(0, 37):
            for t, c in faces:
                if inside((x + .5, y + .5), t):
                    if c == '#E59AA6' and (x + y) % 4 == 0 and y < 14:
                        c = CREAM
                    a.put(ox + x, oy + y, c)
                    break
    for p, q in [(A, M1), (A, M2), (M1, B), (M2, B), (L, M1), (M1, M2), (M2, R)]:
        a.line(ox + p[0], oy + p[1], ox + q[0], oy + q[1], '#F4C9CF')
    for p, q in [(A, L), (L, B), (B, R), (R, A)]:
        a.line(ox + p[0], oy + p[1], ox + q[0], oy + q[1], '#5A1620')
    for f, pts in enumerate([[(6, 8), (54, 34), (10, 64)], [(52, 6), (4, 38), (50, 70)]]):
        for px, py in pts:
            a.put(px, py, CREAM, f)
            for d in (1, 2, 3):
                for ddx, ddy in [(d, 0), (-d, 0), (0, d), (0, -d)]:
                    a.put(px + ddx, py + ddy, GOLD if d > 1 else CREAM, f)
    return a


# 壬 Yang Water: a great waterfall pouring between two cliffs
def ren():
    """Antoine's floating river island (traced); the fall pours on down behind the mountains."""
    rows = RIVER.strip('\n').split('\n')[:76]
    W, H = len(rows[0]), 118
    a = Art(W, H, 2)
    col = {'K': INK, 'B': BLUE, 'C': CREAM}
    for y, row in enumerate(rows[:61]):          # opaque island top and sides
        ink = [x for x, ch in enumerate(row) if ch != '.']
        if ink:
            for x in range(ink[0], ink[-1] + 1):
                a.put(x, y, CREAM)
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch != '.' and not (y > 64 and not (13 <= x <= 28)):
                a.put(x, y, col[ch])
    for y in range(60, H):                       # the fall continues down
        a.put(13, y, INK); a.put(28, y, INK)
        for x in range(14, 28):
            a.put(x, y, BLUE)
    for f in range(2):                           # streaks running down the fall
        for y in range(34, H):
            for x in (16, 19, 22, 25):
                if (y + f * 4 + x * 3) % 8 < 3:
                    a.put(x, y, CREAM, f)
    return a


# 癸 Yin Water: a rain cloud, drops falling
def gui():
    from PIL import Image
    a = Art(80, 110, 3)
    cloud = Image.open(pathlib.Path(__file__).resolve().parents[2] / 'public/img/motifs/cloud-light.png').convert('RGBA')
    for y in range(cloud.height):                # Antoine's small pixel cloud, doubled
        for x in range(cloud.width):
            r, g, b, al = cloud.getpixel((x, y))
            if al > 128:
                a.rect(8 + 2 * x, 4 + 2 * y, 9 + 2 * x, 5 + 2 * y, '#2E2C29' if y > 2 or (x + y) % 3 else '#4A4743')
    for f in range(3):
        for i, x in enumerate(range(16, 70, 6)):
            for y in range(48 + ((i * 7 + f * 8) % 24), 110, 24):
                a.rect(x, y, x, y + 3, '#9FB0BE', f)
    return a


ART = {'甲': jia, '乙': yi, '丙': bing, '丁': ding, '戊': wu, '己': ji, '庚': geng, '辛': xin, '壬': ren, '癸': gui}


CLS = {'戊': 'is-big', '甲': 'is-sway', '乙': 'is-sway', '己': 'is-bob', '庚': 'is-bob', '辛': 'is-bob', '癸': 'is-bob'}


def svg(stem):
    out = ART[stem]().svg(CLS.get(stem, ''))
    if stem == '丙':
        out = bing_rays().svg('dm-rays') + out
    return out


if __name__ == '__main__':
    out = pathlib.Path('/tmp/dmart'); out.mkdir(exist_ok=True)
    for k, fn in ART.items():
        (out / f'{k}.svg').write_text(fn().svg())
    print('ok')
