// A small paletted raster for the share cards: filled rectangles, pixel art, bitmap text.
// Like src/design/png.js it needs no canvas or wasm: the cards are flat colour and pixel art,
// so an 8-bit palette image plus run-length deflate keeps both CPU time and file size small.

import { RunDeflate, chunk } from '../design/png.js';
import { CARD_ASSETS } from './assets.js';

const rgb = (hex) => {
  const n = parseInt(hex.replace('#', ''), 16);
  return [n >> 16, (n >> 8) & 0xFF, n & 0xFF];
};

const fontBytes = {};
async function fontData(key) {
  if (!fontBytes[key]) {
    const raw = Uint8Array.from(atob(CARD_ASSETS.fonts[key].data), (ch) => ch.charCodeAt(0));
    const stream = new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate'));
    fontBytes[key] = new Uint8Array(await new Response(stream).arrayBuffer());
  }
  return fontBytes[key];
}

export class Raster {
  constructor(width, height, background) {
    this.w = width;
    this.h = height;
    this.pal = [];
    this.index = new Map();
    this.hex = new Map();
    this.blends = new Int16Array(256 * 256 * 8).fill(-1);
    this.px = new Uint8Array(width * height).fill(this.colour(background));
    this.clipBox = [0, 0, width, height];
  }

  /** Palette index of a colour (hex string or [r, g, b]). */
  colour(c) {
    if (typeof c === 'string') {
      let h = this.hex.get(c);
      if (h === undefined) { h = this.colour(rgb(c)); this.hex.set(c, h); }
      return h;
    }
    const [r, g, b] = c;
    const key = (r << 16) | (g << 8) | b;
    let i = this.index.get(key);
    if (i === undefined) {
      if (this.pal.length === 256) {
        // Out of palette room: reuse the nearest colour.
        let best = 0; let bd = Infinity;
        this.pal.forEach(([pr, pg, pb], k) => { const d = (pr - r) ** 2 + (pg - g) ** 2 + (pb - b) ** 2; if (d < bd) { bd = d; best = k; } });
        return best;
      }
      i = this.pal.length;
      this.pal.push([r, g, b]);
      this.index.set(key, i);
    }
    return i;
  }

  /** Palette index of colour `fg` at alpha a (0..1, in eighths) over palette index `bg`. */
  blend(bg, fg, a) {
    const q = Math.round(a * 8);
    const f = typeof fg === 'number' ? fg : this.colour(fg);
    if (q >= 8) return f;
    if (q <= 0) return bg;
    const key = ((bg << 8) | f) * 8 + q;
    let i = this.blends[key];
    if (i < 0) {
      const [br, bgr, bb] = this.pal[bg];
      const [fr, fgg, fb] = this.pal[f];
      const t = q / 8;
      i = this.colour([Math.round(br + (fr - br) * t), Math.round(bgr + (fgg - bgr) * t), Math.round(bb + (fb - bb) * t)]);
      this.blends[key] = i;
    }
    return i;
  }

  clip(x0, y0, x1, y1) { this.clipBox = [Math.max(0, x0), Math.max(0, y0), Math.min(this.w, x1), Math.min(this.h, y1)]; }
  unclip() { this.clipBox = [0, 0, this.w, this.h]; }

  rect(x, y, w, h, colour, alpha = 1) {
    const [cx0, cy0, cx1, cy1] = this.clipBox;
    const x0 = Math.max(cx0, Math.round(x)); const x1 = Math.min(cx1, Math.round(x + w));
    const y0 = Math.max(cy0, Math.round(y)); const y1 = Math.min(cy1, Math.round(y + h));
    if (x1 <= x0 || y1 <= y0) return;
    if (alpha >= 0.9375) {
      const i = this.colour(colour);
      for (let yy = y0; yy < y1; yy++) this.px.fill(i, yy * this.w + x0, yy * this.w + x1);
      return;
    }
    const f = this.colour(colour);
    for (let yy = y0; yy < y1; yy++) {
      for (let p = yy * this.w + x0, e = yy * this.w + x1; p < e; p++) this.px[p] = this.blend(this.px[p], f, alpha);
    }
  }

