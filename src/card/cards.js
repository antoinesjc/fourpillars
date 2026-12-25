// The shareable story cards (1080 x 1920 PNG): the Day Master card from a chart, and the weekly
// card from a member's forecast. Both use the "tarot card" design Antoine chose on Dec 18 2026:
// a cream card on the Day Master's element colour, the Day Master's pixel art over the mountains.

import { CARD_ASSETS } from './assets.js';
import { Raster } from './render.js';
import { paperCard, paperWeekCard } from './paper.js';
import { STEM_INFO, BRANCH_INFO } from '../bazi.js';
import { DAY_MASTERS } from '../content.js';

export const CARD_VERSION = 3;
// The four designs shown on Dec 18 (A-D); tarot is the default.
export const CARD_STYLES = ['landscape', 'chart', 'tarot', 'poster'];
// Every design comes in two looks: the pixel one (this file) and the paper-cut one (paper.js).
export const CARD_LOOKS = ['paper', 'pixel'];
export const W = 1080;
export const H = 1920;

const INK = '#22211F'; const CREAM = '#F2EEE6'; const WINDOW = '#E8E2D6'; const GOLD = '#C9A24A'; const GREY = '#8E918F'; const RED = '#A33A2C';
export const EL_HEX = { wood: '#5E8A5C', fire: '#A33A2C', earth: '#5C3D24', metal: '#22211F', water: '#3B5B7A' };

// Per Day Master: card number, pinyin, one line, three words.
export const CARD_TEXT = {
  甲: { n: 'I', pin: 'Jiǎ', line: 'You grow straight toward the light.', kw: ['steady', 'principled', 'ambitious'] },
  乙: { n: 'II', pin: 'Yǐ', line: 'You find a way around anything.', kw: ['adaptable', 'graceful', 'resourceful'] },
  丙: { n: 'III', pin: 'Bǐng', line: 'You light up the room without trying.', kw: ['warm', 'generous', 'visible'] },
  丁: { n: 'IV', pin: 'Dīng', line: 'You are the lamp in a dark room.', kw: ['perceptive', 'thoughtful', 'inspiring'] },
  戊: { n: 'V', pin: 'Wù', line: 'You are the still point everyone leans on.', kw: ['reliable', 'solid', 'protective'] },
  己: { n: 'VI', pin: 'Jǐ', line: 'Things grow when you tend them.', kw: ['nurturing', 'practical', 'patient'] },
  庚: { n: 'VII', pin: 'Gēng', line: 'You cut through. Life tests you, you win.', kw: ['decisive', 'direct', 'strong-willed'] },
  辛: { n: 'VIII', pin: 'Xīn', line: 'You notice what everyone else misses.', kw: ['refined', 'precise', 'elegant'] },
  壬: { n: 'IX', pin: 'Rén', line: 'Your mind never quite stops flowing.', kw: ['curious', 'resourceful', 'restless'] },
  癸: { n: 'X', pin: 'Guǐ', line: 'You change things slowly, from the inside.', kw: ['intuitive', 'gentle', 'persuasive'] },
};

export const DAY_NAMES = { MON: 'Monday', TUE: 'Tuesday', WED: 'Wednesday', THU: 'Thursday', FRI: 'Friday', SAT: 'Saturday', SUN: 'Sunday' };
const CARD = { x: 150, y: 190, w: 780, h: 1360 };
const WIN_X = CARD.x + 70; const WIN_W = 640;

