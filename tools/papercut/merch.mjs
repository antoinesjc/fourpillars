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
import { make } from './art.mjs';
import { dragonMarkup } from './dragon.mjs';
import { reverseS } from './merch-dragon.mjs';

const { chromium } = createRequire('/')('playwright');
const [,, FONTS, ONLY = ''] = process.argv;
const ROOT = new URL('../../', import.meta.url).pathname;
const PRINT = `${ROOT}public/merch/print/v1/`;

const INK = '#17191C', PAPER = '#F3F2EE', WHITE = '#FFFFFF', SUN = '#F6BFA6';
const ELEMENT = { wood: '#2F8F5B', fire: '#DB472E', earth: '#E39A2D', metal: '#8A959E', water: '#2F6FB0' };
const ANIMALS = { rat: ['鼠', 'water'], ox: ['牛', 'earth'], tiger: ['虎', 'wood'], rabbit: ['兔', 'wood'], dragon: ['龍', 'earth'], snake: ['蛇', 'fire'], horse: ['馬', 'fire'], goat: ['羊', 'earth'], monkey: ['猴', 'metal'], rooster: ['雞', 'metal'], dog: ['狗', 'earth'], pig: ['豬', 'water'] };

const base = { K: INK, C: WHITE };
const ink = { ...base, R: '#8C8F92', D: '#55595F' };
const colours = Object.fromEntries(Object.entries(ANIMALS).map(([a, [, el]]) => [a, { ...ink, G: el === 'metal' ? '#F0B53A' : ELEMENT[el] }]));
Object.assign(colours.rat, { K: '#3A3D42' });
Object.assign(colours.rabbit, { R: '#A9ACAE' });
Object.assign(colours.snake, { R: ELEMENT.fire, G: '#8C8F92', C: ELEMENT.fire });
Object.assign(colours.goat, { R: ELEMENT.earth, G: '#8C8F92' });
Object.assign(colours.rooster, { R: ELEMENT.fire, G: '#8C8F92' });
Object.assign(colours.dog, { R: ELEMENT.earth, G: '#A9ACAE' });
// On black cloth, big ink shapes (manes, ears, a muzzle) would disappear: they turn dark grey.
// Small ones (stripes, pupils) stay ink, so the cloth shows through them.
const ON_BLACK = { rat: '#6A6E74', ox: '#4B4F55', dragon: '#4B4F55', horse: '#4B4F55', dog: '#4B4F55' };
const BIG = { ox: ['M100 128C130'], dragon: ['M58 70C30'], horse: ['M92 14C122', 'M76 42C70'], dog: ['M74 38C44'] };

let n = 0;
const roughen = (inner, x, y, w, h, amount, freq, seed) => {
  const id = `f${++n}`;
  return `<filter id="${id}" filterUnits="userSpaceOnUse" x="${x}" y="${y}" width="${w}" height="${h}"><feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="2" seed="${seed}"/><feDisplacementMap in="SourceGraphic" scale="${amount}" xChannelSelector="R" yChannelSelector="G"/></filter><g filter="url(#${id})">${inner}</g>`;
};
// One drawing from art.mjs, centred on cx,cy at width w.
const art = (name, palette, cx, cy, w, edit = (s) => s) => {
  const [aw, ah, shapes, rough] = make(palette)[name];
  return `<g transform="translate(${cx} ${cy}) scale(${w / aw}) translate(${-aw / 2} ${-ah / 2})">${roughen(edit(shapes), -40, -40, aw + 80, ah + 80, rough * 1.6, rough >= 5 ? 0.035 : 0.06, name.length + 3)}</g>`;
};
const zh = (c, cx, cy, em, fill) => roughen(`<text x="${cx}" y="${cy + em * 0.36}" font-family="Dela" font-size="${em}" text-anchor="middle" fill="${fill}">${c}</text>`, cx - em, cy - em, em * 2, em * 2, em * 0.015, 8 / em, 5);
const cloud = (cx, cy, w, G = '#DDDCD8', D = '#B4B5B4') => art('cloud', { ...base, G, D }, cx, cy, w);
const sun = (cx, cy, w) => art('sun', { ...base, G: SUN }, cx, cy, w);
const hills = (W, H, h) => {
  const layer = (name, palette, lh, dy) => `<g transform="translate(${-W * 0.03} ${H - lh + dy}) scale(${(W * 1.06) / 1600} ${(lh * 1.06) / 300})">${make({ ...base, ...palette })[name][2]}</g>`;
  return roughen(`${layer('hills-back', { D: '#C9C9C6' }, h, -h * 0.22)}<rect x="${-W * 0.03}" y="${H - h * 0.25}" width="${W * 1.06}" height="${h * 0.4}" fill="#C9C9C6"/>${layer('hills-front', { R: '#8C8F92', G: '#D9D8D4' }, h * 0.8, 0)}`, -60, H - h * 1.6, W + 120, h * 1.7 + 60, h * 0.03, 14 / h, 4);
};
// The Four Pillars mark, as in the site header.
const mark = (cx, y, h, fill) => {
  const k = h / 86, text = h * 6.9, x = cx - (79 * k + h * 0.4 + text) / 2;
  const bars = [[0, 25, 61, ELEMENT.wood], [22, 1, 85, ELEMENT.fire], [44, 44, 42, ELEMENT.earth], [66, 13, 73, ELEMENT.water]];
  return `<g transform="translate(${x} ${y}) scale(${k})">${bars.map(([bx, by, bh, c]) => `<rect x="${bx}" y="${by}" width="13" height="${bh}" fill="${c}"/>`).join('')}</g><text x="${x + 79 * k + h * 0.4}" y="${y + h * 0.79}" font-family="Archivo" font-weight="800" font-stretch="125%" font-size="${h * 0.8}" textLength="${text}" fill="${fill}">FOUR PILLARS</text>`;
};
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
      const palette = { ...colours[a] };
      let edit;
      if (colour === 'black') {
        if (a === 'rat') palette.K = ON_BLACK.rat;
        edit = (s) => (BIG[a] || []).reduce((t, d) => t.replaceAll(new RegExp(`(d="${d}[^"]*" fill=")${INK}`, 'g'), `$1${ON_BLACK[a]}`), s);
      }
      const w = W * 0.48;
      return art(`z-${a}`, palette, W / 2, H * 0.315 - w * 0.29, w, edit) + zh(char, W / 2, H * 0.315 + w * 0.52, w * 0.46, ELEMENT[el]);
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
