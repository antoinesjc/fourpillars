"""Pixel hero illustrations for the ten Day Master pages.

    from dm_art import svg; svg('甲')

Each one stands on (or rises from behind) the pixel mountains under the hero:
the bottom rows sink behind the mountain ridge. Frames (f1/f2/f3 groups) are
toggled by CSS (.dm-f*) for stepped animation.
"""
import math
import pathlib
import random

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
    random.seed(5)
    a = Art(130, 110, 2)
    peaks = [(65, 6, 1.7), (41, 30, 1.5), (91, 22, 1.6), (21, 56, 1.4), (111, 50, 1.5), (77, 40, 1.8)]
    for x in range(130):
        best, owner = 999, None
        for px, top, sl in peaks:
            y = top + abs(x - px) * sl
            if y < best:
                best, owner = y, (px, top, sl)
        px, top, sl = owner
        y0 = int(best + max(0, 14 - x) * 2.5 + max(0, x - 115) * 2.5)
        for y in range(y0, 110):
            right = x > px
            c = INK if not right or (x + y) % 2 == 0 else CREAM
            if y == y0:
                c = INK
            if y - top < 9 and top < 35:          # snow on the high peaks
                c = CREAM if y != y0 and (not right or (x + y) % 3) else INK
            a.put(x, y, c)
    for f in range(2):                           # mist drifting between the peaks
        for x in range(0, 130, 2):
            for xx, yy in ((x + f, 60 + (x // 14) % 2), (x + 1 - f, 80 + (x // 10) % 2)):
                if a.get(xx, yy):
                    a.put(xx, yy, PALE, f)
    return a


# 己 Yin Earth: terraced fields with sprouts swaying
def ji():
    random.seed(11)
    a = Art(110, 120)
    for cx, y0, half in [(66, 34, 22), (32, 62, 22), (76, 90, 26)]:
        for y in range(y0, y0 + 5):              # field slab
            for x in range(cx - half, cx + half + 1):
                c = INK if y in (y0, y0 + 4) or x in (cx - half, cx + half) else BROWN if (x + y) % 3 == 0 else CREAM
                a.put(x, y, c)
        for i in range(1, 14):                   # floating rock underside
            w = int(half * (1 - i / 14) ** 1.3)
            for x in range(cx - w, cx + w + 1):
                edge = x in (cx - w, cx + w)
                a.put(x, y0 + 4 + i, INK if edge or (x + i) % 2 == 0 else BROWN)
        for x in range(cx - half + 5, cx + half - 3, 10):  # big leaves
            h = random.randint(12, 16)
            a.rect(x, y0 - h, x + 1, y0 - 1, DGREEN)
            for side, y1 in ((-1, y0 - h + 1), (1, y0 - h + 5)):
                for i in range(9):
                    hw = [1, 2, 2, 3, 3, 3, 2, 2, 1][i]
                    for j in range(hw):
                        a.put(x + (side * (i + 1) if side < 0 else 1 + i + 1), y1 + i // 2 + j, GREEN)
                    a.put(x + (side * (i + 1) if side < 0 else 1 + i + 1), y1 + i // 2, DGREEN if 0 < i < 8 else GREEN)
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
    a = Art(80, 100, 2)
    cx, top, crown, depth, wide = 40, 16, 12, 34, 28
    for y in range(top, top + crown + depth + 1):
        half = 12 + (y - top) * (wide - 12) / crown if y <= top + crown else wide * (1 - (y - top - crown) / depth)
        for x in range(int(cx - half), int(cx + half) + 1):
            dx = x - cx
            edge = abs(dx) >= half - 1 or y in (top, top + crown)
            facet = abs(dx) in (int(half * .45), 0) if y < top + crown else (abs(dx) == int(half * .45) or dx == 0)
            c = DRED if edge or facet else (PINK if dx < -half * .45 else RUBY if dx < 0 else RED if dx < half * .45 else DRED)
            if not (edge or facet) and y < top + crown and dx < 0 and (x + y) % 3 == 0:
                c = CREAM
            a.put(x, y, c)
    for f, pts in enumerate([[(12, 10), (68, 30), (20, 58)], [(66, 8), (14, 36), (62, 60)]]):
        for px, py in pts:
            a.put(px, py, CREAM, f)
            for d in (1, 2, 3):
                for ddx, ddy in [(d, 0), (-d, 0), (0, d), (0, -d)]:
                    a.put(px + ddx, py + ddy, GOLD if d > 1 else CREAM, f)
    for y in range(top + crown + depth + 3, 100, 3):
        a.put(cx, y, GOLD)
    return a


# 壬 Yang Water: a great waterfall pouring between two cliffs
def ren():
    random.seed(9)
    W, H = 240, 110
    a = Art(W, H, 2)
    def mid(x):                                  # river centre line, entering from the right
        return 34 + 10 * math.sin(x / 26) + (W - x) * .04
    lip = 30
    for x in range(lip, W):
        m, hw = mid(x), 7 + int(2 * math.sin(x / 9))
        for y in range(int(m - hw - 4), int(m + hw + 5)):
            d = abs(y - m)
            if d <= hw:
                c = BLUE
                for f in range(2):
                    if (x + f * 4 + (y * 5) % 7) % 9 == 0:
                        a.put(x, y, CREAM, f)
            else:
                c = INK if d <= hw + 1 or (x + y) % 2 == 0 else None
            if c:
                a.put(x, y, c)
    m = mid(lip)
    for y in range(int(m - 8), H):               # the fall, down behind the mountains
        hw = 8 + (y - m) * .08
        for x in range(int(lip - hw), int(lip + hw) + 1):
            edge = abs(x - lip) > hw - 1.5
            a.put(x, y, INK if edge else BLUE)
            for f in range(2):
                if not edge and (y + f * 3 + (x * 7) % 5) % 6 == 0:
                    a.put(x, y, CREAM, f)
    for f in range(2):
        for _ in range(30):
            a.put(random.randint(lip - 16, lip + 16), random.randint(90, 108), CREAM, f)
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
                a.rect(8 + 2 * x, 4 + 2 * y, 9 + 2 * x, 5 + 2 * y, f'#{r:02X}{g:02X}{b:02X}')
    for f in range(3):
        for i, x in enumerate(range(16, 70, 6)):
            for y in range(48 + ((i * 7 + f * 8) % 24), 110, 24):
                a.rect(x, y, x, y + 3, '#9FB0BE', f)
    return a


ART = {'甲': jia, '乙': yi, '丙': bing, '丁': ding, '戊': wu, '己': ji, '庚': geng, '辛': xin, '壬': ren, '癸': gui}


CLS = {'甲': 'is-sway', '乙': 'is-sway', '己': 'is-bob', '庚': 'is-bob', '辛': 'is-bob', '癸': 'is-bob', '壬': 'is-right'}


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
