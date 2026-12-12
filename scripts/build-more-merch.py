"""Print and embroidery files for the second batch of fixed merch. Each file was\nuploaded to Printify once and baked into a product per animal (see src/shop/fixed.js);\norders reference those products, so these files are the source, not served live.

  sticker sheet   all twelve on rice-paper tiles, kiss-cut  (bp 5372, 1750 x 2482)
  new year card   the year's animal in cream on seal red    (bp 1094 5x7, 3075 x 2175 spread)
  cap             one animal, embroidered                  (bp 1447 front, 1200 x 675)
  crewneck        one small animal, embroidered left chest (bp 49 Printful, 1200 x 1200)
  phone case      one animal + character on rice paper      (bp 269, 1201 x 2080)
  socks           本命年 red socks with the animal          (bp 1433, 670 x 2851 per panel)

Run: python3 scripts/build-more-merch.py <NotoSerifTC.ttf> <Montserrat-Light.ttf> <out dir>
"""
import json, os, sys
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SERIF, MONT, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
GRIDS = json.load(open(os.path.join(ROOT, 'public/merch/animals.json')))
ORDER = ['rat', 'ox', 'tiger', 'rabbit', 'dragon', 'snake', 'horse', 'goat', 'monkey', 'rooster', 'dog', 'pig']
ZH = dict(zip(ORDER, '鼠牛虎兔龍蛇馬羊猴雞狗豬'))
INK, PAPER, RED, CREAM = '#1A1A18', '#F7F5F0', '#A8322A', '#F3E9D2'
os.makedirs(OUT, exist_ok=True)


def box(g):
    xs = [x for r in g for x, c in enumerate(r) if c == '#']
    ys = [y for y, r in enumerate(g) if '#' in r]
    return min(xs), min(ys), max(xs) + 1, max(ys) + 1


def animal(d, name, cx, top, cell, ink):
    g = GRIDS[name]
    x0, y0, x1, y1 = box(g)
    left = cx - (x1 - x0) * cell / 2
    for y, row in enumerate(g):
        for x, c in enumerate(row):
            if c == '#':
                d.rectangle([round(left + (x - x0) * cell), round(top + (y - y0) * cell),
                             round(left + (x - x0 + 1) * cell) - 1, round(top + (y - y0 + 1) * cell) - 1], fill=ink)
    return (y1 - y0) * cell


def char(d, ch, cx, top, em, ink):
    f = ImageFont.truetype(SERIF, round(em))
    b = d.textbbox((0, 0), ch, font=f)
    d.text((cx - (b[0] + b[2]) / 2, top - b[1]), ch, font=f, fill=ink)


def logo(d, cx, bottom, height, ink):
    k = height / 86
    f = ImageFont.truetype(MONT, round(height * 0.78))
    word, track = 'FOUR PILLARS', round(height * 0.78) * 0.24
    ws = [d.textlength(c, font=f) for c in word]
    total = 79 * k + height * 0.52 + sum(ws) + track * (len(word) - 1)
    left, top = cx - total / 2, bottom - height
    for x, y, w, h in ((0, 25, 12, 61), (22, 1, 12, 85), (44, 44, 12, 42), (66, 13, 12, 73)):
        d.rectangle([round(left + x * k), round(top + y * k), round(left + (x + w) * k) - 1, round(top + (y + h) * k) - 1], fill=ink)
    b = d.textbbox((0, 0), 'F', font=f)
    x, ty = left + 79 * k + height * 0.52, top + height / 2 - (b[1] + b[3]) / 2
    for c, w in zip(word, ws):
        d.text((x, ty), c, font=f, fill=ink)
        x += w + track


def tile(d, name, cx, cy, cell, ink):
    """Animal (in a 15-cell slot) with its character under it, centred on (cx, cy)."""
    x0, y0, x1, y1 = box(GRIDS[name])
    ah, em, gap = (y1 - y0) * cell, 4.4 * cell, 2.2 * cell
    top = cy - (15 * cell + gap + em * 0.9) / 2
    animal(d, name, cx, top + 15 * cell - ah, cell, ink)
    char(d, ZH[name], cx, top + 15 * cell + gap, em, ink)


def sticker_sheet():
    W, H = 1750, 2482
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    cols, rows, m = 3, 4, 70
    tw, th = (W - 2 * m) / cols, (H - 2 * m) / rows
    for i, n in enumerate(ORDER):
        c, r = i % cols, i // cols
        x, y = m + c * tw, m + r * th
        d.rounded_rectangle([x + 22, y + 22, x + tw - 22, y + th - 22], radius=46, fill=PAPER)
        tile(d, n, x + tw / 2, y + th / 2, 17, INK)
    im.save(f'{OUT}/sticker-sheet.png')


def card(name='goat', year_zh='丁未'):
    W, H = 3075, 2175  # outside spread: back (left) | front (right)
    im = Image.new('RGB', (W, H), RED)
    d = ImageDraw.Draw(im)
    fx = W * 0.75
    tile(d, name, fx, H * 0.47, 34, CREAM)
    char(d, year_zh, fx, H * 0.80, 90, CREAM)
    logo(d, W * 0.25, H * 0.90, 34, CREAM)
    im.save(f'{OUT}/card-outside.png')
    inside = Image.new('RGB', (W, H), PAPER)
    di = ImageDraw.Draw(inside)
    f = ImageFont.truetype(SERIF, 120)
    txt = '新年快樂'
    b = di.textbbox((0, 0), txt, font=f)
    di.text((W * 0.75 - (b[0] + b[2]) / 2, H * 0.42), txt, font=f, fill=RED)
    inside.save(f'{OUT}/card-inside.png')


def embroidery(name, W, H, cell, ink, fname):
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    x0, y0, x1, y1 = box(GRIDS[name])
    animal(d, name, W / 2, H / 2 - (y1 - y0) * cell / 2, cell, ink)
    im.save(f'{OUT}/{fname}')


def phone(name):
    W, H = 1201, 2080
    im = Image.new('RGB', (W, H), PAPER)
    d = ImageDraw.Draw(im)
    tile(d, name, W / 2, H * 0.56, 30, INK)
    logo(d, W / 2, H * 0.90, 26, INK)
    im.save(f'{OUT}/phone-{name}.png')


def sock(name):
    W, H = 670, 2851  # leg panel; the cuff is at the top
    im = Image.new('RGB', (W, H), RED)
    d = ImageDraw.Draw(im)
    tile(d, name, W / 2, H * 0.22, 19, CREAM)
    for i in range(3):  # small animals running down the leg
        x0, y0, x1, y1 = box(GRIDS[name])
        animal(d, name, W / 2, H * (0.42 + i * 0.13), 9, CREAM)
    im.save(f'{OUT}/sock-{name}.png')


sticker_sheet()
card('goat', '丁未')
for a in ORDER:
    # one embroidery file per thread colour, used on the cap front and the crewneck chest
    embroidery(a, 1200, 675, 26, INK, f'emb-{a}-ink.png')
    embroidery(a, 1200, 675, 26, CREAM, f'emb-{a}-cream.png')
    phone(a)
    sock(a)
print('ok')
