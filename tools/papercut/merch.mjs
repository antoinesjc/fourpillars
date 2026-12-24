// Print files for the paper-cut merch (src/shop/fixed.js PAPER designs), drawn from the site's
// own art (art.mjs, dragon.mjs). Colour on transparent, at the size of each product's print area.
//   paper-dragon          the dragon in a reverse S round a pale sun: tee, hoodie, print, mug
//   paperanimal-<name>    an animal in ink greys, its element's colour on the details and the character: tee
// Writes public/merch/print/v1/<design>/... and .../more/hoodie-paperdragon-<colour>.png, and the
// photo backdrops scripts/shop-scenes/papercut.py uses.
//
// Run: node tools/papercut/merch.mjs <folder with DelaGothicOne-Regular.ttf and Archivo.ttf> [name filter]
//   (both fonts: github.com/google/fonts, OFL. Needs Playwright's Chromium, like build.mjs.)
//   Then scripts/shop-scenes/papercut.py for the shop photos.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { INK, PAPER, WHITE, ELEMENT, ANIMALS, roughen, zh, cloud, sun, hills, mark, animalArt } from './merch-art.mjs';
import { dragonMarkup } from './dragon.mjs';
import { reverseS } from './merch-dragon.mjs';

const { chromium } = createRequire('/')('playwright');
const [,, FONTS, ONLY = ''] = process.argv;
const ROOT = new URL('../../', import.meta.url).pathname;
const PRINT = `${ROOT}public/merch/print/v1/`;

let dragonShapes, dragonBox;
const DRAGON = { b: '#2F8F5B', d: '#1C5E3B', m: '#DB472E', g: '#F0B53A', h: '#F0B53A', k: INK, c: WHITE, r: '#DB472E' };
const dragon = (cx, cy, w, claw = INK) => {
  const s = dragonShapes.replace(/class="(\w+)[^"]*"/g, (_, c) => (c === 'line' ? `fill="none" stroke="${INK}" stroke-width="3"` : `fill="${DRAGON[c]}"`))
    .replace(/(<g data-p="leg\d"[^>]*>)(.*?)<\/g>/g, (_, open, inner) => `${open}${inner.replaceAll(INK, claw)}</g>`);
  return `<g transform="translate(${cx} ${cy}) scale(${w / dragonBox.width}) translate(${-dragonBox.x - dragonBox.width / 2} ${-dragonBox.y - dragonBox.height / 2})">${s}</g>`;
};

const FILES = {};
const TEE = [3745, 4248], HOODIE = [3531, 2352];
for (const [a, [char, el]] of Object.entries(ANIMALS)) {
  for (const colour of ['ivory', 'black']) {
    FILES[`paperanimal-${a}/tee-${colour}`] = [TEE, (W, H) => {
      const w = W * 0.48;
      return animalArt(a, W / 2, H * 0.315 - w * 0.29, w, colour === 'black') + zh(char, W / 2, H * 0.315 + w * 0.52, w * 0.46, ELEMENT[el]);
    }];
  }
}
for (const [colour, claw] of [['ivory', INK], ['black', PAPER]]) {
  const c = colour === 'black' ? ['#8C8F92', '#D9D8D4'] : ['#C9C9C6', '#8C8F92'];
  FILES[`paper-dragon/tee-${colour}`] = [TEE, (W, H) => sun(W * 0.51, H * 0.31, W * 0.4) + cloud(W * 0.2, H * 0.36, W * 0.19, ...c) + cloud(W * 0.81, H * 0.33, W * 0.2, ...c) + dragon(W * 0.5, H * 0.31, W * 0.5, claw)];
}
for (const [colour, claw] of [['sand', INK], ['black', PAPER]]) {
  const c = colour === 'black' ? ['#8C8F92', '#D9D8D4'] : ['#A5A8AB', '#6A6E74'];
  FILES[`more/hoodie-paperdragon-${colour}`] = [HOODIE, (W, H) => sun(W * 0.505, H * 0.49, H * 0.62) + cloud(W * 0.2, H * 0.62, W * 0.2, ...c) + cloud(W * 0.81, H * 0.36, W * 0.2, ...c) + dragon(W * 0.5, H * 0.49, H * 0.84, claw)];
}
FILES['paper-dragon/mug-white'] = [[4950, 2310], (W, H) => hills(W, H, H * 0.34) + [0.21, 0.79].map((f) => sun(W * f, H * 0.46, H * 0.53) + cloud(W * (f - 0.14), H * 0.25, H * 0.3) + cloud(W * (f + 0.14), H * 0.5, H * 0.28) + dragon(W * f, H * 0.47, H * 0.72)).join('')];
for (const [size, area] of [['12x16', [4320, 5760]], ['16x20', [4800, 6000]]]) {
  FILES[`paper-dragon/print-paper-${size}`] = [area, (W, H) => {
    const u = H * 0.75; // the 12 x 16 layout's width, so the taller parts still fit on 16 x 20
    return `<rect width="${W}" height="${H}" fill="${PAPER}"/>` + sun(W * 0.52, H * 0.42, u * 0.54) + cloud(W * 0.2, H * 0.1, u * 0.28) + cloud(W * 0.84, H * 0.2, u * 0.26, '#C9C9C6', '#8C8F92') + hills(W, H, H * 0.25)
      + roughen(`<rect x="-100" y="${H * 0.945}" width="${W + 200}" height="${H * 0.1}" fill="${INK}"/>`, -60, H * 0.9, W + 120, H * 0.15, H * 0.004, 0.003, 4)
      + dragon(W * 0.5, H * 0.44, u * 0.76) + zh('龍', W * 0.5 - u * 0.33, H * 0.41, u * 0.17, INK) + mark(W / 2, H * 0.966, H * 0.015, WHITE);
  }];
}
// Backdrops for the shop photos (JPG): hills behind, and for the mug a table to stand on.
const scene = (W) => `<rect width="${W}" height="${W}" fill="#EFEEEA"/>${cloud(1650, 330, 430, '#E0DFDB', '#C4C4C1')}${cloud(260, 640, 330, '#E0DFDB', '#C4C4C1')}`;
const SCENES = {
  'papercut-hills': (W) => `${scene(W)}<g opacity=".75">${hills(W, W, 440)}</g>`,
  'papercut-table': (W) => `${scene(W)}<g transform="translate(0 -330)" opacity=".75">${hills(W, W, 440)}</g>${roughen('<rect x="-100" y="1530" width="2200" height="600" fill="#E3E2DD"/>', -60, 1470, W + 120, 600, 14, 0.012, 3)}`,
};

