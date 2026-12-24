// Draws the paper-cut art (art.mjs) in ink greys and the five element colours and saves WebP files to public/img/papercut/.
// Drawings with moving parts become one wide sheet, a picture per layer side by side. The homepage stacks the
// layers and css/papercut.css moves them. This script also rewrites each <span class="an" data-art="..."> in the
// handwritten pages; rerun the page generators after it (their layers come from layers.json).
// Run: node tools/papercut/build.mjs   (needs Playwright's Chromium; the site itself does not)
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { make } from './art.mjs';
import { dragonMarkup } from './dragon.mjs';

const { chromium } = createRequire('/')('playwright');
const OUT = new URL('../../public/img/papercut/', import.meta.url).pathname;

const base = { K: '#17191C', C: '#FFF8EA' };
const EL = {
  wood: { ...base, R: '#2F8F5B', D: '#1C5E3B', G: '#F0B53A' },
  fire: { ...base, R: '#DB472E', D: '#9C2818', G: '#F0B53A' },
  earth: { ...base, R: '#D98E2B', D: '#8F5712', G: '#F8D987' },
  metal: { ...base, R: '#8A959E', D: '#59646D', G: '#F0B53A' },
  water: { ...base, R: '#2F6FB0', D: '#1B4575', G: '#F0B53A' },
};
const gold = { ...EL.earth, R: '#F0B53A', D: '#B87A1B', G: '#D98E2B' };

const grey = { ...base, R: '#8C8F92', D: '#5B5F65', G: '#D9D8D4' };

// The animals and elements are saved in colour; css/papercut.css shows the animals grey until they are lit.
// file name: [drawing, colours, width in px (about twice the size it shows at)]
const FILES = {
  'hills-back': ['hills-back', { ...grey, D: '#C9C9C6' }, 2400],
  'hills-front': ['hills-front', { ...grey, R: '#8C8F92', G: '#D9D8D4' }, 2400],
  sun: ['sun', { ...grey, G: '#CF3F27' }, 270],
  pillar: ['pillar', { ...grey, R: '#FFFFFF', G: '#2A2C30', D: '#B9BABA' }, 280],
  lantern: ['lantern', EL.fire, 200],
  coin: ['coin', EL.fire, 200],
  mandarin: ['mandarin', EL.fire, 200],
  cloud: ['cloud', { ...grey, G: '#5B5F65', D: '#A5A8AB' }, 540],
  'cloud-pale': ['cloud', { ...grey, G: '#DDDCD8', D: '#B4B5B4' }, 540],
  carp: ['carp', { ...grey, G: '#FFFFFF', R: '#8C8F92', C: '#FFFFFF' }, 760],
  wood: ['wood', EL.wood, 340],
  fire: ['fire', EL.fire, 340],
  earth: ['earth', EL.earth, 340],
  metal: ['metal', { ...EL.metal, R: '#59646D', G: '#A9B3BA' }, 340],
  water: ['water', { ...EL.water, G: '#BFD9EE' }, 340],
  rat: ['z-rat', { ...EL.water, K: '#1B4575' }, 400],
  ox: ['z-ox', EL.earth, 400],
  'tiger-head': ['z-tiger', EL.wood, 400],
  rabbit: ['z-rabbit', { ...EL.wood, R: '#E58F7B', C: '#FFFFFF' }, 400],
  dragon: ['z-dragon', EL.earth, 400],
  snake: ['z-snake', EL.fire, 400],
  horse: ['z-horse', EL.fire, 400],
  goat: ['z-goat', { ...EL.earth, G: '#D98E2B', D: '#8F5712' }, 400],
  monkey: ['z-monkey', EL.metal, 400],
  rooster: ['z-rooster', { ...EL.metal, R: '#DB472E', C: '#FFFFFF' }, 400],
  dog: ['z-dog', { ...EL.earth, R: '#DB472E', G: '#D98E2B' }, 400],
  pig: ['z-pig', EL.water, 400],
  // small objects for the guides
  knot: ['knot', EL.fire, 260],
  bamboo: ['bamboo', { ...EL.wood, G: '#1C5E3B', D: '#4FA873' }, 260],
  teapot: ['teapot', EL.fire, 300],
  boat: ['boat', EL.fire, 400],
  incense: ['incense', { ...EL.earth, G: '#C9C9C6' }, 300],
  fan: ['fan', EL.fire, 300],
  // the ten Day Masters
  'yang-wood': ['dm-甲', EL.wood, 620],
  'yin-wood': ['dm-乙', EL.wood, 620],
  'yang-fire': ['dm-丙', EL.fire, 620],
  'yin-fire': ['dm-丁', EL.fire, 620],
  'yang-earth': ['dm-戊', EL.earth, 620],
  'yin-earth': ['dm-己', EL.earth, 620],
  'yang-metal': ['dm-庚', { ...EL.metal, G: '#59646D' }, 620],
  'yin-metal': ['dm-辛', { ...EL.metal, G: '#D9DEE2' }, 620],
  'yang-water': ['dm-壬', { ...EL.water, G: '#BFD9EE' }, 620],
  'yin-water': ['dm-癸', { ...EL.water, G: '#BFD9EE' }, 620],
};

