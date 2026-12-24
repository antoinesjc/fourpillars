"""Subset the brush font for the sayings: python3 tools/sayings/font.py  (needs fonts.googleapis.com)

Yuji Boku (Antoine's sayings font) has no 扭 or 內 and draws a few characters the Japanese way, so those
come from LXGW WenKai TC. Writes public/fonts/fp-brush*.woff2 and public/css/brush.css.
"""
import pathlib
import re
import sys
import urllib.parse
import urllib.request

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import data  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parents[2]
SWAP = set('扭內步你絕緣海梅每器煉鍊')  # missing from Yuji Boku, or drawn the Japanese way
chars = set(''.join(''.join(s['zh']) for t in data.TOPICS for s in t['sayings']) + ''.join(t['zh'] for t in data.TOPICS) + '你的一句話成語俗語詩詞經典')
chars |= set(re.findall(r'[\u4e00-\u9fff]', ''.join(re.findall(r'zh: \[[^\]]*\]', (ROOT / 'src/saying.js').read_text()))))
UA = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36'}


def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers=UA)).read()


def subset(family, text, out):
    css = get('https://fonts.googleapis.com/css2?' + urllib.parse.urlencode({'family': family, 'text': ''.join(sorted(text))})).decode()
    (ROOT / 'public/fonts' / out).write_bytes(get(re.search(r'url\((https://[^)]+)\)', css).group(1)))
    return ','.join(f'U+{ord(c):X}' for c in sorted(text))


a = subset('Yuji Boku', chars - SWAP, 'fp-brush.woff2')
b = subset('LXGW WenKai TC:wght@700', chars & SWAP, 'fp-brush-2.woff2')
(ROOT / 'public/css/brush.css').write_text(f'''/* Brush characters for the sayings. Made by tools/sayings/font.py: rerun it after adding a saying. */
@font-face{{font-family:'FP Brush';src:url(/fonts/fp-brush.woff2) format('woff2');font-display:swap;unicode-range:{a}}}
@font-face{{font-family:'FP Brush';src:url(/fonts/fp-brush-2.woff2) format('woff2');font-display:swap;unicode-range:{b}}}
''')
print(len(chars), 'characters,', len(chars & SWAP), 'from the second font')
