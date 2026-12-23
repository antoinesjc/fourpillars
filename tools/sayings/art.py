"""Cut Antoine's pixel illustrations into layers for the Chinese sayings pages.

    python3 tools/sayings/art.py <folder with the original drawings>

The folder holds 01-lantern-original.jpg, 02-mountain-water-original.jpg, 03-cranes-original.jpg and 05-traveller-original.jpg
(his Google Drive illustrations), woman-guzheng.png, 12-mountain-pavilion.png and
09-bamboo-grove-simple.png (his earlier art), and bridge_s.png (animated motif strip).
Writes public/img/sayings/atlas.png and public/js/sayings-art.js: every layer is one art pixel per
image pixel, with its place in the original drawing. public/js/sayings.js moves the layers.
Needs Pillow, numpy and scipy.
"""
import json
import pathlib
import sys

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

ROOT = pathlib.Path(__file__).resolve().parents[2]
SRC = pathlib.Path(sys.argv[1])
INK, RED, GOLD, PAPER, GREEN = (34, 33, 31), (163, 58, 44), (226, 176, 84), (250, 248, 243), (94, 138, 92)
layers = {}


def load(name, cell, size=None):
    im = Image.open(SRC / name).convert('RGBA')
    bg = Image.new('RGBA', im.size, 'white')
    bg.alpha_composite(im)
    im = bg.convert('L')
    if size:
        im = im.resize((size, size))
    g = np.asarray(im)
    ys, xs = (((np.arange(int(n / cell)) + .5) * cell).astype(int) for n in g.shape)
    return g[np.ix_(ys, xs)] < 128


def parts(mask):
    lab, _ = nd.label(mask, np.ones((3, 3)))
    return lab, lambda *ids: np.isin(lab, ids)


def paint(mask, colour=INK):
    a = np.zeros(mask.shape + (4,), np.uint8)
    a[mask] = colour + (255,)
    return a


def over(a, b):
    out = a.copy()
    m = b[..., 3] > 0
    out[m] = b[m]
    return out


def flood(mask, seed, walls=()):
    im = Image.fromarray((mask * 255).astype(np.uint8))
    d = ImageDraw.Draw(im)
    for w in walls:
        d.line(w, fill=255)
    ImageDraw.floodfill(im, seed, 128)
    return np.asarray(im) == 128


def rows_filled(mask):
    """Everything between the first and last ink pixel of each row."""
    out = np.zeros_like(mask)
    for y, r in enumerate(mask):
        xs = np.flatnonzero(r)
        if len(xs):
            out[y, xs[0]:xs[-1] + 1] = True
    return out


def add(name, a):
    ys, xs = np.nonzero(a[..., 3])
    x0, y0, x1, y1 = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
    layers[name] = (Image.fromarray(a[y0:y1, x0:x1]), int(x0), int(y0))


def squash(a, region, pivot, f):
    """Fold a wing toward its pivot row. Several source rows can land on one, so lines never break."""
    out = a.copy()
    out[region] = 0
    order = sorted(zip(*np.nonzero(region & (a[..., 3] > 0))), key=lambda p: tuple(a[p[0], p[1], :3]) == INK)
    for y, x in order:
        out[pivot + round((y - pivot) * f), x] = a[y, x]
    return out


# 1. The woman and her lantern (letting go)
m = load('01-lantern-original.jpg', 4, 1024)
lab, C = parts(m)
add('willow', paint(C(1)))
add('kneel', paint(C(2, 6, 9, 18, 20, 21, 23, 31, 32, 35)))
add('shore', paint(C(5, 7, 8, 10)))
add('birds', paint(C(3, 4)))
add('ripA', paint(C(14, 13, 16, 19, 25, 29, 34, 37, 42, 45)))
add('ripB', paint(C(11, 12, 15, 17, 22, 30, 36, 39, 43)))
lan = paint(C(24, 26))
for seed, col in (((160, 170), GOLD), ((173, 172), GOLD), ((163, 180), RED), ((158, 162), PAPER), ((168, 162), PAPER)):
    f = flood(m, seed)
    if f.sum() < 700:
        lan = over(lan, paint(f & ~m, col))
gap = rows_filled(C(24)) & (lan[..., 3] == 0)
lan = over(paint(gap, PAPER), lan)
add('lantern', lan)
add('rings', paint(C(27, 28, 33, 38, 40, 41, 44)))

# 2. Two cranes and the moon (missing someone)
m = load('03-cranes-original.jpg', 16, 1024)
lab, C = parts(m)
yy, xx = np.mgrid[:64, :64]
dist = np.hypot(xx - 31.5, yy - 32)
half = C(4) & (xx <= 31) & (dist < 14) & (dist > 11)
ring = half | half[:, ::-1]
body2 = C(4) & (~ring | ((xx >= 37) & (xx <= 42) & (yy >= 40) & (yy <= 45)))
gold = flood(m, (27, 27), walls=[((42, 39), (41, 43))])
disc = nd.binary_fill_holes(ring)
add('moonDisc', paint(disc, GOLD))
add('moonRing', paint(ring))
c2 = over(paint(disc & ~gold & ~m & (yy > 34), PAPER), paint(body2))
c1 = paint(C(1))
w1 = ((xx <= 25) & (yy <= 11)) | ((xx <= 24) & (yy <= 16))
w2 = (xx >= 46) & (yy <= 46)
for i, f in enumerate((1, .8, .6)):
    add(f'craneA{i}', squash(c1, w1, 17, f))
    add(f'craneB{i}', squash(c2, w2, 47, f))
