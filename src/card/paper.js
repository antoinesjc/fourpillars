// The paper-cut look of the four Day Master story cards: the site's cut-paper pictures, black, white
// and grey, with colour only from the Day Master's element. Same text and layout idea as the pixel cards.
// Pictures and type come from paper-assets.js (tools/papercut/cards.mjs). Chinese characters are
// regular weight; only the giant one behind the poster is heavy.

import { Raster } from './render.js';
import { PAPER_ASSETS as A } from './paper-assets.js';
import { STEM_INFO, BRANCH_INFO } from '../bazi.js';
import { CARD_TEXT, W, H, wrap, fit, elementCounts, dmName, dmImage, sign, plainPin, DAY_NAMES } from './cards.js';

const INK = '#17191C'; const SAND = '#F3F2EE'; const WHITE = '#FFFFFF'; const ASH = '#5B5F65'; const STONE = '#DDDCD8'; const PALE = '#B4B5B4';
// Element colours as in public/css/paper.css: full, light (behind pictures), and bright (on black).
const EL = { wood: '#257A4C', fire: '#CF3F27', earth: '#A8650A', metal: '#66717A', water: '#2F6FB0' };
const TINT = { wood: '#CBE3CC', fire: '#F7CDBD', earth: '#F7E3AE', metal: '#D9DEE2', water: '#C3DAEE' };
const BRIGHT = { wood: '#5DBB87', fire: '#F0705A', earth: '#E9AE4E', metal: '#C3CBD1', water: '#79B0E4' };
const DEEP = { wood: '#1C5E3B', fire: '#A82F1B', earth: '#875006', metal: '#525C64', water: '#235891' };
const LABELS = ['YEAR', 'MONTH', 'DAY', 'HOUR'];
const URL_TEXT = 'fourpillarsastro.com';
const elOf = (stem) => STEM_INFO[stem].element;

async function logo(r, x, y, colour) {
  for (const [bx, by, bh] of [[0, 9, 22], [9, 0, 31], [18, 16, 15], [27, 5, 26]]) r.rect(x + bx, y + by, 5, bh, colour);
  await r.text('p-logo', 'FOUR PILLARS', x + 48, y + 27, colour);
}

const centred = (r, s, cx, cy, opts) => r.sprite(s, cx - s.w / 2, cy - s.h / 2, opts);
const caps = (r, text, x, y, colour, align = 'left') => r.text('p-caps', text.toUpperCase(), x, y, colour, { align, spacing: 1.5 });

async function urlPill(r, x, y, fill, colour) {
  const w = r.measure('p-body', URL_TEXT) + 64;
  r.roundRect(x - w, y, w, 76, 38, fill);
  await r.text('p-body', URL_TEXT, x - w + 32, y + 49, colour);
}

export async function paperCard(pillars, style) {
  return ({ landscape, chart, poster }[style] || tarot)(pillars);
}

// A: the Day Master standing between two rows of paper hills, a pillars card below.
async function landscape(pillars) {
  const { stem } = pillars[2]; const el = elOf(stem);
  const r = new Raster(W, H, SAND);
  await logo(r, 90, 88, INK);
  await caps(r, 'My Day Master', 990, 114, ASH, 'right');
  await r.text('p-mid', 'I am', 90, 246, ASH);
  await r.text(fit(r, ['p-huge', 'p-name'], dmName(stem), 700), dmName(stem), 90, 350, INK);
  await r.text(fit(r, ['p-sub', 'p-mid'], `${dmImage(stem)}.`, 740), `${dmImage(stem)}.`, 90, 432, EL[el]);
  r.roundRect(854, 262, 136, 136, 28, EL[el]);
  await r.text('p-tile', stem, 922, 364, WHITE, { align: 'center' });

  await centred(r, A.disc, W / 2, 890, { colour: TINT[el] });
  const back = A.hills['hills-back']; const front = A.hills['hills-front'];
  await r.sprite(back, 0, 1330 - back.h);
  const a = A.art[stem];
  await r.sprite(a, (W - a.w) / 2, (['丙', '辛', '癸'].includes(stem) ? 1190 : 1262) - a.h);
  await r.sprite(front, 0, 1340 - front.h);
  r.rect(0, 1338, W, H - 1338, INK);

  r.roundRect(90, 1390, 900, 250, 40, WHITE);
  for (let i = 0; i < 4; i++) {
    const p = pillars[i]; const cx = 90 + 900 * (i + 0.5) / 4; const me = i === 2;
    if (me) r.roundRect(cx - 82, 1410, 164, 210, 28, EL[el]);
    await caps(r, LABELS[i], cx, 1450, me ? WHITE : ASH, 'center');
    if (!p) { r.roundRect(cx - 24, 1536, 48, 6, 3, STONE); continue; }
    await r.text('p-zh68', p.stem, cx, 1527, me ? WHITE : INK, { align: 'center' });
    await r.text('p-zh68', p.branch, cx, 1601, me ? WHITE : INK, { align: 'center' });
  }
  await caps(r, CARD_TEXT[stem].kw.join(' · '), 90, 1706, PALE);
  await r.text('p-mid', "What's yours?", 90, 1784, WHITE);
  await urlPill(r, 990, 1732, WHITE, INK);
  return r;
}

