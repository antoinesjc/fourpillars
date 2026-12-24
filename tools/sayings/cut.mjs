// Paper-cut shapes for the sayings pictures: smooth outlines turned into slightly uneven, hand-cut edges.
// Points are written 'x,y x,y …'. A point ending in ! is a sharp corner; every other point is rounded.
let seed = 7;
export const reseed = (n) => { seed = n; };
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 - 0.5; };
const n1 = (v) => +v.toFixed(1);
const read = (s) => s.trim().split(/\s+/).map((p) => { const [x, y] = p.replace('!', '').split(',').map(Number); return { x, y, hard: p.endsWith('!') }; });

// Catmull-Rom through the points, broken at the corners. Returns [x, y, isPoint] every ~2 units.
function smooth(pts, closed) {
  const n = pts.length, out = [], last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const b = pts[i], c = pts[(i + 1) % n];
    const a = b.hard || (!closed && i === 0) ? b : pts[(i - 1 + n) % n], d = c.hard || (!closed && i === n - 2) ? c : pts[(i + 2) % n];
    const steps = Math.max(2, Math.round(Math.hypot(c.x - b.x, c.y - b.y) / 2));
    for (let k = 0; k < steps; k++) {
      const t = k / steps, q = (m) => 0.5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t ** 3);
      out.push([q('x'), q('y'), k === 0]);
    }
  }
  if (!closed) out.push([pts[n - 1].x, pts[n - 1].y, true]);
  return out;
}
// Keep a point about every `gap` units (corners always) and nudge the rest off the line.
function rough(line, gap, by) {
  const out = [];
  let run = gap, px, py;
  for (const [x, y, key] of line) {
    run += px === undefined ? 0 : Math.hypot(x - px, y - py);
    px = x; py = y;
    if (run < gap && !(key && run > gap * 0.4)) continue;
    run = 0;
    out.push(key ? [n1(x), n1(y)] : [n1(x + rnd() * by), n1(y + rnd() * by)]);
  }
  return out;
}
const poly = (pts) => `M${pts.map((p) => p.join(' ')).join('L')}Z`;

/** A filled cut-out. */
export const cut = (points, fill, { gap = 8, by = 2.2, more = '' } = {}) => `<path d="${poly(rough(smooth(read(points), true), gap, by))}" fill="${fill}"${more}/>`;
/** A strip of paper along a line. Its width runs through `widths` from one end to the other. */
export function strip(points, fill, widths, { gap = 7, by = 1.2 } = {}) {
  const line = smooth(read(points), false), w = [].concat(widths), L = [], R = [];
  for (let i = 0; i < line.length; i++) {
    const [x, y] = line[i], a = line[Math.max(0, i - 3)], b = line[Math.min(line.length - 1, i + 3)];
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, f = (i / (line.length - 1)) * (w.length - 1), k = Math.min(w.length - 1, Math.floor(f));
    const r = (w[k] + ((w[k + 1] ?? w[k]) - w[k]) * (f - k)) / 2, nx = (-(b[1] - a[1]) / d) * r, ny = ((b[0] - a[0]) / d) * r;
    L.push([x + nx, y + ny]); R.push([x - nx, y - ny]);
  }
  return `<path d="${poly([...rough(L, gap, by), ...rough(R.reverse(), gap, by)])}" fill="${fill}"/>`;
}
/** A round piece, a little uneven. */
export function round(x, y, rx, fill, ry = rx, { by } = {}) {
  const n = Math.max(9, Math.round((rx + ry) / 3.4) + 5), m = by ?? Math.min(2.4, rx * 0.06);
  return `<path d="${poly(Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return [n1(x + Math.cos(a) * rx + rnd() * m), n1(y + Math.sin(a) * ry + rnd() * m)]; }))}" fill="${fill}"/>`;
}
/** Shapes that move together: `move` is a class from the style sheet in scenes.mjs, x,y the point they turn on. */
export const part = (move, s, { x = 0, y = 0, t, d, a, more = '' } = {}) => {
  const css = [x || y ? `transform-origin:${x}px ${y}px` : '', t ? `--t:${t}s` : '', d ? `--d:${d}s` : '', a ? `--a:${a}` : '', more].filter(Boolean).join(';');
  return `<g class="${move}"${css ? ` style="${css}"` : ''}>${s}</g>`;
};
export const at = (x, y, k, s, turn = 0) => `<g transform="translate(${x} ${y})${turn ? ` rotate(${turn})` : ''} scale(${Array.isArray(k) ? k.join(' ') : k})">${s}</g>`;
