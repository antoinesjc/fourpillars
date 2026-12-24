"""Branded shop photos: each fixed piece on a rice-paper scene.

Printify's own photo of the blank product (blanks/, 1200 x 1200, grabbed from
/api/mockup/...) is cut out of its studio background and laid on a rice-paper sheet
with soft shadows. The real print file is warped onto it with the same homography the
site's gallery uses (public/js/gallery.js). Behind it, Antoine's pixel bamboo forest
and cloud (motifs/) are printed faintly like ink wash, with a small red 四柱 seal.

Made pieces (cap, crewneck, phone case, socks, sticker sheet, cards) are real Printify
products with the art already on them: their photos (made/<product>-<animal>-<colour>.jpg,
cropped from /api/mockup/<product>-<animal>/<colour>/front.jpg) are cut out the same way.

Writes public/merch/scene/v1/<design>/<product>-<colour>.jpg (1200 x 1200).

Run:  python3 scripts/shop-scenes/build.py [design ...]     (needs numpy, scipy, opencv, Pillow)
"""
import os, sys
import numpy as np
import cv2
from PIL import Image
from scipy import ndimage

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(HERE))
PRINTS = os.path.join(REPO, 'public/merch/print/v1')
OUT = os.path.join(REPO, 'public/merch/scene/v1')
S = 2000          # working size; saved at OUT_PX
OUT_PX = 1200
PAPER = np.array([243, 237, 226], np.float32)
WASH = np.array([96, 86, 74], np.float32)      # warm ink-wash grey for the motifs
SEAL = np.array([163, 58, 44], np.float32)     # the site's fire red
# Motif designs (src/shop/fixed.js MOTIFS) and the products each is sold on.
MOTIF_DESIGNS = {'motif-cloud': ['tee', 'tote'], 'motif-gate': ['tee', 'hoodie'], 'motif-lionhead': ['tee', 'hoodie']}
ANIMALS = ['rat', 'ox', 'tiger', 'rabbit', 'dragon', 'snake', 'horse', 'goat', 'monkey', 'rooster', 'dog', 'pig']

# Homographies from public/js/gallery.js (print canvas fractions -> 1200 px photo).
H = {
    'tee': [456.37, 6.03661, 370.529, 0.443796, 529.314, 336.659, 0.000927671, 0.00613779, 1.0],
    'tote': [349.627, 2.65439, 425.036, 0.957602, 421.666, 574.049, 0.00122448, 0.00465412, 1.0],
    'mug': [1213.95, 28.3236, -482.942, 35.1402, 700.925, 217.888, -0.11236, 0.0537397, 1.0],
}

# Outline of the mug on its photo, below the rim (the 'right' mask in public/js/gallery.js).
MUG_BODY = [(246, 0), (784, 0), (784, 907), (749, 972), (716, 983), (682, 992), (649, 998), (615, 1002), (582, 1005), (548, 1006),
            (515, 1006), (481, 1005), (448, 1002), (414, 997), (381, 991), (347, 982), (314, 970), (280, 952), (246, 920)]

# Each scene: product photo, how big and where, shadows, and where the motifs sit.
SCENES = {
    ('tee', 'ivory'): dict(photo='tee-ivory', cx=1000, bottom=1770, height=1480),
    ('tee', 'black'): dict(photo='tee-black', cx=1000, bottom=1770, height=1480),
    ('tote', 'natural'): dict(photo='tote', cx=1000, bottom=1800, height=1640),
    ('mug', 'white'): dict(photo='mug', cx=1040, bottom=1640, height=1080, drop=(34, 30, 34, .28), contact=(12, 10, .5)),
    ('print', 'paper'): dict(),
}
# Made pieces: size (longest side of the product on the 2000 px sheet) and where it stands.
MADE = {
    'cap': dict(colours=['stone', 'white', 'black'], cx=1000, bottom=1560, height=1000, drop=(30, 34, 34, .26), contact=(10, 10, .45), motifs='mug'),
    'crew': dict(colours=['sand', 'white', 'black'], cx=1000, bottom=1800, height=1560, motifs='tee'),
    'hoodie': dict(colours=['black', 'sand'], designs=['motif-gate', 'motif-lionhead'], cx=1000, bottom=1800, height=1560, motifs='tee'),
    'phone': dict(colours=['glossy'], cx=1000, bottom=1780, height=1560, drop=(18, 26, 26, .26), motifs='tote'),
    'socks': dict(colours=['red'], cx=1000, bottom=1800, height=1560, motifs='tee'),
    'sticker': dict(colours=['white'], designs=['twelve'], cx=1000, bottom=1760, height=1480, drop=(14, 22, 22, .22), motifs='print'),
    'card': dict(colours=['red'], designs=['animal-goat'], cx=1000, bottom=1700, height=1300, motifs='mug'),
}
MOTIFS = {   # (kind, x, y, scale, strength, flip)
    'tee': [('bamboo', -140, 1080, 1.35, .13, False), ('cloud', 1500, 170, .95, .2, False)],
    'tote': [('bamboo', -140, 1080, 1.35, .13, False), ('cloud', 1500, 170, .95, .2, False)],
    'mug': [('bamboo', 820, 960, 1.15, .13, True), ('cloud', 170, 230, .9, .2, True)],
    'print': [('bamboo', -180, 1280, 1.2, .12, False), ('bamboo', 1050, 1330, 1.0, .10, True), ('cloud', 110, 330, .8, .2, True)],
}


