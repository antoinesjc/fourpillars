// Photos for the email merch box (src/merch-promo.js): each of the 20 sayings on the black tee,
// the gold bar necklace and the steel bracelet, from Printify's blank product photos with the same
// geometry as the shop. Writes public/email/merch/saying/<piece>-<code>.jpg (480 px).
//   node scripts/build-saying-email-photos.mjs   (needs playwright and images-api.printify.com)
import { mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { SAYING_CODES, parseSaying, placeSaying } from '../src/design/saying.js';
import { renderSvg } from '../src/design/svg.js';
import { resolveSayingItem } from '../src/shop/catalog.js';
import { productMockup } from '../src/shop/routes.js';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = new URL('..', import.meta.url).pathname;
const PIECES = [['tee', 'black', 'L', [110, 120, 980]], ['bar', 'gold', 'one', [150, 260, 900]], ['bracelet', 'steel', 'one', [100, 60, 1000]]];
// The front photo's homography, read from the shop's own table.
const shots = readFileSync(`${root}public/js/collection.js`, 'utf8');
const front = (p) => {
  const m = new RegExp(`\\n  ${p}: \\{ aspect: ([\\d.]+), shots: \\[\\s*\\{ cam: 'front', h: (\\[[^\\]]+\\])`).exec(shots);
  return { aspect: Number(m[1]), h: JSON.parse(m[2]) };
};
const out = `${root}public/email/merch/saying/`;
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
await Promise.all(PIECES.map(async ([product, colour, size, [cx, cy, span]]) => {
  const url = new URL(`https://x/api/mockup/${product}/${colour}/front.jpg`);
  const photo = Buffer.from(await (await productMockup(new Request(url), url, {})).arrayBuffer()).toString('base64');
  const { aspect, h: [a, b, c, d, e, f] } = front(product);
  const w = 600; const ht = w * aspect;
  const page = await browser.newPage({ viewport: { width: 480, height: 480 } });
  for (const code of SAYING_CODES) {
    const item = resolveSayingItem(code, { product, colour, size });
    const svg = renderSvg(placeSaying(parseSaying(code), item.canvas), { ...item.canvas, ink: item.shown || item.ink, sealInk: item.sealInk });
    // The front photos are straight on: dropping the homography's tiny perspective keeps the lines vector-sharp.
    const matrix = [a / w, d / w, b / ht, e / ht, c, f];
    await page.setContent(`<style>body{margin:0;overflow:hidden;background:#fff}#s{position:absolute;width:1200px;height:1200px;transform-origin:0 0;transform:scale(${480 / span}) translate(${-cx}px,${-cy}px)}#s>*{position:absolute;left:0;top:0}#p{width:${w}px;height:${ht}px;transform-origin:0 0;transform:matrix(${matrix.map((v) => v.toFixed(9))})}#p svg{display:block;width:100%;height:100%}</style>
<div id="s"><img width="1200" height="1200" src="data:image/jpeg;base64,${photo}"><div id="p">${svg}</div></div>`);
    await page.screenshot({ path: `${out}${product}-${code}.jpg`, type: 'jpeg', quality: 82 });
  }
}));
await browser.close();
