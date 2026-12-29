// Draws the moving picture at the top of the New Year email (public/email/newyear-papercut.gif):
// the site's dragon swims over 2027 while fireworks in the five element colours open behind it.
// 1 January 2027 is a Dragon day (庚辰), which is what the email is about.
// Run: node tools/papercut/newyear.mjs [folder for the frames]   (needs Playwright's Chromium and ffmpeg)
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { make } from './art.mjs';
import { base, roughen, ELEMENT } from './merch-art.mjs';
import { dragonMarkup } from './dragon.mjs';
import { frame } from '../../public/js/dragon.js';

const { chromium } = createRequire('/')('playwright');
const root = new URL('../../', import.meta.url).pathname;
const dir = process.argv[2] || '/tmp/newyear-frames';
const OUT = `${root}public/email/newyear-papercut.gif`;
const W = 1200, H = 640, FRAMES = 36, FPS = 10;
const INK = '#17191C', PAPER = '#F3F2EE';
const wave = (t, turns = 1, shift = 0) => Math.sin((t * turns + shift) * Math.PI * 2);

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: W, height: H } });
const font = fs.readFileSync(`${root}public/fonts/archivo-latin.woff2`).toString('base64');
await page.setContent(`<style>@font-face{font-family:Archivo;src:url(data:font/woff2;base64,${font});font-weight:100 900;font-stretch:62% 125%}
body{margin:0}.dragon .b{fill:#2F8F5B}.dragon .d{fill:#1C5E3B}.dragon .m{fill:#DB472E}.dragon :is(.g,.h){fill:#F0B53A}.dragon .k{fill:${INK}}.dragon [data-p^=leg] .k{fill:#F0B53A}.dragon .c{fill:#fff}.dragon .r{fill:#CF3F27}.dragon .line{fill:none;stroke:${INK};stroke-width:4}
.year{font-family:Archivo;font-weight:900;font-stretch:125%}</style><svg id="m" xmlns="http://www.w3.org/2000/svg" width="0" height="0"><path/></svg><div id="s"></div>`);
await page.evaluate(() => document.fonts.load('900 100px Archivo', '2027'));

// Hand-cut outline for the dragon's fixed pieces, as in build.mjs.
const cut = new Map();
dragonMarkup((d) => { cut.set(d, ''); return d; });
for (const d of cut.keys()) {
  cut.set(d, await page.evaluate((d) => {
    const path = document.querySelector('#m path');
    path.setAttribute('d', d);
    const total = path.getTotalLength(), n = Math.max(12, Math.round(total / 7));
    let seed = d.length;
    const nudge = () => { seed = (seed * 16807) % 2147483647; return (seed / 2147483647 - 0.5) * 2.4; };
    return `M${Array.from({ length: n }, (_, i) => { const p = path.getPointAtLength((total * i) / n); return `${(p.x + nudge()).toFixed(1)} ${(p.y + nudge()).toFixed(1)}`; }).join('L')}Z`;
  }, d));
}
const dragon = (t) => dragonMarkup((d) => cut.get(d), frame(t * Math.PI * 2));

// A firework: paper slivers that fly out from the middle and shrink away. `at` is when it opens (0 to 1).
const burst = (x, y, r, at, colour, inner, t) => {
  const k = (t - at + 1) % 1;
  if (k > 0.62) return '';
  const p = k / 0.62, out = r * (1 - (1 - p) ** 2.6), size = p < 0.45 ? 1 : 1 - (p - 0.45) / 0.55;
  const ring = (n, dist, len, wide, fill, turn) => Array.from({ length: n }, (_, i) => {
    const l = len * size * (i % 2 ? 0.72 : 1), w = wide * size;
    return `<path transform="translate(${x} ${(y + p * p * 16).toFixed(1)}) rotate(${(360 / n) * i + turn}) translate(0 ${(-dist * (i % 2 ? 0.86 : 1)).toFixed(1)})" d="M0 ${(-l / 2).toFixed(1)}L${w.toFixed(1)} ${(-l / 6).toFixed(1)}L${(w * 0.4).toFixed(1)} ${(l / 2).toFixed(1)}L${(-w * 0.5).toFixed(1)} ${(l / 2.2).toFixed(1)}L${(-w).toFixed(1)} ${(-l / 5).toFixed(1)}Z" fill="${fill}"/>`;
  }).join('');
  return ring(14, out, r * 0.34, r * 0.05, colour, 0) + ring(9, out * 0.52, r * 0.2, r * 0.045, inner, 14);
};
const GOLD = '#F0B53A';
const fireworks = (t) => burst(150, 170, 128, 0.02, ELEMENT.fire, GOLD, t) + burst(1046, 150, 136, 0.34, GOLD, PAPER, t)
  + burst(610, 92, 96, 0.62, ELEMENT.water, PAPER, t) + burst(372, 78, 70, 0.46, ELEMENT.wood, GOLD, t) + burst(870, 78, 66, 0.84, ELEMENT.metal, ELEMENT.fire, t);

const hill = (name) => `<g transform="translate(-20 ${H - 176}) scale(${1240 / 1600} .62)">${make({ ...base, R: '#8C8F92', D: '#C9C9C6', G: '#5B5F65' })[name][2]}</g>`;
const cloud = make({ ...base, G: '#2F3237', D: '#5B5F65' }).cloud[2];
const drift = (x, y, k, t, shift) => `<g transform="translate(${(x + wave(t, 1, shift) * 10).toFixed(1)} ${y}) scale(${k})">${roughen(cloud, -20, -20, 360, 200, 4, 0.05, 5)}</g>`;

const scene = (t) => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="display:block"><rect width="${W}" height="${H}" fill="${INK}"/>
${fireworks(t)}${drift(-60, 236, 0.8, t, 0)}${drift(985, 268, 0.8, t, 0.45)}
${roughen(hill('hills-back'), -60, 380, 1320, 300, 8, 0.03, 9)}
${roughen(`<text class="year" x="600" y="584" font-size="292" text-anchor="middle" letter-spacing="-4" fill="${PAPER}">2027</text>`, 60, 340, 1080, 280, 6, 0.04, 3)}
<g class="dragon" transform="translate(172 -30) scale(.79)">${dragon(t)}</g>
${roughen(hill('hills-front'), -60, 380, 1320, 300, 8, 0.03, 10)}</svg>`;

fs.rmSync(dir, { recursive: true, force: true });
fs.mkdirSync(dir, { recursive: true });
for (let i = 0; i < FRAMES; i++) {
  await page.evaluate((s) => { document.getElementById('s').innerHTML = s; }, scene(i / FRAMES));
  await page.screenshot({ path: `${dir}/${String(i).padStart(2, '0')}.png` });
}
await browser.close();
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', `${dir}/%02d.png`, '-filter_complex',
  'split[a][b];[a]palettegen=max_colors=40:stats_mode=full[p];[b][p]paletteuse=dither=none:diff_mode=rectangle', '-loop', '0', OUT]);
console.log(OUT, fs.statSync(OUT).size);