def mask_png(path):
    a = np.asarray(Image.open(path).convert('L')).astype(np.float32)
    return (a < 128).astype(np.float32)


BAMBOO = mask_png(os.path.join(HERE, 'motifs/bamboo-forest-scene.png'))
CLOUD = mask_png(os.path.join(HERE, 'motifs/cloud.png'))
SEAL_M = np.asarray(Image.open(os.path.join(HERE, 'motifs/seal.png')).convert('L')).astype(np.float32) / 255


def paper_bg(rng):
    """Rice-paper sheet: warm base, soft cloudy density, short fibres, gentle vignette."""
    img = np.ones((S, S, 3), np.float32) * PAPER
    img += cv2.resize(rng.normal(0, 1, (12, 12)).astype(np.float32), (S, S), interpolation=cv2.INTER_CUBIC)[..., None] * 0.9
    img += cv2.GaussianBlur(rng.normal(0, 1, (S, S)).astype(np.float32), (0, 0), 0.8)[..., None] * 2.0
    fib = np.zeros((S, S), np.float32)
    for _ in range(900):
        x, y = rng.uniform(0, S, 2); a = rng.uniform(0, np.pi); ln = rng.uniform(15, 70)
        pts = [(x + np.cos(a) * t + rng.normal(0, 2), y + np.sin(a) * t + rng.normal(0, 2)) for t in np.linspace(0, ln, 6)]
        cv2.polylines(fib, [np.int32(pts)], False, float(rng.choice([-1, 1]) * rng.uniform(.5, 1)), 1, cv2.LINE_AA)
    img += cv2.GaussianBlur(fib, (0, 0), 0.7)[..., None] * 7
    yy, xx = np.mgrid[0:S, 0:S].astype(np.float32) / S
    return img * (1 - 0.07 * (((xx - .5) ** 2 + (yy - .45) ** 2) / .5))[..., None]


def stamp(img, mask, x, y, alpha, color, rng):
    """Lay a 0..1 mask on the paper like ink (multiply), with a slightly uneven take."""
    h, w = mask.shape
    x0, y0, x1, y1 = max(x, 0), max(y, 0), min(x + w, S), min(y + h, S)
    if x1 <= x0 or y1 <= y0: return
    m = mask[y0 - y:y1 - y, x0 - x:x1 - x] * alpha
    m = (m * (0.85 + 0.15 * rng.random(m.shape).astype(np.float32)))[..., None]
    reg = img[y0:y1, x0:x1]
    img[y0:y1, x0:x1] = reg * (1 - m) + (reg * color / 255.0) * m


def motifs(img, product, rng):
    for kind, x, y, sc, k, flip in MOTIFS[product]:
        src = BAMBOO if kind == 'bamboo' else CLOUD
        m = cv2.resize(src, (int(src.shape[1] * sc), int(src.shape[0] * sc)), interpolation=cv2.INTER_NEAREST)
        if flip: m = m[:, ::-1]
        if kind == 'bamboo':          # fade toward the top so it melts into the paper
            m = m * (np.linspace(0.15, 1, m.shape[0], dtype=np.float32) ** 1.4)[:, None]
        stamp(img, m, x, y, k, WASH, rng)


def load_art(design, product, colour, aw=1600):
    name = f'{product}-{colour}.png' if product != 'print' else 'print-paper-12x16.png'
    art = Image.open(os.path.join(PRINTS, design, name)).convert('RGBA')
    ah = round(aw * art.size[1] / art.size[0])
    return np.asarray(art.resize((aw, ah), Image.LANCZOS)).astype(np.float32) / 255


