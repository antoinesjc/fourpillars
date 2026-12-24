// A small paletted raster for the share cards: filled rectangles, pixel art, bitmap text.
// Like src/design/png.js it needs no canvas or wasm: the cards are flat colour and pixel art,
// so an 8-bit palette image plus run-length deflate keeps both CPU time and file size small.

import { RunDeflate, chunk } from '../design/png.js';
import { CARD_ASSETS } from './assets.js';
import { PAPER_ASSETS } from './paper-assets.js';

const FONTS = { ...CARD_ASSETS.fonts, ...PAPER_ASSETS.fonts };

async function inflate(b64) {
  const raw = Uint8Array.from(atob(b64), (ch) => ch.charCodeAt(0));
  const stream = new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

const rgb = (hex) => {
  const n = parseInt(hex.replace('#', ''), 16);
  return [n >> 16, (n >> 8) & 0xFF, n & 0xFF];
};

const fontBytes = {};
async function fontData(key) {
  fontBytes[key] ||= await inflate(FONTS[key].data);
  return fontBytes[key];
}

export class Raster {
  /**
   * width and height are layout units. k > 1 draws every unit as k pixels (print files): fonts
   * with a '<font>@<k>' bitmap use it, other text and pixel art are drawn as k-pixel blocks.
   */
  constructor(width, height, background, { k = 1 } = {}) {
    this.k = k;
    this.ox = 0;
    this.oy = 0;
    this.w = Math.round(width * k);
    this.h = Math.round(height * k);
    this.pal = [];
    this.index = new Map();
    this.hex = new Map();
    this.blends = new Int16Array(256 * 256 * 8).fill(-1);
    this.px = new Uint8Array(this.w * this.h).fill(this.colour(background));
    this.clipBox = [0, 0, this.w, this.h];
  }

  /** Move the layout origin (in layout units) for everything drawn after this. */
  translate(x, y) { this.ox = x; this.oy = y; }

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

  clip(x0, y0, x1, y1) {
    const { k, ox, oy } = this;
    this.clipBox = [Math.max(0, Math.round((x0 + ox) * k)), Math.max(0, Math.round((y0 + oy) * k)), Math.min(this.w, Math.round((x1 + ox) * k)), Math.min(this.h, Math.round((y1 + oy) * k))];
  }
  unclip() { this.clipBox = [0, 0, this.w, this.h]; }

  rect(x, y, w, h, colour, alpha = 1) {
    const { k, ox, oy } = this;
    this.fill(Math.round((x + ox) * k), Math.round((y + oy) * k), Math.round((x + w + ox) * k), Math.round((y + h + oy) * k), colour, alpha);
  }

  /** A rectangle in device pixels, x0..x1 by y0..y1. */
  fill(px0, py0, px1, py1, colour, alpha = 1) {
    const [cx0, cy0, cx1, cy1] = this.clipBox;
    const x0 = Math.max(cx0, px0); const x1 = Math.min(cx1, px1);
    const y0 = Math.max(cy0, py0); const y1 = Math.min(cy1, py1);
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

  /** A rectangle with round corners and smooth edges (r = half its size makes a pill or a dot). */
  roundRect(x, y, w, h, r, colour) {
    this.rect(x, y + r, w, h - 2 * r, colour);
    for (let j = 0; j < r; j++) {
      const dy = r - j - 0.5;
      const inset = r - Math.sqrt(r * r - dy * dy);
      const n = Math.ceil(inset);
      for (const yy of [y + j, y + h - 1 - j]) {
        this.rect(x + n, yy, w - 2 * n, 1, colour);
        for (let i = Math.max(0, Math.floor(inset) - 2); i < n; i++) {
          const a = Math.max(0, Math.min(1, r + 0.5 - Math.hypot(r - i - 0.5, dy)));
          this.rect(x + i, yy, 1, 1, colour, a);
          this.rect(x + w - 1 - i, yy, 1, 1, colour, a);
        }
      }
    }
  }

  /** A picture from paper-assets.js, top left at x, y (layout units = pixels). colour: draw it all in one colour. */
  async sprite(s, x, y, { colour = null, alpha = 1 } = {}) {
    const data = await inflate(s.data);
    const [cx0, cy0, cx1, cy1] = this.clipBox;
    const ink = s.colours.map(([r, g, b, a]) => (a ? [this.colour(colour || [r, g, b]), (a / 8) * alpha] : null));
    const x0 = Math.round(x); const y0 = Math.round(y);
    for (let j = Math.max(0, cy0 - y0); j < Math.min(s.h, cy1 - y0); j++) {
      for (let i = Math.max(0, cx0 - x0); i < Math.min(s.w, cx1 - x0); i++) {
        const c = ink[data[j * s.w + i]];
        if (!c) continue;
        const p = (y0 + j) * this.w + x0 + i;
        this.px[p] = c[1] >= 1 ? c[0] : this.blend(this.px[p], c[0], c[1]);
      }
    }
  }

  measure(font, text, spacing = 0, scale = 1) {
    const { glyphs: g, kern } = FONTS[font];
    let w = 0; let prev = '';
    for (const ch of text) { w += ((g[ch] || g['?'])[0] + (kern?.[prev + ch] || 0)) * scale + spacing; prev = ch; }
    return Math.max(0, w - spacing);
  }

  /** Text on a baseline. align: 'left' | 'center' | 'right'; scale draws each font pixel as a block. */
  async text(font, text, x, y, colour, { align = 'left', spacing = 0, scale = 1, alpha = 1 } = {}) {
    const width = this.measure(font, text, spacing, scale);
    const { k, ox, oy } = this;
    // Sharp bitmap for this zoom when there is one, else the base bitmap in k-pixel blocks.
    const hires = k > 1 && scale === 1 && FONTS[`${font}@${k}`] ? `${font}@${k}` : null;
    const key = hires || font;
    const f = FONTS[key];
    const data = await fontData(key);
    const z = hires ? 1 : scale * k; // device pixels per bitmap pixel
    const adv = hires ? 1 : scale * k; // device pixels per glyph advance unit
    let pen = ((align === 'center' ? x - width / 2 : align === 'right' ? x - width : x) + ox) * k;
    const base = (y + oy) * k;
    const [cx0, cy0, cx1, cy1] = this.clipBox;
    const fg = this.colour(colour);
    let prev = '';
    for (const ch of text) {
      pen += (f.kern?.[prev + ch] || 0) * adv;
      prev = ch;
      const [a0, bx, by, gw, gh, off] = f.glyphs[ch] || f.glyphs['?'];
      const gx = Math.round(pen + bx * z); const gy = Math.round(base + by * z);
      for (let j = 0; j < gh; j++) {
        for (let i = 0; i < gw; i++) {
          const a = (data[off + j * gw + i] / 255) * alpha;
          if (!a) continue;
          if (z === 1) {
            const xx = gx + i; const yy = gy + j;
            if (xx < cx0 || xx >= cx1 || yy < cy0 || yy >= cy1) continue;
            const p = yy * this.w + xx;
            this.px[p] = a > 0.94 ? fg : this.blend(this.px[p], fg, a);
          } else this.fill(gx + i * z, gy + j * z, gx + (i + 1) * z, gy + (j + 1) * z, colour, a);
        }
      }
      pen += a0 * adv + spacing * k;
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

  /** Half size with each 2 x 2 block averaged (print files that need a size between zooms). */
  smoothHalf() {
    const w = this.w >> 1; const h = this.h >> 1;
    const px = new Uint8Array(w * h);
    const src = this.px; const sw = this.w;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const p = (y * 2) * sw + x * 2;
        const a = src[p]; const b = src[p + 1]; const c = src[p + sw]; const d = src[p + sw + 1];
        px[y * w + x] = a === b && b === c && c === d ? a : this.blend(this.blend(a, b, 0.5), this.blend(c, d, 0.5), 0.5);
      }
    }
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
