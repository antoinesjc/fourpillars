// Photos for the email merch box (src/merch-promo.js), from Printify's blank product photos with the
// same geometry as the shop (public/js/gallery.js). 480 px JPGs in public/email/merch/:
//   saying/<piece>-<code>.jpg         each of the 20 sayings on the tee, bar necklace and bracelet (pixel-era emails)
//   paper/<piece>.jpg                 an example chart on each piece, in the paper-cut look
//   paper/saying/<piece>-<code>.jpg   the sayings in the paper-cut look
//   paper/cardprint.jpg               three paper-cut Day Master cards
//   node scripts/build-email-photos.mjs [pixel|paper]   (needs playwright and images-api.printify.com)
import { mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { designCode } from '../src/design/layout.js';
import { SAYING_CODES, parseSaying, placeSaying } from '../src/design/saying.js';
import { parsePaper, paperScene } from '../src/design/paper.js';
import { renderSvg } from '../src/design/svg.js';
import { computeChart } from '../src/bazi.js';
import { dayMasterCard } from '../src/card/cards.js';
import { resolveItem, resolveSayingItem } from '../src/shop/catalog.js';
import { productMockup } from '../src/shop/routes.js';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = new URL('..', import.meta.url).pathname;
const only = process.argv[2];
const out = `${root}public/email/merch/`;
mkdirSync(`${out}saying`, { recursive: true });
mkdirSync(`${out}paper/saying`, { recursive: true });

// The part of the 1200 px photo to show: [left, top, width].
const VIEW = { tee: [110, 120, 980], bar: [150, 260, 900], bracelet: [100, 60, 1000], pendant: [0, 0, 1200], dogtag: [0, 0, 1200] };
const chart = computeChart({ date: '1988-06-25', time: '14:00', timeZone: 'Asia/Taipei' }); // the example: an Earth Dragon
const code = `p${designCode(chart.pillars)}`;

const jobs = [];
if (only !== 'paper') {
  for (const [product, colour, size] of [['tee', 'black', 'L'], ['bar', 'gold', 'one'], ['bracelet', 'steel', 'one']]) {
    jobs.push([product, colour, SAYING_CODES.map((c) => {
      const item = resolveSayingItem(c, { product, colour, size });
      return [`saying/${product}-${c}`, renderSvg(placeSaying(parseSaying(c), item.canvas), { ...item.canvas, ink: item.shown || item.ink, sealInk: item.sealInk })];
    })]);
  }
}
if (only !== 'pixel') {
  const ink = (design, item) => { const v = paperScene(design, item); v.background = null; return v.svg({ fill: item.shown || null }); };
  for (const [product, colour, size, saying] of [['tee', 'ivory', 'L', 'black'], ['bar', 'gold', 'one', 'gold'], ['bracelet', 'gold', 'one', 'steel'], ['pendant', 'gold', 'one'], ['dogtag', 'steel', 'one']]) {
    jobs.push([product, colour, [[`paper/${product}`, ink(parsePaper(code), resolveItem({ product, colour, size }))]]]);
    if (saying) jobs.push([product, saying, SAYING_CODES.map((c) => [`paper/saying/${product}-${c}`, ink(parsePaper(`p${c}`), resolveSayingItem(`p${c}`, { product, colour: saying, size }))])]);
  }
}

// The front photo's homography, read from the shop's own table.
const shots = readFileSync(`${root}public/js/gallery.js`, 'utf8');
const front = (p) => {
  const m = new RegExp(`\\n  ${p}: \\{ aspect: ([\\d.]+), shots: \\[\\s*\\{ cam: 'front', h: (\\[[^\\]]+\\])`).exec(shots);
  return { aspect: Number(m[1]), h: JSON.parse(m[2]) };
};
const browser = await chromium.launch();
await Promise.all(jobs.map(async ([product, colour, pictures]) => {
  const url = new URL(`https://x/api/mockup/${product}/${colour}/front.jpg`);
  const photo = Buffer.from(await (await productMockup(new Request(url), url, {})).arrayBuffer()).toString('base64');
  const { aspect, h: [a, b, c, d, e, f] } = front(product);
  const [cx, cy, span] = VIEW[product];
  const w = 600; const ht = w * aspect;
  const page = await browser.newPage({ viewport: { width: 480, height: 480 } });
  for (const [file, svg] of pictures) {
    // The front photos are straight on: dropping the homography's tiny perspective keeps the lines vector-sharp.
    const matrix = [a / w, d / w, b / ht, e / ht, c, f];
    await page.setContent(`<style>body{margin:0;overflow:hidden;background:#fff}#s{position:absolute;width:1200px;height:1200px;transform-origin:0 0;transform:scale(${480 / span}) translate(${-cx}px,${-cy}px)}#s>*{position:absolute;left:0;top:0}#p{width:${w}px;height:${ht}px;transform-origin:0 0;transform:matrix(${matrix.map((v) => v.toFixed(9))})}#p svg{display:block;width:100%;height:100%}</style>
<div id="s"><img width="1200" height="1200" src="data:image/jpeg;base64,${photo}"><div id="p">${svg}</div></div>`);
    await page.screenshot({ path: `${out}${file}.jpg`, type: 'jpeg', quality: 82 });
  }
}));

if (only !== 'pixel') {
  const cards = [];
  for (const date of ['1990-02-10', '1990-02-12', '1990-02-19']) { // examples: a sun, a mountain, a vine
    const p = computeChart({ date, time: '10:00', timeZone: 'Asia/Taipei' }).pillars;
    const r = await dayMasterCard({ pillars: [p.year, p.month, p.day, p.hour], style: 'tarot', look: 'paper' });
    cards.push([p.day.stem, Buffer.from(r.smoothHalf().png()).toString('base64')]);
  }
  console.log('cards', cards.map(([s]) => s).join(' '));
  const page = await browser.newPage({ viewport: { width: 480, height: 480 } });
  const card = (i, css) => `<img src="data:image/png;base64,${cards[i][1]}" style="position:absolute;${css};box-shadow:0 6px 18px #17191c40;border-radius:8px">`;
  await page.setContent(`<body style="margin:0;background:#E4E3DF">${card(0, 'width:172px;left:36px;top:102px;transform:rotate(-7deg)')}${card(2, 'width:172px;right:36px;top:102px;transform:rotate(7deg)')}${card(1, 'width:206px;left:137px;top:54px')}`);
  await page.screenshot({ path: `${out}paper/cardprint.jpg`, type: 'jpeg', quality: 84 });
}
await browser.close();
