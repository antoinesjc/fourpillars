// Chinese sayings pages: brings Antoine's pixel illustrations to life.
// Every <canvas data-say="name"> is drawn at one canvas pixel per art pixel and scaled up in CSS
// (image-rendering: pixelated). The drawings are cut into layers by tools/sayings/art.py; the code
// here only moves those layers. 10 fps, only while on screen, one still frame for reduced motion.
import { ART } from '/js/sayings-art.js';

const INK = '#17191C', RED = '#CF3F27', GOLD = '#E2B054', GREEN = '#257A4C', PAPER = '#FFFFFF', STONE = '#85888C';
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const image = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const { sin, cos, round, floor, min, max, PI, hypot } = Math;
let atlas, cloud, boat;

/* ---------- layer helpers ---------- */
const px = (c, x, y, col, w = 1, h = 1) => { c.fillStyle = col; c.fillRect(round(x), round(y), w, h); };
// A layer at its place in the original drawing, moved by dx, dy.
function put(c, name, dx = 0, dy = 0) {
  const [x, y, w, h, ox, oy] = ART[name];
  c.drawImage(atlas, x, y, w, h, ox + round(dx), oy + round(dy), w, h);
}
function putRows(c, name, shift, dx = 0, dy = 0) {
  const [x, y, w, h, ox, oy] = ART[name];
  for (let j = 0; j < h; j++) c.drawImage(atlas, x, y + j, w, 1, ox + dx + round(shift(j, h)), oy + dy + j, w, 1);
}
function putCols(c, name, shift) {
  const [x, y, w, h, ox, oy] = ART[name];
  for (let i = 0; i < w; i++) c.drawImage(atlas, x + i, y, 1, h, ox + i, oy + round(shift(i, w)), 1, h);
}
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const spare = document.createElement('canvas');
// Draw with `paint` on a spare canvas, thin it out to `a` (0 to 1) with a pixel pattern, stamp it.
function dither(c, a, paint) {
  if (a <= 0) return;
  if (a >= 1) { paint(c); return; }
  spare.width = c.canvas.width; spare.height = c.canvas.height;
  const s = spare.getContext('2d');
  s.setTransform(c.getTransform());
  paint(s);
  s.resetTransform();
  for (let y = 0; y < spare.height; y++) for (let x = 0; x < spare.width; x++) if ((BAYER[(y % 4) * 4 + (x % 4)] + 0.5) / 16 > a) s.clearRect(x, y, 1, 1);
  c.save(); c.resetTransform(); c.drawImage(spare, 0, 0); c.restore();
}
function along(path, p) {
  const f = min(max(p, 0), 0.9999) * (path.length - 1), i = floor(f), k = f - i;
  return [path[i][0] + (path[i + 1][0] - path[i][0]) * k, path[i][1] + (path[i + 1][1] - path[i][1]) * k];
}
function disc(c, cx, cy, r, inside, edge) {
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
    const d = hypot(x, y);
    if (d > r + 0.3) continue;
    const col = d > r - 0.7 ? edge : inside(x, y);
    if (col) px(c, cx + x, cy + y, col);
  }
}

/* ---------- the lantern ---------- */
function lantern(c, dx, dy, t) {
  put(c, 'rings', dx + sin(t * 1.6) * 1.2, 0);
  put(c, 'lantern', dx, dy);
  const f = floor(t * 5) % 4, x = 162 + round(dx), y = 176 + round(dy);
  px(c, x, y - 1 - (f % 2), f === 2 ? RED : INK, 1, 2); // the flame licks up
  if (f > 1) px(c, x, y + 3, PAPER, 1, 2);
}

