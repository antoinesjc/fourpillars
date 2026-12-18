// Pixel animations for the yin and yang guide (/yin-yang).
// Every <canvas data-yy="name"> is drawn at its own tiny resolution and scaled up with
// image-rendering: pixelated, so each canvas pixel reads as one chunky pixel.
// Animations tick at 12 fps, only while on screen, and hold one still frame for
// visitors who ask for reduced motion.

const INK = '#22211F', PAPER = '#FAF8F3', BG = '#F2EEE6', SAND = '#E6E1D8', STONE = '#C9C3B9',
  GREY = '#8E887F', DUSK = '#4F4B46', RED = '#A33A2C', GOLD = '#E8B04A', GREEN = '#5E8A5C',
  LEAF = '#7FA86F', PINK = '#E07A68', NIGHT = '#2E2C29';

const FPS = 12;
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- small pixel helpers ---------- */
const px = (c, x, y, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), 1, 1); };
const rect = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
function line(c, x0, y0, x1, y1, col) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  for (;;) {
    px(c, x0, y0, col);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
}
function disc(c, cx, cy, r, col) {
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * 0.6) px(c, cx + x, cy + y, col);
}
function ring(c, cx, cy, r, col) {
  for (let y = -r - 1; y <= r + 1; y++) for (let x = -r - 1; x <= r + 1; x++) {
    const d = Math.hypot(x, y);
    if (d <= r + 0.5 && d > r - 0.5) px(c, cx + x, cy + y, col);
  }
}
const lerp = (a, b, t) => a + (b - a) * t;
// an empty bar: a light dotted fill, so a full light bar and an empty one never look alike
function emptyBar(c, x, y, w, h) {
  rect(c, x, y, w, h, BG);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if ((i + j) % 2 === 0) px(c, x + i, y + j, STONE);
}
function mix(h1, h2, t) {
  const a = parseInt(h1.slice(1), 16), b = parseInt(h2.slice(1), 16);
  const r = Math.round(lerp(a >> 16, b >> 16, t)), g = Math.round(lerp((a >> 8) & 255, (b >> 8) & 255, t)), bl = Math.round(lerp(a & 255, b & 255, t));
  return `rgb(${r},${g},${bl})`;
}
function sun(c, x, y) {
  disc(c, x, y, 2, GOLD);
  for (const [dx, dy] of [[0, -4], [0, 4], [-4, 0], [4, 0], [-3, -3], [3, 3], [-3, 3], [3, -3]]) px(c, x + dx, y + dy, GOLD);
}
function moon(c, x, y, sky, col = PAPER) {
  disc(c, x, y, 2, col);
  disc(c, x + 1, y - 1, 1, sky);
}

/* ---------- the taiji (yin yang symbol) ---------- */
// Region of a point in a unit circle, rotated by `a`. y points down.
// Returns 'out', 'edge', 'light', 'dark', 'seedL' (light seed in the dark), 'seedD'.
function taijiAt(px0, py0, a, edge) {
  const r = Math.hypot(px0, py0);
  if (r > 1) return 'out';
  if (r > 1 - edge) return 'edge';
  const x = px0 * Math.cos(a) + py0 * Math.sin(a), y = -px0 * Math.sin(a) + py0 * Math.cos(a);
  const dT = Math.hypot(x, y + 0.5), dB = Math.hypot(x, y - 0.5);
  if (dT < 0.16) return 'seedL';
  if (dB < 0.16) return 'seedD';
  if (dT < 0.5) return 'dark';
  if (dB < 0.5) return 'light';
  return x < 0 ? 'light' : 'dark';
}
function drawTaiji(c, cx, cy, R, a, paint) {
  const edge = 1.15 / R;
  for (let j = -R; j < R; j++) for (let i = -R; i < R; i++) {
    const reg = taijiAt((i + 0.5) / R, (j + 0.5) / R, a, edge);
    if (reg === 'out') continue;
    const col = paint ? paint(reg, i, j) : (reg === 'light' || reg === 'seedL' ? PAPER : INK);
    if (col) px(c, cx + i, cy + j, col);
  }
}