def product_layer(design, product, colour, photo, opaque=False, printed=False):
    """opaque: full-colour art with its own white ink, not a dark ink that soaks in.
    printed: the photo is Printify's own and already shows the art."""
    ph = np.asarray(Image.open(os.path.join(HERE, 'blanks', photo + '.png')).convert('RGB')).astype(np.float32)
    bgc = np.median(np.concatenate([ph[:20, :20].reshape(-1, 3), ph[:20, -20:].reshape(-1, 3)]), 0)
    diff0 = np.abs(ph - bgc).max(-1)
    # the print, warped onto the photo
    art = np.zeros((10, 10, 4), np.float32) if printed else load_art(design, product, colour)
    ah, aw = art.shape[:2]
    if product == 'mug': art[:, :aw // 2, 3] = 0        # this shot shows the right-hand face
    Hm = np.array(H[product], np.float64).reshape(3, 3) @ np.diag([1 / aw, 1 / ah, 1])
    warped = cv2.warpPerspective(art, Hm, (1200, 1200), flags=cv2.INTER_LINEAR)
    a = warped[..., 3:4]
    if product == 'mug' and opaque:                     # art that runs over the whole print area: keep it on the mug
        body = np.zeros((1200, 1200), np.uint8)
        cv2.fillPoly(body, [np.int32(MUG_BODY)], 255, cv2.LINE_AA)
        a = a * (body / np.float32(255))[..., None]
    ink = warped[..., :3] * 255
    if colour == 'black':      # light ink sits on top; keep the cloth's folds in it
        lum = cv2.GaussianBlur(ph.mean(-1), (0, 0), 6)[..., None]
        shade = np.clip(1 + (lum / max(np.median(lum[diff0 > 60]), 1) - 1) * .35, .85, 1.1)
        ph = ph * (1 - a * .9) + ink * shade * a * .9
    elif opaque:
        lum = ph.mean(-1, keepdims=True)
        ph = ph * (1 - a * .97) + ink * np.clip(lum / np.median(lum[540:900, 480:720]), .7, 1.04) * a * .97
    else:                      # dark ink soaks in: multiply
        k = .92 if product in ('tee', 'tote') else 1.0
        ph = ph * (1 - a * k) + ph * (ink / 255.0) * a * k
    ratio = np.clip(ph / bgc, 0, 1.05)
    # cut-out mask
    if colour in ('ivory', 'natural'):     # warm cloth (R > B); studio shadows are neutral
        warm = cv2.medianBlur(np.clip(ph[..., 0] - ph[..., 2], 0, 255).astype(np.uint8), 5)
        m = ndimage.binary_opening((warm > 10) | (a[..., 0] > .5), iterations=2)
        holes = ndimage.binary_fill_holes(m) & ~m
        hl, hn = ndimage.label(holes)          # fill specks, keep the see-through tote handle open
        for i in range(1, hn + 1):
            if (hl == i).sum() < 3000: m |= hl == i
    elif colour == 'black':
        m = ndimage.binary_fill_holes(ndimage.binary_opening(diff0 > 60, iterations=2))
    else:                                  # white mug: cylinder measured on the photo, handle by contrast
        m = np.zeros(diff0.shape, np.uint8)
        cv2.ellipse(m, (533, 247), (298, 60), 0, 0, 360, 1, -1)
        cv2.rectangle(m, (235, 247), (831, 945), 1, -1)
        cv2.ellipse(m, (533, 945), (298, 60), 0, 0, 360, 1, -1)
        hnd = cv2.morphologyEx((diff0 > 5).astype(np.uint8), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (41, 41))).astype(bool); hnd[:, :815] = False; hnd[:300] = False; hnd[920:] = False
        m = m.astype(bool) | ndimage.binary_opening(hnd, iterations=2)
    lab, n = ndimage.label(m)
    if n > 1:
        sizes = ndimage.sum(m, lab, range(1, n + 1)); m = lab == (np.argmax(sizes) + 1)
    ys, xs = np.nonzero(m)
    bbox = (xs.min(), ys.min(), xs.max(), ys.max())
    # the product keeps its own colours inside; its edge is multiplied, so no halo
    core = ndimage.binary_erosion(m, iterations=4 if colour == 'black' else 7)
    soft = cv2.GaussianBlur(core.astype(np.float32), (0, 0), 3.0)
    return ph, ratio, soft, bbox


def cfg_strong(product):
    # pieces whose own colours are neutral (sticker sheet): plain contrast as well
    return product in ('sticker',)


def made_photo(product, animal, colour):
    return np.asarray(Image.open(os.path.join(HERE, 'made', f'{product}-{animal}-{colour}.jpg')).convert('RGB')).astype(np.float32)


