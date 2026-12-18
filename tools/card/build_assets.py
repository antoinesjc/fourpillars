"""Builds src/card/assets.js: the pixel art, mountains and font bitmaps the share cards are drawn from.

    python3 tools/card/build_assets.py

The Worker draws cards without canvas or wasm (src/card/render.js), so everything it needs is
pre-rasterised here: the ten Day Master illustrations (from tools/blog/dm_art.py, first animation
frame), the pixel mountains under the blog heroes, and each font at the exact sizes the cards use.
Fonts (all SIL OFL 1.1) are downloaded from github.com/google/fonts into tools/card/.fonts/.
"""
import base64
import json
import pathlib
import re
import sys
import urllib.request
import zlib

from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tools' / 'blog'))
import dm_art  # noqa: E402

CACHE = pathlib.Path(__file__).parent / '.fonts'
FONT_URLS = {
    'pixelify': 'ofl/pixelifysans/PixelifySans%5Bwght%5D.ttf',
    'grotesk': 'ofl/spacegrotesk/SpaceGrotesk%5Bwght%5D.ttf',
    'garamond': 'ofl/ebgaramond/EBGaramond-Italic%5Bwght%5D.ttf',
    'dot': 'ofl/dotgothic16/DotGothic16-Regular.ttf',
    'tiny5': 'https://fonts.gstatic.com/s/tiny5/v4/KFPmCnmCvdGT7gY17YjFsqU5P8HylYh0cHNgqfzNZyHYWuYMFEKbbJNjBFkz328200F85S8o1EvtViA7-Im-3J_pQp09C2aSrrZTwwU.ttf',
}
# Pixelify Sans draws 5 like an S (Antoine, Dec 2026): its 5 comes from Tiny5 instead, scaled to
# Pixelify's digit height and centred in Pixelify's advance (same swap as 'FP Five' in site.css).
FIVE_FROM = {'pixelify': 'tiny5'}

LATIN = ''.join(chr(c) for c in range(32, 127)) + '·–—‘’“”…éèǎǐǔǒāáàěēīíìōóòūúùǚüǜ★→'
STEMS, BRANCHES = '甲乙丙丁戊己庚辛壬癸', '子丑寅卯辰巳午未申酉戌亥'
CJK = '?' + STEMS + BRANCHES + '年月日時木火土金水比肩劫財财食神傷伤官偏正七殺杀印'

# key: (font, weight, size px, charset). Sizes are the ones src/card/render.js lays out with.
FACES = {
    'title': ('pixelify', 600, 84, LATIN),
    'numeral': ('pixelify', 600, 54, LATIN),
    'big': ('pixelify', 600, 64, LATIN),
    'url': ('pixelify', 500, 38, LATIN),
    'pix': ('pixelify', 500, 30, LATIN),
    'caps': ('grotesk', 600, 24, LATIN),
    'small': ('grotesk', 600, 20, LATIN),
    'body': ('grotesk', 500, 32, LATIN),
    'text': ('grotesk', 400, 28, LATIN),
    'quote': ('garamond', 500, 40, LATIN),
    'stem': ('dot', 400, 60, CJK),
    'cjk': ('dot', 400, 44, CJK),
    'cjks': ('dot', 400, 30, CJK),
    # Landscape, chart and poster designs.
    'huge': ('pixelify', 600, 132, LATIN),
    'poster': ('pixelify', 600, 116, LATIN),
    'name': ('pixelify', 600, 96, LATIN),
    'sub': ('pixelify', 500, 72, LATIN),
    'pix44': ('pixelify', 500, 44, LATIN),
    'pix40': ('pixelify', 400, 40, LATIN),
    'pix34': ('pixelify', 500, 34, LATIN),
    'logo': ('grotesk', 700, 26, LATIN),
    'caps22': ('grotesk', 600, 22, LATIN),
    'caps18': ('grotesk', 600, 18, LATIN),
    'body34': ('grotesk', 500, 34, LATIN),
    'line': ('grotesk', 400, 40, LATIN),
    # DotGothic16 on its own 16 px grid, thresholded: drawn scaled up for big crisp pixel characters.
    'dot16': ('dot', 400, 16, CJK),
}
SHARP = {'dot16'}
# Print files (src/card/print.js) draw the tarot card at 3x: these faces also get a '<key>@3'
# bitmap at three times the size, so text stays sharp on paper.
HIRES = {3: ['title', 'big', 'numeral', 'caps', 'quote', 'small', 'stem', 'cjk', 'logo']}


def font_path(name):
    CACHE.mkdir(exist_ok=True)
    p = CACHE / f'{name}.ttf'
    if not p.exists():
        url = FONT_URLS[name] if FONT_URLS[name].startswith('https:') else 'https://raw.githubusercontent.com/google/fonts/main/' + FONT_URLS[name]
        p.write_bytes(urllib.request.urlopen(url).read())
    return p


def five_font(name, f, weight):
    """The FIVE_FROM font at the size where its 5 is as tall as this font's 4."""
    target = f.getbbox('4', anchor='ls')
    th = target[3] - target[1]
    path = str(font_path(FIVE_FROM[name]))
    size = f.size
    for _ in range(4):
        g = ImageFont.truetype(path, size)
        b = g.getbbox('5', anchor='ls')
        size = max(1, round(size * th / (b[3] - b[1])))
    return ImageFont.truetype(path, size)