// Line breaks for the quote, by measured width.
export function wrap(r, font, text, width) {
  const lines = [];
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (line && r.measure(font, next) > width) { lines.push(line); line = word; } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

// The largest of the fonts that fits the width.
export const fit = (r, fonts, text, width, spacing = 0) => fonts.find((f) => r.measure(f, text, spacing) <= width) || fonts.at(-1);

async function frame(r, stem, label) {
  // Dotted background, then the card, with the label above it.
  for (let y = 10; y < H; y += 24) for (let x = 10; x < W; x += 24) r.rect(x, y, 4, 4, '#000000', 0.125);
  await r.text('caps', label.toUpperCase(), W / 2, 138, CREAM, { align: 'center', spacing: 3.4 });
  return cardFrame(r, stem);
}

// The card's shadow, the card, its gold inner frame and corners, and its number.
async function cardFrame(r, stem) {
  const el = STEM_INFO[stem].element;
  r.rect(CARD.x + 16, CARD.y + 16, CARD.w, CARD.h, '#000000', 0.25);
  r.rect(CARD.x, CARD.y, CARD.w, CARD.h, CREAM);
  r.frame(CARD.x, CARD.y, CARD.w, CARD.h, 6, INK);
  r.frame(CARD.x + 16, CARD.y + 16, CARD.w - 32, CARD.h - 32, 3, GOLD);
  const corner = [[0, 0, 7, 1], [0, 1, 1, 6], [2, 2, 3, 1], [2, 3, 1, 2]];
  const s = 8; const inset = 24;
  for (const [fx, fy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
    for (const [x, y, w, h] of corner) {
      const px = fx ? CARD.x + CARD.w - inset - (x + w) * s : CARD.x + inset + x * s;
      const py = fy ? CARD.y + CARD.h - inset - (y + h) * s : CARD.y + inset + y * s;
      r.rect(px, py, w * s, h * s, GOLD);
    }
  }
  await r.text('numeral', CARD_TEXT[stem].n, W / 2, CARD.y + 118, GOLD, { align: 'center' });
  return el;
}

// Ink bounding box of the main art layer, in art pixels.
const BOX = {};
function artBox(stem) {
  if (!BOX[stem]) {
    let x0 = Infinity; let y0 = Infinity; let x1 = -1; let y1 = -1;
    for (const f of Object.values(CARD_ASSETS.art[stem].layers.at(-1).runs)) {
      for (let k = 0; k < f.length; k += 3) {
        x0 = Math.min(x0, f[k]); x1 = Math.max(x1, f[k] + f[k + 2]); y0 = Math.min(y0, f[k + 1]); y1 = Math.max(y1, f[k + 1] + 1);
      }
    }
    BOX[stem] = { x0, y0, w: x1 - x0, h: y1 - y0 };
  }
  return BOX[stem];
}

// The illustration window: the Day Master art, as large as fits, centred below the stem character.
async function artWindow(r, stem, y, h) {
  const el = STEM_INFO[stem].element;
  r.rect(WIN_X, y, WIN_W, h, WINDOW);
  r.clip(WIN_X, y, WIN_X + WIN_W, y + h);
  const art = CARD_ASSETS.art[stem];
  const b = artBox(stem);
  const top = y + 96; const bottom = y + h - 34; const room = bottom - top;
  let s = Math.max(1, Math.floor(Math.min((WIN_W - 60) / b.w, room / b.h)));
  if (stem === '丙') s = Math.min(s, room > 450 ? 5 : 4); // the sun's rays fill the rest
  const ax = WIN_X + Math.round((WIN_W - b.w * s) / 2) - b.x0 * s;
  const ay = top + Math.round((room - b.h * s) / 2) - b.y0 * s;
  for (const layer of art.layers) r.runs(layer.runs, ax + layer.x * s, ay + layer.y * s, s);
  r.unclip();
  r.frame(WIN_X, y, WIN_W, h, 3, INK);
  await r.text('stem', stem, WIN_X + 26, y + 80, EL_HEX[el]);
}

async function footer(r, line) {
  await r.text('body', line, W / 2, 1655, CREAM, { align: 'center' });
  await r.text('url', 'fourpillarsastro.com', W / 2, 1722, CREAM, { align: 'center' });
}

/** pillars: [year, month, day, hour], each { stem, branch } or null; style: one of CARD_STYLES; look: one of CARD_LOOKS. */
export async function dayMasterCard({ pillars, style = 'tarot', look = 'pixel' }) {
  if (look === 'paper') return paperCard(pillars, style);
  if (style === 'landscape') return landscapeCard(pillars);
  if (style === 'chart') return chartCard(pillars);
  if (style === 'poster') return posterCard(pillars);
  return tarotCard(pillars);
}

async function tarotCard(pillars) {
  const r = new Raster(W, H, EL_HEX[STEM_INFO[pillars[2].stem].element]);
  await frame(r, pillars[2].stem, 'my day master card');
  await tarotFace(r, pillars);
  await footer(r, 'Which card are you?');
  return r;
}

// Everything on the tarot card itself (the card's frame is drawn first).
async function tarotFace(r, pillars) {
  const stem = pillars[2].stem;
  const el = STEM_INFO[stem].element;
  const dm = DAY_MASTERS[stem];
  const t = CARD_TEXT[stem];
  await artWindow(r, stem, CARD.y + 170, 640);
  const cx = W / 2;
  let y = CARD.y + 170 + 640;
  const title = dm.image.replace(/\b\w/g, (c) => c.toUpperCase());
  await r.text(fit(r, ['title', 'big'], title, 680), title, cx, y + 104, INK, { align: 'center' });
  await r.text('caps', `${dm.name} · ${t.pin.normalize('NFD').replace(/[\u0300-\u036f]/g, '')}`.toUpperCase(), cx, y + 156, EL_HEX[el] === INK ? GREY : EL_HEX[el], { align: 'center', spacing: 3.4 });
  y += 222;
  for (const line of wrap(r, 'quote', `“${t.line}”`, 620)) { await r.text('quote', line, cx, y, INK, { align: 'center' }); y += 50; }
  await r.text('small', t.kw.join(' · ').toUpperCase(), cx, y + 18, GREY, { align: 'center', spacing: 3 });
  // The person's own chart, day pillar in colour.
  const cols = pillars.map((p, i) => (p ? { p, i } : null)).filter(Boolean);
  const gap = 160;
  const x0 = cx - ((cols.length - 1) * gap) / 2;
  for (const [k, { p, i }] of cols.entries()) {
    const x = x0 + k * gap;
    await r.text('small', ['YEAR', 'MONTH', 'DAY', 'HOUR'][i], x, CARD.y + CARD.h - 136, i === 2 ? EL_HEX[el] === INK ? INK : EL_HEX[el] : GREY, { align: 'center', spacing: 2 });
    await r.text('cjk', p.stem + p.branch, x, CARD.y + CARD.h - 76, i === 2 ? (EL_HEX[el] === INK ? INK : EL_HEX[el]) : INK, { align: 'center', spacing: 2 });
  }
}

/**
 * The tarot card as a print file: the card on its element colour with the Four Pillars logo
 * under it. page: { w, h } in layout units (the card is 780 x 1360), k: pixels per unit;
 * smooth: halve the result (for print areas between two zooms).
 */
export async function tarotPrint(pillars, { w, h, k = 3, smooth = false }) {
  const stem = pillars[2].stem;
  const r = new Raster(w, h, EL_HEX[STEM_INFO[stem].element], { k });
  const LOGO_GAP = 76; const LOGO_H = 31;
  const top = Math.round((h - (CARD.h + LOGO_GAP + LOGO_H)) / 2);
  r.translate(Math.round(w / 2 - (CARD.x + CARD.w / 2)), top - CARD.y);
  await cardFrame(r, stem);
  await tarotFace(r, pillars);
  r.translate(0, 0);
  const lw = 42 + r.measure('logo', 'FOUR PILLARS', 5.5);
  await logo(r, Math.round((w - lw) / 2), top + CARD.h + LOGO_GAP, CREAM);
  return smooth ? r.smoothHalf() : r;
}

/** forecast: weekForecast() output; stem: the Day Master. */
export async function weekCard({ stem, forecast: f, look = 'pixel' }) {
  if (look === 'paper') return paperWeekCard({ stem, forecast: f });
  const el = STEM_INFO[stem].element;
  const accent = EL_HEX[el] === INK ? RED : EL_HEX[el];
  const r = new Raster(W, H, EL_HEX[el]);
  await frame(r, stem, `my week · ${f.label}`);
  const wy = CARD.y + 170; const wh = 520;
  await artWindow(r, stem, wy, wh);
  const cx = W / 2;
  let y = wy + wh;
  const best = f.days.find((d) => d.date === f.best.date);
  const head = `${DAY_NAMES[f.best.dow]} is my day.`;
  await r.text(fit(r, ['big', 'url'], head, 680), head, cx, y + 92, INK, { align: 'center' });
  await r.text('caps', `${best.title} · best day`.toUpperCase(), cx, y + 142, accent, { align: 'center', spacing: 3.4 });

  // Seven days: the day's pillar and how well it works with the chart (1-4 blocks).
  y += 182;
  const cw = 86; const g = 6; const ch = 268;
  for (const [i, d] of f.days.entries()) {
    const x = WIN_X + i * (cw + g);
    const isBest = d.date === f.best.date; const isEasy = f.easy && d.date === f.easy.date;
    if (isBest) r.rect(x, y, cw, ch, INK);
    else if (isEasy) r.frame(x, y, cw, ch, 3, RED);
    const fg = isBest ? CREAM : INK;
    await r.text('small', d.dow, x + cw / 2, y + 36, isBest ? CREAM : isEasy ? RED : GREY, { align: 'center', spacing: 1 });
    await r.text('cjks', d.stem, x + cw / 2, y + 84, fg, { align: 'center' });
    await r.text('cjks', d.branch, x + cw / 2, y + 120, fg, { align: 'center' });
    for (let k = 0; k < 4; k++) {
      const on = k < d.rating;
      const by = y + ch - 24 - k * 26;
      r.rect(x + 16, by, cw - 32, 18, on ? (isBest ? GOLD : accent) : (isBest ? '#3A3936' : '#DDD7CB'));
    }
  }
  y += ch + 62;
  if (f.easy) {
    const easy = f.days.find((d) => d.date === f.easy.date);
    await r.text('text', `Go easy: ${DAY_NAMES[f.easy.dow]}, ${easy.title.toLowerCase()}`, cx, y, INK, { align: 'center' });
    y += 46;
  }
  await r.text('text', `Colour of the week: ${f.colour.name}`, cx, y, INK, { align: 'center' });
  await footer(r, 'Your week ahead, every Sunday');
  return r;
}

// ---- The other three designs ------------------------------------------------------------

const cap = (w) => w[0].toUpperCase() + w.slice(1);
export const dmName = (stem) => DAY_MASTERS[stem].name;
export const dmImage = (stem) => DAY_MASTERS[stem].image.toLowerCase(); // "the sun"
export const sign = (pillars) => `${cap(STEM_INFO[pillars[0].stem].element)} ${cap(BRANCH_INFO[pillars[0].branch].animal)}`;
export const plainPin = (stem) => CARD_TEXT[stem].pin.normalize('NFD').replace(/[\u0300-\u036f]/g, '');

// The four-bar mark and the wordmark.
async function logo(r, x, y, colour) {
  const k = 28 / 79;
  for (const [bx, by, bw, bh] of [[0, 25, 12, 61], [22, 1, 12, 85], [44, 44, 12, 42], [66, 13, 12, 73]]) r.rect(x + bx * k, y + by * k, bw * k, bh * k, colour);
  await r.text('logo', 'FOUR PILLARS', x + 42, y + 29, colour, { spacing: 5.5 });
}

// Day Master art at an integer scale, centred on cx, bottom edge at `bottom`.
function drawArt(r, stem, cx, bottom, maxW, maxH, recolour = null) {
  const art = CARD_ASSETS.art[stem];
  const s = Math.max(1, Math.floor(Math.min(maxW / art.w, maxH / art.h)));
  const ax = Math.round(cx - (art.w * s) / 2);
  const ay = bottom - art.h * s;
  for (const layer of art.layers) r.runs(layer.runs, ax + layer.x * s, ay + layer.y * s, s, s, recolour);
}

// Element tally of the visible characters.
export function elementCounts(pillars) {
  const c = { wood: 0, fire: 0, earth: 0, metal: 0, water: 0 };
  for (const p of pillars) if (p) { c[STEM_INFO[p.stem].element]++; c[BRANCH_INFO[p.branch].element]++; }
  return c;
}

// A boxed URL; returns nothing. fill null = outline only.
async function urlBox(r, x, yTop, colour, fill, textColour, alignRight = true) {
  const w = r.measure('pix34', 'fourpillarsastro.com') + 48;
  const bx = alignRight ? x - w : x;
  if (fill) r.rect(bx, yTop, w, 66, fill); else r.frame(bx, yTop, w, 66, 3, colour);
  await r.text('pix34', 'fourpillarsastro.com', bx + 24, yTop + 45, textColour);
}

// A: pixel landscape on rice paper, art sinking behind the mountains, a pillars card below.
async function landscapeCard(pillars) {
  const stem = pillars[2].stem;
  const el = STEM_INFO[stem].element;
  const col = EL_HEX[el];
  const r = new Raster(W, H, CREAM);
  await logo(r, 90, 88, INK);
  await r.text('caps18', 'MY DAY MASTER', 990, 116, GREY, { align: 'right', spacing: 2.6 });
  await r.text('pix40', 'I am', 90, 262, GREY);
  const name = dmName(stem);
  await r.text(fit(r, ['huge', 'name'], name, 740), name, 90, 392, INK);
  await r.text(fit(r, ['sub', 'pix44'], `${dmImage(stem)}.`, 740), `${dmImage(stem)}.`, 90, 490, col);
  r.rect(870, 296, 120, 120, col);
  await r.text('dot16', stem, 930, 396, CREAM, { align: 'center', scale: 5 });

  drawArt(r, stem, W / 2, stem === '丙' ? 1190 : 1290, stem === '丙' ? 330 : 600, 640);
  CARD_ASSETS.mountains.forEach((m, i) => {
    for (let t = -1; t < 3; t++) r.runs(m.runs, -i * 90 + t * m.w * 4, 1326 - m.h * 8, 4, 8);
  });
  r.rect(0, 1320, W, H - 1320, INK);

  // The four pillars on a small card, day pillar in colour.
  const top = 1390; const h = 230;
  r.rect(90, top, 900, h, CREAM);
  r.frame(90, top, 900, h, 4, '#000000');
  for (let i = 0; i < 4; i++) {
    const p = pillars[i]; const cx = 90 + 900 * (i + 0.5) / 4;
    await r.text('caps18', ['YEAR', 'MONTH', 'DAY', 'HOUR'][i], cx, top + 46, GREY, { align: 'center', spacing: 2.6 });
    if (!p) { await r.text('dot16', '?', cx, top + 150, '#BDB6AB', { align: 'center', scale: 4 }); continue; }
    if (i === 2) r.rect(cx - 52, top + 64, 104, 150, col);
    const fg = i === 2 ? CREAM : INK;
    await r.text('dot16', p.stem, cx, top + 132, fg, { align: 'center', scale: 4 });
    await r.text('dot16', p.branch, cx, top + 198, fg, { align: 'center', scale: 4 });
  }
  await r.text('caps22', CARD_TEXT[stem].kw.join(' · ').toUpperCase(), 90, 1722, '#BDB6AB', { spacing: 3 });
  await r.text('body34', "What's yours?", 90, 1782, CREAM);
  await urlBox(r, 990, 1716, CREAM, null, CREAM);
  return r;
}

// B: dark birth-chart card, the eight characters large and coloured by element.
async function chartCard(pillars) {
  const stem = pillars[2].stem;
  const el = STEM_INFO[stem].element;
  const DK = { wood: '#6FA46C', fire: '#C9503E', earth: '#A07850', metal: '#B9B4AA', water: '#5A82AA' };
  const BG = '#1B1A18';
  const r = new Raster(W, H, BG);
  await logo(r, 90, 88, CREAM);
  await r.text('caps18', 'MY BIRTH CHART', 990, 116, GREY, { align: 'right', spacing: 2.6 });
  await r.text('caps22', 'DAY MASTER', 90, 238, GREY, { spacing: 3 });
  await r.text(fit(r, ['name', 'sub'], dmName(stem), 600), dmName(stem), 90, 340, CREAM);
  const sub = `${dmImage(stem)} · ${sign(pillars)}`;
  await r.text(fit(r, ['pix44', 'pix34'], sub, 600), sub, 90, 410, DK[el]);
  const light = (hex) => {
    const [rr, gg, bb] = [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16));
    return rr * 0.3 + gg * 0.59 + bb * 0.11 < 70 ? '#D8D2C6' : hex;
  };
  drawArt(r, stem, 860, 470, stem === '丙' ? 120 : 260, 290, light);

  const top = 540; const cw = 225; const gap = 10; const ch = 640;
  for (let i = 0; i < 4; i++) {
    const p = pillars[i]; const x = 70 + i * (cw + gap); const cx = x + cw / 2;
    if (i === 2) { r.rect(x, top, cw, ch, '#2C2B28'); r.frame(x, top, cw, ch, 4, CREAM); }
    await r.text('caps18', i === 2 ? 'YOU' : ['YEAR', 'MONTH', 'DAY', 'HOUR'][i], cx, top + 56, i === 2 ? CREAM : GREY, { align: 'center', spacing: 2.6 });
    if (!p) { await r.text('dot16', '?', cx, top + 330, '#4A4743', { align: 'center', scale: 9 }); continue; }
    const se = STEM_INFO[p.stem].element; const be = BRANCH_INFO[p.branch].element;
    await r.text('dot16', p.stem, cx, top + 232, DK[se], { align: 'center', scale: 9 });
    await r.text('caps18', se.toUpperCase(), cx, top + 290, GREY, { align: 'center', spacing: 2.6 });
    await r.text('dot16', p.branch, cx, top + 520, DK[be], { align: 'center', scale: 9 });
    await r.text('caps18', be.toUpperCase(), cx, top + 578, GREY, { align: 'center', spacing: 2.6 });
  }

  const c = elementCounts(pillars);
  await r.text('caps22', 'MY FIVE ELEMENTS', 90, 1284, GREY, { spacing: 3 });
  let y = 1316;
  for (const e of Object.keys(c)) {
    await r.text('caps22', e.toUpperCase(), 90, y + 24, '#BDB6AB', { spacing: 3 });
    for (let k = 0; k < 8; k++) r.rect(300 + k * 70, y, 62, 30, k < c[e] ? DK[e] : '#34332F');
    await r.text('pix34', String(c[e]), 880, y + 28, CREAM);
    y += 52;
  }
  r.rect(90, 1640, 900, 3, '#3A3935');
  await r.text('body34', 'Free chart in 30 seconds', 90, 1736, CREAM);
  await urlBox(r, 990, 1690, CREAM, CREAM, BG);
  return r;
}

// D: bold poster in the element colour, a giant stem character behind cream art.
async function posterCard(pillars) {
  const stem = pillars[2].stem;
  const el = STEM_INFO[stem].element;
  const col = EL_HEX[el];
  const r = new Raster(W, H, col);
  await logo(r, 90, 88, CREAM);
  await r.text('caps18', `${plainPin(stem)} · ${dmName(stem)}`.toUpperCase(), 990, 116, CREAM, { align: 'right', spacing: 2.6 });
  await r.text('dot16', stem, W / 2, 1060, CREAM, { align: 'center', scale: 60, alpha: 0.14 });
  drawArt(r, stem, W / 2, 1130, stem === '丙' ? 250 : 520, 600, () => CREAM);
  const head = `I'm ${dmImage(stem)}.`;
  await r.text(fit(r, ['poster', 'name', 'sub'], head, 900), head, 90, 1330, CREAM);
  let y = 1420;
  const body = `${CARD_TEXT[stem].line} ${dmName(stem)} Day Master, ${sign(pillars)}.`;
  for (const line of wrap(r, 'line', body, 880)) { await r.text('line', line, 90, y, CREAM); y += 56; }
  let x = 90;
  for (const p of pillars) {
    if (!p) continue;
    await r.text('dot16', p.stem + p.branch, x, 1676, CREAM, { scale: 3, spacing: 4 });
    x += r.measure('dot16', p.stem + p.branch, 4, 3) + 34;
  }
  await urlBox(r, 990, 1742, CREAM, CREAM, col);
  return r;
}