// Every animal in one flat picture (animals/rat.webp) and once per element (animals/rat-wood.webp).
// "body" says which colour of the drawing is the coat, so a Wood Goat is a green goat.
const ANIMALS = ['rat', 'ox', 'tiger', 'rabbit', 'dragon', 'snake', 'horse', 'goat', 'monkey', 'rooster', 'dog', 'pig'];
const body = {
  rat: (e) => ({ ...e, K: e.D }), rabbit: (e) => ({ ...e, C: e.R, R: e.D }), snake: (e) => ({ ...e, G: e.R, R: e.D }),
  goat: (e) => ({ ...e, C: e.R, R: e.G, G: e.D }), monkey: (e) => ({ ...e, D: e.R, R: e.D }),
  rooster: (e) => ({ ...e, C: e.R, R: e.D, D: e.K }), dog: (e) => ({ ...e, G: e.R, R: e.D, K: e.D }),
};
const FLAT = {};
for (const a of ANIMALS) {
  const [drawing, colours] = FILES[a === 'tiger' ? 'tiger-head' : a];
  // a darker cream than on the homepage: these sit on white cards
  FLAT[`animals/${a}`] = [drawing, ['rabbit', 'goat', 'rooster'].includes(a) ? { ...colours, C: '#E6DAC0' } : colours, 360];
  for (const [name, e] of Object.entries(EL)) FLAT[`animals/${a}-${name}`] = [drawing, (body[a] || ((x) => x))(e), 360];
}

// Cuts a drawing at its <!--part name x y--> marks: [{ name, x, y, shapes }], bottom layer first.
const layers = (shapes) => {
  const out = [];
  const re = /<!--part (\S+) (\S+) (\S+)-->([\s\S]*?)<!--\/-->/g;
  let at = 0;
  const still = (to) => { if (to > at) out.push({ name: 'still', shapes: shapes.slice(at, to) }); };
  for (const m of shapes.matchAll(re)) {
    still(m.index);
    out.push({ name: m[1], x: +m[2], y: +m[3], shapes: m[4] });
    at = m.index + m[0].length;
  }
  still(shapes.length);
  return out;
};

