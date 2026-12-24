// A small vector canvas for the paper-cut pieces: flat-colour polygons and outline type, written as an
// SVG for the page or a print-ready PNG for Printify. No canvas or wasm, and the PNG is filled row by
// row, so a print of any size needs only a few rows of memory.

import { RunDeflate, chunk } from './png.js';
import { PAPER_SHAPES } from './paper-assets.js';

const parsed = new Map();
/** 'x y dx dy ...|x y ...' as arrays of absolute points. */
function rings(path) {
  let r = parsed.get(path);
  if (!r) {
    r = path ? path.split('|').map((ring) => {
      const n = ring.split(' ').map(Number);
      for (let i = 2; i < n.length; i++) n[i] += n[i - 2];
      return n;
    }) : [];
    parsed.set(path, r);
  }
  return r;
}

const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 0xFF, n & 0xFF]; };
const STEPS = 8; // see-through steps along an edge
const SUB = 4; // lines sampled per pixel row
const ART = 2000; // drawings are traced at this width

export class Vector {
  /** background: a colour, or null for see-through. */
  constructor(width, height, background = null) {
    this.w = width;
    this.h = height;
    this.background = background;
    this.shapes = []; // { path, x, y, kx, ky, fill }
  }

  add(path, x, y, kx, ky, fill) { if (path) this.shapes.push({ path, x, y, kx, ky, fill }); return this; }

  rect(x, y, w, h, fill) { return this.add('0 0 1 0 0 1 -1 0', x, y, w, h, fill); }

  roundRect(x, y, w, h, r, fill) {
    const pts = [];
    for (const [cx, cy, from] of [[w - r, r, -90], [w - r, h - r, 0], [r, h - r, 90], [r, r, 180]]) {
      for (let d = 0; d <= 90; d += 5) { const a = ((from + d) * Math.PI) / 180; pts.push(Math.round((cx + r * Math.cos(a)) * 10), Math.round((cy + r * Math.sin(a)) * 10)); }
    }
    for (let i = pts.length - 1; i > 1; i--) pts[i] -= pts[i - 2];
    return this.add(pts.join(' '), x, y, 0.1, 0.1, fill);
  }

  /** A drawing centred on cx, cy at width w. tint(colour) may change its colours. */
  art(name, cx, cy, w, tint = (c) => c) {
    const k = w / ART;
    const h = name === 'cloud' ? ART / 2 : ART;
    for (const [colour, path] of PAPER_SHAPES.art[name]) this.add(path, cx - w / 2, cy - (h * k) / 2, k, k, tint(colour));
    return this;
  }

  /** The paper hills across x..x+w, standing on `bottom`. */
  hills(x, bottom, w, h) {
    for (const [colour, path] of PAPER_SHAPES.art.hills) this.add(path, x - w * 0.01, bottom - h, (w * 1.02) / ART, (h * 1.01) / 500, colour);
    return this;
  }

  /** The cut-paper sun has one colour. */
  sun(cx, cy, w, fill) { return this.art('sun', cx, cy, w, fill ? () => fill : undefined); }

  static measure(face, text, size, spacing = 0) {
    const f = PAPER_SHAPES.type[face];
    return [...text].reduce((n, ch) => n + (f[ch][0] * size) / 1000 + spacing, -spacing);
  }

  /** Text on a baseline. */
  text(face, text, x, y, size, fill, { align = 'left', spacing = 0 } = {}) {
    const f = PAPER_SHAPES.type[face];
    const w = Vector.measure(face, text, size, spacing);
    let pen = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
    for (const ch of text) {
      this.add(f[ch][1], pen, y, size / 1000, size / 1000, fill);
      pen += (f[ch][0] * size) / 1000 + spacing;
    }
    return this;
  }

  /** One Chinese character, its em box centred on cx, cy. */
  char(face, ch, cx, cy, size, fill) { return this.text(face, ch, cx, cy + size * 0.38, size, fill, { align: 'center' }); }

