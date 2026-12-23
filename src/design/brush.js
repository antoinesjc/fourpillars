// Draws brush characters (saying-glyphs.js) and the red seal at any size: outlines in,
// anti-aliased alpha bitmaps out, for the print PNG. No canvas or wasm, like png.js.

import { BRUSH_PATHS } from './saying-glyphs.js';
import { GLYPH_PATHS } from './glyphs.js';

// Outline -> closed polygons in em units. Handles what the generators write: M L H V Q C Z.
function polygons(d) {
  const out = [];
  let pts = null; let x = 0; let y = 0;
  const line = (nx, ny) => { x = nx; y = ny; pts.push(x, y); };
  for (const [, cmd, rest] of d.matchAll(/([MLHVQCZ])([^MLHVQCZ]*)/g)) {
    const v = (rest.match(/-?[\d.]+/g) || []).map(Number);
    if (cmd === 'M') { pts = []; out.push(pts); line(v[0], v[1]); for (let i = 2; i < v.length; i += 2) line(v[i], v[i + 1]); }
    else if (cmd === 'L') for (let i = 0; i < v.length; i += 2) line(v[i], v[i + 1]);
    else if (cmd === 'H') for (const a of v) line(a, y);
    else if (cmd === 'V') for (const a of v) line(x, a);
    else if (cmd === 'Q') for (let i = 0; i < v.length; i += 4) {
      const [x0, y0, x1, y1, x2, y2] = [x, y, ...v.slice(i, i + 4)];
      const n = Math.min(12, 2 + Math.ceil(Math.hypot(x0 - 2 * x1 + x2, y0 - 2 * y1 + y2) / 20));
      for (let k = 1; k <= n; k++) { const t = k / n; const u = 1 - t; line(u * u * x0 + 2 * u * t * x1 + t * t * x2, u * u * y0 + 2 * u * t * y1 + t * t * y2); }
    } else if (cmd === 'C') for (let i = 0; i < v.length; i += 6) {
      const [x0, y0, x1, y1, x2, y2, x3, y3] = [x, y, ...v.slice(i, i + 6)];
      for (let k = 1; k <= 12; k++) { const t = k / 12; const u = 1 - t; line(u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3, u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3); }
    }
  }
  return out;
}

const SUB = 4; // sample lines per pixel row; horizontal coverage is exact

// Alpha bitmap (em x em) of an outline: non-zero winding fill.
function rasterize(d, em) {
  const k = em / 1000;
  const rows = Array.from({ length: em * SUB }, () => []);
  for (const p of polygons(d)) {
    for (let i = 0; i < p.length; i += 2) {
      const j = (i + 2) % p.length;
      let [xa, ya, xb, yb] = [p[i] * k, p[i + 1] * k * SUB, p[j] * k, p[j + 1] * k * SUB];
      if (ya === yb) continue;
      const dir = ya < yb ? 1 : -1;
      if (dir < 0) [xa, ya, xb, yb] = [xb, yb, xa, ya];
      const slope = (xb - xa) / (yb - ya);
      for (let s = Math.max(0, Math.ceil(ya - 0.5)); s + 0.5 < yb && s < rows.length; s++) rows[s].push([xa + (s + 0.5 - ya) * slope, dir]);
    }
  }
  const data = new Uint8Array(em * em);
  const acc = new Float32Array(em + 2);
  for (let y = 0; y < em; y++) {
    acc.fill(0);
    let any = false;
    for (let s = y * SUB; s < (y + 1) * SUB; s++) {
      const xs = rows[s].sort((a, b) => a[0] - b[0]);
      let wind = 0;
      for (let i = 0; i + 1 < xs.length; i++) {
        wind += xs[i][1];
        if (!wind) continue;
        const a = Math.max(0, Math.min(em, xs[i][0])); const b = Math.max(0, Math.min(em, xs[i + 1][0]));
        if (b <= a) continue;
        any = true;
        const ia = Math.floor(a); const ib = Math.floor(b);
        // acc is a difference array: the span adds its exact cover to each pixel it touches.
        if (ia === ib) { acc[ia] += b - a; acc[ia + 1] -= b - a; } else {
          acc[ia] += ia + 1 - a; acc[ia + 1] += a - ia;
          acc[ib] += b - ib - 1; acc[ib + 1] -= b - ib;
        }
      }
    }
    if (!any) continue;
    let sum = 0;
    for (let x = 0; x < em; x++) { sum += acc[x]; data[y * em + x] = Math.max(0, Math.min(255, Math.round((sum / SUB) * 255))); }
  }
  return data;
}

// The seal: a red square with the Day Master character left open, so the cloth shows through.
export const SEAL = { inset: 0.1 }; // margin around the character, as a share of the seal
const sealGlyph = (stem) => GLYPH_PATHS[`B${stem}`]; // the serif bold already used for engraving

/** { size, data } alpha bitmap for one placed mark ({ kind: 'brush' | 'seal', char, size }). */
export function markBitmap({ kind, char, size }) {
  if (kind === 'brush') return rasterize(BRUSH_PATHS[char], size);
  const data = new Uint8Array(size * size).fill(255);
  const off = Math.round(size * SEAL.inset);
  const em = size - 2 * off;
  const glyph = rasterize(sealGlyph(char), em);
  for (let y = 0; y < em; y++) for (let x = 0; x < em; x++) data[(y + off) * size + x + off] = 255 - glyph[y * em + x];
  return data;
}

/** The same mark as SVG. */
export function markSvg({ kind, char, x, y, size }, sealInk) {
  if (kind === 'brush') return `<path transform="translate(${x} ${y}) scale(${size / 1000})" d="${BRUSH_PATHS[char]}"/>`;
  const k = 1 - 2 * SEAL.inset;
  // A mask would do, but even-odd keeps it one path and blends like the rest of the print.
  const a = -SEAL.inset / k * 1000; const b = 1000 - a;
  return `<path fill="${sealInk}" fill-rule="evenodd" transform="translate(${x + size * SEAL.inset} ${y + size * SEAL.inset}) scale(${(size * k) / 1000})" d="M${a} ${a}H${b}V${b}H${a}Z${sealGlyph(char)}"/>`;
}
