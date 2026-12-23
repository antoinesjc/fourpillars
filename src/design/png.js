// Print-ready PNG for a placed design, built without canvas or wasm.
//
// The image is one ink colour on transparent: an 8-bit palette PNG whose palette is
// the ink colour 256 times and whose tRNS gives alpha 0..255, so each pixel byte is
// simply its alpha. Print canvases are large (up to 5400 x 7200) but almost empty,
// so the zlib stream is written directly as run-length deflate (fixed Huffman codes,
// distance-1 matches). That keeps CPU time to a few milliseconds, which matters on
// Workers, and needs no CompressionStream.

import { GLYPH_DATA, GLYPH_INDEX } from './glyphs.js';
import { markBitmap } from './brush.js';

let glyphBytes = null;
async function glyphData() {
  if (!glyphBytes) {
    const raw = Uint8Array.from(atob(GLYPH_DATA), (ch) => ch.charCodeAt(0));
    const stream = new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate'));
    glyphBytes = new Uint8Array(await new Response(stream).arrayBuffer());
  }
  return glyphBytes;
}

// ---- Run-length deflate -------------------------------------------------------

const MOD = 65521;
const LEN_BASE = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
const LEN_EXTRA = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];

function reverse(code, len) {
  let r = 0;
  for (let i = 0; i < len; i++) { r = (r << 1) | (code & 1); code >>= 1; }
  return r;
}
// Fixed Huffman literal/length codes, pre-reversed for LSB-first output.
const LIT_CODE = new Uint16Array(288);
const LIT_LEN = new Uint8Array(288);
for (let v = 0; v < 288; v++) {
  let code; let len;
  if (v < 144) { code = 0x30 + v; len = 8; } else if (v < 256) { code = 0x190 + v - 144; len = 9; } else if (v < 280) { code = v - 256; len = 7; } else { code = 0xC0 + v - 280; len = 8; }
  LIT_CODE[v] = reverse(code, len);
  LIT_LEN[v] = len;
}
// Length 3..258 -> [symbol, extra bits, extra value]
const LEN_CODE = new Array(259);
for (let i = 0; i < LEN_BASE.length; i++) {
  const max = i + 1 < LEN_BASE.length ? LEN_BASE[i + 1] - 1 : 258;
  for (let l = LEN_BASE[i]; l <= Math.min(max, 258); l++) LEN_CODE[l] = [257 + i, LEN_EXTRA[i], l - LEN_BASE[i]];
}
LEN_CODE[258] = [285, 0, 0];
// A whole distance-1 match of length l as one bit string: length symbol, its extra
// bits, then distance code 0 (five zero bits).
const MATCH_BITS = new Uint32Array(259);
const MATCH_LEN = new Uint8Array(259);
for (let l = 3; l <= 258; l++) {
  const [s, eb, ev] = LEN_CODE[l];
  MATCH_BITS[l] = LIT_CODE[s] | (ev << LIT_LEN[s]);
  MATCH_LEN[l] = LIT_LEN[s] + eb + 5;
}

export class RunDeflate {
  constructor() {
    this.buf = new Uint8Array(1 << 16);
    this.pos = 0;
    this.bits = 0;
    this.nbits = 0;
    this.a = 1;
    this.b = 0;
    this.prev = -1; // last byte written to the stream
    this.runV = -1; // pending run
    this.runN = 0;
    this.byte(0x78); this.byte(0x01);
    this.write(1, 1); this.write(1, 2); // final block, fixed Huffman
  }

  byte(v) {
    if (this.pos === this.buf.length) {
      const next = new Uint8Array(this.buf.length * 2);
      next.set(this.buf);
      this.buf = next;
    }
    this.buf[this.pos++] = v;
  }

  write(value, n) {
    this.bits |= value << this.nbits;
    this.nbits += n;
    while (this.nbits >= 8) {
      this.byte(this.bits & 0xFF);
      this.bits >>>= 8;
      this.nbits -= 8;
    }
  }

  sym(v) { this.write(LIT_CODE[v], LIT_LEN[v]); }

  literal(v) {
    this.sym(v);
    this.a = (this.a + v) % MOD;
    this.b = (this.b + this.a) % MOD;
    this.prev = v;
  }

  // n more copies of the previous byte, as distance-1 matches.
  repeat(n) {
    const v = this.prev;
    // Adler-32 for n bytes of value v.
    const nm = n % MOD;
    const tri = n % 2 === 0 ? ((n / 2) % MOD) * ((n + 1) % MOD) % MOD : (nm * (((n + 1) / 2) % MOD)) % MOD;
    this.b = (this.b + nm * this.a + v * tri) % MOD;
    this.a = (this.a + nm * v) % MOD;
    while (n >= 3) {
      let l = Math.min(n, 258);
      if (n - l > 0 && n - l < 3) l = n - 3;
      this.write(MATCH_BITS[l], MATCH_LEN[l]);
      n -= l;
    }
    while (n-- > 0) { this.sym(v); }
  }

  flushRun() {
    if (this.runN === 0) return;
    let n = this.runN;
    if (this.prev !== this.runV) { this.literal(this.runV); n--; }
    if (n) this.repeat(n);
    this.runN = 0;
  }

  run(v, n) {
    if (n <= 0) return;
    if (v === this.runV && this.runN) { this.runN += n; return; }
    this.flushRun();
    this.runV = v;
    this.runN = n;
  }

  finish() {
    this.flushRun();
    this.sym(256);
    if (this.nbits) this.write(0, 8 - this.nbits);
    const { a, b } = this;
    [b >> 8, b & 0xFF, a >> 8, a & 0xFF].forEach((x) => this.byte(x));
    return this.buf.subarray(0, this.pos);
  }
}

