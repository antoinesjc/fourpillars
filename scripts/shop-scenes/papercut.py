"""Shop photos for the paper-cut merch, on the site's grey paper hills instead of the rice
paper and pixel bamboo of build.py (whose cut-outs, shadows and print warps it reuses).

Tees, the tote, the print and the animal mug are the blank product photos with the print file
on them. The dragon mug, hoodies, caps, crewnecks, phone cases, socks, stickers and cards are
Printify's own photos of the real products (blanks/mug-paperdragon.png,
made/<product>-paper<name>-<colour>.jpg). Backdrops: motifs/papercut-*.jpg, from
tools/papercut/merch.mjs.

Writes public/merch/scene/v1/<design>/<product>-<colour>.jpg (1200 x 1200).

Run:  python3 scripts/shop-scenes/papercut.py [design ...] [--product ...]     (same needs as build.py)
"""
import os, sys
import numpy as np
from PIL import Image
import build as B

B.PAPER = np.array([239, 238, 234], np.float32)
MOTIFS = os.path.join(B.HERE, 'motifs')
# What each design is sold on (src/shop/fixed.js PAPER).
PRODUCTS = {
    'paper-dragon': ['tee', 'hoodie', 'print', 'mug'], 'paper-twelve': ['tee', 'tote', 'print', 'sticker'],
    'paper-cloud': ['tee', 'tote'], 'paper-gate': ['tee', 'hoodie'], 'paper-lionhead': ['tee', 'hoodie'],
    **{f'paperanimal-{a}': ['tee', 'tote', 'print', 'mug', 'cap', 'crew', 'phone', 'socks'] + (['card'] if a == 'goat' else []) for a in B.ANIMALS},
}
TABLE = ('mug', 'cap', 'card')     # these stand on something; the rest hang in front of the hills


def backdrop(name):
    return np.asarray(Image.open(os.path.join(MOTIFS, f'papercut-{name}.jpg')).convert('RGB')).astype(np.float32)


def save(img, design, name):
    out = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).resize((B.OUT_PX, B.OUT_PX), Image.LANCZOS)
    path = os.path.join(B.OUT, design, name)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    out.save(path, quality=86, optimize=True, progressive=True)
    print(path)


def scene(design, product, colour):
    img = backdrop('table' if product in TABLE else 'hills')
    if product == 'print':
        B.hang_print(img, design, np.random.default_rng(7))
    elif product in B.MADE:
        made = design.replace('paperanimal-', 'paper').replace('paper-', 'paper')
        B.place_product(img, design, product, colour, B.MADE[product], layer=B.made_layer(product, made, colour))
    else:
        cfg = B.SCENES[(product, colour)]
        real = (design, product) == ('paper-dragon', 'mug')
        layer = B.product_layer(design, product, colour, 'mug-paperdragon' if real else cfg['photo'], opaque=not real and product != 'tote', printed=real)   # no white ink on the tote
        B.place_product(img, design, product, colour, cfg, layer=layer)
    save(img, design, f'{product}-{colour}.jpg')


def main(designs, only=None):
    for design in designs:
        for product in PRODUCTS[design]:
            if only and product not in only: continue
            colours = B.MADE[product]['colours'] if product in B.MADE else [c for p, c in B.SCENES if p == product]
            for colour in colours:
                scene(design, product, colour)


if __name__ == '__main__':
    args = sys.argv[1:]
    only = [a[2:] for a in args if a.startswith('--')]           # e.g. --cap --socks
    main([a for a in args if not a.startswith('--')] or list(PRODUCTS), only)
