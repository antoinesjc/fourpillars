// The Zodiac Collection design: the year animal in pixels, and under it the chart's
// characters in columns (year, month, day, hour), each with its 年 月 日 時 label.
// No English anywhere on the design.
//
// A chart is passed around as a short "design code": the sexagenary index (0-59)
// of each pillar, year first, joined by dashes, with "x" for an unknown hour.
// Example: 戊辰 己未 丁丑 丁未 -> "4-55-13-43". Birth dates are never needed.

import { ANIMAL_GRIDS } from './animals.js';
import { GLYPH_EM } from './glyphs.js';

export const STEMS = '甲乙丙丁戊己庚辛壬癸';
export const BRANCHES = '子丑寅卯辰巳午未申酉戌亥';
export const ANIMALS = ['rat', 'ox', 'tiger', 'rabbit', 'dragon', 'snake', 'horse', 'goat', 'monkey', 'rooster', 'dog', 'pig'];
const LABELS = '年月日時';

// Sizes are in animal "cells". CELL is the print size of one cell in pixels at 300 dpi
// (90 px = 0.3 in). Glyph bitmaps in glyphs.js are rendered for this cell size.
export const CELL = 90;
// Bump when the look of the design changes, so cached previews and print files refresh.
export const DESIGN_VERSION = 1;
export const SPEC = {
  charEm: 2.6, // pillar character size
  colPitch: 4.8, // distance between pillar columns
  rowPitch: 2.8, // stem to branch
  gap: 3.4, // animal bottom to first row of characters
  labelGap: 3.15, // branch top to label top
  labelEm: 0.9, // 年 月 日 時
};
if (Math.round(SPEC.charEm * CELL) !== GLYPH_EM.main || Math.round(SPEC.labelEm * CELL) !== GLYPH_EM.label) {
  throw new Error('glyphs.js is out of date: run scripts/build-design-glyphs.py');
}

export function ganZhiIndex(stem, branch) {
  const s = STEMS.indexOf(stem);
  const b = BRANCHES.indexOf(branch);
  if (s < 0 || b < 0 || s % 2 !== b % 2) return -1;
  for (let i = 0; i < 60; i++) if (i % 10 === s && i % 12 === b) return i;
  return -1;
}

export function designCode(pillars) {
  return ['year', 'month', 'day', 'hour'].map((k) => (pillars[k] ? ganZhiIndex(pillars[k].stem, pillars[k].branch) : 'x')).join('-');
}

// Returns { animal, columns: [{ stem, branch, label }] } or null if the code is invalid.
export function parseCode(code) {
  const m = /^(\d{1,2})-(\d{1,2})-(\d{1,2})-(\d{1,2}|x)$/.exec(String(code || ''));
  if (!m) return null;
  const idx = m.slice(1).map((v) => (v === 'x' ? null : Number(v)));
  if (idx.slice(0, 3).some((v) => v > 59) || (idx[3] !== null && idx[3] > 59)) return null;
  const columns = [];
  idx.forEach((v, i) => {
    if (v !== null) columns.push({ stem: STEMS[v % 10], branch: BRANCHES[v % 12], label: LABELS[i] });
  });
  return { code: m[0], animal: ANIMALS[idx[0] % 12], columns };
}

