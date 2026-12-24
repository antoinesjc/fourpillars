// The paper-cut tarot card as a print file: the same card as paper.js draws for stories, but from
// outlines (src/design/vector.js), so it is sharp at poster size.

import { Vector } from '../design/vector.js';
import { CARD_TEXT, dmName, dmImage, plainPin } from './cards.js';
import { STEM_INFO } from '../bazi.js';

const INK = '#17191C'; const WHITE = '#FFFFFF'; const ASH = '#5B5F65';
const EL = { wood: '#257A4C', fire: '#CF3F27', earth: '#A8650A', metal: '#66717A', water: '#2F6FB0' };
const TINT = { wood: '#CBE3CC', fire: '#F7CDBD', earth: '#F7E3AE', metal: '#D9DEE2', water: '#C3DAEE' };
const LABELS = ['YEAR', 'MONTH', 'DAY', 'HOUR'];
const CARD = { w: 820, h: 1400 };

const lines = (face, text, size, width) => text.split(' ').reduce((out, word) => {
  const next = out.length ? `${out.at(-1)} ${word}` : word;
  if (out.length && Vector.measure(face, next, size) > width) out.push(word); else out[Math.max(0, out.length - 1)] = next;
  return out;
}, []);

/** page: { w, h, k } from print.js, in layout units and pixels per unit. */
export function paperTarot(pillars, page) {
  const { stem } = pillars[2]; const el = STEM_INFO[stem].element; const t = CARD_TEXT[stem];
  const v = new Vector(page.w, page.h, EL[el]);
  const { w, h } = CARD; const cx = page.w / 2; const x = cx - w / 2;
  const y = Math.round((page.h - (h + 76 + 32)) / 2);
  const caps = (text, at, colour, size = 23) => v.text('mid', text.toUpperCase(), cx, at, size, colour, { align: 'center', spacing: 1.5 });
  v.roundRect(x, y, w, h, 56, WHITE).roundRect(x + 20, y + 20, w - 40, h - 40, 40, INK).roundRect(x + 24, y + 24, w - 48, h - 48, 36, WHITE);
  v.text('head', t.n, cx, y + 104, 62, INK, { align: 'center' });
  const win = { x: x + 60, y: y + 140, w: w - 120, h: 690 };
  v.roundRect(win.x, win.y, win.w, win.h, 28, TINT[el]);
  v.art(stem, cx, win.y + win.h / 2 + 8, 640);
  v.roundRect(win.x, y + 42, 84, 84, 20, EL[el]);
  v.char('zh', stem, win.x + 42, y + 84, 66, WHITE);

  const title = dmImage(stem).replace(/\b\w/g, (c) => c.toUpperCase());
  const size = Math.min(84, (84 * 700) / Vector.measure('head', title, 84));
  v.text('head', title, cx, y + 936, size, INK, { align: 'center' });
  caps(`${dmName(stem)} · ${plainPin(stem)}`, y + 986, EL[el]);
  let ly = y + 1056;
  for (const l of lines('text', `“${t.line}”`, 42, 660)) { v.text('text', l, cx, ly, 42, INK, { align: 'center' }); ly += 52; }
  caps(t.kw.join(' · '), ly + 12, ASH);
  const cols = pillars.map((p, i) => ({ p, i })).filter((c) => c.p);
  for (const [k, { p, i }] of cols.entries()) {
    const px = cx + (k - (cols.length - 1) / 2) * 172; const colour = i === 2 ? EL[el] : INK;
    v.text('mid', LABELS[i], px, y + h - 126, 23, i === 2 ? colour : ASH, { align: 'center', spacing: 1.5 });
    v.text('zh', p.stem + p.branch, px, y + h - 66, 48, colour, { align: 'center', spacing: 2 });
  }
  v.mark(cx, y + h + 76, 32, WHITE);
  return v;
}

/** With png(), as the card routes expect. preview: a small one for the page. */
export const paperTarotPrint = (pillars, page, preview = false) => ({
  png: () => paperTarot(pillars, page).png({ scale: preview ? 0.6 : page.k, dpi: preview ? null : page.k * 100 }),
});