def made_layer(product, animal, colour):
    """A made piece's own photo (art already on it), cut out of Printify's studio white."""
    ph = made_photo(product, animal, colour)
    h, w = ph.shape[:2]
    bgc = np.array([251, 255, 255], np.float32)
    if colour != 'black' and 'black' in MADE[product]['colours']:
        # every colour is the same blank in the same shot: cut along the black one's clear outline
        m = made_mask(product, made_photo(product, animal, 'black'), bgc)
    else:
        m = made_mask(product, ph, bgc)
    return finish_made(ph, m, bgc)


def made_mask(product, ph, bgc):
    diff = np.abs(ph - bgc).max(-1)
    # Printify's studio white is a little cyan and its shadows are perfectly neutral grey, while
    # the products (white ones too) are a touch warm: keep what is warm and off-white, or very dark.
    b = cv2.GaussianBlur(ph, (0, 0), 2.5)
    warm = (b[..., 0] - b[..., 2] > 0.9) & (np.abs(b - bgc).max(-1) > 5)
    m = warm | (b.mean(-1) < 80) | (cfg_strong(product) & (diff > 9))
    m = ndimage.binary_opening(cv2.medianBlur(m.astype(np.uint8), 5).astype(bool), iterations=2)
    # white pieces have neutral patches inside: close the outline, then fill it
    ks = 31 if product == "cap" else 9
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (ks, ks))
    m = cv2.morphologyEx(np.pad(m, 40).astype(np.uint8), cv2.MORPH_CLOSE, k)[40:-40, 40:-40].astype(bool)
    m = ndimage.binary_fill_holes(m)
    lab, n = ndimage.label(m)
    if n > 1:                                        # keep the big pieces (two socks), drop specks
        sizes = ndimage.sum(m, lab, range(1, n + 1))
        m = np.isin(lab, 1 + np.nonzero(sizes > sizes.max() * .2)[0])
    return m


def finish_made(ph, m, bgc):
    h, w = ph.shape[:2]
    # pad to a square canvas of studio white so placement works like the 1200 px photos
    side = max(h, w) + 40
    sq = np.ones((side, side, 3), np.float32) * bgc
    mm = np.zeros((side, side), bool)
    oy, ox = (side - h) // 2, (side - w) // 2
    sq[oy:oy + h, ox:ox + w] = ph; mm[oy:oy + h, ox:ox + w] = m
    ratio = np.clip(sq / bgc, 0, 1.05)
    ys, xs = np.nonzero(mm)
    core = ndimage.binary_erosion(mm, iterations=3)
    soft = cv2.GaussianBlur(core.astype(np.float32), (0, 0), 1.6)
    return sq, ratio, soft, (xs.min(), ys.min(), xs.max(), ys.max())


def place_product(img, design, product, colour, cfg, layer=None):
    ph, ratio, soft, (bx0, by0, bx1, by1) = layer or product_layer(design, product, colour, cfg['photo'])
    n0 = ph.shape[0]
    scale = cfg['height'] / max(by1 - by0, (bx1 - bx0) * .9)
    sz = int(n0 * scale)
    ph = cv2.resize(ph, (sz, sz), interpolation=cv2.INTER_AREA)
    ratio = cv2.resize(ratio, (sz, sz), interpolation=cv2.INTER_AREA)
    soft = cv2.resize(soft, (sz, sz), interpolation=cv2.INTER_AREA)
    x = int(cfg['cx'] - (bx0 + bx1) / 2 * scale); y = int(cfg['bottom'] - by1 * scale)
    x0, y0, x1, y1 = max(x, 0), max(y, 0), min(x + sz, S), min(y + sz, S)
    sl = (slice(y0 - y, y1 - y), slice(x0 - x, x1 - x))
    ph, ratio, soft = ph[sl], ratio[sl], soft[sl]
    full = np.zeros((S, S), np.float32); full[y0:y1, x0:x1] = soft
    dx, dy, blur, k = cfg.get('drop', (10, 22, 26, .22))
    sh = cv2.GaussianBlur(np.roll(np.roll(full, dy, 0), dx, 1), (0, 0), blur) * k
    if cfg.get('contact'):
        cdy, csig, k2 = cfg['contact']
        sh = np.maximum(sh, cv2.GaussianBlur(np.roll(full, cdy, 0), (0, 0), csig) * k2)
    img *= (1 - sh)[..., None]
    reg = img[y0:y1, x0:x1]
    s3 = soft[..., None]
    img[y0:y1, x0:x1] = reg * np.minimum(ratio, 1) * (1 - s3) + ph * (PAPER / 255 * 0.08 + 0.92) * s3


