// The personal saying (src/saying.js) as a design for merch: brush characters only, no
// pillars, no animal, no English.
//
// A saying is passed around as a short design code: "s", the Day Master's index (0-9) and
// s(trong) or g(entle). 甲 strong = "s0s". It says nothing else about the chart.

import { STEMS } from './layout.js';
import { SAYINGS } from '../saying.js';
import { BRUSH_BOXES } from './saying-glyphs.js';

export const SAYING_CODES = [...STEMS].flatMap((_, i) => [`s${i}s`, `s${i}g`]);
export const sayingCode = (stem, strong) => `s${STEMS.indexOf(stem)}${strong ? 's' : 'g'}`;

/** { code, kind: 'saying', stem, lines, text, en } or null. */
export function parseSaying(code) {
  const m = /^s(\d)([sg])$/.exec(String(code || ''));
  if (!m) return null;
  const stem = STEMS[Number(m[1])];
  const s = SAYINGS[stem][m[2] === 's' ? 'strong' : 'gentle'];
  // One sentence over two lines (no comma in the pinyin) stays unbroken on a bar.
  return { code: m[0], kind: 'saying', stem, lines: s.zh, text: s.zh.join(''), en: s.en, halves: s.py.includes(',') };
}

// Sizes in ems of one character.
const PITCH = 1.06; // one character to the next in a column
const COLUMN = 1.3; // one column to the next
const SEAL_GAP = 0.32;
const SEAL_SIZE = 0.5;

/**
 * place.layout:
 *   'columns' (tee): top to bottom, right to left, as calligraphy hangs, with the red seal of
 *     the Day Master under the last column. place: { maxEm, maxHeight, top } in px.
 *   'column' / 'row' (bar necklace / bracelet): one line, sized to the bar. place: { maxEm, fill }.
 * Returns { marks: [{ kind, char, x, y, size }], rows: [], glyphs: [], top, height }.
 */
export function placeSaying(design, place) {
  const { width: W, height: H } = place;
  const marks = [];
  if (place.layout === 'columns') {
    const { lines } = design;
    const longest = Math.max(...lines.map((l) => l.length));
    const units = (n) => (n - 1) * PITCH + 1;
    // The seal hangs under the last column; it only adds height when that column is a longest one.
    const tall = Math.max(units(longest), units(lines.at(-1).length) + SEAL_GAP + SEAL_SIZE);
    const em = Math.round(Math.min(place.maxEm, place.maxHeight / tall));
    const top = place.top;
    lines.forEach((line, i) => {
      const cx = W / 2 + ((lines.length - 1) / 2 - i) * COLUMN * em;
      [...line].forEach((char, k) => marks.push({ kind: 'brush', char, x: Math.round(cx - em / 2), y: Math.round(top + k * PITCH * em), size: em }));
      if (i === lines.length - 1) {
        const size = Math.round(em * SEAL_SIZE);
        marks.push({ kind: 'seal', char: design.stem, x: Math.round(cx - size / 2), y: Math.round(top + (units(line.length) + SEAL_GAP) * em), size });
      }
    });
    return { rows: [], glyphs: [], marks, top, height: Math.round(tall * em) };
  }
  const across = place.layout === 'row';
  const chars = design.lines.flatMap((l, i) => [...l].map((char) => ({ char, i })));
  const pitch = chars.length <= 4 ? 1.4 : 1.14;
  const gap = design.halves ? 0.55 : 0; // between the two halves
  const units = (chars.length - 1) * pitch + (design.lines.length - 1) * gap + 1;
  const em = Math.round(Math.min(place.maxEm, ((across ? W : H) * place.fill) / units));
  const start = ((across ? W : H) - units * em) / 2;
  chars.forEach(({ char, i }, k) => {
    const along = Math.round(start + (k * pitch + i * gap) * em);
    const mid = Math.round((across ? H : W) / 2 - em / 2);
    marks.push({ kind: 'brush', char, x: across ? along : mid, y: across ? mid : along, size: em });
  });
  return { rows: [], glyphs: [], marks, top: across ? Math.round(H / 2 - em / 2) : Math.round(start), height: across ? em : Math.round(units * em) };
}

/** Ink box of a placed mark, in canvas px (for tests and fit checks). */
export function markBox({ kind, char, x, y, size }) {
  if (kind === 'seal') return [x, y, x + size, y + size];
  const b = BRUSH_BOXES[char];
  return [x + (b[0] * size) / 1000, y + (b[1] * size) / 1000, x + (b[2] * size) / 1000, y + (b[3] * size) / 1000];
}