/* ---------- 1. hero: a turning taiji with the sun and moon in orbit ---------- */
function hero(c, f) {
  const W = 72, cx = 36, cy = 36;
  c.clearRect(0, 0, W, W);
  const a = reduce ? 0.35 : (f * 2 * Math.PI) / 216; // one turn every 18 s
  drawTaiji(c, cx, cy, 25, a);
  const o = a * -1.0 + Math.PI / 4;
  sun(c, cx + Math.cos(o) * 31, cy + Math.sin(o) * 31);
  moon(c, cx - Math.cos(o) * 31, cy - Math.sin(o) * 31, BG, GREY);
}

/* ---------- 2. the hill: 陽 is the sunny slope, 陰 the shady one ---------- */
const hillLabels = { yang: document.querySelector('[data-yy-hill="yang"]'), yin: document.querySelector('[data-yy-hill="yin"]'), cap: document.querySelector('[data-yy-hill="cap"]') };
let hillLast = '';
function hill(c, f) {
  const W = 120, H = 60, PEAK = 60, TOP = 18, BASE = 50;
  const T = 192; // 16 s per day
  const t = reduce ? 0.3 : (f % T) / T;
  const day = t < 0.72;
  const s = day ? t / 0.72 : 0; // 0 sunrise -> 1 sunset
  const elev = day ? Math.sin(Math.PI * s) : 0;
  const sky = day ? mix('#BDB6AB', SAND, Math.min(1, elev * 1.6)) : NIGHT;
  rect(c, 0, 0, W, H, sky);
  if (!day) {
    for (const [x, y] of [[10, 6], [24, 14], [40, 4], [78, 9], [96, 16], [110, 5], [66, 3], [52, 12]]) px(c, x, y, (x + Math.floor(f / 4)) % 5 ? STONE : GREY);
    const m = (t - 0.72) / 0.28;
    moon(c, lerp(8, 112, m), 16 - Math.sin(Math.PI * m) * 8, sky);
  } else {
    sun(c, lerp(6, 114, s), 44 - elev * 36);
  }
  // Which slope faces the sun? Light from the left in the morning, the right in the evening.
  const sx = lerp(6, 114, s);
  for (let y = TOP; y < BASE; y++) {
    const half = ((y - TOP) / (BASE - TOP)) * 46 + 1;
    for (let x = Math.round(PEAK - half); x <= Math.round(PEAK + half); x++) {
      let col;
      if (!day) col = DUSK;
      else {
        const left = x < PEAK;
        const sunLeft = sx < PEAK - 10, sunRight = sx > PEAK + 10;
        const lit = (left && !sunRight) || (!left && !sunLeft);
        col = lit ? PAPER : DUSK;
      }
      px(c, x, y, col);
    }
  }
  // a little pine on each slope
  for (const [tx, ty] of [[38, 38], [84, 40]]) {
    rect(c, tx, ty - 5, 1, 1, GREEN); rect(c, tx - 1, ty - 4, 3, 1, GREEN); rect(c, tx - 2, ty - 2, 5, 1, GREEN); rect(c, tx - 1, ty - 3, 3, 1, GREEN); rect(c, tx, ty - 1, 1, 2, INK);
  }
  rect(c, 0, BASE, W, H - BASE, INK);
  for (let x = 0; x < W; x += 4) px(c, x + ((x / 4) % 2), BASE + 3, DUSK);

  // HTML labels over the slopes
  let state;
  if (!day) state = 'night';
  else if (sx < PEAK - 10) state = 'morning';
  else if (sx > PEAK + 10) state = 'evening';
  else state = 'noon';
  if (state !== hillLast && hillLabels.cap) {
    hillLast = state;
    const L = { left: '22%', right: '64%', mid: '43%' };
    const set = (el, left, on) => { el.style.left = left; el.hidden = !on; };
    if (state === 'morning') { set(hillLabels.yang, L.left, 1); set(hillLabels.yin, L.right, 1); hillLabels.cap.textContent = 'MORNING · the sun is in the east. The east slope is 陽, the west slope is 陰.'; }
    if (state === 'noon') { set(hillLabels.yang, L.mid, 1); set(hillLabels.yin, L.right, 0); hillLabels.cap.textContent = 'NOON · the sun is overhead. Almost the whole hill is 陽.'; }
    if (state === 'evening') { set(hillLabels.yang, L.right, 1); set(hillLabels.yin, L.left, 1); hillLabels.cap.textContent = 'EVENING · the sun moves west. The slopes swap: the west is now 陽, the east 陰.'; }
    if (state === 'night') { set(hillLabels.yin, L.mid, 1); set(hillLabels.yang, L.left, 0); hillLabels.cap.textContent = 'NIGHT · the whole hill is 陰. Same hill, all night long. Nothing about the hill changed; the light did.'; }
  }
}