const browser = await chromium.launch();
const page = await browser.newPage();
fs.mkdirSync(`${OUT}animals`, { recursive: true });
const markup = {}, single = {};
for (const [file, [drawing, colours, width]] of Object.entries({ ...FILES, ...FLAT })) {
  const [w, h, shapes, rough] = make(colours)[drawing];
  const wide = drawing.startsWith('hills');
  const m = wide ? 0 : 12; // room for the rough edges
  const W = w + 2 * m, H = h + 2 * m, height = Math.round((width * H) / W);
  const parts = file in FLAT ? [{ name: 'still', shapes }] : layers(shapes);
  await page.setViewportSize({ width, height });
  const shots = [];
  for (const part of parts) {
    // The hills run past the picture on every side, so their own edges never show.
    const body = wide ? `<g transform="translate(-40,0) scale(1.05,1.06)">${part.shapes}</g>` : part.shapes;
    await page.setContent(`<body style="margin:0"><svg xmlns="http://www.w3.org/2000/svg" style="display:block" width="${width}" height="${height}" viewBox="${-m} ${-m} ${W} ${H}">
<filter id="cut" filterUnits="userSpaceOnUse" x="${-m - 40}" y="${-m - 40}" width="${W + 80}" height="${H + 80}"><feTurbulence type="fractalNoise" baseFrequency="${rough >= 5 ? 0.035 : 0.06}" numOctaves="2" seed="${drawing.length + 3}"/><feDisplacementMap in="SourceGraphic" scale="${rough * 1.6}" xChannelSelector="R" yChannelSelector="G"/></filter>
<g filter="url(#cut)">${body}</g></svg>`);
    shots.push((await page.screenshot({ omitBackground: true })).toString('base64'));
  }
  const webp = await page.evaluate(async ({ shots, width, height }) => {
    const c = Object.assign(document.createElement('canvas'), { width: width * shots.length, height });
    for (const [i, src] of shots.entries()) {
      const img = new Image();
      img.src = `data:image/png;base64,${src}`;
      await img.decode();
      c.getContext('2d').drawImage(img, i * width, 0);
    }
    return c.toDataURL('image/webp', 0.88).split(',')[1];
  }, { shots, width, height });
  fs.writeFileSync(`${OUT}${file}.webp`, Buffer.from(webp, 'base64'));
  console.log(file, width * shots.length, height);

  if (parts.length < 2) {
    // one sheet: a plain picture, so a page can use it in a <span class="an"> too
    single[file] = `<img class="${file === 'wood' ? 'tree' : 'still'}" src="/img/papercut/${file}.webp" width="${width}" height="${height}" alt="" loading="lazy">`;
    continue;
  }
  const pct = (v, size) => `${+(((v + m) / size) * 100).toFixed(1)}%`;
  const imgs = parts.map((part, i) => {
    const turn = part.x === undefined ? '' : `;transform-origin:${pct(part.x, W)} ${pct(part.y, H)}`;
    return `<img class="${part.name}" src="/img/papercut/${file}.webp" width="${width}" height="${height}" alt="" loading="lazy" style="object-position:${+((i / (parts.length - 1)) * 100).toFixed(3)}% 0${turn}">`;
  });
  markup[file] = imgs.join('');
}

// Hand-cut outline for the dragon: points along each smooth path, nudged off the line.
await page.setContent('<svg xmlns="http://www.w3.org/2000/svg"><path/></svg>');
const curves = new Map();
dragonMarkup((d) => { curves.set(d, ''); return d; });
for (const d of curves.keys()) {
  curves.set(d, await page.evaluate((d) => {
    const path = document.querySelector('path');
    path.setAttribute('d', d);
    const total = path.getTotalLength(), n = Math.max(12, Math.round(total / 7));
    let seed = d.length;
    const nudge = () => { seed = (seed * 16807) % 2147483647; return (seed / 2147483647 - 0.5) * 2.4; };
    return `M${Array.from({ length: n }, (_, i) => { const p = path.getPointAtLength((total * i) / n); return `${(p.x + nudge()).toFixed(1)} ${(p.y + nudge()).toFixed(1)}`; }).join('L')}Z`;
  }, d));
}
await browser.close();

// The page generators (tools/blog, tools/zodiac, tools/compat) read the layers from here.
fs.writeFileSync(new URL('layers.json', import.meta.url), `${JSON.stringify(markup, null, 1)}\n`);

for (const name of ['index', 'what-is-bazi', 'yin-yang', '2027-fire-goat']) {
  const PAGE = new URL(`../../public/${name}.html`, import.meta.url).pathname;
  fs.writeFileSync(PAGE, fs.readFileSync(PAGE, 'utf8')
    .replace(/(<span class="an[^"]*" data-art="([^"]+)"[^>]*>).*?<\/span><!--an-->/g, (_, open, file) => {
      const art = markup[file] || single[file];
      if (!art) throw new Error(`${name}.html asks for art that does not exist: ${file}`);
      return `${open}${art}</span><!--an-->`;
    })
    .replace(/(<svg class="dragon"[^>]*>).*?<\/svg>/, (_, open) => `${open}${dragonMarkup((d) => curves.get(d))}</svg>`));
}