// B: the birth chart on black, eight characters in their element colours, then the five elements.
async function chart(pillars) {
  const { stem } = pillars[2]; const el = elOf(stem);
  const r = new Raster(W, H, INK);
  const PANEL = '#26292D';
  await logo(r, 90, 88, WHITE);
  await caps(r, 'My birth chart', 990, 114, PALE, 'right');
  await caps(r, 'Day Master', 90, 252, PALE);
  await r.text(fit(r, ['p-name', 'p-sub'], dmName(stem), 600), dmName(stem), 90, 340, WHITE);
  await r.text('p-mid', dmImage(stem), 90, 404, BRIGHT[el]);
  await r.text('p-mid', sign(pillars), 90, 458, PALE);
  await centred(r, A.small[stem], 850, 330);

  const top = 540; const cw = 213; const gap = 16; const ch = 640;
  for (let i = 0; i < 4; i++) {
    const p = pillars[i]; const x = 90 + i * (cw + gap); const cx = x + cw / 2; const me = i === 2;
    r.roundRect(x, top, cw, ch, 32, me ? WHITE : PANEL);
    await caps(r, me ? 'You' : LABELS[i], cx, top + 58, me ? INK : PALE, 'center');
    if (!p) { await caps(r, 'Unknown', cx, top + 330, ASH, 'center'); continue; }
    for (const [c, e, y] of [[p.stem, elOf(p.stem), top + 242], [p.branch, BRANCH_INFO[p.branch].element, top + 508]]) {
      await r.text('p-zh160', c, cx, y, me ? EL[e] : BRIGHT[e], { align: 'center' });
      await caps(r, e, cx, y + 72, me ? ASH : PALE, 'center');
    }
  }

  await caps(r, 'My five elements', 90, 1270, PALE);
  let y = 1302;
  for (const [e, n] of Object.entries(elementCounts(pillars))) {
    await caps(r, e, 90, y + 25, WHITE);
    for (let k = 0; k < 8; k++) r.roundRect(270 + k * 78, y, 68, 34, 17, k < n ? BRIGHT[e] : '#33373C');
    await r.text('p-body', String(n), 990, y + 29, WHITE, { align: 'right' });
    y += 58;
  }
  await r.text('p-body', 'Free chart in 30 seconds', 90, 1761, WHITE);
  await urlPill(r, 990, 1712, WHITE, INK);
  return r;
}

// C: the numbered card.
async function tarot(pillars) {
  const { stem } = pillars[2]; const el = elOf(stem); const t = CARD_TEXT[stem];
  const r = new Raster(W, H, EL[el]);
  const cx = W / 2; const x = 130; const y = 190; const w = 820; const h = 1400;
  await caps(r, 'My Day Master card', cx, 134, WHITE, 'center');
  r.roundRect(x, y, w, h, 56, WHITE);
  r.roundRect(x + 20, y + 20, w - 40, h - 40, 40, INK);
  r.roundRect(x + 24, y + 24, w - 48, h - 48, 36, WHITE);
  await r.text('p-sub', t.n, cx, y + 104, INK, { align: 'center' });
  const win = { x: x + 60, y: y + 140, w: w - 120, h: 690 };
  r.roundRect(win.x, win.y, win.w, win.h, 28, TINT[el]);
  await centred(r, A.art[stem], cx, win.y + win.h / 2 + 8);
  r.roundRect(win.x, y + 42, 84, 84, 20, EL[el]);
  await r.text('p-zh68', stem, win.x + 42, y + 109, WHITE, { align: 'center' });

  const title = dmImage(stem).replace(/\b\w/g, (c) => c.toUpperCase());
  await r.text(fit(r, ['p-name', 'p-sub'], title, 700), title, cx, y + 936, INK, { align: 'center' });
  await caps(r, `${dmName(stem)} · ${plainPin(stem)}`, cx, y + 986, EL[el], 'center');
  let ly = y + 1056;
  for (const line of wrap(r, 'p-line', `“${t.line}”`, 660)) { await r.text('p-line', line, cx, ly, INK, { align: 'center' }); ly += 52; }
  await caps(r, t.kw.join(' · '), cx, ly + 12, ASH, 'center');
  const cols = pillars.map((p, i) => ({ p, i })).filter((c) => c.p);
  for (const [k, { p, i }] of cols.entries()) {
    const px = cx + (k - (cols.length - 1) / 2) * 172; const colour = i === 2 ? EL[el] : INK;
    await caps(r, LABELS[i], px, y + h - 126, i === 2 ? colour : ASH, 'center');
    await r.text('p-zh48', p.stem + p.branch, px, y + h - 66, colour, { align: 'center', spacing: 2 });
  }
  await r.text('p-mid', 'Which card are you?', cx, 1690, WHITE, { align: 'center' });
  await r.text('p-body', URL_TEXT, cx, 1746, WHITE, { align: 'center' });
  return r;
}

