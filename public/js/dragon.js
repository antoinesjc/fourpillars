// The homepage dragon: a paper ribbon that swims. frame(time) gives the body's paths and where the head,
// legs and tail sit; tools/papercut/build.mjs uses it for the still picture in the page, swim() moves it.
const N = 64;
const jag = (i, seed) => { const s = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453; return (s - Math.floor(s) - 0.5) * 2; };
const at = (t, time) => {
  const wave = t * 11.4 - time;
  return [250 + 700 * t, 382 + (24 + 68 * Math.min(1, t * 2.2)) * Math.sin(wave + 2.6) - 170 * t * t];
};
const half = (t) => (t < 0.12 ? 38 + 60 * t : 45.2 * (1 - ((t - 0.12) / 0.88) ** 1.7) + 7);

export function frame(time = 0) {
  const spine = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const [x, y] = at(t, time), [x0, y0] = at(t - 0.004, time), [x1, y1] = at(t + 0.004, time);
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
  for (let i = 3; i < N - 3; i += 3) fins += `M${by(i - 2, -0.9)}L${by(i + 2, -1, -spine[i].w * 0.42 - 5 + jag(i, 5) * 3)}L${by(i + 2, -0.9)}Z`;
  for (let i = 4; i < N - 8; i += 4) scales += `M${by(i, -0.62)}L${by(i + 2, -0.2)}L${by(i, 0.16)}L${by(i + 1, -0.2)}Z`;
  for (let i = 2; i < N - 4; i += 2) ribs += `M${by(i, 0.52)}L${by(i, 0.98)}`;
  const place = (i, turn = 0) => {
    const p = spine[i];
    return `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${((Math.atan2(p.ty, p.tx) * 180) / Math.PI * 0.45 + turn).toFixed(1)})`;
  };
  return {
    fins, scales, ribs, body: strip(0, N, -1, 1, 1), belly: strip(0, N - 1, 0.46, 1, 3),
    head: `translate(${spine[1].x.toFixed(1)} ${spine[1].y.toFixed(1)}) rotate(${(5 * Math.sin(time + 0.6)).toFixed(1)})`,
    tail: place(N), leg1: place(15, 10 * Math.sin(time)), leg2: place(19, 10 * Math.sin(time + 2)), leg3: place(43, 10 * Math.sin(time + 1)), leg4: place(47, 10 * Math.sin(time + 3)),
  };
}

export function swim(svg) {
  const parts = [...svg.querySelectorAll('[data-p]')];
  let seen = true, last = 0;
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(svg);
  const step = (now) => {
    requestAnimationFrame(step);
    if (!seen || now - last < 30) return;
    last = now;
    const f = frame(now / 620);
    for (const el of parts) el.setAttribute(el.tagName === 'g' ? 'transform' : 'd', f[el.dataset.p]);
  };
  requestAnimationFrame(step);
}