// ---- PNG container -------------------------------------------------------------

const CRC = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
  CRC[n] = c >>> 0;
}
function crc32(bytes) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < bytes.length; i++) c = CRC[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}
export function chunk(type, data) {
  const out = new Uint8Array(12 + data.length);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  dv.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
  return out;
}

function hexRgb(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) throw new Error(`bad colour ${hex}`);
  const n = parseInt(m[1], 16);
  return [n >> 16, (n >> 8) & 0xFF, n & 0xFF];
}

// placed: output of placeDesign() or placeSaying(); opts: { width, height, ink, paper?, labelAlpha (0..1), dpi, sealInk? }
// With a seal the palette is split: 0..127 is the ink at alpha i/127, 128..255 the seal's red at (i-128)/127.
export async function renderPng(placed, opts) {
  const { width: W, height: H } = opts;
  const marks = placed.marks || [];
  const glyphs = placed.glyphs.length ? await glyphData() : null;
  const two = marks.some((m) => m.kind === 'seal');
  if (two && opts.paper) throw new Error('a seal needs a transparent print');
  const labelAlpha = opts.labelAlpha ?? 1;

  // Row items: animal spans and glyph bitmap rows, keyed by y.
  const items = [];
  for (const r of placed.rows) items.push({ y0: r.y, y1: r.y + r.h, x0: r.spans.length ? r.spans[0][0] : 0, spans: r.spans });
  for (const g of placed.glyphs) {
    const [gx, gy, gw, gh, off] = GLYPH_INDEX[g.key];
    const scale = g.key.startsWith('L') ? labelAlpha : 1;
    items.push({ y0: g.y + gy, y1: g.y + gy + gh, x0: g.x + gx, w: gw, off, scale, oy: g.y + gy });
  }
  const drawn = new Map();
  for (const m of marks) {
    const id = `${m.kind}${m.char}${m.size}`;
    if (!drawn.has(id)) {
      const data = markBitmap(m);
      if (two) for (let i = 0; i < data.length; i++) { const v = data[i] >> 1; data[i] = m.kind === 'seal' && v ? 128 + v : v; }
      drawn.set(id, data);
    }
    items.push({ y0: m.y, y1: m.y + m.size, x0: m.x, w: m.size, off: 0, scale: 1, oy: m.y, data: drawn.get(id) });
  }
  for (const it of items) {
    if (it.x0 < 0 || it.y0 < 0 || it.y1 > H || (it.w ? it.x0 + it.w : it.spans.at(-1)?.[1] ?? 0) > W) throw new Error('design does not fit the canvas');
  }
  items.sort((p, q) => p.y0 - q.y0);

  const z = new RunDeflate();
  let active = [];
  let next = 0;
  for (let y = 0; y < H; y++) {
    while (next < items.length && items[next].y0 <= y) active.push(items[next++]);
    if (active.length) active = active.filter((it) => it.y1 > y);
    z.run(0, 1); // filter type: none
    if (!active.length) { z.run(0, W); continue; }
    const segs = [];
    for (const it of active) {
      if (it.spans) for (const [a, b] of it.spans) segs.push([a, b, null]);
      else segs.push([it.x0, it.x0 + it.w, it]);
    }
    segs.sort((p, q) => p[0] - q[0]);
    let x = 0;
    for (const [a, b, g] of segs) {
      if (a < x) throw new Error('overlapping design elements');
      z.run(0, a - x);
      if (!g) z.run(255, b - a);
      else {
        const src = g.data || glyphs;
        const base = g.off + (y - g.oy) * g.w;
        let i = 0;
        while (i < g.w) {
          const v = src[base + i];
          let j = i + 1;
          while (j < g.w && src[base + j] === v) j++;
          z.run(g.scale === 1 ? v : Math.round(v * g.scale), j - i);
          i = j;
        }
      }
      x = b;
    }
    z.run(0, W - x);
  }
  const idat = z.finish();

  const ihdr = new Uint8Array(13);
  const dv = new DataView(ihdr.buffer);
  dv.setUint32(0, W); dv.setUint32(4, H);
  ihdr.set([8, 3, 0, 0, 0], 8); // 8-bit, palette
  // With opts.paper the image is opaque: palette entry i is ink over paper at i/255.
  const ink = hexRgb(opts.ink);
  const paper = opts.paper ? hexRgb(opts.paper) : null;
  const plte = new Uint8Array(768);
  const trns = new Uint8Array(256);
  for (let i = 0; i < 256; i++) {
    for (let k = 0; k < 3; k++) plte[i * 3 + k] = paper ? Math.round(paper[k] + (ink[k] - paper[k]) * (i / 255)) : ink[k];
    trns[i] = i;
  }
  if (two) {
    const seal = hexRgb(opts.sealInk);
    for (let i = 0; i < 256; i++) {
      if (i >= 128) plte.set(seal, i * 3);
      trns[i] = Math.round(((i % 128) * 255) / 127);
    }
  }
  const ppm = Math.round((opts.dpi || 300) / 0.0254);
  const phys = new Uint8Array(9);
  const pv = new DataView(phys.buffer);
  pv.setUint32(0, ppm); pv.setUint32(4, ppm); phys[8] = 1;

  const parts = [
    new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr), chunk('PLTE', plte), ...(paper ? [] : [chunk('tRNS', trns)]), chunk('pHYs', phys),
    chunk('IDAT', idat), chunk('IEND', new Uint8Array(0)),
  ];
  const out = new Uint8Array(parts.reduce((s, p) => s + p.length, 0));
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}
