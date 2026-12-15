"""Print and embroidery files for the motif designs: one of Antoine's own pixel motifs on
its own, with no character, laid out like the single-animal designs.

  motif-cloud     his swirl cloud (scripts/motifs/cloud.png, black pixels on transparent)
  motif-gate      the temple gate (paifang) from icon set 2
  motif-lionhead  the lion-dance head from icon set 2

Static print files in public/merch/print/v1/motif-<name>/, only for the products each motif
is sold on (MOTIFS here and in src/shop/fixed.js); hoodie files go to .../v1/more/.

Run: python3 scripts/build-motif-merch.py
"""
import os
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'public/merch/print/v1')
DARK, LIGHT = (0x1A, 0x1A, 0x18), (0xEC, 0xE7, 0xDC)   # same inks as build-fixed-merch.py
MOTIFS = {'cloud': ['tee', 'tote'], 'gate': ['tee', 'hoodie'], 'lionhead': ['tee', 'hoodie']}
# Square-ish motifs are drawn a little narrower so they take about the same room as the cloud.
CELLS = {'cloud': 17, 'gate': 14, 'lionhead': 13}


def stamp(W, H, mask, width, cy, ink):
    """The motif `width` px wide (nearest-neighbour, so pixels stay square), centred at cy."""
    h = round(width * mask.size[1] / mask.size[0])
    m = mask.resize((round(width), h), Image.NEAREST)
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    im.paste(Image.new('RGBA', m.size, ink + (255,)), (round((W - m.size[0]) / 2), round(cy - h / 2)), m)
    return im


def build(name, products):
    mask = Image.open(os.path.join(ROOT, 'scripts/motifs', f'{name}.png')).getchannel('A')
    d = os.path.join(OUT, f'motif-{name}')
    os.makedirs(d, exist_ok=True)
    # tee chest and tote front: same cell size and centre line as the animal designs
    if 'tee' in products:
        stamp(3745, 4248, mask, 3745 / 46 * CELLS[name], 4248 * 0.27, DARK).save(f'{d}/tee-ivory.png', optimize=True)
        stamp(3745, 4248, mask, 3745 / 46 * CELLS[name], 4248 * 0.27, LIGHT).save(f'{d}/tee-black.png', optimize=True)
    if 'tote' in products:
        stamp(3000, 3600, mask, 3000 / 31 * CELLS[name], 3600 * 0.47, DARK).save(f'{d}/tote-natural.png', optimize=True)
    # hoodie front (Gildan 18500, L-3XL area 3531 x 2352; smaller sizes share its shape):
    # 80% of the area's height. Uploaded to Printify once and baked into the hoodie product
    # for this motif (src/shop/made.js), so it lives with the other made-piece files.
    if 'hoodie' in products:
        W, H = 3531, 2352
        w = H * 0.80 * mask.size[0] / mask.size[1]
        for colour, ink in (('black', LIGHT), ('sand', DARK)):
            stamp(W, H, mask, w, H / 2, ink).save(os.path.join(OUT, 'more', f'hoodie-{name}-{colour}.png'), optimize=True)


if __name__ == '__main__':
    for n, products in MOTIFS.items(): build(n, products)
