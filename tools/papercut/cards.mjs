// Writes src/card/paper-assets.js: the paper-cut pictures and the type of the paper-cut share cards
// (src/card/paper.js). The Worker draws cards without canvas or wasm, so each picture is saved at the
// sizes the cards use and each font as a bitmap per letter.
//
// Run: node tools/papercut/cards.mjs <folder with Archivo.ttf and NotoSansTC.ttf>
//   (both: github.com/google/fonts, OFL. Needs Playwright's Chromium, like build.mjs.)
import { createRequire } from 'node:module';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { make } from './art.mjs';

const { chromium } = createRequire('/')('playwright');
const FONTS = process.argv[2];
if (!FONTS) throw new Error('Give the fonts folder.');

const base = { K: '#17191C', C: '#FFF8EA' };
// The colours of the ten Day Masters on the site (build.mjs).
const wood = { ...base, R: '#2F8F5B', D: '#1C5E3B', G: '#F0B53A' };
const fire = { ...base, R: '#DB472E', D: '#9C2818', G: '#F0B53A' };
const earth = { ...base, R: '#D98E2B', D: '#8F5712', G: '#F8D987' };
const metal = { ...base, R: '#8A959E', D: '#59646D' };
const water = { ...base, R: '#2F6FB0', D: '#1B4575', G: '#BFD9EE' };
const STEMS = { 甲: wood, 乙: wood, 丙: fire, 丁: fire, 戊: earth, 己: earth, 庚: { ...metal, G: '#59646D' }, 辛: { ...metal, G: '#D9DEE2' }, 壬: water, 癸: water };
const BRANCHES = '子丑寅卯辰巳午未申酉戌亥';
const ZH = Object.keys(STEMS).join('') + BRANCHES;

const LATIN = `${Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join('')}·–—‘’“”`;
const HEAD = `ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz .,'’`;
// key: [family, weight, stretch, size, characters]. Chinese is regular weight, never bold (Antoine, Dec 2026);
// only the giant character behind the poster is heavy.
const FACES = {
  'p-huge': ['Archivo', 900, 125, 104, HEAD],
  'p-name': ['Archivo', 900, 125, 84, HEAD],
  'p-sub': ['Archivo', 900, 125, 62, HEAD],
  'p-mid': ['Archivo', 800, 110, 42, LATIN],
  'p-logo': ['Archivo', 900, 125, 30, 'FOURPILAS '],
  'p-caps': ['Archivo', 700, 100, 23, LATIN],
  'p-body': ['Archivo', 700, 100, 34, LATIN],
  'p-line': ['Archivo', 500, 100, 42, LATIN],
  'p-tile': ['Noto', 400, 100, 96, Object.keys(STEMS).join('')],
  'p-zh160': ['Noto', 400, 100, 160, ZH],
  'p-zh68': ['Noto', 400, 100, 68, ZH],
  'p-zh48': ['Noto', 400, 100, 48, ZH],
};

const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent('<body style="margin:0"></body>');
for (const [family, file, desc] of [['Archivo', 'Archivo.ttf', { weight: '100 900', stretch: '62% 125%' }], ['Noto', 'NotoSansTC.ttf', { weight: '100 900' }]]) {
  await page.evaluate(async ([family, data, desc]) => {
    const f = new FontFace(family, `url(data:font/ttf;base64,${data})`, desc);
    document.fonts.add(await f.load());
  }, [family, fs.readFileSync(`${FONTS}/${file}`).toString('base64'), desc]);
}

const pack = (bytes) => zlib.deflateSync(bytes, { level: 9 }).toString('base64');

