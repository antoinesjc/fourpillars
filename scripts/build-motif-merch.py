"""Print and embroidery files for the motif designs: one of Antoine's own pixel motifs on
its own, with no character, laid out like the single-animal designs.

  motif-cloud   his swirl cloud (scripts/motifs/cloud.png, black pixels on transparent)

Sold as tee and tote (static print files, public/merch/print/v1/motif-<name>/) and as an
embroidered cap (public/merch/print/v1/more/emb-<name>-<ink|cream>.png, uploaded to Printify
once and baked into the cap product in src/shop/made.js).

Run: python3 scripts/build-motif-merch.py
"""
import os
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'public/merch/print/v1')
DARK, LIGHT = (0x1A, 0x1A, 0x18), (0xEC, 0xE7, 0xDC)   # same inks as build-fixed-merch.py
INK, CREAM = (0x1A, 0x1A, 0x18), (0xF3, 0xE9, 0xD2)     # same threads as build-more-merch.py
MOTIFS = ['cloud']
WIDTH_CELLS = 17   # a motif is as wide as about 17 animal cells


def stamp(W, H, mask, width, cy, ink):
    """The motif `width` px wide (nearest-neighbour, so pixels stay square), centred at cy."""
    h = round(width * mask.size[1] / mask.size[0])
    m = mask.resize((round(width), h), Image.NEAREST)
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    im.paste(Image.new('RGBA', m.size, ink + (255,)), (round((W - m.size[0]) / 2), round(cy - h / 2)), m)
    return im


def build(name):
    mask = Image.open(os.path.join(ROOT, 'scripts/motifs', f'{name}.png')).getchannel('A')
    d = os.path.join(OUT, f'motif-{name}')
    os.makedirs(d, exist_ok=True)
    # tee chest and tote front: same cell size and centre line as the animal designs
    stamp(3745, 4248, mask, 3745 / 46 * WIDTH_CELLS, 4248 * 0.27, DARK).save(f'{d}/tee-ivory.png', optimize=True)
    stamp(3745, 4248, mask, 3745 / 46 * WIDTH_CELLS, 4248 * 0.27, LIGHT).save(f'{d}/tee-black.png', optimize=True)
    stamp(3000, 3600, mask, 3000 / 31 * WIDTH_CELLS, 3600 * 0.47, DARK).save(f'{d}/tote-natural.png', optimize=True)
    # cap front (1200 x 675): a whole number of px per motif pixel, so the stitches stay even
    k = 600 // mask.size[0]
    for thread, ink in (('ink', INK), ('cream', CREAM)):
        stamp(1200, 675, mask, mask.size[0] * k, 675 / 2, ink).save(os.path.join(OUT, 'more', f'emb-{name}-{thread}.png'), optimize=True)


if __name__ == '__main__':
    for n in MOTIFS: build(n)
