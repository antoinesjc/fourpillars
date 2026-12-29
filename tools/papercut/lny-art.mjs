// Lunar New Year 2027 (Year of the Fire Goat) drawings, used by lny.mjs: whole goats, 福, mandarins,
// flames and lanterns. Cut-paper helpers from ../sayings/cut.mjs.
import { INK, PAPER, WHITE, roughen, art, base, zh } from './merch-art.mjs';
import { cut, strip, round, reseed } from '../sayings/cut.mjs';

export const RED = '#C9321F', BRIGHT = '#DB472E', DEEP = '#9C2818', GOLD = '#F0B53A', ORANGE = '#EF8A2B', LEAF = '#2F8F5B', DARKLEAF = '#1C5E3B', CREAM = '#FFF6E4', BLUSH = '#F6BFA6';

// Coats: f fleece, s its curls and far legs, h horn, r horn rings, k hoof and eye, a accent (bell collar, tuft)
export const COATS = {
  white: { f: CREAM, s: '#E2CFAE', h: GOLD, r: '#B97A17', k: INK, a: BRIGHT },
  gold: { f: GOLD, s: '#C98216', h: CREAM, r: '#C98216', k: INK, a: BRIGHT, bell: CREAM },
  ink: { f: '#2A2D32', s: '#5B5F65', h: GOLD, r: '#B97A17', k: INK, a: BRIGHT, eye: GOLD, hoof: '#8C8F92' },
  // on a gold sun: red horns; on black cloth: hooves that show
  onGold: { f: CREAM, s: '#E2CFAE', h: BRIGHT, r: DEEP, k: INK, a: BRIGHT },
  red: { f: BRIGHT, s: DEEP, h: GOLD, r: '#B97A17', k: INK, a: GOLD },
};
const curl = (x, y, k, fill, flip = 1) => strip(`${x - 16 * k * flip},${y + 8 * k} ${x - 14 * k * flip},${y - 10 * k} ${x + 4 * k * flip},${y - 15 * k} ${x + 14 * k * flip},${y - 2 * k} ${x + 4 * k * flip},${y + 8 * k} ${x - 4 * k * flip},${y + 1 * k}`, fill, [4 * k, 6 * k, 6 * k, 4 * k]);

// Head and neck, facing right. Shared by both poses; the body is drawn first.
const head = (c) => ''
  // far horn
  + strip('300,78 284,34 246,22 216,44 212,78', c.r, [18, 17, 14, 9, 3])
  // neck
  + cut('250,190 262,130 282,92 318,84 336,112 326,150 322,206 290,236', c.f)
  // ear
  + cut('292,96! 262,92 236,104 226,122! 252,128 282,118!', c.s) + cut('284,101! 262,99 244,108 238,116! 256,119 278,112!', c.a === GOLD ? c.h : BLUSH)
  // face
  + cut('288,86 300,70 322,66 340,78 356,100 376,122 380,136 370,146 350,148 330,146 306,138 290,116', c.f)
  // near horn
  + strip('316,74 306,28 266,4 226,18 210,56 226,86', c.h, [24, 23, 20, 15, 9, 3])
  + strip('300,45 318,38', c.r, [4, 4]) + strip('284,30 298,17', c.r, [4, 4]) + strip('262,24 264,8', c.r, [4, 4]) + strip('240,31 230,18', c.r, [4, 4]) + strip('226,52 213,46', c.r, [3, 3])
  // eye, nostril, mouth, beard
  + cut('316,98! 326,88 340,92 344,102! 330,106', c.eye || WHITE) + round(331, 97, 5.5, c.k)
  + round(368, 127, 3.2, c.k) + strip('376,137 360,139 350,134', c.eye ? c.s : c.k, [3, 4, 2])
  + cut('330,142! 356,146! 352,168 340,196! 334,176 322,160', c.s)
  // tuft on the forehead
  + cut('306,72! 318,58 332,62 344,80! 330,78', c.a)
  // collar and bell
  + strip('258,172 290,186 325,176', c.a, [13, 14, 13]) + round(300, 198, 13, c.bell || (c.a === GOLD ? CREAM : GOLD)) + strip('300,200 300,210', c.k, [4, 4]);
const curls = (c, list) => list.map(([x, y, k = 1, f = 1]) => curl(x, y, k, c.s, f)).join('');
const leg = (pts, w, c, far, hoof) => strip(pts, far ? c.s : c.f, w) + cut(hoof, c.hoof || c.k);
const tail = (c, x, y) => cut(`${x},${y}! ${x - 14},${y - 18} ${x - 40},${y - 24} ${x - 48},${y - 46}! ${x - 20},${y - 42} ${x + 6},${y - 26} ${x + 20},${y}!`, c.f) + strip(`${x - 2},${y - 8} ${x - 16},${y - 26} ${x - 32},${y - 32}`, c.s, [5, 5, 2]);