const fonts = {};
for (const [key, [family, weight, stretch, size, chars]] of Object.entries(FACES)) {
  const f = await page.evaluate(({ family, weight, stretch, size, chars }) => {
    const c = Object.assign(document.createElement('canvas'), { width: size * 2, height: size * 2 });
    const x = c.getContext('2d', { willReadFrequently: true });
    const names = { 100: 'normal', 110: 'semi-expanded', 125: 'expanded' };
    x.font = `${weight} ${size}px ${family}`;
    x.fontStretch = names[stretch];
    x.fontKerning = 'normal';
    const glyphs = {}, blob = [], list = [...new Set(chars)];
    const ox = Math.round(size * 0.4), oy = Math.round(size * 1.4);
    for (const ch of list) {
      x.clearRect(0, 0, c.width, c.height);
      x.fillText(ch, ox, oy);
      const { data } = x.getImageData(0, 0, c.width, c.height);
      let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
      for (let i = 3, n = 0; i < data.length; i += 4, n++) if (data[i]) { const px = n % c.width, py = (n / c.width) | 0; x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py); }
      const adv = +x.measureText(ch).width.toFixed(2);
      if (x1 < 0) { glyphs[ch] = [adv, 0, 0, 0, 0, 0]; continue; }
      glyphs[ch] = [adv, x0 - ox, y0 - oy, x1 - x0 + 1, y1 - y0 + 1, blob.length];
      for (let py = y0; py <= y1; py++) for (let px = x0; px <= x1; px++) blob.push(data[(py * c.width + px) * 4 + 3]);
    }
    const kern = {};
    if (size > 40 && family === 'Archivo') {
      for (const a of list) for (const b of list) {
        if (!/[A-Za-z]/.test(a) || !/[A-Za-z.,’']/.test(b)) continue;
        const k = x.measureText(a + b).width - glyphs[a][0] - glyphs[b][0];
        if (Math.abs(k) > 0.5) kern[a + b] = +k.toFixed(1);
      }
    }
    return { glyphs, kern, blob };
  }, { family, weight, stretch, size, chars });
  fonts[key] = { size, glyphs: f.glyphs, ...(Object.keys(f.kern).length ? { kern: f.kern } : {}), data: pack(Buffer.from(f.blob)) };
}

// A picture as { w, h, colours: [[r, g, b, alpha in eighths]], data: one colour number per pixel }.
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
async function sprite(svg, width, height, palette) {
  await page.setViewportSize({ width, height });
  await page.evaluate((svg) => { document.body.innerHTML = svg; }, svg);
  const png = (await page.screenshot({ omitBackground: true })).toString('base64');
  const rgba = Buffer.from(await page.evaluate(async ([src, w, h]) => {
    const img = new Image(); img.src = `data:image/png;base64,${src}`; await img.decode();
    const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
    const x = c.getContext('2d'); x.drawImage(img, 0, 0);
    let s = ''; const { data } = x.getImageData(0, 0, w, h);
    for (let i = 0; i < data.length; i += 8192) s += String.fromCharCode(...data.subarray(i, i + 8192));
    return btoa(s);
  }, [png, width, height]), 'base64');
  // Flat colours, two steps between each pair (soft inner edges) and each colour half see-through (outer edges).
  const flat = [...new Set(palette)].map(hex);
  const colours = [[0, 0, 0, 0], ...flat.map((c) => [...c, 8])];
  for (const [i, a] of flat.entries()) for (const b of flat.slice(i + 1)) for (const t of [1 / 3, 2 / 3]) colours.push([...a.map((v, k) => Math.round(v + (b[k] - v) * t)), 8]);
  for (const c of flat) for (const a of [2, 4, 6]) colours.push([...c, a]);
  const out = Buffer.alloc(width * height), seen = new Map();
  for (let i = 0; i < out.length; i++) {
    const key = rgba.readUInt32LE(i * 4);
    let v = seen.get(key);
    if (v === undefined) {
      const [r, g, b, a] = rgba.subarray(i * 4, i * 4 + 4);
      let best = Infinity;
      v = 0;
      if (a >= 16) for (const [n, c] of colours.entries()) {
        if (!c[3]) continue;
        const d = (c[0] - r) ** 2 + (c[1] - g) ** 2 + (c[2] - b) ** 2 + ((c[3] * 32 - a) * 2) ** 2;
        if (d < best) { best = d; v = n; }
      }
      seen.set(key, v);
    }
    out[i] = v;
  }
  return { w: width, h: height, colours, data: pack(out) };
}

let seed = 0;
const cut = (inner, box, amount, freq, extra = '') => `<filter id="cut" filterUnits="userSpaceOnUse" x="${box[0]}" y="${box[1]}" width="${box[2]}" height="${box[3]}"><feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="2" seed="${++seed}"/><feDisplacementMap in="SourceGraphic" scale="${amount}" xChannelSelector="R" yChannelSelector="G" result="p"/>${extra}</filter><g filter="url(#cut)">${inner}</g>`;
const svg = (w, h, box, inner) => `<svg xmlns="http://www.w3.org/2000/svg" style="display:block" width="${w}" height="${h}" viewBox="${box.join(' ')}">${inner}</svg>`;

// A Day Master, trimmed to its ink; outline: a white paper edge around it, for dark and coloured backgrounds.
async function dayMaster(stem, size, outline) {
  const palette = STEMS[stem];
  const [w, h, shapes, rough] = make(palette)[`dm-${stem}`];
  const m = outline ? 24 : 6;
  const big = [-60, -60, w + 120, h + 120];
  const edge = outline ? `<feMorphology in="p" operator="dilate" radius="${outline}" result="d"/><feGaussianBlur in="d" stdDeviation="1.6"/><feComponentTransfer><feFuncA type="linear" slope="6" intercept="-2.2"/></feComponentTransfer><feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 1 0" result="e"/><feMerge><feMergeNode in="e"/><feMergeNode in="p"/></feMerge>` : '';
  const inner = cut(shapes, big, rough * 1.6, 0.06, edge).replace('<filter ', '<filter color-interpolation-filters="sRGB" ');
  const box = [-m, -m, w + 2 * m, h + 2 * m];
  const extra = [...shapes.matchAll(/#[0-9A-Fa-f]{6}/g)].map((x) => x[0].toUpperCase());
  return sprite(svg(size, Math.round((size * box[3]) / box[2]), box, inner), size, Math.round((size * box[3]) / box[2]), [...extra, ...(outline ? ['#FFFFFF'] : [])]);
}

const art = {}, sticker = {}, small = {}, giant = {};
for (const stem of Object.keys(STEMS)) {
  art[stem] = await dayMaster(stem, 640, 0);
  sticker[stem] = await dayMaster(stem, 760, 7);
  small[stem] = await dayMaster(stem, 300, 7);
  giant[stem] = await sprite(svg(940, 940, [0, 0, 940, 940], cut(`<text x="470" y="808" font-family="Noto" font-weight="800" font-size="940" text-anchor="middle" fill="#000000">${stem}</text>`, [-60, -60, 1060, 1060], 12, 0.012)), 940, 940, ['#000000']);
}
const disc = await sprite(svg(780, 780, [0, 0, 780, 780], cut('<circle cx="390" cy="390" r="378" fill="#000000"/>', [0, 0, 780, 780], 16, 0.014)), 780, 780, ['#000000']);
const hills = {};
const grey = { ...base, R: '#8C8F92', G: '#D9D8D4', D: '#C9C9C6' };
for (const name of ['hills-back', 'hills-front']) {
  const [w, h, shapes, rough] = make(grey)[name];
  // The left two thirds of the homepage's hills, 1080 wide.
  const box = [30, 0, w * 0.6, h];
  hills[name] = await sprite(svg(1080, Math.round((1080 * h) / box[2]), box, cut(`<g transform="translate(-40,0) scale(1.05,1.06)">${shapes}</g>`, [-60, -60, w + 120, h + 120], rough * 1.6, 0.035)), 1080, Math.round((1080 * h) / box[2]), [...shapes.matchAll(/#[0-9A-Fa-f]{6}/g)].map((x) => x[0].toUpperCase()));
}
await browser.close();

const js = `// Generated by tools/papercut/cards.mjs. Do not edit.
// Pictures from tools/papercut/art.mjs; type from Archivo and Noto Sans TC (both SIL Open Font License 1.1).
export const PAPER_ASSETS = ${JSON.stringify({ fonts, art, sticker, small, giant, disc, hills })};
`;
fs.writeFileSync(new URL('../../src/card/paper-assets.js', import.meta.url), js);
console.log(Math.round(js.length / 1024), 'KB,', Math.round(zlib.gzipSync(js).length / 1024), 'KB zipped');