  /** The Four Pillars mark, all in one colour, centred on cx with its top at y. */
  mark(cx, y, h, fill) {
    const k = h / 86; const size = h * 0.8;
    const text = Vector.measure('head', 'FOUR PILLARS', size, size * 0.02);
    const x = cx - (79 * k + h * 0.4 + text) / 2;
    for (const [bx, by, bh] of [[0, 25, 61], [22, 1, 85], [44, 44, 42], [66, 13, 73]]) this.rect(x + bx * k, y + by * k, 13 * k, bh * k, fill);
    return this.text('head', 'FOUR PILLARS', x + 79 * k + h * 0.4, y + h * 0.79, size, fill, { spacing: size * 0.02 });
  }

  /** Ink bounds [x0, y0, x1, y1]. */
  box() {
    const b = [Infinity, Infinity, -Infinity, -Infinity];
    for (const s of this.shapes) for (const r of rings(s.path)) for (let i = 0; i < r.length; i += 2) {
      const x = s.x + r[i] * s.kx; const y = s.y + r[i + 1] * s.ky;
      if (x < b[0]) b[0] = x; if (x > b[2]) b[2] = x; if (y < b[1]) b[1] = y; if (y > b[3]) b[3] = y;
    }
    return b;
  }

  /** view: [x, y, w, h] to show only a part. fill: draw everything in one colour (engraving on a photo). */
  svg({ view = [0, 0, this.w, this.h], fill = null } = {}) {
    const n = (v) => +v.toFixed(4);
    const body = this.shapes.map((s) => `<path transform="translate(${n(s.x)} ${n(s.y)}) scale(${n(s.kx)} ${n(s.ky)})" fill="${fill || s.fill}" d="${s.path.split('|').map((r) => { const at = r.indexOf(' ', r.indexOf(' ') + 1); return `M${r.slice(0, at)}l${r.slice(at + 1)}z`; }).join('')}"/>`).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view.map(n).join(' ')}">${this.background ? `<rect width="${this.w}" height="${this.h}" fill="${this.background}"/>` : ''}${body}</svg>`;
  }

  /** scale: pixels per unit. */
  png({ dpi = null, scale = 1 } = {}) {
    const W = Math.round(this.w * scale); const H = Math.round(this.h * scale);
    // Palette of [r, g, b, alpha]; entry 0 is the background.
    const palette = [];
    const nearest = (c, most) => {
      let best = -1; let bd = most;
      palette.forEach((p, i) => { const d = Math.abs(p[0] - c[0]) + Math.abs(p[1] - c[1]) + Math.abs(p[2] - c[2]) + 3 * Math.abs(p[3] - c[3]); if (d < bd) { bd = d; best = i; } });
      return best;
    };
    const entry = (c, near = 1) => {
      let i = nearest(c, near);
      if (i < 0) i = palette.length < 256 ? palette.push(c) - 1 : nearest(c, Infinity);
      return i;
    };
    entry(this.background ? [...rgb(this.background), 255] : [0, 0, 0, 0]);
    const fills = new Map();
    for (const s of this.shapes) if (!fills.has(s.fill)) fills.set(s.fill, entry([...rgb(s.fill), 255]));
    const blends = new Int16Array(256 * 256 * STEPS).fill(-1);
    const blend = (under, over, q) => {
      const key = (under * 256 + over) * STEPS + q;
      if (blends[key] < 0) {
        const u = palette[under]; const o = palette[over]; const t = q / STEPS;
        const ua = (u[3] / 255) * (1 - t); const a = t + ua;
        blends[key] = entry([0, 1, 2].map((i) => Math.round((o[i] * t + u[i] * ua) / a)).concat(Math.round(a * 255)), 14);
      }
      return blends[key];
    };

    // Edges as [y0, y1, x at y0, dx per row, direction], sorted by y0.
    const items = this.shapes.map((s, order) => {
      const edges = [];
      let top = Infinity; let bottom = -Infinity;
      for (const r of rings(s.path)) {
        let ax = (s.x + r[r.length - 2] * s.kx) * scale; let ay = (s.y + r[r.length - 1] * s.ky) * scale;
        for (let i = 0; i < r.length; i += 2) {
          const bx = (s.x + r[i] * s.kx) * scale; const by = (s.y + r[i + 1] * s.ky) * scale;
          if (ay !== by) edges.push(ay < by ? [ay, by, ax, (bx - ax) / (by - ay), 1] : [by, ay, bx, (ax - bx) / (ay - by), -1]);
          if (by < top) top = by; if (by > bottom) bottom = by;
          ax = bx; ay = by;
        }
      }
      edges.sort((a, b) => a[0] - b[0]);
      return { order, edges, top, bottom, next: 0, live: [], fill: fills.get(s.fill) };
    }).filter((s) => s.bottom > 0 && s.top < H).sort((a, b) => a.top - b.top);

    const z = new RunDeflate();
    const row = new Uint8Array(W);
    const gain = new Float32Array(W + 2); // change of coverage from one pixel to the next
    let next = 0; let active = [];
    for (let y = 0; y < H; y++) {
      while (next < items.length && items[next].top < y + 1) active.push(items[next++]);
      if (active.some((s) => s.bottom <= y)) active = active.filter((s) => s.bottom > y);
      active.sort((a, b) => a.order - b.order);
      row.fill(0);
      for (const s of active) {
        while (s.next < s.edges.length && s.edges[s.next][0] < y + 1) s.live.push(s.edges[s.next++]);
        s.live = s.live.filter((e) => e[1] > y);
        let lo = W; let hi = -1;
        for (let k = 0; k < SUB; k++) {
          const sy = y + (k + 0.5) / SUB;
          const hits = [];
          for (const e of s.live) if (e[0] <= sy && e[1] > sy) hits.push([e[2] + (sy - e[0]) * e[3], e[4]]);
          hits.sort((a, b) => a[0] - b[0]);
          let wind = 0;
          for (let i = 0; i < hits.length - 1; i++) {
            wind += hits[i][1];
            if (!wind) continue;
            const a = Math.max(0, Math.min(W, hits[i][0])); const b = Math.max(0, Math.min(W, hits[i + 1][0]));
            if (b <= a) continue;
            // Coverage of a..b as a running sum: full from a's pixel on, taken back at b's.
            const ia = Math.floor(a); const ib = Math.floor(b); const fa = a - ia; const fb = b - ib;
            gain[ia] += 1 - fa; gain[ia + 1] += fa;
            gain[ib] -= 1 - fb; gain[ib + 1] -= fb;
            if (ia < lo) lo = ia;
            if (ib > hi) hi = ib;
          }
        }
        let sum = 0;
        for (let x = lo; x <= hi + 1; x++) {
          sum += gain[x];
          gain[x] = 0;
          if (x >= W) continue;
          const q = Math.round((sum * STEPS) / SUB);
          if (q >= STEPS) row[x] = s.fill;
          else if (q > 0 && row[x] !== s.fill) row[x] = blend(row[x], s.fill, q);
        }
      }
      z.run(0, 1); // filter type: none
      for (let x = 0; x < W;) {
        const v = row[x]; let e = x + 1;
        while (e < W && row[e] === v) e++;
        z.run(v, e - x);
        x = e;
      }
    }

    const head = new Uint8Array(13);
    const dv = new DataView(head.buffer);
    dv.setUint32(0, W); dv.setUint32(4, H);
    head.set([8, 3, 0, 0, 0], 8); // 8-bit, palette
    const plte = new Uint8Array(palette.length * 3); const trns = new Uint8Array(palette.length);
    palette.forEach(([r, g, b, a], i) => { plte.set([r, g, b], i * 3); trns[i] = a; });
    const parts = [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head)];
    if (dpi) {
      const phys = new Uint8Array(9);
      const pv = new DataView(phys.buffer);
      const ppm = Math.round(dpi / 0.0254);
      pv.setUint32(0, ppm); pv.setUint32(4, ppm); phys[8] = 1;
      parts.push(chunk('pHYs', phys));
    }
    parts.push(chunk('PLTE', plte));
    if (!this.background) parts.push(chunk('tRNS', trns));
    parts.push(chunk('IDAT', z.finish()), chunk('IEND', new Uint8Array(0)));
    const out = new Uint8Array(parts.reduce((t, p) => t + p.length, 0));
    let o = 0;
    for (const p of parts) { out.set(p, o); o += p.length; }
    return out;
  }
}
