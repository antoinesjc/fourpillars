// The merch dragon's pose: a reverse S, head at the top left and tail at the bottom right.
// Same pieces and output as frame() in public/js/dragon.js; passed to dragonMarkup().
const POINTS = [[250, 235], [400, 165], [585, 150], [750, 215], [805, 365], [700, 500], [515, 575], [330, 655], [235, 795], [300, 940], [475, 1000], [665, 965], [815, 850]];
const N = 150;
const jag = (i, seed) => { const s = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453; return (s - Math.floor(s) - 0.5) * 2; };

// Smooth curve through the points (Catmull-Rom), then stepped evenly along its length.
const curve = (a, b, c, d, t) => [0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t));
const beyond = (p, q) => [2 * p[0] - q[0], 2 * p[1] - q[1]];
const ends = [beyond(POINTS[0], POINTS[1]), ...POINTS, beyond(POINTS.at(-1), POINTS.at(-2))];
const dense = [];
for (let i = 1; i < ends.length - 2; i++) for (let k = 0; k < 60; k++) dense.push(curve(ends[i - 1], ends[i], ends[i + 1], ends[i + 2], k / 60));
dense.push(POINTS.at(-1));
const run = [0];
for (let i = 1; i < dense.length; i++) run.push(run[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]));
const at = (t) => {
  const d = t * run.at(-1);
  const i = Math.max(1, run.findIndex((v) => v >= d));
  const f = (d - run[i - 1]) / (run[i] - run[i - 1]);
  return [0, 1].map((k) => dense[i - 1][k] + (dense[i][k] - dense[i - 1][k]) * f);
};
const half = (t) => (t < 0.08 ? 42 + 175 * t : 49 * (1 - ((t - 0.08) / 0.92) ** 2.6) + 7);

export function reverseS() {
  const spine = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const [x, y] = at(t), [x0, y0] = at(Math.max(0, t - 0.006)), [x1, y1] = at(Math.min(1, t + 0.006));
    const d = Math.hypot(x1 - x0, y1 - y0);
    spine.push({ x, y, tx: (x1 - x0) / d, ty: (y1 - y0) / d, w: half(t) });
  }
  // A point beside the spine: side -1 is the back, 1 the belly.
  const by = (i, side, rough = 0) => {
    const p = spine[Math.max(0, Math.min(N, i))], r = p.w * side + rough;
    return `${(p.x - p.ty * r).toFixed(1)} ${(p.y + p.tx * r).toFixed(1)}`;
  };
  const range = (a, b) => Array.from({ length: Math.abs(b - a) + 1 }, (_, i) => a + i * Math.sign(b - a));
  const strip = (a, b, s1, s2, k) => `M${range(a, b).map((i) => by(i, s1, jag(i, k) * 1.6)).join('L')}L${range(b, a).map((i) => by(i, s2, jag(i, k + 1) * 1.6)).join('L')}Z`;

  let fins = '', scales = '', ribs = '';
  for (let i = 5; i < N - 5; i += 4) fins += `M${by(i - 2, -0.9)}L${by(i + 3, -1, -spine[i].w * 0.42 - 6 + jag(i, 5) * 3)}L${by(i + 2, -0.9)}Z`;
  for (let i = 8; i < N - 12; i += 5) scales += `M${by(i, -0.62)}L${by(i + 2, -0.2)}L${by(i, 0.16)}L${by(i + 1, -0.2)}Z`;
  for (let i = 3; i < N - 6; i += 2) ribs += `M${by(i, 0.52)}L${by(i, 0.98)}`;
  const place = (i, turn, size) => {
    const p = spine[i];
    return `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${((Math.atan2(p.ty, p.tx) * 180) / Math.PI + turn).toFixed(1)}) scale(${size})`;
  };
  return {
    fins, scales, ribs, body: strip(0, N, -1, 1, 1), belly: strip(0, N - 1, 0.46, 1, 3),
    head: `translate(${spine[1].x.toFixed(1)} ${spine[1].y.toFixed(1)}) rotate(4) scale(1.08)`,
    tail: place(N, 0, 1.15), leg1: place(20, 24, 1.05), leg2: place(29, -8, 1.05), leg3: place(112, 22, 1), leg4: place(120, -14, 1),
  };
}