  /** A border of thickness t inside the box. */
  frame(x, y, w, h, t, colour) {
    this.rect(x, y, w, t, colour); this.rect(x, y + h - t, w, t, colour);
    this.rect(x, y, t, h, colour); this.rect(x + w - t, y, t, h, colour);
  }

  /** Runs from the assets ({ colour: [x, y, len, ...] }), each cell sx by sy pixels. */
  runs(runs, ox, oy, sx, sy = sx, recolour = null) {
    for (const [key, flat] of Object.entries(runs)) {
      const [hex, op] = key.split('/');
      const col = recolour ? recolour(hex) : hex;
      const a = op ? Number(op) : 1;
      for (let k = 0; k < flat.length; k += 3) this.rect(ox + flat[k] * sx, oy + flat[k + 1] * sy, flat[k + 2] * sx, sy, col, a);
    }
  }

  measure(font, text, spacing = 0, scale = 1) {
    const g = CARD_ASSETS.fonts[font].glyphs;
    let w = 0;
    for (const ch of text) w += (g[ch] || g['?'])[0] * scale + spacing;
    return Math.max(0, w - spacing);
  }

  /** Text on a baseline. align: 'left' | 'center' | 'right'; scale draws each font pixel as a block. */
  async text(font, text, x, y, colour, { align = 'left', spacing = 0, scale = 1, alpha = 1 } = {}) {
    const f = CARD_ASSETS.fonts[font];
    const data = await fontData(font);
    const width = this.measure(font, text, spacing, scale);
    let pen = align === 'center' ? x - width / 2 : align === 'right' ? x - width : x;
    const [cx0, cy0, cx1, cy1] = this.clipBox;
    const fg = this.colour(colour);
    for (const ch of text) {
      const [adv, bx, by, gw, gh, off] = f.glyphs[ch] || f.glyphs['?'];
      const gx = Math.round(pen + bx * scale); const gy = Math.round(y + by * scale);
      for (let j = 0; j < gh; j++) {
        for (let i = 0; i < gw; i++) {
          const a = (data[off + j * gw + i] / 255) * alpha;
          if (!a) continue;
          if (scale === 1) {
            const xx = gx + i; const yy = gy + j;
            if (xx < cx0 || xx >= cx1 || yy < cy0 || yy >= cy1) continue;
            const p = yy * this.w + xx;
            this.px[p] = a > 0.94 ? fg : this.blend(this.px[p], fg, a);
          } else this.rect(gx + i * scale, gy + j * scale, scale, scale, colour, a);
        }
      }
      pen += adv * scale + spacing;
    }
    return width;
  }

  /** Every other pixel in both directions: a quarter-size preview. */
  half() {
    const w = this.w >> 1; const h = this.h >> 1;
    const px = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) px[y * w + x] = this.px[(y * 2) * this.w + x * 2];
    this.px = px; this.w = w; this.h = h;
    return this;
  }

  png() {
    const head = new Uint8Array(13);
    const dv = new DataView(head.buffer);
    dv.setUint32(0, this.w); dv.setUint32(4, this.h);
    head[8] = 8; head[9] = 3; // 8-bit palette
    const plte = new Uint8Array(this.pal.length * 3);
    this.pal.forEach(([r, g, b], i) => { plte[i * 3] = r; plte[i * 3 + 1] = g; plte[i * 3 + 2] = b; });
    const z = new RunDeflate();
    const { px, w } = this;
    for (let y = 0; y < this.h; y++) {
      z.run(0, 1);
      let x = 0; const row = y * w;
      while (x < w) {
        const v = px[row + x];
        let e = x + 1;
        while (e < w && px[row + e] === v) e++;
        z.run(v, e - x);
        x = e;
      }
    }
    const parts = [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('PLTE', plte), chunk('IDAT', z.finish()), chunk('IEND', new Uint8Array(0))];
    const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
    let o = 0;
    for (const p of parts) { out.set(p, o); o += p.length; }
    return out;
  }
}
