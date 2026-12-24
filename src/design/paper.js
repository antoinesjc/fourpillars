// The paper-cut look of the pieces made from a chart: the year animal cut from paper, the eight
// characters in the colours of their elements, grey hills and a pale sun where there is room.
// Same blanks, sizes and prices as the pixel look; only the drawing differs.
//
// A paper-cut piece is named by the same short design code as the pixel one with a "p" in front:
// "4-55-13-43" -> "p4-55-13-43", and for a personal saying "s1s" -> "ps1s".

import { parseCode } from './layout.js';
import { parseSaying } from './saying.js';
import { Vector } from './vector.js';
import { STEM_INFO, BRANCH_INFO } from '../bazi.js';

// Bump when a drawing changes, so cached previews and print files refresh.
export const PAPER_VERSION = 1;

const INK = '#17191C'; const SAND = '#F3F2EE'; const WHITE = '#FFFFFF'; const GREY = '#8C8F92';
const ELEMENT = { wood: '#257A4C', fire: '#CF3F27', earth: '#C47A12', metal: '#66717A', water: '#2F6FB0' };
const ON_BLACK = { wood: '#4FB07C', fire: '#EE6A50', earth: '#E9AE4E', metal: '#B4BDC4', water: '#6AA7E0' };
const PALE_CLOUD = { '#DDDCD8': '#C9C9C6', '#B4B5B4': '#8C8F92' };

/** 'p...' as { look: 'paper', ... } like parseCode / parseSaying, or null. */
export function parsePaper(code) {
  const c = String(code || '');
  if (c[0] !== 'p') return null;
  const design = parseCode(c.slice(1)) || parseSaying(c.slice(1));
  return design ? { ...design, code: c, look: 'paper' } : null;
}

// The pillars in columns, year first, 年 月 日 時 under them (small, so in regular weight).
function pillars(v, design, cx, top, em, { black = false, labels = true, face = 'dela', ink = null }) {
  const colours = black ? ON_BLACK : ELEMENT;
  const pitch = em * 1.55; const n = design.columns.length;
  design.columns.forEach((c, i) => {
    const x = cx + (i - (n - 1) / 2) * pitch;
    v.char(face, c.stem, x, top + em * 0.5, em, ink || colours[STEM_INFO[c.stem].element]);
    v.char(face, c.branch, x, top + em * 1.6, em, ink || colours[BRANCH_INFO[c.branch].element]);
    if (labels) v.char('zh', c.label, x, top + em * 2.6, em * 0.36, ink || (black ? '#D9D8D4' : '#55595F'));
  });
}

const PIECES = {
  tee(v, d, { colour }) {
    const black = colour === 'black'; const W = v.w;
    v.art(black ? `${d.animal}-black` : d.animal, W / 2, W * 0.255, W * 0.42);
    pillars(v, d, W / 2, W * 0.505, W * 0.088, { black });
  },
  print(v, d) {
    const { w: W, h: H } = v; const u = H * 0.75;
    v.sun(W * 0.5, H * 0.3, u * 0.62);
    v.art('cloud', W * 0.17, H * 0.13, u * 0.24).art('cloud', W * 0.85, H * 0.21, u * 0.22, (c) => PALE_CLOUD[c]);
    v.hills(0, H * 0.955, W, H * 0.24);
    v.rect(0, H * 0.945, W, H * 0.056, INK);
    v.art(d.animal, W / 2, H * 0.3, u * 0.5);
    pillars(v, d, W / 2, H * 0.515, u * 0.1, {});
    v.mark(W / 2, H * 0.965, H * 0.015, WHITE);
  },
  mug(v, d) {
    const { w: W, h: H } = v;
    v.hills(0, H, W, H * 0.3);
    for (const f of [0.21, 0.79]) {
      v.sun(W * f, H * 0.29, H * 0.46);
      v.art('cloud', W * (f - 0.125), H * 0.16, H * 0.22).art('cloud', W * (f + 0.125), H * 0.36, H * 0.2);
      v.art(d.animal, W * f, H * 0.29, H * 0.4);
      pillars(v, d, W * f, H * 0.52, H * 0.105, { labels: false });
    }
  },
  journal(v, d, { colour }) {
    const black = colour === 'black'; const { w: W, h: H } = v; const cx = W * 0.73; const u = W * 0.42;
    if (!black) v.hills(0, H, W, H * 0.24);
    v.sun(cx, H * 0.33, u * 0.6, black ? '#2C2F33' : undefined);
    if (!black) v.art('cloud', cx - u * 0.33, H * 0.17, u * 0.22).art('cloud', cx + u * 0.34, H * 0.27, u * 0.2);
    v.art(black ? `${d.animal}-black` : d.animal, cx, H * 0.33, u * 0.5);
    pillars(v, d, cx, H * 0.545, u * 0.1, { black });
  },
  // Laser engraving has one tone: the animal as a one-colour paper cut, characters in even strokes.
  pendant(v, d) {
    v.art(`${d.animal}-cut`, v.w / 2, v.h * 0.35, v.w * 0.46);
    pillars(v, d, v.w / 2, v.h * 0.6, v.w * 0.098, { labels: false, face: 'engrave', ink: INK });
  },
  dogtag(v, d) {
    v.art(`${d.animal}-cut`, v.w / 2, v.h * 0.42, v.w * 0.66);
    pillars(v, d, v.w / 2, v.h * 0.645, v.w * 0.135, { labels: false, face: 'engrave', ink: INK });
  },
  bracelet: (v, d) => line(v, d.columns.map((c) => c.stem + c.branch), 0.62),
  bar: (v, d) => line(v, d.columns.map((c) => c.stem + c.branch), 0.62),
};