/* ---------- scenes: [width, height, x and y of the corner in the original drawing, draw] ---------- */
const SCENES = {
  // The woman lets her lantern go; it drifts down the river and another is lit.
  letting: [190, 170, 40, 43, (c, t) => {
    const p = t % 16;
    putRows(c, 'willow', (j, h) => sin(t * 1.3 - j * 0.09) * 2.4 * (j / h));
    put(c, 'shore');
    put(c, 'birds', -((t * 2) % 40), sin(t) * 1.5);
    put(c, 'ripA', sin(t * 1.1) * 2);
    put(c, 'ripB', sin(t * 1.1 + 2) * 2);
    const far = [[186, 121], [174, 113], [182, 106], [196, 101], [180, 96], [173, 91]];
    for (const o of [0, 0.5]) {
      const q = (t / 26 + o) % 1, [x, y] = along(far, q);
      dither(c, min(1, q * 8, (1 - q) * 6), (s) => { px(s, x - 1, y - 2, INK, 4, 4); px(s, x, y - 1, floor(t * 3) % 4 ? GOLD : PAPER, 2, 2); });
    }
    const go = max(0, p - 2.5), dx = min(70, go * go * 0.5 + go * 1.6);
    dither(c, 1 - max(0, (dx - 24) / 26), (s) => lantern(s, dx, sin(t * 2.1), t));
    if (p > 13) dither(c, (p - 13) / 2, (s) => lantern(s, 0, sin(t * 2.1), t));
    put(c, 'kneel');
  }],
  // Two cranes call to each other across one moon.
  missing: [60, 60, 3, 1, (c, t) => {
    const wing = [0, 0, 0, 0, 0, 1, 2, 1, 0, 1, 2, 1], at = (o) => wing[floor(t * 6 + o) % wing.length];
    for (const [x, y, o] of [[56, 6, 0], [51, 26, 2], [7, 38, 4], [36, 6, 1], [22, 57, 3]]) if (sin(t * 1.4 + o * 1.7) > -0.2) px(c, x, y, STONE);
    put(c, 'cloudA', sin(t * 0.35) * 4);
    put(c, 'cloudB', sin(t * 0.3 + 2) * 4);
    put(c, 'moonDisc');
    for (let i = 0; i < 4; i++) { const w = 6 + (i * 5) % 7; px(c, 26 + ((i * 5 + floor(t * 1.2)) % 9), 25 + i * 4, '#EFC97F', w, 1); }
    put(c, 'moonRing');
    put(c, `craneA${at(0)}`, sin(t * 0.8), sin(t * 1.2) * 1.4);
    put(c, `craneB${at(5)}`, -sin(t * 0.8 + 1), sin(t * 1.2 + 2) * 1.4);
  }],
  // She plays; the bamboo listens.
  patience: [94, 52, 0, 0, (c, t) => {
    putRows(c, 'grove', (j, h) => sin(t * 1.1 - j * 0.1) * 1.7 * (1 - j / h), 22, 2);
    for (let i = 0; i < 5; i++) {
      const q = (t / 7 + i * 0.21) % 1;
      px(c, 86 - i * 9 - q * 16 + sin(q * 14 + i) * 2, 8 + i * 3 + q * 40, GREEN, 2, 1);
    }
    c.save(); c.translate(3, 9);
    put(c, 'playerFill'); put(c, 'player');
    const pluck = floor(t * 3) % 4;
    if (pluck < 2) for (let i = 0; i < 9; i++) if ((i + floor(t * 10)) % 3) px(c, 17 + i * 2, 27 - floor(i / 5) + pluck, PAPER);
    c.restore();
    for (let i = 0; i < 3; i++) {
      const q = (t / 4.5 + i / 3) % 1, x = 31 + q * 13 + sin(q * 9 + i) * 2, y = 29 - q * 25;
      dither(c, min(1, q * 8, (1 - q) * 2.5), (s) => { px(s, x + 1, y, RED, 1, 4); px(s, x, y + 3, RED); px(s, x + 2, y + 1, RED); });
    }
  }],
  // The stream falls, the sash blows, and the sun and moon take turns.
  change: [212, 212, 24, 18, (c, t) => {
    const p = (t % 12) / 12, night = floor(t / 12) % 2;
    // The arc stays in the open sky, clear of the figure's face.
    const x = round(36 + p * 44), y = round(98 - sin(p * PI) * 54);
    dither(c, min(1, p * 7, (1 - p) * 7), (s) => {
      if (night) disc(s, x, y, 11, (i, j) => (hypot(i + 5, j + 2) > 9 ? GOLD : null), INK);
      else disc(s, x, y, 11, () => RED, RED);
    });
    put(c, 'ladyFill');
    dither(c, 0.999, (s) => {
      putRows(s, 'stream', (j) => (j < 42 ? sin(j * 0.35 - t * 2.2) * 1.3 : j > 76 ? sin(j * 0.5 - t * 1.6) * 2 : 0));
      for (let yy = 174; yy < 208; yy++) for (let xx = 66; xx < 98; xx += 2) if ((yy + 600 - floor(t * 12) + ((xx >> 1) * 7) % 13) % 13 < 3) s.clearRect(xx, yy, 2, 1);
    });
    put(c, 'mist', sin(t * 0.5) * 3);
    put(c, 'lady');
    putCols(c, 'sash', (i, w) => sin(i * 0.16 - t * 2.4) * 3 * min(1, i / w * 1.4));
  }],
  // "Sit and watch the clouds rise."
  uncertainty: [120, 84, 0, 0, (c, t) => {
    for (const [x, o] of [[4, 0], [70, 0.45], [30, 0.75]]) {
      const q = (t / 22 + o) % 1;
      dither(c, min(1, q * 5, (1 - q) * 4), (s) => s.drawImage(cloud, round(x + sin(q * 5) * 7), round(58 - q * 66)));
    }
    c.save(); c.translate(17, -4);
    put(c, 'hillFill'); put(c, 'hill');
    put(c, 'window');
    if (floor(t * 2.5) % 5 === 0) px(c, 49, 71, RED);
    if (sin(t * 1.3) > 0.3) { const [ax, ay] = ART.hill; c.clearRect(20, 55, 8, 2); c.drawImage(atlas, ax + 15, ay + 26, 8, 2, 21, 55, 8, 2); } // the pine tips over in the wind
    c.restore();
    for (let i = 0; i < 4; i++) px(c, 20 + i * 24 + sin(t * 1.4 + i) * 3, 82, STONE, 9 + (i % 2) * 4, 1);
  }],

  // He climbs at his own pace; the slow bird is already on its way.
  behind: [218, 206, 19, 28, (c, t) => {
    put(c, 'climb');
    const b = (t % 11) / 11;
    dither(c, min(1, b * 7, (1 - b) * 6), (s) => put(s, `bird${floor(t * 4) % 2}`, -36 + b * 74, 14 - b * 22 + sin(t * 2.5) * 1.5));
    const q = (t % 15) / 15, dx = -14 + q * 46, dy = 4 - q * 13, stride = floor(t * 3) % 2;
    dither(c, min(1, q * 9, (1 - q) * 6), (s) => {
      put(s, 'manFill', dx, dy - stride);
      putRows(s, 'man', (j) => (j > 23 && stride ? (j % 2 ? 1 : 0) : 0), round(dx), round(dy) - stride);
    });
    for (let i = 0; i < 6; i++) {
      const p = (t / 8 + i * 0.17) % 1;
      px(c, 50 + (i * 23) % 62 + p * 22 + sin(p * 12 + i) * 3, 96 + (i * 17) % 40 + p * 62, RED, 2, 1);
    }
  }],

  /* one small picture per saying: `step` 0 to 4 moves the story on */
  'step-letting': [162, 46, 0, 0, (c, t, step) => {
    for (let i = 0; i < 6; i++) px(c, 2 + i * 26 + sin(t * 1.2 + i * 2) * 3, 39 + (i % 3) * 2, STONE, 8 + (i % 2) * 5, 1);
    c.save(); c.translate(-140 + step * 27, -157);
    lantern(c, sin(t * 0.7) * 1.5, sin(t * 2), t);
    c.restore();
  }],
  'step-missing': [45, 29, 0, 0, (c, t, step) => {
    const phase = [0.14, 0.32, 0.5, 0.74, 1][step];
    for (const [x, y, o] of [[3, 5, 0], [41, 9, 2], [5, 22, 4], [39, 25, 1]]) if (sin(t * 1.5 + o) > -0.3) px(c, x, y, STONE);
    disc(c, 22, 14, 12, (x, y) => (x >= Math.sqrt(max(0, 11.8 * 11.8 - y * y)) * (1 - 2 * phase) + sin(t + y * 0.4) * (step === 4 ? 0 : 0.5) || phase === 1 ? GOLD : null), INK);
  }],
  'step-patience': [30, 42, 0, 0, (c, t, step) => {
    const [ax, ay, w, h] = ART.stalk, full = [9, 17, 24, 31, h][step], up = reduce ? full : min(full, floor(t * 9) + 2);
    for (let j = 0; j < up; j++) c.drawImage(atlas, ax, ay + h - 1 - j, w, 1, 9 + round(sin(t * 1.2 - j * 0.08) * 1.5 * (j / h)), 39 - j, w, 1);
    px(c, 3, 40, INK, 24, 1); px(c, 6, 41, INK, 5, 1);
  }],
  'step-change': [37, 37, 0, 0, (c, t, step) => {
    const a = -step * PI * 0.4 - t * 0.35;
    disc(c, 18, 18, 17, (x, y) => {
      const i = (x * cos(a) + y * sin(a)) / 17, j = (-x * sin(a) + y * cos(a)) / 17, up = hypot(i, j + 0.5), dn = hypot(i, j - 0.5);
      if (up < 0.15) return PAPER;
      if (dn < 0.15) return INK;
      return up < 0.5 ? INK : dn < 0.5 ? PAPER : i < 0 ? PAPER : INK;
    }, INK);
  }],
  'step-behind': [130, 44, 0, 0, (c, t, step) => {
    const x = 4 + step * 25, y = 30 - step * 6;
    for (let i = 0; i < step * 5; i++) px(c, 8 + i * 5, 36 - i * 1.2, STONE, 2, 1);
    c.save(); c.translate(x - 95, y - 57 + round(sin(t * 2.4) * 1.5));
    put(c, `bird${floor(t * 4) % 2}`);
    c.restore();
  }],
  'step-uncertainty': [150, 32, 0, 0, (c, t, step) => {
    for (let i = 0; i < 7; i++) px(c, i * 22 + sin(t * 1.3 + i * 2) * 2, 27 + (i % 3) * 2, STONE, 7 + (i % 2) * 5, 1);
    const x = [2, 24, 46, 70, 128][step] + sin(t * 0.8) * 2;
    c.drawImage(boat, (floor(t * 6) % 8) * 40, 0, 40, 30, round(x), 13 + round(sin(t * 1.8) * 0.8), 20, 15);
    put(c, 'bridge', 91, 1);
  }],
};

