"""Print files for the fixed (non-personalised) merch on the homepage.

Two designs, drawn from Antoine's 12 pixel animals (src/design/animals.js grids, copied
in public/merch/animals.json) and Noto Serif TC:
  twelve        all twelve animals, each with its character under it
  animal-<name> one animal with its character under it
Output: public/merch/print/v1/<design>/<product>-<colour>[-<size>].png, one ink colour
on transparent, at the size of each product's print area (same canvases as the
personalised Zodiac Collection, plus the tote).

Run:  python3 scripts/build-fixed-merch.py /path/to/NotoSerifTC-Regular.ttf [/path/to/Montserrat-Light.ttf]
Art prints carry the small Four Pillars mark at the bottom; the mug is one motif per side.
"""
import json, os, sys
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONT = sys.argv[1]
MONT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(FONT), 'mont300.ttf')
GRIDS = json.load(open(os.path.join(ROOT, 'public/merch/animals.json')))
ORDER = ['rat', 'ox', 'tiger', 'rabbit', 'dragon', 'snake', 'horse', 'goat', 'monkey', 'rooster', 'dog', 'pig']
ZH = dict(zip(ORDER, '鼠牛虎兔龍蛇馬羊猴雞狗豬'))
OUT = os.path.join(ROOT, 'public/merch/print/v1')
# Centre of each side of the mug as Printify's photos show it (handle at the seam):
# measured on real Printify renders, slightly outside the halves' centres.
FACES = (0.21, 0.79)
DARK, LIGHT = '#1A1A18', '#ECE7DC'

# product -> list of (file suffix, canvas w, h, ink)
CANVASES = {
    'tee': [('ivory', 3745, 4248, DARK), ('black', 3745, 4248, LIGHT)],
    'print': [('paper-12x16', 4320, 5760, DARK), ('paper-16x20', 4800, 6000, DARK)],
    'tote': [('natural', 3000, 3600, DARK)],
    'mug': [('white', 4950, 2310, DARK)],
}


def box(g):
    xs = [x for r in g for x, c in enumerate(r) if c == '#']
    ys = [y for y, r in enumerate(g) if '#' in r]
    return min(xs), min(ys), max(xs) + 1, max(ys) + 1


def draw_animal(d, name, cx, top, cell, ink):
    """Animal centred on cx, ink top at `top`. Returns the ink height."""
    g = GRIDS[name]
    x0, y0, x1, y1 = box(g)
    left = round(cx - (x1 - x0) * cell / 2)
    for y, row in enumerate(g):
        for x, c in enumerate(row):
            if c == '#':
                X = left + round((x - x0) * cell)
                Y = round(top + (y - y0) * cell)
                d.rectangle([X, Y, left + round((x - x0 + 1) * cell) - 1, round(top + (y - y0 + 1) * cell) - 1], fill=ink)
    return (y1 - y0) * cell


def draw_char(d, ch, cx, top, em, ink):
    f = ImageFont.truetype(FONT, round(em))
    b = d.textbbox((0, 0), ch, font=f)
    d.text((cx - (b[0] + b[2]) / 2, top - b[1]), ch, font=f, fill=ink)
    return b[3] - b[1]


def tile(d, name, cx, top, cell, ink, gap=2.4, em=3.9):
    """One animal with its character under it; animals share a 12-cell-tall slot."""
    h = draw_animal(d, name, cx, top + (12 * cell - box_h(name) * cell), cell, ink)
    draw_char(d, ZH[name], cx, top + 12 * cell + gap * cell, em * cell, ink)


def box_h(name):
    x0, y0, x1, y1 = box(GRIDS[name])
    return y1 - y0


def single(W, H, name, ink, cell, cy, em=4.2, gap=2.8):
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    ah = box_h(name) * cell
    block = ah + gap * cell + em * cell * 0.9
    top = cy - block / 2
    draw_animal(d, name, W / 2, top, cell, ink)
    draw_char(d, ZH[name], W / 2, top + ah + gap * cell, em * cell, ink)
    return im


