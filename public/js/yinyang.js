// Paper-cut animations for the yin and yang guide (/yin-yang).
// Every <canvas data-yy="name"> is drawn in the small units of its width and height
// attributes, on a backing store big enough to stay sharp at its size on the page.
// Time is counted in twelfths of a second. Animations run only while on screen, and hold
// one still frame for visitors who ask for reduced motion.

const INK = '#17191C', PAPER = '#FFFFFF', BG = '#F3F2EE', SAND = '#E4E3DF', STONE = '#C9C9C6',
  GREY = '#85888C', DUSK = '#4A4E54', RED = '#CF3F27', GOLD = '#F0B53A', GREEN = '#257A4C',
  LEAF = '#7FA86F', PINK = '#F07A5E', NIGHT = '#2A2C30';

const FPS = 12; // one unit of `frame`
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- small paper helpers ---------- */
const dot = (c, x, y, col, r = 0.5) => { c.fillStyle = col; c.beginPath(); c.arc(x + 0.5, y + 0.5, r, 0, 2 * Math.PI); c.fill(); };
const rect = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
function line(c, x0, y0, x1, y1, col, w = 1) {
  c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x0 + 0.5, y0 + 0.5); c.lineTo(x1 + 0.5, y1 + 0.5); c.stroke();
}
function poly(c, pts, col) {
  c.fillStyle = col; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill();
}
// a circle cut with scissors: slightly uneven, and always uneven in the same places
function cutCircle(c, cx, cy, r, turn = 0) {
  c.beginPath();
  for (let k = 0; k <= 60; k++) {
    const t = (k / 60) * 2 * Math.PI, w = 1 + 0.007 * Math.sin(5 * t + 1) + 0.006 * Math.sin(11 * t) + 0.004 * Math.sin(17 * t + 2);
    c.lineTo(cx + Math.cos(t + turn) * r * w, cy + Math.sin(t + turn) * r * w);
  }
  c.closePath();
}
function disc(c, cx, cy, r, col) { cutCircle(c, cx + 0.5, cy + 0.5, r + 0.4); c.fillStyle = col; c.fill(); }
const lerp = (a, b, t) => a + (b - a) * t;
// an empty bar: a flat grey fill, so a full light bar and an empty one never look alike
function emptyBar(c, x, y, w, h) { rect(c, x, y, w, h, '#A3A5A7'); }
function mix(h1, h2, t) {
  const a = parseInt(h1.slice(1), 16), b = parseInt(h2.slice(1), 16);
  const r = Math.round(lerp(a >> 16, b >> 16, t)), g = Math.round(lerp((a >> 8) & 255, (b >> 8) & 255, t)), bl = Math.round(lerp(a & 255, b & 255, t));
  return `rgb(${r},${g},${bl})`;
}
function sun(c, x, y) {
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * 2 * Math.PI, p = (r, d) => [x + 0.5 + Math.cos(a + d) * r, y + 0.5 + Math.sin(a + d) * r];
    poly(c, [p(3.3, -0.22), p(5, 0), p(3.3, 0.22)], GOLD);
  }
  disc(c, x, y, 2.2, GOLD);
}
function moon(c, x, y, sky, col = PAPER) {
  disc(c, x, y, 2.5, col);
  disc(c, x + 1.2, y - 0.9, 1.9, sky);
}