// Ink bounding box of an animal grid, in cells.
function gridBox(grid) {
  let x0 = Infinity; let x1 = -1; let y0 = Infinity; let y1 = -1;
  grid.forEach((row, y) => [...row].forEach((c, x) => {
    if (c !== '#') return;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }));
  return { x0, y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

// Height of the whole design block in cells. Without labels it ends at the branch row.
export function blockHeight(design, labels = true) {
  return gridBox(ANIMAL_GRIDS[design.animal]).h + SPEC.gap + SPEC.rowPitch + (labels ? SPEC.labelGap + SPEC.labelEm : SPEC.charEm);
}

// Place a design on a canvas. `place` is { width, height, cell, top } or
// { width, height, cell, centerY, centerX } (centre of the block, as fractions of the canvas;
// centerX defaults to the middle).
// Returns integer-pixel geometry:
//   rows: [{ y, h, spans: [[x0, x1], ...] }]   animal ink, one entry per grid row
//   glyphs: [{ key, x, y, em }]                 em box top-left; key as in glyphs.js
export function placeDesign(design, place) {
  const c = place.cell;
  const grid = ANIMAL_GRIDS[design.animal];
  const box = gridBox(grid);
  const cx = place.width * (place.centerX ?? 0.5);
  // labels: false drops the 年 月 日 時 line (small jewellery, where it is too fine to engrave).
  const labels = place.labels !== false;
  const blockH = blockHeight(design, labels) * c;
  const top = Math.round(place.top ?? place.height * place.centerY - blockH / 2);
  const left = Math.round(cx - (box.w * c) / 2);

  const rows = [];
  for (let gy = box.y0; gy < box.y0 + box.h; gy++) {
    const spans = [];
    const row = grid[gy];
    let x = box.x0;
    while (x < box.x0 + box.w) {
      if (row[x] === '#') {
        const s = x;
        while (row[x] === '#') x++;
        spans.push([left + (s - box.x0) * c, left + (x - box.x0) * c]);
      } else x++;
    }
    rows.push({ y: top + (gy - box.y0) * c, h: c, spans });
  }

  const glyphs = [];
  const charsTop = top + (box.h + SPEC.gap) * c;
  const n = design.columns.length;
  const em = Math.round(SPEC.charEm * c);
  const lem = Math.round(SPEC.labelEm * c);
  const pre = place.bold ? 'B' : ''; // Bold glyphs, for engraving
  design.columns.forEach((col, i) => {
    const colX = cx + (i - (n - 1) / 2) * SPEC.colPitch * c;
    const x = Math.round(colX - em / 2);
    glyphs.push({ key: pre + col.stem, x, y: Math.round(charsTop), em });
    glyphs.push({ key: pre + col.branch, x, y: Math.round(charsTop + SPEC.rowPitch * c), em });
    if (labels) glyphs.push({ key: `${pre}L${col.label}`, x: Math.round(colX - lem / 2), y: Math.round(charsTop + (SPEC.rowPitch + SPEC.labelGap) * c), em: lem });
  });
  return { rows, glyphs, top, height: Math.round(blockH) };
}

// The whole print: one copy of the design, or one per entry of place.centers (fractions of
// the width), e.g. both faces of a mug. Same shape as placeDesign's result.
export function placePrint(design, place) {
  if (place.layout === 'row' || place.layout === 'column') return placeChars(design, place);
  if (!place.centers) return placeDesign(design, place);
  const parts = place.centers.map((centerX) => placeDesign(design, { ...place, centerX }));
  return {
    rows: parts.flatMap((p) => p.rows),
    glyphs: parts.flatMap((p) => p.glyphs),
    top: parts[0].top,
    height: parts[0].height,
  };
}

// Characters only, no animal and no labels: for slim engraved jewellery, where the animal
// and the 年 月 日 時 labels would be too fine to engrave. The pillars keep their order
// (year first). 'row': one line, left to right (a bangle); 'column': one stack, top to
// bottom, as Chinese is written (a vertical bar). Pillars are set apart by a wider gap.
export const CHAR_SPEC = { pitch: 2.9, gap: 1.9 };
export function placeChars(design, place) {
  const c = place.cell;
  const em = Math.round(SPEC.charEm * c);
  const pre = place.bold ? 'B' : '';
  const chars = design.columns.flatMap((col, i) => [[pre + col.stem, i], [pre + col.branch, i]]);
  const n = design.columns.length;
  const span = ((chars.length - 1) * CHAR_SPEC.pitch + (n - 1) * CHAR_SPEC.gap + SPEC.charEm) * c;
  const cx = place.width * (place.centerX ?? 0.5);
  const cy = place.height * (place.centerY ?? 0.5);
  const start = (place.layout === 'row' ? cx : cy) - span / 2;
  const glyphs = chars.map(([key, pillar], k) => {
    const along = Math.round(start + (k * CHAR_SPEC.pitch + pillar * CHAR_SPEC.gap) * c);
    return place.layout === 'row'
      ? { key, x: along, y: Math.round(cy - em / 2), em }
      : { key, x: Math.round(cx - em / 2), y: along, em };
  });
  const top = place.layout === 'row' ? Math.round(cy - em / 2) : Math.round(start);
  return { rows: [], glyphs, top, height: place.layout === 'row' ? em : Math.round(span) };
}