/* ---------- 3. anatomy of the symbol ---------- */
const parts = [...document.querySelectorAll('[data-yy-part]')];
let partLast = -1;
function anatomy(c, f) {
  const R = 22, cx = 24, cy = 24, edge = 1.15 / R;
  c.clearRect(0, 0, 48, 48);
  const n = reduce ? -1 : Math.floor(f / 36) % 4; // 3 s per part
  const blink = Math.floor(f / 6) % 2 === 0;
  const regAt = (i, j) => taijiAt((i + 0.5) / R, (j + 0.5) / R, 0, edge);
  const half = (r) => (r === 'light' || r === 'seedD' ? 'L' : r === 'dark' || r === 'seedL' ? 'D' : r);
  drawTaiji(c, cx, cy, R, 0, (reg, i, j) => {
    const base = reg === 'light' || reg === 'seedL' ? PAPER : INK;
    if (n === 0 && reg === 'edge') return RED;
    if (n === 1 && blink && (reg === 'light' || reg === 'seedD')) return STONE;
    if (n === 2 && (reg === 'light' || reg === 'dark')) {
      // the S curve: a pixel whose neighbour belongs to the other half
      const me = half(reg);
      for (const [di, dj] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
        const o = half(regAt(i + di, j + dj));
        if ((o === 'L' || o === 'D') && o !== me && !String(regAt(i + di, j + dj)).startsWith('seed')) return RED;
      }
    }
    if (n === 3 && (reg === 'seedL' || reg === 'seedD')) return blink ? RED : base;
    return base;
  });
  if (n !== partLast) {
    partLast = n;
    parts.forEach((p, k) => p.classList.toggle('is-on', k === n));
  }
}

