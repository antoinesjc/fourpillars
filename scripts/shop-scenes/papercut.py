"""Shop photos for the paper-cut merch, on the site's grey paper hills instead of the rice
paper and pixel bamboo of build.py (whose cut-outs, shadows and print warps it reuses).

Tees and the print are the blank product photos with the print file on them. The mug and
hoodie are Printify's own photos of the real products (blanks/mug-paperdragon.png,
made/hoodie-paperdragon-<colour>.jpg). Backdrops: motifs/papercut-*.jpg, from
tools/papercut/merch.mjs.

Writes public/merch/scene/v1/<design>/<product>-<colour>.jpg (1200 x 1200).

Run:  python3 scripts/shop-scenes/papercut.py [design ...]     (same needs as build.py)
"""
import os, sys
import numpy as np
from PIL import Image
import build as B

B.PAPER = np.array([239, 238, 234], np.float32)
MOTIFS = os.path.join(B.HERE, 'motifs')
DESIGNS = ['paper-dragon'] + [f'paperanimal-{a}' for a in B.ANIMALS]


def backdrop(name):
    return np.asarray(Image.open(os.path.join(MOTIFS, f'papercut-{name}.jpg')).convert('RGB')).astype(np.float32)


def save(img, design, name):
    out = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).resize((B.OUT_PX, B.OUT_PX), Image.LANCZOS)
    path = os.path.join(B.OUT, design, name)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    out.save(path, quality=86, optimize=True, progressive=True)
    print(path)


def main(designs):
    for design in designs:
        for colour in ('ivory', 'black'):
            img, cfg = backdrop('hills'), B.SCENES[('tee', colour)]
            layer = B.product_layer(design, 'tee', colour, cfg['photo'], opaque=True)
            B.place_product(img, design, 'tee', colour, cfg, layer=layer)
            save(img, design, f'tee-{colour}.jpg')
        if design != 'paper-dragon':
            continue
        for colour in ('black', 'sand'):
            img = backdrop('hills')
            B.place_product(img, design, 'hoodie', colour, B.MADE['hoodie'], layer=B.made_layer('hoodie', 'paperdragon', colour))
            save(img, design, f'hoodie-{colour}.jpg')
        img = backdrop('table')
        B.place_product(img, design, 'mug', 'white', B.SCENES[('mug', 'white')], layer=B.product_layer(design, 'mug', 'white', 'mug-paperdragon', printed=True))
        save(img, design, 'mug-white.jpg')
        img = backdrop('hills')
        B.hang_print(img, design, np.random.default_rng(7))
        save(img, design, 'print-paper.jpg')


if __name__ == '__main__':
    main(sys.argv[1:] or DESIGNS)