// Groups of characters in one line along the bar, a small cut diamond between two groups.
function line(v, groups, size) {
  const across = v.w > v.h; const L = Math.max(v.w, v.h); const mid = Math.min(v.w, v.h) / 2;
  const n = groups.join('').length;
  const units = n * 1.08 + (groups.length - 1) * 0.86;
  const em = Math.min(mid * 2 * size, (L * 0.92) / units);
  let at = L / 2 - (units * em) / 2;
  const put = (along) => (across ? [along, mid] : [mid, along]);
  groups.forEach((g, i) => {
    if (i) {
      const [x, y] = put(at + em * 0.43); const r = em * 0.13;
      v.add('0 -10 9 10 -9 10 -9 -10', x, y, r / 10, r / 10, INK);
      at += em * 0.86;
    }
    for (const ch of g) { v.char('engrave', ch, ...put(at + em * 0.54), em, INK); at += em * 1.08; }
  });
}

const SAYING = {
  // Heavy characters down the chest, read right to left, and the Day Master's picture under them.
  tee(v, d, { colour }) {
    const black = colour === 'black'; const W = v.w; const top = W * 0.05;
    const longest = Math.max(...d.lines.map((l) => l.length));
    const picture = W * 0.25;
    const em = Math.min(W * 0.15, (W * 0.8 - picture) / (longest * 1.06));
    d.lines.forEach((l, i) => {
      const x = W / 2 + ((d.lines.length - 1) / 2 - i) * em * 1.3;
      [...l].forEach((ch, k) => v.char('saying', ch, x, top + (k * 1.06 + 0.5) * em, em, black ? SAND : INK));
    });
    // Ink parts of the picture would vanish on black cloth.
    v.art(d.stem, W / 2, top + longest * 1.06 * em + picture * 0.62, picture, black ? (c) => (c === INK ? GREY : c) : undefined);
  },
  bar: (v, d) => line(v, sayingGroups(d), 0.68),
  bracelet: (v, d) => line(v, sayingGroups(d), 0.68),
};
const sayingGroups = (d) => (d.halves ? d.lines : [d.text]);

// Canvases for the coloured pieces, at each product's own print resolution.
const CANVAS = {
  mug: { width: 4950, height: 2310, dpi: 600 },
  journal: { width: 4065, height: 2850, dpi: 300 },
};

/** The drawing of a design (parsePaper) on an item (resolveItem / resolveSayingItem). */
export function paperScene(design, item) {
  const { width, height, dpi } = CANVAS[item.product] || item.canvas;
  const paper = item.product === 'print' ? SAND : item.paper;
  const v = new Vector(width, height, paper);
  (design.kind === 'saying' ? SAYING : PIECES)[item.product](v, design, item);
  v.dpi = dpi;
  return v;
}