// Standing, one front hoof lifted. 400 x 390.
function stand(c) {
  return tail(c, 74, 184)
    + leg('124,240 118,290 128,330 122,366', [44, 26, 17, 15], c, true, '112,362! 132,362! 136,382! 108,382!')
    + leg('262,240 276,284 312,300 306,330', [40, 24, 16, 14], c, true, '297,326! 316,328! 314,348! 292,345!')
    + cut('74,186 96,160 140,150 190,156 240,148 290,150 318,180 312,226 282,256 232,262 180,258 130,266 88,254 66,222', c.f)
    + leg('98,232 82,284 98,326 88,366', [58, 32, 18, 16], c, false, '77,362! 99,362! 103,384! 72,384!')
    + leg('252,240 246,290 252,330 248,366', [46, 26, 17, 16], c, false, '237,362! 259,362! 263,384! 232,384!')
    + curls(c, [[112, 196, 1.1], [158, 186, 1], [206, 194, 1.1], [134, 232, 0.95], [182, 230, 1], [232, 232, 0.95], [94, 240, 0.7]])
    + head(c);
}
// Leaping: front legs tucked, back legs stretched out behind. Drawn level, tilted by the caller.
function leap(c) {
  return tail(c, 70, 176)
    + leg('110,224 64,262 40,300 6,312', [46, 26, 17, 14], c, true, '10,303! 14,321! -8,330! -14,310!')
    + leg('280,226 330,246 352,226 380,236', [38, 24, 16, 14], c, true, '376,227! 374,246! 394,252! 397,231!')
    + cut('70,180 94,154 140,146 190,152 240,146 290,150 318,180 312,222 284,250 232,250 180,244 128,250 84,238 64,212', c.f)
    + leg('102,214 78,268 92,304 62,336', [56, 32, 18, 15], c, false, '66,326! 76,342! 56,358! 44,342!')
    + leg('268,226 308,272 340,262 356,288', [44, 26, 17, 14], c, false, '349,283! 366,280! 374,300! 354,305!')
    + curls(c, [[112, 192, 1.1], [158, 182, 1], [206, 190, 1.1], [138, 222, 0.85], [184, 220, 0.9], [234, 222, 0.9]])
    + head(c);
}
const POSES = { stand, leap };
/** A whole goat centred on cx,cy at width w. flip faces it left; turn in degrees. */
export const goat = (pose, coat, cx, cy, w, { flip = false, turn = 0 } = {}) => {
  reseed(pose.length * 7 + 5);
  return `<g transform="translate(${cx} ${cy}) scale(${(flip ? -1 : 1) * (w / 400)} ${w / 400}) rotate(${turn}) translate(-200 -195)">${roughen(POSES[pose](typeof coat === 'string' ? COATS[coat] : coat), -40, -40, 480, 470, 2.4, 0.05, 5)}</g>`;
};
/** A tongue of fire, 200 x 260, for flames around a design. */
export const flame = (cx, cy, h, a = ORANGE, b = GOLD, turn = 0) => {
  reseed(31);
  return `<g transform="translate(${cx} ${cy}) rotate(${turn}) scale(${h / 260}) translate(-100 -130)">${cut('104,0! 118,52 168,92 186,150 176,214 132,252 86,256 36,230 14,176 26,126 52,86! 62,112 72,122! 98,76', a)}${cut('106,96! 116,132 146,158 146,204 122,238 92,240 62,218 58,180 70,152! 80,166 86,168! 100,138', b)}</g>`;
};
/** Mandarin with two leaves, about 200 wide. */
export const mandarin = (cx, cy, w, { turn = 0, fruit = ORANGE, shade = '#D06A12', leaf = LEAF, vein = DARKLEAF } = {}) => {
  reseed(17);
  return `<g transform="translate(${cx} ${cy}) rotate(${turn}) scale(${w / 200}) translate(-100 -110)">${round(100, 126, 84, fruit, 74)}${strip('156,100 164,130 148,160 128,172', shade, [3, 8, 8, 3])}${[[62, 118], [80, 146], [54, 146], [84, 108], [104, 164]].map(([x, y]) => round(x, y, 4, shade)).join('')}${strip('100,66 104,40', DARKLEAF, [9, 7])}${cut('100,56! 74,22 34,18 6,34! 30,62 68,68', leaf)}${strip('90,52 60,40 26,36', vein, [5, 5, 2])}${cut('106,54! 118,20 152,4 184,8! 178,40 146,60', leaf)}${strip('114,48 140,32 166,20', vein, [5, 5, 2])}</g>`;
};
/** A round lantern on its cord, from art.mjs, in any two colours. */
export const lantern = (cx, cy, w, main = BRIGHT, shade = DEEP, gold = GOLD, cap = INK) => art('lantern', { ...base, K: cap, R: main, D: shade, G: gold }, cx, cy, w);
export const coin = (cx, cy, w, hole = CREAM, gold = GOLD, shade = '#B97A17') => art('coin', { ...base, G: gold, D: shade, C: hole }, cx, cy, w);
/** Plum blossom. */
export const blossom = (cx, cy, w, petal = BLUSH, heart = GOLD) => {
  reseed(9);
  return `<g transform="translate(${cx} ${cy}) scale(${w / 100})">${Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * Math.PI * 2 - Math.PI / 2; return round(Math.cos(a) * 27, Math.sin(a) * 27, 23, petal); }).join('')}${round(0, 0, 10, heart)}${Array.from({ length: 5 }, (_, i) => { const a = ((i + 0.5) / 5) * Math.PI * 2 - Math.PI / 2; return strip(`${Math.cos(a) * 8},${Math.sin(a) * 8} ${Math.cos(a) * 24},${Math.sin(a) * 24}`, heart, [3, 5]); }).join('')}</g>`;
};