/* ---------- 4. the cycle: a day, or a year ---------- */
const cyc = {
  mode: 'day', t: 0, paused: false,
  slider: document.querySelector('[data-yy-cycle="slider"]'),
  label: document.querySelector('[data-yy-cycle="label"]'),
  note: document.querySelector('[data-yy-cycle="note"]'),
  meter: document.querySelector('[data-yy-cycle="meter"]'),
  play: document.querySelector('[data-yy-cycle="play"]'),
  tabs: [...document.querySelectorAll('[data-yy-mode]')],
};
const HOURS = [
  ['子', 'Rat', '23:00–01:00', 'Midnight. Yin is at its deepest, and in that same moment one spark of yang is born (子時一陽生).'],
  ['丑', 'Ox', '01:00–03:00', 'Still dark, but yang is already growing.'],
  ['寅', 'Tiger', '03:00–05:00', 'Before dawn. Yang keeps growing.'],
  ['卯', 'Rabbit', '05:00–07:00', 'Sunrise. Yang has caught up with yin, and it is still rising.'],
  ['辰', 'Dragon', '07:00–09:00', 'Morning. Yang now outweighs yin.'],
  ['巳', 'Snake', '09:00–11:00', 'Late morning. Yang is close to its peak.'],
  ['午', 'Horse', '11:00–13:00', 'Noon. Yang peaks, and in that same moment one spark of yin is born (午時一陰生).'],
  ['未', 'Goat', '13:00–15:00', 'Afternoon. Still bright, but yin is growing.'],
  ['申', 'Monkey', '15:00–17:00', 'Late afternoon. Yin keeps growing.'],
  ['酉', 'Rooster', '17:00–19:00', 'Sunset. Yin has caught up with yang, and it is still rising.'],
  ['戌', 'Dog', '19:00–21:00', 'Evening. Yin now outweighs yang.'],
  ['亥', 'Pig', '21:00–23:00', 'Late night. Yin is close to its peak.'],
];
const TERMS = [
  ['冬至', 'Winter solstice', 'around 21 Dec', 'The longest night. Yin peaks, and yang is reborn. Days start getting longer from here.'],
  ['立春', 'Start of spring', 'around 4 Feb', 'Yang is growing. This is also the day the BaZi year begins.'],
  ['春分', 'Spring equinox', 'around 20 Mar', 'Day and night are equal, 50/50. But yang is the one rising.'],
  ['立夏', 'Start of summer', 'around 5 May', 'Yang now clearly leads.'],
  ['夏至', 'Summer solstice', 'around 21 Jun', 'The longest day. Yang peaks, and yin is reborn. Days start getting shorter.'],
  ['立秋', 'Start of autumn', 'around 7 Aug', 'Still hot, yet yin is growing.'],
  ['秋分', 'Autumn equinox', 'around 22 Sep', 'Day and night are equal again, 50/50. But this time yin is the one rising.'],
  ['立冬', 'Start of winter', 'around 7 Nov', 'Yin now clearly leads.'],
];
let cycLast = '';
function cycleScene(c, f) {
  const W = 140, H = 70;
  if (!cyc.paused && !reduce) cyc.t = (cyc.t + 1 / 288) % 1; // 24 s per cycle
  const t = cyc.t;
  if (cyc.slider && document.activeElement !== cyc.slider) cyc.slider.value = Math.round(t * 1000);
  const yang = (1 - Math.cos(2 * Math.PI * t)) / 2;
  const S = 112; // scene width
  if (cyc.mode === 'day') {
    const sky = mix(NIGHT, SAND, Math.min(1, Math.max(0, (yang - 0.25) * 2)));
    rect(c, 0, 0, S, H, sky);
    if (yang < 0.4) for (const [x, y] of [[8, 6], [20, 14], [33, 4], [61, 8], [80, 15], [99, 6], [48, 18], [90, 26]]) px(c, x, y, STONE);
    const sx = 56 - 40 * Math.sin(2 * Math.PI * t), sy = 50 + 40 * Math.cos(2 * Math.PI * t);
    if (sy < 50) sun(c, sx, sy);
    const mx = 56 + 40 * Math.sin(2 * Math.PI * t), my = 50 - 40 * Math.cos(2 * Math.PI * t);
    if (my < 50) moon(c, mx, my, sky);
    // far hills and a house with a lit window at night
    for (let x = 0; x < S; x++) { const h = 6 + Math.round(3 * Math.sin(x / 9) + 2 * Math.sin(x / 4)); rect(c, x, 50 - h, 1, h, mix(GREY, DUSK, 1 - yang)); }
    rect(c, 0, 50, S, H - 50, INK);
    rect(c, 76, 40, 14, 10, yang > 0.5 ? PAPER : DUSK); line(c, 74, 40, 83, 33, RED); line(c, 83, 33, 92, 40, RED); rect(c, 75, 40, 17, 1, RED);
    rect(c, 80, 43, 3, 3, yang > 0.5 ? DUSK : GOLD);
  } else {
    const sky = mix('#BDB6AB', SAND, yang);
    rect(c, 0, 0, S, H, sky);
    sun(c, 94, 42 - 32 * yang);
    rect(c, 0, 56, S, H - 56, INK);
    const season = Math.floor(((t + 1 / 16) % 1) * 4); // 0 winter, 1 spring, 2 summer, 3 autumn
    if (season === 0) for (let x = 0; x < S; x++) px(c, x, 56, PAPER);
    // trunk and branches
    rect(c, 47, 34, 3, 22, INK); line(c, 48, 40, 40, 30, INK); line(c, 48, 38, 57, 28, INK); line(c, 48, 34, 48, 24, INK); line(c, 44, 34, 38, 34, INK); line(c, 53, 32, 60, 34, INK);
    const leaf = (k) => { const a = k * 2.399, r = Math.sqrt(k / 90) * 15; return [48 + Math.cos(a) * r * 1.15, 29 + Math.sin(a) * r * 0.85]; };
    if (season === 1) for (let k = 0; k < 90; k += 3) { const [x, y] = leaf(k); px(c, x, y, k % 2 ? PINK : LEAF); }
    if (season === 2) for (let k = 0; k < 90; k++) { const [x, y] = leaf(k); disc(c, x, y, 1, k % 5 ? GREEN : LEAF); }
    if (season === 3) {
      for (let k = 0; k < 90; k += 2) { const [x, y] = leaf(k); px(c, x, y, k % 3 ? GOLD : RED); }
      for (let k = 0; k < 5; k++) { const y = (f * 0.6 + k * 11) % 26 + 30; px(c, 34 + k * 7 + Math.round(Math.sin((f + k * 9) / 5) * 2), y, k % 2 ? GOLD : RED); }
    }
    if (season === 0) for (let k = 0; k < 9; k++) px(c, (k * 13 + 5) % S, (f * 0.5 + k * 7) % 56, PAPER);
  }
  // the two bars
  rect(c, S, 0, W - S, H, BG);
  const top = 6, hgt = 56, yh = Math.round(yang * hgt), ih = hgt - yh;
  rect(c, 116, top, 9, hgt + 2, INK); emptyBar(c, 117, top + 1, 7, hgt); rect(c, 117, top + 1 + hgt - yh, 7, yh, PAPER);
  rect(c, 129, top, 9, hgt + 2, INK); emptyBar(c, 130, top + 1, 7, hgt); rect(c, 130, top + 1 + hgt - ih, 7, ih, DUSK);
  // HTML readout
  let key, label, note;
  if (cyc.mode === 'day') {
    const h = t * 24, b = Math.floor(((h + 1) % 24) / 2);
    const [ch, an, range, n] = HOURS[b];
    key = 'd' + b; label = `${ch} · ${an.toUpperCase()} HOUR · ${range}`; note = n;
  } else {
    const k = Math.floor(((t + 1 / 16) % 1) * 8);
    const [ch, en, when, n] = TERMS[k];
    key = 'y' + k; label = `${ch} · ${en.toUpperCase()} · ${when}`; note = n;
  }
  if (cyc.meter) cyc.meter.textContent = `YANG ${Math.round(yang * 100)}% · YIN ${100 - Math.round(yang * 100)}%`;
  if (key !== cycLast) { cycLast = key; if (cyc.label) cyc.label.textContent = label; if (cyc.note) cyc.note.textContent = note; }
}
if (cyc.slider) {
  cyc.slider.addEventListener('input', () => { cyc.t = cyc.slider.value / 1000; cyc.paused = true; setPlay(); draw('cycle'); });
  cyc.play?.addEventListener('click', () => { cyc.paused = !cyc.paused; setPlay(); });
  cyc.tabs.forEach((b) => b.addEventListener('click', () => {
    cyc.mode = b.dataset.yyMode; cycLast = '';
    cyc.tabs.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    draw('cycle');
  }));
}
function setPlay() { if (cyc.play) { cyc.play.textContent = cyc.paused ? '▶ PLAY' : '❚❚ PAUSE'; cyc.play.setAttribute('aria-pressed', String(!cyc.paused)); } }
if (reduce) { cyc.t = 0.3; cyc.paused = true; }
setPlay();