// D: the element's colour, a giant character and the picture as a cut-out with a white paper edge.
async function poster(pillars) {
  const { stem } = pillars[2]; const el = elOf(stem);
  const r = new Raster(W, H, EL[el]);
  await logo(r, 90, 88, WHITE);
  await caps(r, `${plainPin(stem)} · ${dmName(stem)}`, 990, 114, WHITE, 'right');
  await centred(r, A.giant[stem], W / 2, 690, { colour: DEEP[el] });
  await centred(r, A.sticker[stem], W / 2, 700);
  const head = `I'm ${dmImage(stem)}.`;
  await r.text(fit(r, ['p-huge', 'p-name', 'p-sub'], head, 900), head, 90, 1330, WHITE);
  let y = 1412;
  for (const line of wrap(r, 'p-line', `${CARD_TEXT[stem].line} ${dmName(stem)} Day Master, ${sign(pillars)}.`, 900)) { await r.text('p-line', line, 90, y, WHITE); y += 56; }
  let x = 90;
  for (const p of pillars) if (p) x += await r.text('p-zh48', p.stem + p.branch, x, 1642, WHITE, { spacing: 4 }) + 40;
  await urlPill(r, 990, 1712, WHITE, INK);
  return r;
}

// The weekly card in the Sunday email and on the account page: the Day Master over the hills, then the
// seven days with a bar for how well each one works with the chart.
export async function paperWeekCard({ stem, forecast: f }) {
  const el = elOf(stem); const LIFT = 250;
  const r = new Raster(W, H, SAND);
  const best = f.days.find((d) => d.date === f.best.date);
  const day = (dow) => DAY_NAMES[dow];
  await logo(r, 90, 88, INK);
  await caps(r, `My week · ${f.label}`, 990, 114, ASH, 'right');
  const head = `${day(f.best.dow)} is my day.`;
  await r.text(fit(r, ['p-huge', 'p-name', 'p-sub'], head, 900), head, 90, 262, INK);
  await r.text('p-mid', `Best day: ${best.title}`, 90, 338, EL[el]);

  await centred(r, A.disc, W / 2, 1010 - LIFT, { colour: TINT[el] });
  const back = A.hills['hills-back']; const front = A.hills['hills-front']; const a = A.art[stem];
  await r.sprite(back, 0, 1330 - LIFT - back.h);
  await r.sprite(a, (W - a.w) / 2, (['丙', '辛', '癸'].includes(stem) ? 1190 : 1262) - LIFT - a.h);
  await r.sprite(front, 0, 1340 - LIFT - front.h);
  r.rect(0, 1338 - LIFT, W, H - 1338 + LIFT, INK);

  const top = 1130; const ch = 372; const cw = 900 / 7;
  r.roundRect(90, top, 900, ch, 40, WHITE);
  for (const [i, d] of f.days.entries()) {
    const cx = 90 + cw * (i + 0.5); const isBest = d.date === f.best.date;
    const isEasy = f.easy && d.date === f.easy.date;
    if (isBest) r.roundRect(cx - 56, top + 16, 112, ch - 32, 28, EL[el]);
    await caps(r, d.dow, cx, top + 58, isBest ? WHITE : isEasy ? EL.fire : ASH, 'center');
    await r.text('p-zh68', d.stem, cx, top + 136, isBest ? WHITE : INK, { align: 'center' });
    await r.text('p-zh68', d.branch, cx, top + 212, isBest ? WHITE : INK, { align: 'center' });
    for (let k = 0; k < 4; k++) {
      const on = k < d.rating;
      r.roundRect(cx - 32, top + ch - 44 - k * 24, 64, 14, 7, on ? (isBest ? WHITE : isEasy ? EL.fire : INK) : (isBest ? DEEP[el] : STONE));
    }
  }
  let y = top + ch + 74;
  if (f.easy) {
    const easy = f.days.find((d) => d.date === f.easy.date);
    await r.text('p-body', `Go easy: ${day(f.easy.dow)}, ${easy.title.toLowerCase()}`, 90, y, WHITE);
    y += 54;
  }
  await r.text('p-body', `Colour of the week: ${f.colour.name}`, 90, y, WHITE);
  await r.text('p-body', 'Your week, every Sunday', 90, 1761, PALE);
  await urlPill(r, 990, 1712, WHITE, INK);
  return r;
}