/** Three leaping goats chasing each other round a character: 三羊開泰, "three goats open good fortune". */
export const ring = (cx, cy, w, coats, disc, char = '泰', charFill = CREAM) => {
  const r = w * 0.3;
  reseed(5);
  return `${disc ? `<g transform="translate(${cx} ${cy})">${roughen(round(0, 0, w * 0.17, disc), -w * 0.2, -w * 0.2, w * 0.4, w * 0.4, w * 0.004, 0.02, 3)}</g>` : ''}${char ? zh(char, cx, cy, w * 0.2, charFill) : ''}${coats.map((c, i) => `<g transform="translate(${cx} ${cy}) rotate(${i * 120})">${goat('leap', c, 0, -r, w * 0.46, { turn: -4 })}</g>`).join('')}`;
};
/** Flames along an arc behind a goat's back. */
export const blaze = (cx, cy, r, h, from, to, n, a, b) => Array.from({ length: n }, (_, i) => {
  const d = from + ((to - from) * i) / (n - 1), t = (d * Math.PI) / 180, k = i % 2 ? 0.72 : 1;
  return flame(cx + Math.sin(t) * r, cy - Math.cos(t) * r, h * k, a, b, d * 0.8);
}).join('');
export const paperCloud = (cx, cy, w, G, D) => art('cloud', { ...base, G, D }, cx, cy, w);
/** Hills along the bottom, in any colours: back, front, highlight, ground. */
export const slopes = (W, H, h, [b, f, l, g]) => {
  reseed(41);
  const X = (v) => (v * W) / 100, Y = (v) => H - (v * h) / 100, pts = (list) => list.map(([x, y]) => `${X(x)},${Y(y)}`).join(' ');
  const o = { gap: W / 90, by: W / 600 };
  return cut(`${pts([[-4, 60], [8, 92], [20, 84], [32, 62], [46, 96], [60, 78], [74, 60], [88, 94], [104, 70]])} ${X(106)},${H * 1.05}! ${X(-6)},${H * 1.05}!`, b, o)
    + cut(`${pts([[-4, 40], [14, 58], [30, 44], [44, 34], [62, 58], [80, 44], [92, 40], [104, 52]])} ${X(106)},${H * 1.05}! ${X(-6)},${H * 1.05}!`, f, o)
    + strip(pts([[5, 46], [14, 50], [24, 42]]), l, [h * 0.012, h * 0.03, h * 0.012], o) + strip(pts([[53, 46], [62, 50], [72, 42]]), l, [h * 0.012, h * 0.03, h * 0.012], o)
    + cut(`${pts([[-4, 12], [20, 18], [45, 11], [70, 18], [104, 12]])} ${X(106)},${H * 1.05}! ${X(-6)},${H * 1.05}!`, g, o);
};
/** A coat with hooves light enough for black cloth. */
export const onBlack = (coat) => ({ ...COATS[coat], hoof: '#8C8F92' });
