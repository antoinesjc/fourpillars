// Print files for the paper-cut merch (src/shop/fixed.js PAPER designs), drawn from the site's
// own art (art.mjs, dragon.mjs). Colour on transparent, at the size of each product's print area.
//   paper-dragon          the dragon in a reverse S round a pale sun: tee, hoodie, print, mug
//   paperanimal-<name>    an animal in ink greys, its element's colour on the details and the character:
//                         tee, tote, print, mug; more/: embroidery (cap, crewneck), phone case, socks
//   paper-twelve          all twelve animals: tee, tote, print; more/: sticker sheet
//   paper-cloud, paper-gate, paper-lionhead   the motifs, no words: tees, cloud tote; more/: hoodies
//   more/card-papergoat-*   Year of the Goat cards, outside and inside
// Writes public/merch/print/v1/<design>/... and .../more/hoodie-paperdragon-<colour>.png, and the
// photo backdrops scripts/shop-scenes/papercut.py uses.
//
// Run: node tools/papercut/merch.mjs <folder with DelaGothicOne-Regular.ttf, Archivo.ttf and NotoSansTC.ttf> [name filter]
//   (fonts: github.com/google/fonts, OFL. Needs Playwright's Chromium, like build.mjs.)
//   Then scripts/shop-scenes/papercut.py for the shop photos.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { INK, PAPER, WHITE, ELEMENT, ANIMALS, BIG, base, colours, roughen, art, zh, cloud, sun, hills, mark, animalArt } from './merch-art.mjs';
import { gate, lionHead } from './merch-motifs.mjs';
import { dragonMarkup } from './dragon.mjs';
import { reverseS } from './merch-dragon.mjs';

