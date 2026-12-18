// The shareable story cards (1080 x 1920 PNG): the Day Master card from a chart, and the weekly
// card from a member's forecast. Both use the "tarot card" design Antoine chose on Dec 18 2026:
// a cream card on the Day Master's element colour, the Day Master's pixel art over the mountains.

import { CARD_ASSETS } from './assets.js';
import { Raster } from './render.js';
import { STEM_INFO } from '../bazi.js';
import { DAY_MASTERS } from '../content.js';

export const CARD_VERSION = 1;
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

const DAY_NAMES = { MON: 'Monday', TUE: 'Tuesday', WED: 'Wednesday', THU: 'Thursday', FRI: 'Friday', SAT: 'Saturday', SUN: 'Sunday' };
const CARD = { x: 150, y: 190, w: 780, h: 1360 };
const WIN_X = CARD.x + 70; const WIN_W = 640;

// Line breaks for the quote, by measured width.
function wrap(r, font, text, width) {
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
const fit = (r, fonts, text, width, spacing = 0) => fonts.find((f) => r.measure(f, text, spacing) <= width) || fonts.at(-1);

async function frame(r, stem, label) {
  const el = STEM_INFO[stem].element;
  // Dotted background, the card's shadow, the card and its gold inner frame.
  for (let y = 10; y < H; y += 24) for (let x = 10; x < W; x += 24) r.rect(x, y, 4, 4, '#000000', 0.125);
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
  await r.text('caps', label.toUpperCase(), W / 2, 138, CREAM, { align: 'center', spacing: 3.4 });
  await r.text('numeral', CARD_TEXT[stem].n, W / 2, CARD.y + 118, GOLD, { align: 'center' });
  return el;
}

// The illustration window: Day Master art rising out of the pixel mountains.
async function artWindow(r, stem, y, h) {
  const el = STEM_INFO[stem].element;
  r.rect(WIN_X, y, WIN_W, h, WINDOW);
  r.clip(WIN_X, y, WIN_X + WIN_W, y + h);
  const art = CARD_ASSETS.art[stem];
  const room = h - (h < 600 ? 110 : 150);
  const s = stem === '丙' ? Math.max(1, Math.floor(room / 125)) : Math.max(1, Math.floor(Math.min(520 / art.w, room / art.h)));
  const ax = WIN_X + Math.round((WIN_W - art.w * s) / 2);
  const ay = y + h - 40 - art.h * s;
  for (const layer of art.layers) r.runs(layer.runs, ax + layer.x * s, ay + layer.y * s, s);
  // Mountains: three layers, staggered, each tiled twice across the window.
  const band = Math.round(h * 0.37);
  CARD_ASSETS.mountains.forEach((m, i) => {
    const sy = Math.max(1, Math.round(band / m.h));
    const sx = 3;
    for (let t = -1; t < 2; t++) r.runs(m.runs, WIN_X - i * 70 + t * m.w * sx, y + h - m.h * sy, sx, sy);
  });
  r.unclip();
  r.frame(WIN_X, y, WIN_W, h, 3, INK);
  await r.text('stem', stem, WIN_X + 26, y + 80, EL_HEX[el]);
}

async function footer(r, line) {
  await r.text('body', line, W / 2, 1655, CREAM, { align: 'center' });
  await r.text('url', 'fourpillarsastro.com', W / 2, 1722, CREAM, { align: 'center' });
}

/** pillars: [year, month, day, hour], each { stem, branch } or null. */
export async function dayMasterCard({ pillars }) {
  const stem = pillars[2].stem;
  const el = STEM_INFO[stem].element;
  const dm = DAY_MASTERS[stem];
  const t = CARD_TEXT[stem];
  const r = new Raster(W, H, EL_HEX[el]);
  await frame(r, stem, 'my day master card');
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
  await footer(r, 'Which card are you?');
  return r;
}

/** forecast: weekForecast() output; stem: the Day Master. */
export async function weekCard({ stem, forecast: f }) {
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