/* ---------- the taiji (yin yang symbol) ---------- */
// Drawn as cut paper and turned by `a`. The light half is on the left when a is 0.
// `o` can recolour a part: { edge, light, seeds, curve }.
function drawTaiji(c, cx, cy, R, a, o = {}) {
  const edge = 1.15, r = R - edge, light = o.light || PAPER;
  cutCircle(c, cx, cy, R, a); c.fillStyle = o.edge || INK; c.fill();
  c.save();
  cutCircle(c, cx, cy, r, a); c.clip();
  c.translate(cx, cy); c.rotate(a);
  rect(c, -R, -R, 2 * R, 2 * R, INK);
  c.fillStyle = light;
  c.beginPath(); c.moveTo(0, -R - 1); c.lineTo(-R - 1, -R - 1); c.lineTo(-R - 1, R + 1); c.lineTo(0, R + 1); c.lineTo(0, R);
  c.arc(0, R / 2, R / 2, Math.PI / 2, -Math.PI / 2, true); // the light half swells at the bottom
  c.arc(0, -R / 2, R / 2, Math.PI / 2, -Math.PI / 2, false); // and gives way at the top
  c.closePath(); c.fill();
  if (o.curve) {
    c.strokeStyle = o.curve; c.lineWidth = 1.3; c.beginPath();
    c.arc(0, R / 2, R / 2, Math.PI / 2, -Math.PI / 2, true); c.arc(0, -R / 2, R / 2, Math.PI / 2, -Math.PI / 2, false); c.stroke();
  }
  cutCircle(c, 0, -R / 2, R * 0.16); c.fillStyle = o.seeds || PAPER; c.fill();
  cutCircle(c, 0, R / 2, R * 0.16); c.fillStyle = o.seeds || INK; c.fill();
  c.restore();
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
  const sky = day ? mix('#B4B5B4', SAND, Math.min(1, elev * 1.6)) : NIGHT;
  rect(c, 0, 0, W, H, sky);
  if (!day) {
    for (const [x, y] of [[10, 6], [24, 14], [40, 4], [78, 9], [96, 16], [110, 5], [66, 3], [52, 12]]) dot(c, x, y, (x + Math.floor(f / 4)) % 5 ? STONE : GREY, 0.45);
    const m = (t - 0.72) / 0.28;
    moon(c, lerp(8, 112, m), 16 - Math.sin(Math.PI * m) * 8, sky);
  } else {
    sun(c, lerp(6, 114, s), 44 - elev * 36);
  }
  // Which slope faces the sun? Light from the left in the morning, the right in the evening.
  const sx = lerp(6, 114, s);
  const sunLeft = sx < PEAK - 10, sunRight = sx > PEAK + 10;
  const slope = (dir) => [[PEAK, TOP], [PEAK + dir * 9, TOP + 7], [PEAK + dir * 14, TOP + 9.4], [PEAK + dir * 27, TOP + 19.6], [PEAK + dir * 33, TOP + 22.2], [PEAK + dir * 47, BASE + 0.5], [PEAK, BASE + 0.5]];
  const whole = [...slope(1), ...slope(-1).reverse()];
  poly(c, whole, day && !sunRight ? PAPER : DUSK);
  poly(c, slope(1), day && !sunLeft ? PAPER : DUSK);
  // a little pine on each slope
  for (const [tx, ty] of [[36, 41], [85, 42]]) {
    rect(c, tx - 0.5, ty - 2, 1, 4, INK);
    poly(c, [[tx, ty - 5], [tx + 3.4, ty], [tx - 3.4, ty]], GREEN);
    poly(c, [[tx, ty - 8], [tx + 2.6, ty - 3.2], [tx - 2.6, ty - 3.2]], GREEN);
  }
  poly(c, [[0, BASE], [22, BASE - 0.7], [47, BASE + 0.5], [71, BASE - 0.5], [98, BASE + 0.4], [W, BASE - 0.6], [W, H], [0, H]], INK);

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
  c.clearRect(0, 0, 48, 48);
  const n = reduce ? -1 : Math.floor(f / 36) % 4; // 3 s per part
  const blink = Math.floor(f / 6) % 2 === 0;
  drawTaiji(c, 24, 24, 22, 0, {
    edge: n === 0 ? RED : null,
    light: n === 1 && blink ? STONE : null,
    curve: n === 2 ? RED : null,
    seeds: n === 3 && blink ? RED : null,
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
  if (!cyc.paused && !reduce) cyc.t = (cyc.t + step / 288) % 1; // 24 s per cycle
  const t = cyc.t;
  if (cyc.slider && document.activeElement !== cyc.slider) cyc.slider.value = Math.round(t * 1000);
  const yang = (1 - Math.cos(2 * Math.PI * t)) / 2;
  const S = 112; // scene width
  if (cyc.mode === 'day') {
    const sky = mix(NIGHT, SAND, Math.min(1, Math.max(0, (yang - 0.25) * 2)));
    rect(c, 0, 0, S, H, sky);
    if (yang < 0.4) for (const [x, y] of [[8, 6], [20, 14], [33, 4], [61, 8], [80, 15], [99, 6], [48, 18], [90, 26]]) dot(c, x, y, STONE);
    const sx = 56 - 40 * Math.sin(2 * Math.PI * t), sy = 50 + 40 * Math.cos(2 * Math.PI * t);
    if (sy < 50) sun(c, sx, sy);
    const mx = 56 + 40 * Math.sin(2 * Math.PI * t), my = 50 - 40 * Math.cos(2 * Math.PI * t);
    if (my < 50) moon(c, mx, my, sky);
    // far hills and a house with a lit window at night
    const far = [[0, 51]]; for (let x = 0; x <= S; x += 2) far.push([x, 44 - 3 * Math.sin(x / 9) - 1.2 * Math.sin(x / 4)]); poly(c, [...far, [S, 51]], mix(GREY, DUSK, 1 - yang));
    rect(c, 0, 50, S, H - 50, INK);
    rect(c, 76, 40, 14, 10, yang > 0.5 ? PAPER : DUSK); poly(c, [[72.5, 41], [76, 38.6], [83, 32.5], [90, 38.6], [93.5, 41]], RED);
    rect(c, 80, 43, 3, 3, yang > 0.5 ? DUSK : GOLD);
  } else {
    const sky = mix('#B4B5B4', SAND, yang);
    rect(c, 0, 0, S, H, sky);
    sun(c, 94, 42 - 32 * yang);
    rect(c, 0, 56, S, H - 56, INK);
    const season = Math.floor(((t + 1 / 16) % 1) * 4); // 0 winter, 1 spring, 2 summer, 3 autumn
    if (season === 0) rect(c, 0, 55.4, S, 1.6, PAPER);
    // trunk and branches
    poly(c, [[47.4, 33], [49.6, 33], [51.5, 57], [45.5, 57]], INK); line(c, 48, 40, 40, 30, INK, 1.5); line(c, 48, 38, 57, 28, INK, 1.5); line(c, 48, 34, 48, 24, INK, 1.5); line(c, 44, 34, 38, 34, INK); line(c, 53, 32, 60, 34, INK);
    const leaf = (k) => { const a = k * 2.399, r = Math.sqrt(k / 90) * 15; return [48 + Math.cos(a) * r * 1.15, 29 + Math.sin(a) * r * 0.85]; };
    if (season === 1) for (let k = 0; k < 90; k += 3) { const [x, y] = leaf(k); dot(c, x, y, k % 2 ? PINK : LEAF, 1.1); }
    if (season === 2) for (let k = 0; k < 90; k++) { const [x, y] = leaf(k); dot(c, x, y, k % 5 ? GREEN : LEAF, 1.7); }
    if (season === 3) {
      for (let k = 0; k < 90; k += 2) { const [x, y] = leaf(k); dot(c, x, y, k % 3 ? GOLD : RED, 1.2); }
      for (let k = 0; k < 5; k++) { const y = (f * 0.6 + k * 11) % 26 + 30; dot(c, 34 + k * 7 + Math.sin((f + k * 9) / 5) * 2, y, k % 2 ? GOLD : RED, 1); }
    }
    if (season === 0) for (let k = 0; k < 9; k++) dot(c, (k * 13 + 5) % S, (f * 0.5 + k * 7) % 56, PAPER);
  }
  // the two bars
  rect(c, S, 0, W - S, H, BG);
  const top = 6, hgt = 56, yh = yang * hgt, ih = hgt - yh;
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
function setPlay() { if (cyc.play) { cyc.play.textContent = cyc.paused ? 'Play' : 'Pause'; cyc.play.setAttribute('aria-pressed', String(!cyc.paused)); } }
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
  scale.angle = reduce ? target : scale.angle + (target - scale.angle) * (1 - Math.pow(0.65, step));
  if (Math.abs(target - scale.angle) < 0.004) scale.angle = target;
  const a = scale.angle;
  rect(c, 0, 0, W, H, BG);
  // stand
  rect(c, cx - 1, cy, 3, 44, INK); rect(c, cx - 12, 58, 25, 3, INK); rect(c, cx - 8, 56, 17, 2, INK);
  disc(c, cx, cy, 2, RED);
  const lx = cx - L * Math.cos(a), ly = cy + L * Math.sin(a), rx = cx + L * Math.cos(a), ry = cy - L * Math.sin(a);
  line(c, lx, ly, rx, ry, INK, 2);
  const pan = (x, y, n, light) => {
    line(c, x, y, x - 9, y + 14, GREY); line(c, x, y, x + 9, y + 14, GREY);
    rect(c, x - 11, y + 15, 23, 2, INK);
    for (let k = 0; k < n; k++) {
      const bx = x - 9 + (k % 4) * 5, by = y + 10 - Math.floor(k / 4) * 5;
      rect(c, bx, by, 4, 4, INK); if (light) rect(c, bx + 0.6, by + 0.6, 2.8, 2.8, PAPER);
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
  for (let k = 0; k < 24; k += 2) dot(c, 24 + Math.cos(k / 24 * 2 * Math.PI) * 12, 18 + Math.sin(k / 24 * 2 * Math.PI) * 12, GREY);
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
  poly(c, [[24.5, 29.8], [24.5 + dir * len, 30.4], [24.5 + dir * len, 31.8], [24.5, 32.2]], DUSK);
  rect(c, 23, 16, 3, 14, INK); rect(c, 22, 15, 5, 1, RED);
}
function wax(c, f) {
  const W = 48, H = 36; rect(c, 0, 0, W, H, BG);
  const t = reduce ? 0.3 : (f % 120) / 120, y = (1 - Math.cos(2 * Math.PI * t)) / 2 * 24;
  rect(c, 12, 5, 9, 26, INK); emptyBar(c, 13, 6, 7, 24); rect(c, 13, 30 - y, 7, y, PAPER);
  rect(c, 27, 5, 9, 26, INK); emptyBar(c, 28, 6, 7, 24); rect(c, 28, 30 - (24 - y), 7, 24 - y, DUSK);
  const up = t < 0.5;
  dot(c, 16, up ? 2 : 33, up ? RED : GREY); dot(c, 31, up ? 33 : 2, up ? GREY : RED);
}
function turn(c, f) {
  const W = 48, H = 36; rect(c, 0, 0, W, H, NIGHT);
  const p = reduce ? 0.4 : (f % 144) / 144, r = 12, k = Math.cos(2 * Math.PI * p);
  disc(c, 24, 18, r, DUSK);
  c.save(); cutCircle(c, 24.5, 18.5, r + 0.4); c.clip();
  // the lit side: half the disc, plus or minus the ellipse the terminator traces
  const side = p < 0.5 ? 1 : -1;
  c.fillStyle = PAPER; c.beginPath();
  for (let i = 0; i <= 40; i++) { const y = -r - 1 + (i / 40) * (2 * r + 2); c.lineTo(24.5 + side * (r + 2), 18.5 + y); }
  for (let i = 40; i >= 0; i--) { const y = -r - 1 + (i / 40) * (2 * r + 2); c.lineTo(24.5 + side * k * Math.sqrt(Math.max(0, (r + 1) * (r + 1) - y * y)), 18.5 + y); }
  c.closePath(); c.fill(); c.restore();
  for (const [x, y] of [[5, 5], [41, 8], [8, 29], [43, 30], [36, 3]]) dot(c, x, y, GREY);
}

/* ---------- runner ---------- */
const ANIMS = { hero, hill, anatomy, cycle: cycleScene, scale: scaleDraw, oppose, root, wax, turn };
const canvases = {};
document.querySelectorAll('canvas[data-yy]').forEach((cv) => {
  const ctx = cv.getContext('2d'), w = cv.width, h = cv.height;
  const size = () => {
    const k = Math.max(2, ((cv.clientWidth || 340) * Math.min(2, window.devicePixelRatio || 1)) / w);
    cv.width = Math.round(w * k); cv.height = Math.round(h * k);
    ctx.setTransform(cv.width / w, 0, 0, cv.height / h, 0, 0);
  };
  cv.style.aspectRatio = `${w} / ${h}`;
  size();
  canvases[cv.dataset.yy] = { cv, ctx, size, on: false };
});
let frame = 0, step = 0; // step: how much of a frame went by since the last draw
function draw(name) { const k = canvases[name]; if (k) ANIMS[name](k.ctx, frame); }
Object.keys(canvases).forEach(draw);
let resized;
window.addEventListener('resize', () => {
  clearTimeout(resized);
  resized = setTimeout(() => { step = 0; for (const [name, k] of Object.entries(canvases)) { k.size(); draw(name); } }, 150);
});

if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    const k = canvases[e.target.dataset.yy]; if (k) k.on = e.isIntersecting;
  }), { rootMargin: '80px' });
  Object.values(canvases).forEach((k) => io.observe(k.cv));
} else Object.values(canvases).forEach((k) => (k.on = true));

let last = 0;
function tick(now) {
  requestAnimationFrame(tick);
  if (now - last < 30) return; // about 30 pictures a second is smooth enough for paper
  step = Math.min(3, ((now - last) / 1000) * FPS); last = now; frame += step;
  for (const [name, k] of Object.entries(canvases)) {
    if (!k.on) continue;
    if (reduce && name !== 'scale') continue;
    draw(name);
  }
}
requestAnimationFrame(tick);