/* ---------- 5. the scale: count the yang and yin pillars ---------- */
const scale = {
  btns: [...document.querySelectorAll('[data-yy-pillar]')],
  presets: [...document.querySelectorAll('[data-yy-preset]')],
  out: document.querySelector('[data-yy-scale="out"]'),
  count: document.querySelector('[data-yy-scale="count"]'),
  angle: 0,
};
const LEAN = {
  8: 'All eight characters are yang. A chart like this pushes outward: fast starts, big energy, a strong need to act. Its lesson is usually rest.',
  6: 'Six yang, two yin. This chart leans yang: outgoing and quick to move, with a quieter streak in one pillar.',
  4: 'Four and four. Even on paper, but no chart is truly neutral. Look next at the Day Master and the season of birth: they decide which way it tips.',
  2: 'Two yang, six yin. This chart leans yin: inward, patient and perceptive, with one pillar that pushes.',
  0: 'All eight characters are yin. A chart like this draws in: deep, receptive and steady. Its lesson is usually to step forward.',
};
function scaleState() { return scale.btns.map((b) => b.getAttribute('aria-pressed') === 'true'); }
function updateScaleText() {
  const s = scaleState(), yangChars = s.filter(Boolean).length * 2;
  if (scale.count) scale.count.textContent = `${yangChars} YANG · ${8 - yangChars} YIN`;
  if (scale.out) scale.out.textContent = LEAN[yangChars] + (s[2] ? ' The day pillar is yang, so the Day Master (you) is a yang stem.' : ' The day pillar is yin, so the Day Master (you) is a yin stem.');
}
scale.btns.forEach((b) => b.addEventListener('click', () => {
  const on = b.getAttribute('aria-pressed') !== 'true';
  b.setAttribute('aria-pressed', String(on));
  b.querySelector('.yy-pol').textContent = on ? '陽' : '陰';
  b.querySelector('.yy-chars').textContent = on ? b.dataset.yang : b.dataset.yin;
  updateScaleText(); draw('scale');
}));
scale.presets.forEach((p) => p.addEventListener('click', () => {
  const want = p.dataset.yyPreset.split('');
  scale.btns.forEach((b, i) => {
    const on = want[i] === '1';
    b.setAttribute('aria-pressed', String(on));
    b.querySelector('.yy-pol').textContent = on ? '陽' : '陰';
    b.querySelector('.yy-chars').textContent = on ? b.dataset.yang : b.dataset.yin;
  });
  updateScaleText(); draw('scale');
}));
updateScaleText();
function scaleDraw(c) {
  const W = 120, H = 64, cx = 60, cy = 14, L = 42;
  const s = scaleState(), yang = s.filter(Boolean).length * 2, yin = 8 - yang;
  const target = ((yang - yin) / 8) * 0.38;
  scale.angle = reduce ? target : scale.angle + (target - scale.angle) * 0.35;
  if (Math.abs(target - scale.angle) < 0.004) scale.angle = target;
  const a = scale.angle;
  rect(c, 0, 0, W, H, BG);
  // stand
  rect(c, cx - 1, cy, 3, 44, INK); rect(c, cx - 12, 58, 25, 3, INK); rect(c, cx - 8, 56, 17, 2, INK);
  disc(c, cx, cy, 2, RED);
  const lx = cx - L * Math.cos(a), ly = cy + L * Math.sin(a), rx = cx + L * Math.cos(a), ry = cy - L * Math.sin(a);
  line(c, lx, ly, rx, ry, INK); line(c, lx, ly + 1, rx, ry + 1, INK);
  const pan = (x, y, n, light) => {
    line(c, x, y, x - 9, y + 14, GREY); line(c, x, y, x + 9, y + 14, GREY);
    rect(c, x - 11, y + 15, 23, 2, INK);
    for (let k = 0; k < n; k++) {
      const bx = x - 9 + (k % 4) * 5, by = y + 10 - Math.floor(k / 4) * 5;
      rect(c, bx, by, 4, 4, INK); if (light) rect(c, bx + 1, by + 1, 2, 2, PAPER);
    }
  };
  pan(lx, ly, yang, true);
  pan(rx, ry, yin, false);
  return Math.abs(target - scale.angle) > 0; // still moving
}