const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent('<svg xmlns="http://www.w3.org/2000/svg"><path/></svg>');
// Hand-cut outline, as in build.mjs.
const cut = new Map();
dragonMarkup((d) => { cut.set(d, ''); return d; }, reverseS());
for (const d of cut.keys()) {
  cut.set(d, await page.evaluate((d) => {
    const path = document.querySelector('path');
    path.setAttribute('d', d);
    const total = path.getTotalLength(), n = Math.max(12, Math.round(total / 7));
    let seed = d.length;
    const nudge = () => { seed = (seed * 16807) % 2147483647; return (seed / 2147483647 - 0.5) * 2.4; };
    return `M${Array.from({ length: n }, (_, i) => { const p = path.getPointAtLength((total * i) / n); return `${(p.x + nudge()).toFixed(1)} ${(p.y + nudge()).toFixed(1)}`; }).join('L')}Z`;
  }, d));
}
dragonShapes = dragonMarkup((d) => cut.get(d), reverseS());
dragonBox = await page.evaluate((m) => {
  document.body.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg"><g>${m}</g></svg>`;
  const { x, y, width, height } = document.querySelector('g').getBBox();
  return { x, y, width, height };
}, dragonShapes);

const font = (file) => fs.readFileSync(`${FONTS}/${file}`).toString('base64');
const css = `<style>@font-face{font-family:Dela;src:url(data:font/ttf;base64,${font('DelaGothicOne-Regular.ttf')})}@font-face{font-family:Archivo;font-weight:100 900;font-stretch:62% 125%;src:url(data:font/ttf;base64,${font('Archivo.ttf')})}body{margin:0}</style>`;
const shoot = async (W, H, body, path, options) => {
  await page.setViewportSize({ width: W, height: H });
  await page.setContent(`${css}<svg xmlns="http://www.w3.org/2000/svg" style="display:block" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${body}</svg>`);
  await page.evaluate(() => document.fonts.ready);
  fs.mkdirSync(path.slice(0, path.lastIndexOf('/')), { recursive: true });
  await page.screenshot({ path, ...options });
  console.log(path.replace(ROOT, ''), W, H);
};
for (const [name, [[W, H], draw]] of Object.entries(FILES)) if (name.includes(ONLY)) await shoot(W, H, draw(W, H), `${PRINT}${name}.png`, { omitBackground: true });
for (const [name, draw] of Object.entries(SCENES)) if (name.includes(ONLY)) await shoot(2000, 2000, draw(2000), `${ROOT}scripts/shop-scenes/motifs/${name}.jpg`, { type: 'jpeg', quality: 92 });
await browser.close();