def grid(d, names, cols, cx, cy, cell, ink, pitch_x=22, pitch_y=24):
    rows = (len(names) + cols - 1) // cols
    block_h = (rows - 1) * pitch_y * cell + 12 * cell + 2.4 * cell + 3.9 * cell * 0.9
    top = cy - block_h / 2
    for i, n in enumerate(names):
        c, r = i % cols, i // cols
        tile(d, n, cx + (c - (cols - 1) / 2) * pitch_x * cell, top + r * pitch_y * cell, cell, ink)


def twelve(W, H, ink, cell, cy):
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    grid(ImageDraw.Draw(im), ORDER, 4, W / 2, cy, cell, ink)
    return im


def logo(im, cx, bottom, height, ink):
    """The Four Pillars mark: four bars (79 x 86 viewBox) then FOUR PILLARS in
    Montserrat Light, wide-tracked like the site header. `height` = bar height."""
    d = ImageDraw.Draw(im)
    k = height / 86
    f = ImageFont.truetype(MONT, round(height * 0.78))
    word = 'FOUR PILLARS'
    track = f.size * 0.24
    widths = [d.textlength(c, font=f) for c in word]
    text_w = sum(widths) + track * (len(word) - 1)
    gap = height * 0.52
    total = 79 * k + gap + text_w
    left = cx - total / 2
    top = bottom - height
    for x, y, w, h in ((0, 25, 12, 61), (22, 1, 12, 85), (44, 44, 12, 42), (66, 13, 12, 73)):
        d.rectangle([round(left + x * k), round(top + y * k), round(left + (x + w) * k) - 1, round(top + (y + h) * k) - 1], fill=ink)
    b = d.textbbox((0, 0), 'F', font=f)
    x = left + 79 * k + gap
    ty = top + height / 2 - (b[1] + b[3]) / 2
    for c, w in zip(word, widths):
        d.text((x, ty), c, font=f, fill=ink)
        x += w + track
    return im


def mug_twelve(W, H, ink):
    """Six animals per side, kept narrow so they face the camera rather than wrap
    round the curve (each side is about 150 degrees of the mug)."""
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    cell = H / 96
    for k, fx in enumerate(FACES):
        grid(d, ORDER[k * 6:(k + 1) * 6], 3, W * fx, H * 0.5, cell, ink, pitch_x=20, pitch_y=23)
    return im


def mug_single(W, H, name, ink):
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    # animal centred on each side with its character under it, about 50 degrees wide
    cell = H / 34
    em = 4.2 * cell
    gap = 2.4 * cell
    ah = box_h(name) * cell
    block = ah + gap + em * 0.9
    for fx in FACES:
        top = H / 2 - block / 2
        draw_animal(d, name, W * fx, top, cell, ink)
        draw_char(d, ZH[name], W * fx, top + ah + gap, em, ink)
    return im


def build(design, name=None):
    files = {}
    for product, variants in CANVASES.items():
        for suffix, W, H, ink in variants:
            if product == 'mug' and name is None:
                continue  # mugs carry one animal only
            if product == 'mug':
                im = mug_twelve(W, H, ink) if name is None else mug_single(W, H, name, ink)
            elif product == 'tee':
                im = twelve(W, H, ink, W / 150, H * 0.30) if name is None else single(W, H, name, ink, W / 46, H * 0.27)
            elif product == 'print':
                im = twelve(W, H, ink, W / 112, H * 0.46) if name is None else single(W, H, name, ink, W / 38, H * 0.46)
                logo(im, W / 2, H * 0.935, H * 0.0125, ink)
            else:  # tote
                im = twelve(W, H, ink, W / 100, H * 0.48) if name is None else single(W, H, name, ink, W / 31, H * 0.47)
            path = os.path.join(OUT, design, f'{product}-{suffix}.png')
            os.makedirs(os.path.dirname(path), exist_ok=True)
            # one ink colour: store as palette PNG (alpha only matters) to keep files small
            im.save(path, optimize=True)
            files[f'{product}-{suffix}'] = os.path.getsize(path)
    return files


if __name__ == '__main__':
    total = 0
    total += sum(build('twelve').values())
    for a in ORDER:
        total += sum(build(f'animal-{a}', a).values())
    print('bytes', total)