const { chromium } = createRequire('/')('playwright');
const [,, FONTS, ONLY = ''] = process.argv; // the filter is a regular expression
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
// ---- the rest of the shop -------------------------------------------------------------------
const NAMES = Object.keys(ANIMALS);
const MIST = '#C9C9C6', RED = '#A8322A', DEEP_RED = '#8A241D', GOLD = '#F0B53A';
// Small characters are regular weight, never bold.
const zhSmall = (c, cx, cy, em, fill) => `<text x="${cx}" y="${cy + em * 0.36}" font-family="TC" font-weight="400" font-size="${em}" text-anchor="middle" fill="${fill}">${c}</text>`;
const tile = (x, y, w, h, fill) => roughen(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`, x - 60, y - 60, w + 120, h + 120, w * 0.022, 9 / w, 5);
const disc = (cx, cy, w, fill) => art('sun', { ...base, G: fill }, cx, cy, w);
// All twelve in a grid, each over its character; on cloth there are no tiles behind them.
const grid = (cols, x, y, w, dy, k, black, recolour = (svg) => svg) => NAMES.map((a, i) => {
  const cx = x + (w / cols) * ((i % cols) + 0.5), cy = y + dy * Math.floor(i / cols), size = (w / cols) * k;
  return recolour(animalArt(a, cx, cy, size, black), a) + zhSmall(ANIMALS[a][0], cx, cy + size * 0.68, size * 0.24, black ? PAPER : INK);
}).join('');
// Animals on red cloth or card: light greys and gold, so no part sinks into the red.
const onRed = (a, cx, cy, w) => art(`z-${a}`, { ...base, R: a === 'rabbit' || a === 'goat' ? GOLD : '#C9C9C6', D: '#6A6E74', G: a === 'snake' ? '#E4E3DF' : GOLD }, cx, cy, w);

// Embroidery has a short list of thread colours and Printify swaps in the nearest (dark grey comes
// out purple), so these use only black, white, thread grey and flat accents. White animals turn grey for
// white cloth ('ink' files: stone, sand and white), and big black shapes turn white on black cloth.
const THREAD = { wood: '#01784E', fire: '#CC3333', earth: '#A67843', metal: '#FFCC00', water: '#005397' }, GREY = '#96A1A8', BLACK = '#000000';
const LIGHT_CLOTH = { rabbit: { C: GREY, R: WHITE }, goat: { C: GREY, G: BLACK, D: GREY }, rooster: { C: GREY, G: BLACK, D: GREY }, horse: { D: GREY } };
const BLACK_CLOTH = { rat: { K: GREY, R: WHITE }, horse: { D: WHITE }, goat: { D: BLACK }, rooster: { D: BLACK }, rabbit: { R: GREY } };
const stitched = (a, cx, cy, w, black) => {
  const el = THREAD[ANIMALS[a][1]];
  const accents = { snake: { R: el, G: GREY, C: el }, goat: { R: el, G: GREY }, rooster: { R: THREAD.fire, G: GREY }, dog: { R: el, G: GREY } };
  const palette = { K: BLACK, C: WHITE, R: GREY, D: black ? GREY : BLACK, G: el, ...accents[a], ...(black ? BLACK_CLOTH : LIGHT_CLOTH)[a] };
  const edit = black
    ? (t) => (BIG[a] || []).reduce((u, d) => u.replaceAll(new RegExp(`(d="${d}[^"]*" fill=")${BLACK}`, 'g'), `$1${WHITE}`), t)
    : (t) => t.replaceAll(`fill="${BLACK}" stroke="${BLACK}"`, `fill="${WHITE}" stroke="${BLACK}"`).replaceAll(`rx="12" ry="9" fill="${WHITE}"`, `rx="12" ry="9" fill="${GREY}"`); // white eyes; no white cheeks on the rabbit's edge
  return art(`z-${a}`, palette, cx, cy, w, edit);
};
// The natural tote is printed without white ink, so white shows as bare canvas: the white animals turn light grey.
const onCanvas = (svg, a) => (['rabbit', 'goat', 'rooster'].includes(a) ? svg.replaceAll(WHITE, '#C9C7C2') : svg);
// On its own element's colour an animal's accents (horns, whiskers, a bridle, a tongue) would vanish, so they turn white.
const ACCENT = { rat: { G: WHITE }, ox: { G: WHITE }, dragon: { G: WHITE }, horse: { G: WHITE }, snake: { R: WHITE, C: WHITE }, rooster: { G: '#55595F', D: '#8C8F92' } };
const onElement = (a, cx, cy, w) => (ACCENT[a] ? art(`z-${a}`, { ...colours[a], ...ACCENT[a] }, cx, cy, w) : animalArt(a, cx, cy, w));

for (const [a, [char, el]] of Object.entries(ANIMALS)) {
  const c = ELEMENT[el];
  FILES[`paperanimal-${a}/tote-natural`] = [[3000, 3600], (W, H) => onCanvas(animalArt(a, W / 2, H * 0.47 - W * 0.18, W * 0.62), a) + zh(char, W / 2, H * 0.47 + W * 0.322, W * 0.285, c)];
  FILES[`paperanimal-${a}/mug-white`] = [[4950, 2310], (W, H) => [0.21, 0.79].map((f) => cloud(W * (f - 0.14), H * 0.18, H * 0.3) + cloud(W * (f + 0.14), H * 0.46, H * 0.26) + sun(W * f, H * 0.35, H * 0.6) + animalArt(a, W * f, H * 0.35, H * 0.5)).join('')
    + hills(W, H, H * 0.34) + [0.21, 0.79].map((f) => zh(char, W * f, H * 0.745, H * 0.2, c)).join('')];
  for (const [size, area] of [['12x16', [4320, 5760]], ['16x20', [4800, 6000]]]) {
    FILES[`paperanimal-${a}/print-paper-${size}`] = [area, (W, H) => {
      const u = H * 0.75;
      return `<rect width="${W}" height="${H}" fill="${PAPER}"/>${tile(W * 0.1, H * 0.075, W * 0.8, H * 0.79, c)}${zh(char, W / 2, H * 0.735, u * 0.27, WHITE)}${onElement(a, W / 2, H * 0.375, u * 0.64)}${mark(W / 2, H * 0.915, H * 0.016, INK)}`;
    }];
  }
  for (const name of ['ink', 'cream']) FILES[`more/emb-paper${a}-${name}`] = [[1200, 675], (W, H) => stitched(a, W / 2, H / 2, H * 0.92, name === 'cream')];
  FILES[`more/phone-paper${a}`] = [[1201, 2080], (W, H) => `<rect width="${W}" height="${H}" fill="${PAPER}"/>${disc(W / 2, H * 0.5, W * 0.84, c)}${hills(W, H, H * 0.13)}`
    + `${roughen(`<rect x="-60" y="${H * 0.955}" width="${W + 120}" height="${H * 0.1}" fill="${INK}"/>`, -60, H * 0.9, W + 120, H * 0.15, 8, 0.01, 4)}${onElement(a, W / 2, H * 0.49, W * 0.54)}${zh(char, W / 2, H * 0.775, W * 0.17, INK)}`];
  FILES[`more/sock-paper${a}`] = [[670, 2851], (W, H) => `<rect width="${W}" height="${H}" fill="${RED}"/>${cloud(W * 0.14, H * 0.09, W * 0.42, DEEP_RED, '#B9473D')}${cloud(W * 0.88, H * 0.3, W * 0.42, DEEP_RED, '#B9473D')}`
    + `${onRed(a, W / 2, H * 0.19, W * 0.6)}${zh(char, W / 2, H * 0.3, W * 0.27, WHITE)}`
    + [0.43, 0.555, 0.68].map((y, i) => cloud(W * (i % 2 ? 0.14 : 0.86), H * (y + 0.05), W * 0.4, DEEP_RED, '#B9473D') + onRed(a, W / 2, H * y, W * 0.3)).join('')];
}
for (const colour of ['ivory', 'black']) {
  const black = colour === 'black', c = black ? ['#8C8F92', '#D9D8D4'] : [MIST, '#8C8F92'];
  FILES[`paper-twelve/tee-${colour}`] = [TEE, (W, H) => grid(4, W * 0.17, H * 0.14, W * 0.66, H * 0.165, 0.72, black)];
  FILES[`paper-cloud/tee-${colour}`] = [TEE, (W, H) => sun(W * 0.56, H * 0.25, W * 0.34) + cloud(W * 0.33, H * 0.2, W * 0.2, ...(black ? ['#55595F', '#8C8F92'] : ['#E4E3DF', '#B4B5B4'])) + cloud(W * 0.5, H * 0.34, W * 0.5, ...c)];
  FILES[`paper-gate/tee-${colour}`] = [TEE, (W, H) => gate(W / 2, H * 0.31, W * 0.56, black)];
  FILES[`paper-lionhead/tee-${colour}`] = [TEE, (W, H) => lionHead(W / 2, H * 0.31, W * 0.5, black)];
}
for (const colour of ['black', 'sand']) {
  FILES[`more/hoodie-papergate-${colour}`] = [HOODIE, (W, H) => gate(W / 2, H * 0.5, H * 0.94, colour === 'black')];
  FILES[`more/hoodie-paperlionhead-${colour}`] = [HOODIE, (W, H) => lionHead(W / 2, H * 0.5, H * 0.86, colour === 'black')];
}
FILES['paper-twelve/tote-natural'] = [[3000, 3600], (W, H) => grid(3, W * 0.1, H * 0.17, W * 0.8, H * 0.205, 0.62, false, onCanvas)];
FILES['paper-cloud/tote-natural'] = [[3000, 3600], (W, H) => sun(W * 0.58, H * 0.38, W * 0.44) + cloud(W * 0.27, H * 0.3, W * 0.28, '#CFCDC8', '#8C8F92') + cloud(W * 0.5, H * 0.52, W * 0.72, '#B4B5B4', '#55595F')];
for (const [size, area] of [['12x16', [4320, 5760]], ['16x20', [4800, 6000]]]) {
  FILES[`paper-twelve/print-paper-${size}`] = [area, (W, H) => {
    const gap = H * 0.0135, m = W * 0.075, w = (W - 2 * m - 2 * gap) / 3, h = (H * 0.86 - 3 * gap) / 4;
    const tiles = [...'wgwkwggkwkgw'].map((q) => ({ w: WHITE, g: MIST, k: INK })[q]);
    return `<rect width="${W}" height="${H}" fill="${PAPER}"/>${NAMES.map((a, i) => {
      const x = m + (i % 3) * (w + gap), y = H * 0.05 + Math.floor(i / 3) * (h + gap), dark = tiles[i] === INK;
      return tile(x, y, w, h, tiles[i]) + animalArt(a, x + w / 2, y + h * 0.45, h * 0.72, dark) + zhSmall(ANIMALS[a][0], x + w * 0.86, y + h * 0.86, h * 0.15, dark ? WHITE : INK);
    }).join('')}${mark(W / 2, H * 0.944, H * 0.016, INK)}`;
  }];
}
// Twelve stickers: each tile is cut out along its own edge, so the corners are round and the space between is clear.
FILES['more/sticker-sheet-paper'] = [[1750, 2482], (W, H) => {
  const mx = W * 0.053, my = H * 0.037, gx = W * 0.024, gy = H * 0.018, w = (W - 2 * mx - 2 * gx) / 3, h = (H - 2 * my - 3 * gy) / 4;
  return NAMES.map((a, i) => {
    const x = mx + (i % 3) * (w + gx), y = my + Math.floor(i / 3) * (h + gy), [char, el] = ANIMALS[a];
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="44" fill="${PAPER}"/>${disc(x + w / 2, y + h * 0.42, w * 0.86, ELEMENT[el])}${onElement(a, x + w / 2, y + h * 0.43, w * 0.6)}${zhSmall(char, x + w / 2, y + h * 0.87, w * 0.14, INK)}`;
  }).join('');
}];
// 5 x 7 in cards, folded in the middle: the back is on the left of the file, the front on the right.
const redCloud = (cx, cy, w) => cloud(cx, cy, w, DEEP_RED, '#C2564B');
const redHills = (W, H, h) => hills(W, H, h).replaceAll('#8C8F92', DEEP_RED).replaceAll('#D9D8D4', '#C2564B').replaceAll('#C9C9C6', '#95291F');
FILES['more/card-papergoat-outside'] = [[3075, 2175], (W, H) => `<rect width="${W}" height="${H}" fill="${RED}"/>${redHills(W, H, H * 0.26)}`
  + `${redCloud(W * 0.6, H * 0.16, W * 0.13)}${redCloud(W * 0.92, H * 0.3, W * 0.12)}${redCloud(W * 0.13, H * 0.22, W * 0.12)}${redCloud(W * 0.38, H * 0.42, W * 0.1)}`
  + `${sun(W * 0.755, H * 0.4, W * 0.31)}${animalArt('goat', W * 0.75, H * 0.42, W * 0.25)}${zh('羊', W * 0.75, H * 0.75, W * 0.075, WHITE)}${zhSmall('丁未', W * 0.75, H * 0.9, W * 0.019, WHITE)}${mark(W * 0.25, H * 0.915, H * 0.014, WHITE)}`];
