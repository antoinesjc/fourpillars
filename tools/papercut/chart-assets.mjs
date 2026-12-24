// Writes src/design/paper-assets.js: the paper-cut drawings and type for pieces made from a chart
// (tee, print, mug, journal, jewellery, the tarot print). The Worker has no browser, so each drawing
// is rendered here once and traced to flat-colour polygons it can fill at any size.
//
// Run: node tools/papercut/chart-assets.mjs <folder with DelaGothicOne-Regular.ttf, Archivo.ttf and NotoSansTC.ttf>
//   (all: github.com/google/fonts, OFL. Needs Playwright's Chromium, and python3 with opencv-python and fonttools.)
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import { make } from './art.mjs';
import { INK, WHITE, SUN, ANIMALS, base, animalArt, art, roughen } from './merch-art.mjs';
import { SAYINGS } from '../../src/saying.js';

const FONTS = process.argv[2];
if (!FONTS) throw new Error('Give the fonts folder.');
const { chromium } = createRequire('/')('playwright');
const DIR = fs.mkdtempSync(`${os.tmpdir()}/chart-assets-`);

// The ten Day Masters in the site's colours (build.mjs).
const el = (R, D, G) => ({ ...base, C: '#FFF8EA', R, D, G });
const wood = el('#2F8F5B', '#1C5E3B', '#F0B53A'), fire = el('#DB472E', '#9C2818', '#F0B53A'), earth = el('#D98E2B', '#8F5712', '#F8D987');
const water = el('#2F6FB0', '#1B4575', '#BFD9EE');
const STEMS = { 甲: wood, 乙: wood, 丙: fire, 丁: fire, 戊: earth, 己: earth, 庚: el('#8A959E', '#59646D', '#59646D'), 辛: el('#8A959E', '#59646D', '#D9DEE2'), 壬: water, 癸: water };

const S = 2000; // tracing size of a drawing's width
const pictures = {}; // name -> [width, height, svg body, 'cut' for the one-colour engraving version]
for (const a of Object.keys(ANIMALS)) {
  pictures[a] = [S, S, animalArt(a, S / 2, S / 2, S * 0.96)];
  pictures[`${a}-black`] = [S, S, animalArt(a, S / 2, S / 2, S * 0.96, true)];
  pictures[`${a}-cut`] = [S, S, animalArt(a, S / 2, S / 2, S * 0.96), 'cut'];
}
for (const [stem, palette] of Object.entries(STEMS)) pictures[stem] = [S, S, art(`dm-${stem}`, palette, S / 2, S / 2, S * 0.94)];
pictures.sun = [S, S, art('sun', { ...base, G: SUN }, S / 2, S / 2, S * 0.96)];
pictures.cloud = [S, S / 2, art('cloud', { ...base, G: '#DDDCD8', D: '#B4B5B4' }, S / 2, S / 4, S * 0.94)];
// The hills band: 1600 x 300 art stretched to each product, bottom edge flat.
const strip = (name, palette, y = 0) => `<g transform="translate(-50 ${y}) scale(${2100 / 1600} ${440 / 300})">${make({ ...base, ...palette })[name][2]}</g>`;
pictures.hills = [S, 500, roughen(`${strip('hills-back', { D: '#C9C9C6' }, 0)}<rect x="-60" y="380" width="2120" height="200" fill="#C9C9C6"/>${strip('hills-front', { R: '#8C8F92', G: '#D9D8D4' }, 130)}`, -60, -60, S + 120, 640, 13, 0.03, 4)];

const browser = await chromium.launch();
const page = await browser.newPage();
const list = [];
for (const [name, [w, h, body, kind]] of Object.entries(pictures)) {
  await page.setViewportSize({ width: w, height: h });
  await page.setContent(`<body style="margin:0"><svg xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges" style="display:block" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`);
  const file = `${DIR}/${list.length}.png`;
  await page.screenshot({ path: file, omitBackground: true });
  list.push({ name, file, kind: kind || 'flat', colours: [...new Set([...body.matchAll(/#[0-9A-Fa-f]{6}/g)].map((m) => m[0].toUpperCase()))] });
}
await browser.close();

const sayings = [...new Set(Object.values(SAYINGS).flatMap((s) => [...s.strong.zh, ...s.gentle.zh].join('')).join(''))].join('');
const pillars = '甲乙丙丁戊己庚辛壬癸子丑寅卯辰巳午未申酉戌亥';
const latin = `${Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join('')}·–—‘’“”`;
const faces = {
  dela: ['DelaGothicOne-Regular.ttf', {}, pillars], // big characters
  zh: ['NotoSansTC.ttf', { wght: 400 }, `${pillars}年月日時`], // small ones: never bold
  engrave: ['NotoSansTC.ttf', { wght: 500 }, pillars + sayings],
  saying: ['NotoSansTC.ttf', { wght: 900 }, sayings], // Dela Gothic draws some of these the Japanese way
  head: ['Archivo.ttf', { wght: 900, wdth: 125 }, latin],
  mid: ['Archivo.ttf', { wght: 700, wdth: 100 }, latin],
  text: ['Archivo.ttf', { wght: 500, wdth: 100 }, latin],
};
fs.writeFileSync(`${DIR}/jobs.json`, JSON.stringify({ pictures: list, faces, fonts: FONTS, ink: INK, white: WHITE }));
const out = new URL('../../src/design/paper-assets.js', import.meta.url).pathname;
execFileSync('python3', [new URL('./trace.py', import.meta.url).pathname, `${DIR}/jobs.json`, out], { stdio: 'inherit' });
fs.rmSync(DIR, { recursive: true });
