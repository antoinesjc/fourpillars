// Print files for the Lunar New Year 2027 collection (Year of the Fire Goat, 丁未), and the red envelope artwork.
// Drawings in lny-art.mjs. Writes <out>/<name>.png at the size of each product's print area.
// Run: node tools/papercut/lny.mjs <fonts folder, see merch.mjs> <out folder> [name filter]
// The site keeps them as public/merch/print/v1/paper-newyear/{tee-*,mug-white}.png and v1/more/*-papernewyear*.png.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { INK, WHITE, zh, mark, roughen, animalArt } from './merch-art.mjs';
import { RED, BRIGHT, DEEP, GOLD, ORANGE, LEAF, CREAM, BLUSH, COATS, onBlack, goat, flame, mandarin, lantern, coin, blossom, ring, blaze, paperCloud, slopes } from './lny-art.mjs';
import { cut, round, strip, reseed } from '../sayings/cut.mjs';

const { chromium } = createRequire('/')('playwright');
const [,, FONTS, OUT, ONLY = ''] = process.argv;
const small = (c, x, y, em, fill, space = 0) => `<text x="${x}" y="${y}" font-family="TC" font-weight="400" font-size="${em}" letter-spacing="${space}" text-anchor="middle" fill="${fill}">${c}</text>`;
const column = (chars, x, y, em, gap, fill) => [...chars].map((c, i) => zh(c, x, y + i * em * gap, em, fill)).join('');
const bg = (W, H, fill) => `<rect width="${W}" height="${H}" fill="${fill}"/>`;
const HILLS = [DEEP, '#7C1D12', '#C2564B', '#5E140C'];
const sheet = (x, y, w, h, fill, k = 1) => roughen(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`, x - 60, y - 60, w + 120, h + 120, w * 0.012 * k, 9 / w, 5);
const disc = (cx, cy, r, fill) => { reseed(5); return roughen(round(cx, cy, r, fill), cx - r * 1.2, cy - r * 1.2, r * 2.4, r * 2.4, r * 0.04, 6 / r, 3); };
const cloudRed = (cx, cy, w) => paperCloud(cx, cy, w, '#B32A19', DEEP);
const FILES = {};

// ---- red envelopes: 89 x 171 mm + 3 mm bleed, 600 dpi. Fronts, and one back with its flap ----
const EW = 2102, EH = 4039, B = 71;
const envelope = {
  goats: (W, H) => bg(W, H, RED) + disc(W * 0.56, H * 0.31, W * 0.36, GOLD) + cloudRed(W * 0.14, H * 0.12, W * 0.4) + cloudRed(W * 0.92, H * 0.47, W * 0.4)
    + slopes(W, H, H * 0.3, HILLS)
    + goat('leap', 'onGold', W * 0.55, H * 0.3, W * 0.7, { turn: -10 }) + goat('stand', COATS.ink, W * 0.33, H * 0.62, W * 0.52, { flip: true }) + goat('stand', 'gold', W * 0.69, H * 0.755, W * 0.5)
    + column('三羊開泰', W * 0.14, H * 0.26, W * 0.095, 1.25, CREAM),
  fu: (W, H) => bg(W, H, RED) + [[0.5, 0.055], [0.2, 0.17], [0.8, 0.17], [0.2, 0.83], [0.8, 0.83], [0.5, 0.945]].map(([x, y]) => cloudRed(W * x, H * y, W * 0.36)).join('')
    + `<g transform="translate(${W / 2} ${H / 2}) rotate(45)">${sheet(-W * 0.31, -W * 0.31, W * 0.62, W * 0.62, GOLD)}${sheet(-W * 0.275, -W * 0.275, W * 0.55, W * 0.55, DEEP)}</g>`
    + `<g transform="rotate(180 ${W / 2} ${H / 2})">${zh('福', W / 2, H / 2, W * 0.4, GOLD)}</g>`
    + mandarin(W * 0.5, H * 0.195, W * 0.24) + mandarin(W * 0.5, H * 0.805, W * 0.24, { turn: 180 }),
  mandarins: (W, H) => bg(W, H, BRIGHT) + strip(`${W * 1.05},${H * 0.03} ${W * 0.74},${H * 0.12} ${W * 0.6},${H * 0.26} ${W * 0.3},${H * 0.34}`, DEEP, [60, 48, 36, 18], { gap: 30, by: 5 })
    + [[0.8, 0.27, 0.42, 8], [0.36, 0.43, 0.46, -10], [0.3, 0.17, 0.36, -4], [0.76, 0.49, 0.32, 14]].map(([x, y, w, t]) => mandarin(W * x, H * y, W * w, { turn: t, fruit: GOLD, shade: '#C98216' })).join('')
    + [[0.58, 0.08, 0.13], [0.1, 0.3, 0.14], [0.6, 0.37, 0.12], [0.12, 0.55, 0.11]].map(([x, y, w]) => blossom(W * x, H * y, W * w, CREAM)).join('')
    + zh('大', W * 0.33, H * 0.74, W * 0.36, CREAM) + zh('吉', W * 0.68, H * 0.74, W * 0.36, CREAM),
  fire: (W, H) => bg(W, H, GOLD) + disc(W * 0.5, H * 0.42, W * 0.43, RED) + paperCloud(W * 0.1, H * 0.13, W * 0.4, '#F7CE74', '#D9962A') + paperCloud(W * 0.92, H * 0.2, W * 0.36, '#F7CE74', '#D9962A')
    + blaze(W * 0.47, H * 0.47, W * 0.29, W * 0.36, -78, 62, 7, ORANGE, '#FBD98A') + goat('stand', 'white', W * 0.51, H * 0.455, W * 0.72)
    + slopes(W, H, H * 0.17, [BRIGHT, RED, '#E9705A', DEEP]) + zh('丁', W * 0.37, H * 0.715, W * 0.23, DEEP) + zh('未', W * 0.63, H * 0.715, W * 0.23, DEEP),
};
for (const [n, d] of Object.entries(envelope)) FILES[`envelope-${n}`] = [[EW, EH], d];
FILES['envelope-back'] = [[EW, EH], (W, H) => bg(W, H, RED) + ring(W / 2, H * 0.5, W * 0.5, [COATS.white, COATS.gold, COATS.white], DEEP, '泰', GOLD) + mark(W / 2, H * 0.9, H * 0.014, CREAM)];

// ---- clothing ------------------------------------------------------------------------------------
const TEE = [3745, 4248], HOODIE = [3531, 2352];
const RINGS = { red: [['white', 'gold', 'ink'], GOLD, DEEP], ivory: [['red', 'gold', 'ink'], RED, CREAM], black: [['white', 'gold', 'red'].map(onBlack), RED, CREAM] };
const LINE = { red: CREAM, ivory: INK, black: CREAM };
for (const [c, [coats, d, ch]] of Object.entries(RINGS)) FILES[`tee-${c}`] = [TEE, (W, H) => ring(W / 2, H * 0.325, W * 0.64, coats, d, '泰', ch) + small('三羊開泰', W / 2 + 40, H * 0.6, W * 0.036, LINE[c], 80)];
for (const c of ['red', 'black']) FILES[`hoodie-${c}`] = [HOODIE, (W, H) => blaze(W * 0.485, H * 0.56, H * 0.33, H * 0.42, -84, 28, 7, c === 'red' ? ORANGE : BRIGHT, GOLD) + goat('stand', c === 'red' ? 'white' : onBlack('gold'), W * 0.5, H * 0.52, H * 0.8)];

// ---- home and paper ------------------------------------------------------------------------------
// 14 x 14 in, drawn to hang as a diamond. The corners look the same from both ends, so 福 can hang either way up.
FILES['door-fu'] = [[4200, 4200], (W) => bg(W, W, RED) + sheet(W * 0.045, W * 0.045, W * 0.91, W * 0.91, GOLD, 0.4) + sheet(W * 0.06, W * 0.06, W * 0.88, W * 0.88, RED, 0.4)
  + `<g transform="translate(${W / 2} ${W / 2}) rotate(-45)">${[0, 180].map((t) => `<g transform="rotate(${t})">${mandarin(0, -W * 0.475, W * 0.19)}${cloudRed(-W * 0.2, -W * 0.33, W * 0.2)}${cloudRed(W * 0.2, -W * 0.33, W * 0.2)}${goat('leap', 'white', W * 0.43, 0, W * 0.21, { flip: true, turn: -8 })}</g>`).join('')}${disc(0, 0, W * 0.31, GOLD)}${zh('福', 0, 0, W * 0.44, DEEP)}</g>`];
FILES['playing-cards'] = [[775, 1125], (W, H) => bg(W, H, RED) + sheet(62, 62, W - 124, H - 124, GOLD, 0.4) + sheet(72, 72, W - 144, H - 144, RED, 0.4)
  + [0, 180].map((t) => `<g transform="rotate(${t} ${W / 2} ${H / 2})">${goat('leap', 'white', W * 0.5, H * 0.29, W * 0.56, { turn: -8 })}${mandarin(W * 0.2, H * 0.135, W * 0.13)}${mandarin(W * 0.8, H * 0.135, W * 0.13)}${blossom(W * 0.18, H * 0.41, W * 0.08)}${blossom(W * 0.82, H * 0.41, W * 0.08)}</g>`).join('')
  + coin(W / 2, H / 2, W * 0.23, RED, GOLD, DEEP)];
// Kiss-cut stickers: each one gets a cream edge, which is where the blade follows.
const edge = (inner, id) => `<filter id="e${id}" x="-20%" y="-20%" width="140%" height="140%"><feMorphology in="SourceAlpha" operator="dilate" radius="15"/><feGaussianBlur stdDeviation="5"/><feComponentTransfer><feFuncA type="linear" slope="14" intercept="-6"/></feComponentTransfer><feComposite in2="SourceAlpha" operator="over" result="a"/><feFlood flood-color="${WHITE}"/><feComposite in2="a" operator="in" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter><g filter="url(#e${id})">${inner}</g>`;
FILES.stickers = [[1750, 2482], (W, H) => {
  const cw = W / 3, ch = H / 4, S = cw * 0.78;
  const seal = (c, x, y) => `<g transform="translate(${x} ${y}) rotate(45)">${sheet(-S * 0.33, -S * 0.33, S * 0.66, S * 0.66, RED)}</g>${zh(c, x, y, S * 0.46, GOLD)}`;
  const list = [
    (x, y) => goat('stand', 'white', x, y, S), (x, y) => seal('福', x, y), (x, y) => goat('leap', 'gold', x, y, S, { turn: -10 }),
    (x, y) => mandarin(x, y, S * 0.86), (x, y) => disc(x, y, S * 0.58, '#F7CE74') + ring(x, y, S * 1.02, ['red', 'white', 'ink'], RED, '泰', CREAM), (x, y) => lantern(x, y, S * 0.52),
    (x, y) => goat('leap', 'red', x, y, S, { flip: true, turn: -10 }), (x, y) => disc(x, y, S * 0.43, BRIGHT) + zh('大', x - S * 0.17, y, S * 0.34, CREAM) + zh('吉', x + S * 0.17, y, S * 0.34, CREAM), (x, y) => goat('stand', 'ink', x, y, S, { flip: true }),
    (x, y) => coin(x, y, S * 0.74), (x, y) => flame(x, y, S * 0.96, BRIGHT, GOLD) , (x, y) => blossom(x, y, S * 0.8, BLUSH),
  ];
  return list.map((d, i) => edge(d(cw * ((i % 3) + 0.5), ch * (Math.floor(i / 3) + 0.5)), i)).join('');
}];
// Wrapping paper: a half-drop repeat.
const pattern = (W, H, step, first = 0) => {
  const kinds = [(x, y, i) => goat(i % 2 ? 'leap' : 'stand', i % 3 ? 'white' : 'gold', x, y, step * 0.62, { flip: i % 4 > 1, turn: i % 2 ? -10 : 0 }), (x, y, i) => mandarin(x, y, step * 0.42, { turn: (i % 5) * 9 - 18 }), (x, y, i) => (i % 2 ? blossom(x, y, step * 0.26) : coin(x, y, step * 0.24, RED))];
  let s = '', i = first;
  for (let c = -1; c * step * 0.62 < W + step; c++) for (let r = -1; r * step * 0.62 < H + step; r++) {
    const k = (((c + r * 2 + (r % 2)) % 3) + 3) % 3;
    s += kinds[k](c * step * 0.62 + step * 0.3, r * step * 0.62 + step * (((c % 2) + 2) % 2 ? 0.31 : 0), i++);
  }
  return s;
};
FILES.wrap = [[5874, 4205], (W, H) => bg(W, H, RED) + pattern(W, H, 1000)];
// Table runner, 16 x 72 in: the same scene at both ends, each the right way up for the people sitting there.
FILES.runner = [[2700, 11100], (W, H) => {
  const end = slopes(W, H, H * 0.13, HILLS) + disc(W * 0.5, H * 0.835, W * 0.3, GOLD)
    + goat('stand', 'ink', W * 0.25, H * 0.905, W * 0.38, { flip: true }) + goat('stand', 'white', W * 0.72, H * 0.9, W * 0.44) + goat('leap', 'onGold', W * 0.5, H * 0.825, W * 0.46, { turn: -10 })
    + cloudRed(W * 0.14, H * 0.8, W * 0.3) + cloudRed(W * 0.88, H * 0.775, W * 0.3)
    + lantern(W * 0.24, H * 0.715, W * 0.15, GOLD, '#C98216', BRIGHT, DEEP) + lantern(W * 0.76, H * 0.695, W * 0.15, GOLD, '#C98216', BRIGHT, DEEP)
    + [[0.5, 0.71], [0.24, 0.635], [0.76, 0.61], [0.5, 0.63]].map(([x, y], i) => (i % 2 ? blossom(W * x, H * y, W * 0.12) : mandarin(W * x, H * y, W * 0.2))).join('');
  return bg(W, H, RED) + ring(W / 2, H / 2, W * 0.78, ['white', 'gold', 'ink'], GOLD, '泰', DEEP) + end + `<g transform="rotate(180 ${W / 2} ${H / 2})">${end}</g>`;
}];
// 11 oz mug: the whole wrap in red, the three goats on each face.
FILES.mug = [[4950, 2310], (W, H) => bg(W, H, RED) + slopes(W, H, H * 0.42, HILLS) + cloudRed(W * 0.5, H * 0.3, H * 0.4) + mandarin(W * 0.5, H * 0.6, H * 0.2)
  + [0.21, 0.79].map((f) => { const x = W * f; return cloudRed(x - H * 0.36, H * 0.2, H * 0.3) + disc(x + H * 0.03, H * 0.36, H * 0.25, GOLD) + goat('leap', 'onGold', x + H * 0.02, H * 0.36, H * 0.46, { turn: -10 }) + goat('stand', 'ink', x - H * 0.19, H * 0.665, H * 0.37, { flip: true }) + goat('stand', 'gold', x + H * 0.2, H * 0.71, H * 0.4); }).join('')];

// ---- second part of the collection: cards, children's clothes, pillow, candle, puzzle ------------
// Pack of five folded cards, 4.25 x 5.5 in. Each file is the flat outside: back cover left, front right.
const CARD = [2625, 1725];
const cardFront = {
  goats: (W, H) => bg(W, H, RED) + disc(W * 0.55, H * 0.36, W * 0.33, GOLD) + cloudRed(W * 0.16, H * 0.14, W * 0.36) + cloudRed(W * 0.92, H * 0.55, W * 0.36) + slopes(W, H, H * 0.36, HILLS)
    + goat('leap', 'onGold', W * 0.55, H * 0.35, W * 0.62, { turn: -10 }) + goat('stand', 'ink', W * 0.3, H * 0.735, W * 0.42, { flip: true }) + goat('stand', 'gold', W * 0.71, H * 0.75, W * 0.44)
    + column('三羊開泰', W * 0.115, H * 0.27, W * 0.082, 1.25, CREAM),
  fu: (W, H) => bg(W, H, RED) + [[0.14, 0.1], [0.86, 0.1], [0.14, 0.9], [0.86, 0.9]].map(([x, y]) => cloudRed(W * x, H * y, W * 0.36)).join('')
    + `<g transform="translate(${W / 2} ${H / 2}) rotate(45)">${sheet(-W * 0.3, -W * 0.3, W * 0.6, W * 0.6, GOLD)}${sheet(-W * 0.27, -W * 0.27, W * 0.54, W * 0.54, DEEP)}</g>` + `<g transform="rotate(180 ${W / 2} ${H / 2})">${zh('福', W / 2, H / 2, W * 0.38, GOLD)}</g>`
    + mandarin(W * 0.5, H * 0.115, W * 0.15) + mandarin(W * 0.5, H * 0.885, W * 0.15, { turn: 180 }),
  mandarins: (W, H) => bg(W, H, BRIGHT) + strip(`${W * 1.05},${H * 0.05} ${W * 0.74},${H * 0.15} ${W * 0.55},${H * 0.3} ${W * 0.24},${H * 0.36}`, DEEP, [50, 40, 30, 14], { gap: 30, by: 4 })
    + [[0.77, 0.32, 0.38, 8], [0.36, 0.48, 0.4, -10], [0.26, 0.2, 0.32, -4]].map(([x, y, w, t]) => mandarin(W * x, H * y, W * w, { turn: t, fruit: GOLD, shade: '#C98216' })).join('')
    + [[0.55, 0.12, 0.12], [0.09, 0.4, 0.11], [0.64, 0.53, 0.12], [0.93, 0.5, 0.1]].map(([x, y, w]) => blossom(W * x, H * y, W * w, CREAM)).join('')
    + zh('大', W * 0.34, H * 0.8, W * 0.31, CREAM) + zh('吉', W * 0.66, H * 0.8, W * 0.31, CREAM),
  fire: (W, H) => bg(W, H, GOLD) + disc(W * 0.5, H * 0.41, W * 0.39, RED) + paperCloud(W * 0.08, H * 0.12, W * 0.36, '#F7CE74', '#D9962A') + paperCloud(W * 0.94, H * 0.17, W * 0.32, '#F7CE74', '#D9962A')
    + blaze(W * 0.47, H * 0.47, W * 0.26, W * 0.32, -78, 62, 7, ORANGE, '#FBD98A') + goat('stand', 'white', W * 0.51, H * 0.45, W * 0.62) + slopes(W, H, H * 0.17, [BRIGHT, RED, '#E9705A', DEEP])
    + zh('丁', W * 0.42, H * 0.795, W * 0.13, DEEP) + zh('未', W * 0.58, H * 0.795, W * 0.13, DEEP),
  ring: (W, H) => bg(W, H, CREAM) + [[0.14, 0.09], [0.9, 0.13], [0.1, 0.9], [0.88, 0.93]].map(([x, y]) => paperCloud(W * x, H * y, W * 0.3, '#F2E3C6', '#DCC79E')).join('') + ring(W / 2, H * 0.47, W * 0.86, ['red', 'gold', 'ink'], RED, '泰', CREAM)
    + [0.36, 0.5, 0.64].map((x, i) => (i === 1 ? mandarin(W * x, H * 0.87, W * 0.13) : blossom(W * x, H * 0.875, W * 0.08, BRIGHT))).join(''),
};
const BACK = { goats: [RED, CREAM], fu: [RED, CREAM], mandarins: [BRIGHT, CREAM], fire: [GOLD, DEEP], ring: [CREAM, INK] };
for (const [n, d] of Object.entries(cardFront)) FILES[`card-${n}`] = [CARD, (W, H) => bg(W, H, BACK[n][0]) + `<svg x="${W / 2}" y="0" width="${W / 2}" height="${H}" viewBox="0 0 ${W / 2} ${H}">${d(W / 2, H)}</svg>` + mark(W / 4, H * 0.87, H * 0.03, BACK[n][1])];
FILES['card-inside'] = [CARD, (W, H) => bg(W, H, WHITE) + small('新年快樂', W * 0.75 + 20, H * 0.45, 92, RED, 40) + `<text x="${W * 0.75}" y="${H * 0.53}" font-family="Archivo" font-weight="500" font-size="46" letter-spacing="3" text-anchor="middle" fill="${INK}">Happy Lunar New Year</text>` + mandarin(W * 0.75, H * 0.31, 150)];
// Children: the grown-ups' ring for the tee, so a family matches; a little goat on a mandarin, 小羊, for babies.
FILES['kids-red'] = [[2953, 3374], (W, H) => ring(W / 2, W * 0.46, W * 0.82, ['white', 'gold', 'ink'], GOLD, '泰', DEEP)];
FILES['kids-white'] = [[2953, 3374], (W, H) => ring(W / 2, W * 0.46, W * 0.82, ['red', 'gold', 'ink'], RED, '泰', CREAM)];
for (const [c, coat, ch] of [['red', 'white', CREAM], ['white', { ...COATS.white, f: '#FBE3B4', s: '#DDB673' }, RED]]) FILES[`baby-${c}`] = [[1444, 2034], (W) => mandarin(W / 2, W * 0.86, W * 0.56) + goat('stand', coat, W * 0.52, W * 0.41, W * 0.66)
  + zh('小', W * 0.41, W * 1.24, W * 0.15, ch) + zh('羊', W * 0.59, W * 1.24, W * 0.15, ch)];
// 18 in pillow: front | back on one sheet.
FILES.pillow = [[5850, 2925], (W, H) => {
  const S = H, front = bg(S, S, RED) + sheet(S * 0.075, S * 0.075, S * 0.85, S * 0.85, GOLD, 0.4) + sheet(S * 0.09, S * 0.09, S * 0.82, S * 0.82, RED, 0.4)
    + [[0.2, 0.2], [0.8, 0.2], [0.2, 0.8], [0.8, 0.8]].map(([x, y], i) => (i % 3 ? blossom(S * x, S * y, S * 0.12) : mandarin(S * x, S * y, S * 0.16))).join('') + disc(S / 2, S / 2, S * 0.3, GOLD) + zh('福', S / 2, S / 2, S * 0.42, DEEP);
  const back = bg(S, S, RED) + disc(S * 0.52, S * 0.38, S * 0.25, GOLD) + cloudRed(S * 0.2, S * 0.2, S * 0.26) + cloudRed(S * 0.85, S * 0.3, S * 0.26) + slopes(S, S, S * 0.38, HILLS)
    + goat('leap', 'onGold', S * 0.52, S * 0.37, S * 0.46, { turn: -10 }) + goat('stand', 'ink', S * 0.29, S * 0.71, S * 0.34, { flip: true }) + goat('stand', 'gold', S * 0.71, S * 0.73, S * 0.36);
  return front + `<svg x="${S}" y="0" width="${S}" height="${S}" viewBox="0 0 ${S} ${S}">${back}</svg>`;
}];
// 9 oz candle label.
FILES.candle = [[863, 706], (W, H) => bg(W, H, RED) + sheet(26, 26, W - 52, H - 52, GOLD, 0.3) + sheet(34, 34, W - 68, H - 68, RED, 0.3) + zh('大', W * 0.375, H * 0.4, W * 0.23, GOLD) + zh('吉', W * 0.625, H * 0.4, W * 0.23, GOLD)
  + `<text x="${W / 2}" y="${H * 0.67}" font-family="Archivo" font-weight="600" font-size="34" letter-spacing="7" text-anchor="middle" fill="${CREAM}">GREAT LUCK</text>`
  + mandarin(W * 0.5, H * 0.83, W * 0.13) + blossom(W * 0.33, H * 0.84, W * 0.08) + blossom(W * 0.67, H * 0.84, W * 0.08)];
// Jigsaw: a New Year evening, busy enough to be fun to put together. Units: u = H / 100.
const evening = (W, H) => {
  const u = H / 100, X = (v) => (W * v) / 100, Y = (v) => u * v;
  const tree = (x, y, k, f) => `<g transform="translate(${x} ${y}) scale(${f ? -k : k} ${k})">${strip(`0,0 ${-2 * u},${-14 * u} ${3 * u},${-26 * u} ${1 * u},${-36 * u}`, INK, [3 * u, 2.2 * u, 1.6 * u, 0.7 * u], { gap: 2 * u, by: 0.25 * u })}${strip(`${1 * u},${-18 * u} ${-9 * u},${-26 * u} ${-15 * u},${-28 * u}`, INK, [1.5 * u, 1 * u, 0.4 * u], { gap: 2 * u, by: 0.2 * u })}${strip(`${2 * u},${-24 * u} ${11 * u},${-30 * u} ${16 * u},${-37 * u}`, INK, [1.4 * u, 0.9 * u, 0.4 * u], { gap: 2 * u, by: 0.2 * u })}${[[-15, -29, 10], [-7, -34, 11], [1, -40, 12], [9, -36, 10], [16, -39, 10], [-10, -23, 9], [10, -26, 9]].map(([a, b, w], i) => mandarin(a * u, b * u, w * u, { turn: i * 17 - 40 })).join('')}</g>`;
  return bg(W, H, RED) + disc(X(50), Y(43), 29 * u, GOLD)
    + [[10, 34, 26], [27, 22, 18], [90, 38, 26], [73, 20, 18], [50, 8, 20]].map(([x, y, w]) => cloudRed(X(x), Y(y), w * u)).join('')
    + slopes(W, H, H * 0.44, HILLS)
    + tree(X(13), Y(86), 1.05) + tree(X(88), Y(84), 1, true)
    + goat('leap', 'onGold', X(50), Y(40), 42 * u, { turn: -10 })
    + goat('stand', 'gold', X(68), Y(69), 27 * u) + goat('stand', 'ink', X(33), Y(68), 26 * u, { flip: true }) + goat('leap', { ...COATS.red, s: '#F08A70' }, X(50), Y(80), 25 * u, { flip: true, turn: -8 }) + goat('stand', 'white', X(80), Y(88), 18 * u, { flip: true }) + goat('stand', 'white', X(24), Y(89), 17 * u)
    + [[8, 9, 9], [21, 7, 8], [34, 10, 9], [66, 10, 9], [79, 7, 8], [92, 9, 9]].map(([x, y, w]) => `<path d="M${X(x)} 0V${Y(y)}" stroke="${INK}" stroke-width="${0.35 * u}"/>${lantern(X(x), Y(y), w * u, GOLD, '#C98216', BRIGHT)}`).join('')
    + [[42, 93], [60, 94], [6, 95], [94, 95], [36, 82], [66, 85]].map(([x, y], i) => (i % 2 ? blossom(X(x), Y(y), 6 * u) : mandarin(X(x), Y(y), 7.5 * u, { turn: i * 8 }))).join('')
    + [[38, 24], [63, 25], [28, 36], [73, 38], [4, 20], [96, 24]].map(([x, y]) => blossom(X(x), Y(y), 4 * u)).join('') + [[30, 96], [70, 96]].map(([x, y]) => coin(X(x), Y(y), 5 * u, DEEP)).join('');
};
FILES['puzzle-252'] = [[4200, 3300], evening];
FILES['puzzle-500'] = [[6300, 4650], evening];

const font = (file) => fs.readFileSync(`${FONTS}/${file}`).toString('base64');
const css = `<style>@font-face{font-family:Dela;src:url(data:font/ttf;base64,${font('DelaGothicOne-Regular.ttf')})}@font-face{font-family:Archivo;font-weight:100 900;font-stretch:62% 125%;src:url(data:font/ttf;base64,${font('Archivo.ttf')})}@font-face{font-family:TC;font-weight:100 900;src:url(data:font/ttf;base64,${font('NotoSansTC.ttf')})}body{margin:0}</style>`;
const browser = await chromium.launch();
const page = await browser.newPage();
fs.mkdirSync(OUT, { recursive: true });
for (const [name, [[W, H], draw]] of Object.entries(FILES)) {
  if (!new RegExp(ONLY).test(name)) continue;
  await page.setViewportSize({ width: W, height: H });
  await page.setContent(`${css}<svg xmlns="http://www.w3.org/2000/svg" style="display:block" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${draw(W, H)}</svg>`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${OUT}/${name}.png`, omitBackground: true, timeout: 120000 });
  console.log(name, W, H);
}
await browser.close();