/* ---------- running them ---------- */
async function start() {
  const all = [...document.querySelectorAll('canvas[data-say]')].filter((el) => SCENES[el.dataset.say]);
  if (!all.length) return;
  [atlas, cloud, boat] = await Promise.all([image('/img/sayings/atlas.png'), image('/img/motifs/cloud-light.png'), image('/img/motifs/boat.png')]);
  const live = new Map(); // canvas -> time first seen
  const draw = (el, t) => {
    const [w, h, ox, oy, fn] = SCENES[el.dataset.say];
    if (el.width !== w) { el.width = w; el.height = h; }
    const c = el.getContext('2d');
    c.resetTransform(); c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, w, h);
    c.translate(-ox, -oy);
    fn(c, t, Number(el.dataset.step || 0));
  };
  for (const el of all) draw(el, 2);
  if (reduce) return;
  const seen = new WeakMap();
  const io = new IntersectionObserver((es) => {
    for (const e of es) {
      if (!e.isIntersecting) { live.delete(e.target); continue; }
      if (!seen.has(e.target)) seen.set(e.target, performance.now());
      live.set(e.target, seen.get(e.target));
    }
  });
  all.forEach((el) => io.observe(el));
  let last = 0;
  const tick = (now) => {
    requestAnimationFrame(tick);
    if (now - last < 95 || document.hidden) return;
    last = now;
    for (const [el, t0] of live) draw(el, (now - t0) / 1000 + (el.dataset.say.startsWith('step-') ? 0 : 1));
  };
  requestAnimationFrame(tick);
}

// The hanging scroll on the main page turns to the next saying every few seconds.
function scroll() {
  const box = document.querySelector('[data-scroll]');
  if (!box || reduce) return;
  const slides = [...box.querySelectorAll('.sy-slide')];
  let i = 0;
  setInterval(() => {
    if (document.hidden || box.matches(':hover, :focus-within')) return;
    slides[i].classList.remove('on');
    i = (i + 1) % slides.length;
    slides[i].classList.add('on');
  }, 5200);
}

start();
scroll();
