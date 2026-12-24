#!/usr/bin/env python3
"""Pages now use Archivo (public/css/paper.css). Only --tc is still in use: it refreshes the Chinese body subset.

History: swap the hard-to-read pixel text fonts for readable ones, keep the pixel look.

Rules (Antoine picked Option A, Dec 2026):
  VT323 body text        -> 'FP Body' (self-hosted Space Grotesk with size-adjust 75%,
                            so every size written for VT323 still fits)
  Silkscreen < 16px      -> Space Grotesk 600, uppercase, letter-spaced (labels, tags)
  Silkscreen >= 16px     -> Pixelify Sans 600, +3px (buttons and CTAs stay pixel)
  DotGothic16 <= 20px    -> Noto Sans TC 500 (small Chinese); bigger characters stay pixel
  Pixelify Sans headings, motifs, logo: unchanged.

The Chinese characters in body text come from public/fonts/fp-body-tc-400.woff2, a Noto Sans TC
subset of every Chinese character in the repo (Google Fonts css2 API with &text=...). Characters
outside it still show, just from the full Noto Sans TC at a slightly bigger size. To refresh it after
adding new Chinese text: python3 tools/fonts/readable.py --tc  (needs network to fonts.googleapis.com)

Idempotent: run it again after merging other branches that add pages:
  python3 tools/fonts/readable.py
"""
import re, glob, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
BODY = "'FP Body', 'Noto Sans TC', sans-serif"
LABEL = "'Space Grotesk', 'Noto Sans TC', sans-serif"
CJK = "'Noto Sans TC', sans-serif"
PIXEL = "'FP Five', 'Pixelify Sans', monospace"
FAM = re.compile(r"font-family:\s*'(VT323|Silkscreen|DotGothic16)'\s*,\s*(?:monospace|sans-serif)")
SIZE = re.compile(r"font-size:\s*(\d+)px")


def has(prop, s):
    return re.search(r'(^|;|\s)' + prop + r'\s*:', s) is not None


def fix_block(s, compact, selector=''):
    """s is a list of declarations (inline style or a CSS rule body)."""
    sep = ';' if compact else '; '
    colon = ':' if compact else ': '
    m = FAM.search(s)
    sz = SIZE.search(s)
    size = int(sz.group(1)) if sz else None

    def add(s, prop, val):
        if has(prop, s):
            return s
        return s.rstrip('; ') + sep + prop + colon + val

    def setsize(s, n):
        return SIZE.sub(lambda _: 'font-size' + colon + f'{n}px', s, count=1)

    def fam(s, f):
        return FAM.sub(lambda _: 'font-family' + colon + f, s, count=1)

    if not m:
        # rules that only size .cjk text: small -> readable Chinese, big -> keep the pixel face
        if '.cjk' in selector and size is not None and 'font-family' not in s:
            s = add(s, 'font-family', CJK if size <= 20 else "'DotGothic16',sans-serif")
        return s
    if selector.strip().split('\n')[-1].strip() == '.cjk' and m.group(1) == 'DotGothic16':
        # inline Chinese inside body text follows the body font (same 75% sizing)
        return fam(s, BODY)
    f = m.group(1)
    if f == 'VT323':
        return fam(s, BODY)
    if f == 'Silkscreen':
        if size is not None and size >= 16:
            s = setsize(fam(s, PIXEL), size + 3)
            return add(s, 'font-weight', '600')
        s = fam(s, LABEL)
        if size is not None and size < 12:
            s = setsize(s, 12)
        s = add(s, 'font-weight', '600')
        s = add(s, 'letter-spacing', '.06em')
        return add(s, 'text-transform', 'uppercase')
    if f == 'DotGothic16':
        if size is not None and size <= 20:
            s = fam(s, CJK)
            return add(s, 'font-weight', '500')
    return s


def fix_text(t, path):
    css = path.endswith('.css')
    if css:
        t = re.sub(r'([^{}]*)\{([^{}]*)\}', lambda m: m.group(1) + '{' + fix_block(m.group(2), True, m.group(1)) + '}', t)
    else:
        t = re.sub(r'style="([^"]*)"', lambda m: 'style="' + fix_block(m.group(1), False) + '"', t)
        # footer seal 四柱 and inline Chinese inside small JS-rendered text
        t = t.replace("""<span style="font-family: 'DotGothic16', sans-serif">四柱</span>""",
                      f"""<span style="font-family: {CJK}">四柱</span>""")
        if path.endswith('.js'):
            t = t.replace("font-family: 'DotGothic16', sans-serif; font-weight: 400", f"font-family: {CJK}; font-weight: 500")
            t = t.replace("""class="cjk" style="font-family: 'DotGothic16', sans-serif\"""", f"""class="cjk" style="font-family: {CJK}\"""")
        # Google Fonts: drop the two pixel text fonts, add readable Chinese
        t = t.replace('family=VT323&amp;family=Silkscreen&amp;', 'family=Noto+Sans+TC:wght@400;500&amp;')
    return t


def refresh_tc():
    import urllib.request, urllib.parse
    chars = set()
    for pat in ('public/**/*', 'src/**/*', 'data/**/*', 'tools/zodiac/*'):
        for f in glob.glob(os.path.join(ROOT, pat), recursive=True):
            if f.endswith('.woff2') or os.path.isdir(f):
                continue
            try:
                chars |= set(re.findall(r'[\u2e80-\u9fff\u3000-\u303f\uff00-\uffef]', open(f, encoding='utf-8').read()))
            except (UnicodeDecodeError, OSError):
                pass
    ua = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36'}
    for w in (400,):
        q = urllib.parse.urlencode({'family': f'Noto Sans TC:wght@{w}', 'text': ''.join(sorted(chars))})
        css = urllib.request.urlopen(urllib.request.Request('https://fonts.googleapis.com/css2?' + q, headers=ua)).read().decode()
        url = re.search(r'url\((https://[^)]+)\)', css).group(1)
        data = urllib.request.urlopen(urllib.request.Request(url, headers=ua)).read()
        open(os.path.join(ROOT, f'public/fonts/fp-body-tc-{w}.woff2'), 'wb').write(data)
    print(f'Chinese subset refreshed: {len(chars)} characters')


def main():
    if '--tc' in sys.argv:
        refresh_tc()
    files = [f for f in glob.glob(os.path.join(ROOT, 'public/**/*'), recursive=True)
             if f.endswith(('.html', '.css', '.js'))]
    files += glob.glob(os.path.join(ROOT, 'tools/zodiac/*.html'))
    changed = 0
    for f in files:
        t = open(f, encoding='utf-8').read()
        n = fix_text(t, f)
        if n != t:
            open(f, 'w', encoding='utf-8').write(n)
            changed += 1
            print('updated', os.path.relpath(f, ROOT))
    left = [os.path.relpath(f, ROOT) for f in files if re.search(r"VT323|Silkscreen", open(f, encoding='utf-8').read())]
    print(f'{changed} files changed')
    if left:
        print('still mentions VT323/Silkscreen:', *left, sep='\n  ')


if __name__ == '__main__':
    main()