FILES['more/card-papergoat-inside'] = [[3075, 2175], (W, H) => `<rect width="${W}" height="${H}" fill="${PAPER}"/>${cloud(W * 0.61, H * 0.14, W * 0.1)}${cloud(W * 0.9, H * 0.2, W * 0.11)}${hills(W, H, H * 0.16)}`
  + [...'新年快樂'].map((c, i) => zh(c, W * (0.625 + i * 0.084), H * 0.46, W * 0.066, RED)).join('')];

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
const css = `<style>@font-face{font-family:Dela;src:url(data:font/ttf;base64,${font('DelaGothicOne-Regular.ttf')})}@font-face{font-family:Archivo;font-weight:100 900;font-stretch:62% 125%;src:url(data:font/ttf;base64,${font('Archivo.ttf')})}@font-face{font-family:TC;font-weight:100 900;src:url(data:font/ttf;base64,${font('NotoSansTC.ttf')})}body{margin:0}</style>`;
const shoot = async (W, H, body, path, options) => {
  await page.setViewportSize({ width: W, height: H });
  await page.setContent(`${css}<svg xmlns="http://www.w3.org/2000/svg" style="display:block" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${body}</svg>`);
  await page.evaluate(() => document.fonts.ready);
  fs.mkdirSync(path.slice(0, path.lastIndexOf('/')), { recursive: true });
  await page.screenshot({ path, ...options });
  console.log(path.replace(ROOT, ''), W, H);
};
for (const [name, [[W, H], draw]] of Object.entries(FILES)) if (new RegExp(ONLY).test(name)) await shoot(W, H, draw(W, H), `${PRINT}${name}.png`, { omitBackground: true });
for (const [name, draw] of Object.entries(SCENES)) if (new RegExp(ONLY).test(name)) await shoot(2000, 2000, draw(2000), `${ROOT}scripts/shop-scenes/motifs/${name}.jpg`, { type: 'jpeg', quality: 92 });
await browser.close();