/* ---------- 6. four small ideas ---------- */
function oppose(c, f) {
  const W = 48, H = 36; rect(c, 0, 0, W, H, BG);
  const a = reduce ? 0.6 : f / 14;
  for (let k = 0; k < 24; k += 2) px(c, 24 + Math.cos(k / 24 * 2 * Math.PI) * 12, 18 + Math.sin(k / 24 * 2 * Math.PI) * 12, GREY);
  line(c, 24 + Math.cos(a) * 12, 18 + Math.sin(a) * 12, 24 - Math.cos(a) * 12, 18 - Math.sin(a) * 12, STONE);
  sun(c, 24 + Math.cos(a) * 12, 18 + Math.sin(a) * 12);
  moon(c, 24 - Math.cos(a) * 12, 18 - Math.sin(a) * 12, BG, GREY);
  disc(c, 24, 18, 1, INK);
}
function root(c, f) {
  const W = 48, H = 36; rect(c, 0, 0, W, H, BG);
  const p = reduce ? 0.3 : (f % 96) / 96, lx = lerp(4, 44, p), ly = 12 - Math.sin(Math.PI * p) * 8;
  sun(c, lx, ly);
  rect(c, 0, 30, W, 6, STONE);
  // shadow falls away from the light, longer when the light is low
  const dir = lx < 24 ? 1 : -1, len = Math.min(20, 2 + Math.abs(lx - 24) * 0.9 + (12 - Math.sin(Math.PI * p) * 8) * 0.4);
  for (let k = 0; k < len; k++) px(c, 24 + dir * (k + 1), 30, DUSK), px(c, 24 + dir * (k + 1), 31, DUSK);
  rect(c, 23, 16, 3, 14, INK); rect(c, 22, 15, 5, 1, RED);
}
function wax(c, f) {
  const W = 48, H = 36; rect(c, 0, 0, W, H, BG);
  const t = reduce ? 0.3 : (f % 120) / 120, y = Math.round((1 - Math.cos(2 * Math.PI * t)) / 2 * 24);
  rect(c, 12, 5, 9, 26, INK); emptyBar(c, 13, 6, 7, 24); rect(c, 13, 30 - y, 7, y, PAPER);
  rect(c, 27, 5, 9, 26, INK); emptyBar(c, 28, 6, 7, 24); rect(c, 28, 30 - (24 - y), 7, 24 - y, DUSK);
  const up = t < 0.5;
  px(c, 16, up ? 2 : 33, up ? RED : GREY); px(c, 31, up ? 33 : 2, up ? GREY : RED);
}
function turn(c, f) {
  const W = 48, H = 36; rect(c, 0, 0, W, H, NIGHT);
  const p = reduce ? 0.4 : (f % 144) / 144, r = 12, k = Math.cos(2 * Math.PI * p);
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
    if (x * x + y * y > r * r + 4) continue;
    const w = Math.sqrt(Math.max(0, r * r - y * y));
    const lit = p < 0.5 ? x > k * w : x < -k * w;
    px(c, 24 + x, 18 + y, lit ? PAPER : DUSK);
  }
  for (const [x, y] of [[5, 5], [41, 8], [8, 29], [43, 30], [36, 3]]) px(c, x, y, GREY);
}

/* ---------- runner ---------- */
const ANIMS = { hero, hill, anatomy, cycle: cycleScene, scale: scaleDraw, oppose, root, wax, turn };
const canvases = {};
document.querySelectorAll('canvas[data-yy]').forEach((cv) => {
  const ctx = cv.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  canvases[cv.dataset.yy] = { cv, ctx, on: false };
});
let frame = 0;
function draw(name) { const k = canvases[name]; if (k) ANIMS[name](k.ctx, frame); }
Object.keys(canvases).forEach(draw);

if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    const k = canvases[e.target.dataset.yy]; if (k) k.on = e.isIntersecting;
  }), { rootMargin: '80px' });
  Object.values(canvases).forEach((k) => io.observe(k.cv));
} else Object.values(canvases).forEach((k) => (k.on = true));

let last = 0;
function tick(now) {
  requestAnimationFrame(tick);
  if (now - last < 1000 / FPS) return;
  last = now; frame++;
  for (const [name, k] of Object.entries(canvases)) {
    if (!k.on) continue;
    if (reduce && name !== 'scale') continue;
    draw(name);
  }
}
requestAnimationFrame(tick);
