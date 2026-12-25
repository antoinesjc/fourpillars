// Pictures for the emails in the paper-cut look (src/email-paper.js), in public/email/paper/:
//   day-<yang|yin>-<element>.gif   the top of the Sunday email: the reader's Day Master over the hills, moving
//   <animal>.png, <animal>-grey.png   the small animals of the days (Outlook shows no WebP)
// Run: node tools/papercut/email-art.mjs [only this Day Master, like yang-wood]   (needs Playwright's Chromium and ffmpeg)
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { make } from './art.mjs';
import { base, roughen } from './merch-art.mjs';

const { chromium } = createRequire('/')('playwright');
const root = new URL('../../', import.meta.url).pathname;
const OUT = `${root}public/email/paper/`;
const only = process.argv[2];
const W = 1200, H = 520, FRAMES = 24, FPS = 8;

const wood = { ...base, C: '#FFF8EA', R: '#2F8F5B', D: '#1C5E3B', G: '#F0B53A' };
const fire = { ...base, C: '#FFF8EA', R: '#DB472E', D: '#9C2818', G: '#F0B53A' };
const earth = { ...base, C: '#FFF8EA', R: '#D98E2B', D: '#8F5712', G: '#F8D987' };
const metal = { ...base, C: '#FFF8EA', R: '#8A959E', D: '#59646D' };
const water = { ...base, C: '#FFF8EA', R: '#2F6FB0', D: '#1B4575', G: '#BFD9EE' };
const TINT = { wood: '#CBE3CC', fire: '#F7CDBD', earth: '#F7E3AE', metal: '#C9D0D6', water: '#C3DAEE' };
const DAY_MASTERS = {
  'yang-wood': ['甲', wood], 'yin-wood': ['乙', wood], 'yang-fire': ['丙', fire], 'yin-fire': ['丁', fire],
  'yang-earth': ['戊', earth], 'yin-earth': ['己', earth], 'yang-metal': ['庚', { ...metal, G: '#59646D' }],
  'yin-metal': ['辛', { ...metal, G: '#D9DEE2' }], 'yang-water': ['壬', water], 'yin-water': ['癸', water],
};
const wave = (t, turns = 1, shift = 0) => Math.sin((t * turns + shift) * Math.PI * 2);

// How each moving part moves; t runs from 0 to 1 and joins up.
const MOVE = {
  rays: (t, x, y) => `rotate(${t * 60} ${x} ${y})`, // twelve rays, long and short by turns: 60 degrees looks the same
  flame: (t, x, y) => `translate(${x} ${y}) scale(${1 + wave(t, 2) * 0.05} ${1 + wave(t, 2, 0.5) * 0.07}) translate(${-x} ${-y})`,
  drops: (t) => `translate(0 ${wave(t) * 7})`,
};
const moving = (shapes, t) => shapes.replace(/<!--part (\S+) (\S+) (\S+)-->([\s\S]*?)<!--\/-->/g, (_, name, x, y, s) => `<g transform="${MOVE[name]?.(t, +x, +y) || ''}">${s}</g>`);

const grey = { ...base, R: '#8C8F92', D: '#C9C9C6', G: '#D9D8D4' };
const hill = (name) => `<g transform="translate(-20 ${H - 232}) scale(${1240 / 1600} .8)">${make(grey)[name][2]}</g>`;
const cloud = make({ ...base, G: '#CFCECA', D: '#A5A8AB' }).cloud[2];
const drift = (x, y, k, t, shift) => `<g transform="translate(${x + wave(t, 1, shift) * 14} ${y}) scale(${k})">${roughen(cloud, -20, -20, 360, 200, 4, 0.05, 5)}</g>`;

const scene = (key, t) => {
  const [stem, palette] = DAY_MASTERS[key];
  const shapes = make(palette)[`dm-${stem}`][2];
  const floats = ['丙', '辛', '癸'].includes(stem);
  const y = floats ? 28 + wave(t) * 5 : 104;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="display:block"><rect width="${W}" height="${H}" fill="#E4E3DF"/>
${roughen(`<circle cx="600" cy="262" r="236" fill="${TINT[key.split('-')[1]]}"/>`, 300, 0, 600, H, 10, 0.03, 6)}
${drift(120, 90, 0.8, t, 0)}${drift(842, 150, 0.66, t, 0.45)}
${roughen(hill('hills-back'), -60, 200, 1320, 380, 8, 0.03, 9)}
<g transform="translate(${600 - 170} ${y}) scale(1.31)">${roughen(moving(shapes, t), -30, -30, 320, 320, 5, 0.06, 7)}</g>
${roughen(hill('hills-front'), -60, 200, 1320, 380, 8, 0.03, 10)}</svg>`;
};

fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: W, height: H } });
for (const key of Object.keys(DAY_MASTERS)) {
  if (only && only !== key) continue;
  const dir = fs.mkdtempSync('/tmp/email-art-');
  for (let i = 0; i < FRAMES; i++) {
    await page.setContent(`<body style="margin:0">${scene(key, i / FRAMES)}`);
    await page.screenshot({ path: `${dir}/${String(i).padStart(2, '0')}.png` });
  }
  const file = `${OUT}day-${key}.gif`;
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', `${dir}/%02d.png`, '-filter_complex',
    'split[a][b];[a]palettegen=max_colors=32:stats_mode=full[p];[b][p]paletteuse=dither=none:diff_mode=rectangle', '-loop', '0', file]);
  fs.rmSync(dir, { recursive: true });
  console.log(key, fs.statSync(file).size);
}
if (!only) {
  await page.setViewportSize({ width: 144, height: 144 });
  for (const a of ['rat', 'ox', 'tiger', 'rabbit', 'dragon', 'snake', 'horse', 'goat', 'monkey', 'rooster', 'dog', 'pig']) {
    const src = fs.readFileSync(`${root}public/img/papercut/animals/${a}.webp`).toString('base64');
    for (const g of ['', '-grey']) {
      await page.setContent(`<body style="margin:0"><img src="data:image/webp;base64,${src}" width="144" height="144" style="display:block${g ? ';filter:grayscale(1)' : ''}">`);
      await page.screenshot({ path: `${OUT}${a}${g}.png`, omitBackground: true });
    }
  }
}
await browser.close();