add('cloudA', paint(C(2, 3)))
add('cloudB', paint(C(5, 6)))

# 3. The guzheng player in the bamboo (patience)
m = load('woman-guzheng.png', 5.25)
table = (np.mgrid[:m.shape[0], :m.shape[1]][0] >= 15)
add('player', paint(m))
add('playerFill', paint(nd.binary_fill_holes(nd.binary_closing(np.pad(m, 4), np.ones((5, 5))))[4:-4, 4:-4], (242, 238, 230)))
b = load('09-bamboo-grove-simple.png', 14)
add('grove', paint(b, GREEN))
lab, C = parts(load('09-bamboo-grove-simple.png', 14))
ids = {int(lab[y, x]) for y, x in np.argwhere(lab[:42, 53:55] > 0) + [0, 53]}
yy, xx = np.mgrid[:b.shape[0], :b.shape[1]]
stalk = C(*ids) & ((yy < 41) | ((xx >= 53) & (xx <= 54))) & (xx >= 49) & (xx <= 59) & (yy < 44)
add('stalk', paint(stalk, GREEN))

# 4. Mountain and water (change)
m = load('02-mountain-water-original.jpg', 4, 1024)
lab, C = parts(m)
yy, xx = np.mgrid[:256, :256]
lady = C(1, 2, 4, 5, 6, 7, 12, 15, 17)
sash = lady & (xx > 172) & (yy > 139)
add('lady', paint(lady & ~sash))
add('sash', paint(sash))
add('mist', paint(C(3)))
add('stream', paint(m & ~lady & ~C(3)))
left = np.zeros_like(m)  # what the sun and moon pass behind
for y in range(26, 145):
    xs = np.flatnonzero(C(1)[y])
    left[y, xs[0]:xs[-1] + 1] = True
add('ladyFill', paint(left, (242, 238, 230)))

# 5. The mountain pavilion (uncertainty)
m = load('12-mountain-pavilion.png', 5.25)
lab, C = parts(m)
yy, xx = np.mgrid[:m.shape[0], :m.shape[1]]
pav = m & (xx >= 44) & (xx <= 55) & (yy >= 66) & (yy <= 72)
pine = m & (xx >= 15) & (xx <= 28) & (yy >= 55) & (yy <= 61)
hill = over(over(paint(m), paint(pav, RED)), paint(pine, GREEN))
add('hill', hill)
fillm = rows_filled(m & (yy < 85) & ~pine)
add('hillFill', paint(fillm, (242, 238, 230)))
add('window', paint((xx >= 48) & (xx <= 50) & (yy >= 70) & (yy <= 72), GOLD))
im = Image.open(SRC / 'bridge_s.png').convert('RGBA')
br = np.asarray(im)[:, :36].copy()
br[..., 3] = np.where(br[..., 3] > 100, 255, 0)
br[br[..., 3] > 0, :3] = INK
add('bridge', br)

# 6. The traveller on the mountain path (feeling behind)
m = load('05-traveller-original.jpg', 4, 1024)
lab, C = parts(m)
yy, xx = np.mgrid[:256, :256]
man = C(12) & (xx >= 88) & (xx <= 106) & (yy >= 158) & (yy <= 188) & ~((xx >= 105) & (yy >= 175) & (yy <= 177))
base = paint(m & ~man & ~C(6))
edge = Image.new('1', (256, 256))
ImageDraw.Draw(edge).line([(87, 182), (107, 176)], fill=1, width=2)  # the path edge behind him
base = over(paint(np.asarray(edge)), base)
for cx, cy, r in ((48, 82, 2), (46, 90, 3), (61, 79, 2), (69, 85, 2), (69, 101, 5), (63, 121, 5), (79, 119, 5), (100, 126, 3),
                  (102, 138, 3), (110, 137, 3), (84, 143, 6), (59, 147, 2), (65, 149, 3), (35, 99, 2), (35, 109, 3), (26, 137, 3)):
    spot = (np.hypot(xx - cx, yy - cy) <= r) & (C(7) | C(9) | C(15) | C(25) | C(26) | C(28))
    base = over(base, paint(spot, RED))
add('climb', base)
add('manFill', paint(nd.binary_fill_holes(nd.binary_closing(np.pad(man, 4), np.ones((4, 4))))[4:-4, 4:-4] & (xx < 102), (242, 238, 230)))
add('man', paint(man))
bird = paint(C(6))
add('bird0', bird)
add('bird1', squash(bird, yy <= 61, 62, -.6))

# atlas
W = 400
x = y = h = 0
pos = {}
for k, (im, ox, oy) in sorted(layers.items(), key=lambda kv: -kv[1][0].height):
    if x + im.width > W:
        x, y, h = 0, y + h + 1, 0
    pos[k] = (x, y)
    x, h = x + im.width + 1, max(h, im.height)
sheet = Image.new('RGBA', (W, y + h))
for k, p in pos.items():
    sheet.paste(layers[k][0], p)
sheet.quantize(32).save(ROOT / 'public/img/sayings/atlas.png')
table = {k: [*pos[k], im.width, im.height, ox, oy] for k, (im, ox, oy) in layers.items()}
(ROOT / 'public/js/sayings-art.js').write_text(
    '// Made by tools/sayings/art.py. name: [x, y, w, h in atlas.png, x, y in the original drawing]\n'
    'export const ART = {\n' + ''.join(f'  {k}: {json.dumps(v)},\n' for k, v in table.items()) + '};\n')
print(len(layers), 'layers', sheet.size)