def face(key, k=1):
    name, weight, size, chars = FACES[key]
    size *= k
    f = ImageFont.truetype(str(font_path(name)), size)
    try:
        f.set_variation_by_axes([weight])
    except OSError:
        pass  # not a variable font
    asc, desc = f.getmetrics()
    glyphs, blob = {}, bytearray()
    for ch in dict.fromkeys(chars):
        if f.getmask(ch).getbbox() is None and ch != ' ' and f.getlength(ch) == 0:
            continue
        adv = round(f.getlength(ch), 2)
        box = f.getbbox(ch, anchor='ls')  # relative to the baseline
        if box[2] <= box[0] or box[3] <= box[1]:
            glyphs[ch] = [adv, 0, 0, 0, 0, 0]
            continue
        gf = f
        if ch == '5' and name in FIVE_FROM:
            gf = five_font(name, f, weight)
            b5 = gf.getbbox('5', anchor='ls')
            dx = round((adv - (b5[2] - b5[0])) / 2) - b5[0]
            box = (b5[0] + dx, b5[1], b5[2] + dx, b5[3])
        w, h = box[2] - box[0], box[3] - box[1]
        im = Image.new('L', (w, h), 0)
        ImageDraw.Draw(im).text((-box[0], -box[1]), ch, font=gf, fill=255, anchor='ls')
        if key in SHARP:
            im = im.point(lambda v: 255 if v >= 128 else 0)
        glyphs[ch] = [adv, box[0], box[1], w, h, len(blob)]
        blob += im.tobytes()
    return {'size': size, 'asc': asc, 'desc': desc, 'glyphs': glyphs,
            'data': base64.b64encode(zlib.compress(bytes(blob), 9)).decode()}


def runs(cells):
    """{(x, y): colour} -> {colour: [x, y, len, ...]} horizontal runs."""
    by = {}
    for (x, y), c in cells.items():
        by.setdefault(c, set()).add((x, y))
    out = {}
    for c, pts in sorted(by.items()):
        flat = []
        for y in sorted({p[1] for p in pts}):
            xs = sorted(p[0] for p in pts if p[1] == y)
            i = 0
            while i < len(xs):
                s = xs[i]
                while i + 1 < len(xs) and xs[i + 1] == xs[i] + 1:
                    i += 1
                flat += [s, y, xs[i] - s + 1]
                i += 1
        out[c] = flat
    return out


def art(stem):
    a = dm_art.ART[stem]()
    cells = dict(a.base)
    if a.frames:
        cells.update(a.frames[0])
    layers = [{'x': 0, 'y': 0, 'w': a.w, 'h': a.h, 'runs': runs(cells)}]
    if stem == '丙':  # rays behind the sun, positioned as on the blog hero
        r = dm_art.bing_rays()
        rc = dict(r.base)
        if r.frames:
            rc.update(r.frames[0])
        layers = [{'x': -95, 'y': -88, 'w': r.w, 'h': r.h, 'runs': runs(rc)}] + layers
    return {'w': a.w, 'h': a.h, 'layers': layers}


def mountains():
    html = (ROOT / 'public' / 'blog' / 'yang-wood-day-master.html').read_text()
    i = html.find('Pixel ink-wash mountains')
    svgs = re.findall(r'<svg class="px px-scroll" viewBox="0 0 (\d+) (\d+)".*?</svg>', html[i:i + 60000], re.S)[:3]
    blocks = re.findall(r'<svg class="px px-scroll".*?</svg>', html[i:i + 60000], re.S)[:3]
    out = []
    for (w, h), svg in zip(svgs, blocks):
        cells = {}
        for d, fill in re.findall(r'<path d="([^"]+)" fill="([^"]+)"', svg):
            for x, y, n in re.findall(r'M(\d+) (\d+)h(\d+)v1h-\d+z', d):
                for k in range(int(n)):
                    cells[(int(x) + k, int(y))] = fill
        out.append({'w': int(w), 'h': int(h), 'runs': runs(cells)})
    return out


def main():
    data = {
        'art': {s: art(s) for s in STEMS},
        'mountains': mountains(),
        'fonts': {**{k: face(k) for k in FACES},
                  **{f'{k}@{n}': face(k, n) for n, keys in HIRES.items() for k in keys}},
    }
    js = ('// Generated by tools/card/build_assets.py. Do not edit.\n'
          '// Pixel art from tools/blog/dm_art.py; font bitmaps from Pixelify Sans, Space Grotesk, EB Garamond\n'
          '// and DotGothic16 (all SIL Open Font License 1.1).\n'
          f'export const CARD_ASSETS = {json.dumps(data, ensure_ascii=False, separators=(",", ":"))};\n')
    out = ROOT / 'src' / 'card' / 'assets.js'
    out.parent.mkdir(exist_ok=True)
    out.write_text(js)
    print(out, len(js.encode()) // 1024, 'KB')


if __name__ == '__main__':
    main()