def hang_print(img, design, rng, pw=1080, top=300):
    """An unframed matte print hung by two bulldog clips (clips from Printify's photo)."""
    ph_ = 1440
    x0 = (S - pw) // 2
    sh = np.zeros((S, S), np.float32)
    sh[top + 18:top + ph_ + 30, x0 + 14:x0 + pw + 22] = 1
    img *= (1 - cv2.GaussianBlur(sh, (0, 0), 22) * .20)[..., None]
    sheet = np.ones((ph_, pw, 3), np.float32) * np.array([251, 249, 245], np.float32)
    sheet += cv2.GaussianBlur(rng.normal(0, 1, (ph_, pw)).astype(np.float32), (0, 0), .7)[..., None] * 1.6
    gy, gx = np.mgrid[0:ph_, 0:pw].astype(np.float32)
    sheet *= (1 - .035 * (gx / pw + gy / ph_) / 2)[..., None]
    art = Image.open(os.path.join(PRINTS, design, 'print-paper-12x16.png')).convert('RGBA').resize((pw, ph_), Image.LANCZOS)
    a = np.asarray(art).astype(np.float32) / 255
    sheet = sheet * (1 - a[..., 3:]) + sheet * a[..., :3] * a[..., 3:]
    img[top:top + ph_, x0:x0 + pw] = sheet
    photo = np.asarray(Image.open(os.path.join(HERE, 'blanks/print.png')).convert('RGB')).astype(np.float32)
    band = np.clip(photo[:125, 230:970] / np.array([251, 255, 255], np.float32), 0, 1)
    sc = pw / 740
    band = cv2.resize(band, (pw, int(125 * sc)), interpolation=cv2.INTER_AREA)
    band = cv2.GaussianBlur(np.where(band.mean(-1, keepdims=True) < .9, band, 1.0), (0, 0), .6)
    by0 = top - int(107 * sc)
    img[:by0, x0:x0 + pw] *= band[:4].mean(0, keepdims=True)
    img[by0:by0 + band.shape[0], x0:x0 + pw] *= band


def render(design, product, colour):
    rng = np.random.default_rng(7)      # same paper and fibres on every photo
    img = paper_bg(rng)
    motifs(img, product, rng)
    if product == 'print': hang_print(img, design, rng)
    else: place_product(img, design, product, colour, SCENES[(product, colour)])
    stamp(img, SEAL_M, 1762, 1762, .92, SEAL, rng)
    out = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).resize((OUT_PX, OUT_PX), Image.LANCZOS)
    d = os.path.join(OUT, design); os.makedirs(d, exist_ok=True)
    path = os.path.join(d, f'{product}-{colour}.jpg')
    out.save(path, quality=84, optimize=True, progressive=True)
    return path


def render_made(product, design, colour):
    cfg = MADE[product]
    rng = np.random.default_rng(7)
    img = paper_bg(rng)
    motifs(img, cfg['motifs'], rng)
    animal = design.replace('animal-', '').replace('motif-', '')
    place_product(img, design, product, colour, cfg, layer=made_layer(product, animal, colour))
    stamp(img, SEAL_M, 1762, 1762, .92, SEAL, rng)
    out = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).resize((OUT_PX, OUT_PX), Image.LANCZOS)
    d = os.path.join(OUT, design); os.makedirs(d, exist_ok=True)
    path = os.path.join(d, f'{product}-{colour}.jpg')
    out.save(path, quality=84, optimize=True, progressive=True)
    return path


def main(designs, products=None):
    for design in designs:
        for (product, colour) in SCENES:
            if products and product not in products: continue
            if design == 'twelve' and product == 'mug': continue    # mugs are single-animal only
            if design in MOTIF_DESIGNS and product not in MOTIF_DESIGNS[design]: continue
            print(render(design, product, colour))
        for product, cfg in MADE.items():
            if products and product not in products: continue
            if design not in cfg.get('designs', [f'animal-{a}' for a in ANIMALS] + [m for m in MOTIF_DESIGNS if product in MOTIF_DESIGNS[m]]): continue
            for colour in cfg['colours']:
                print(render_made(product, design, colour))


if __name__ == '__main__':
    args = sys.argv[1:]
    only = [a[2:] for a in args if a.startswith('--')]           # e.g. --cap --socks
    designs = [a for a in args if not a.startswith('--')]
    main(designs or ['twelve'] + [f'animal-{a}' for a in ANIMALS] + list(MOTIF_DESIGNS), only or None)
