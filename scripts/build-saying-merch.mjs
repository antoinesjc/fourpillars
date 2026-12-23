// Print files for the personal-saying merch: 20 sayings x tee (two inks), bar necklace, bracelet.
// Writes public/merch/saying/v<SAYING_VERSION>/<code>/. Run after changing a saying or the drawing:
//   python3 scripts/build-saying-glyphs.py && node scripts/build-saying-merch.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { SAYING_CODES, parseSaying, placeSaying } from '../src/design/saying.js';
import { renderPng } from '../src/design/png.js';
import { PRODUCTS, SAYING_PRODUCTS, resolveSayingItem } from '../src/shop/catalog.js';

export const sayingPrint = (item, code) => renderPng(placeSaying(parseSaying(code), item.canvas), { ...item.canvas, ink: item.ink, sealInk: item.sealInk });

/** Every print file once: [{ code, item }]. */
export function sayingPrints() {
  const seen = new Map();
  for (const code of SAYING_CODES) for (const product of SAYING_PRODUCTS) for (const colour of Object.keys(PRODUCTS[product].options.colour)) {
    const item = resolveSayingItem(code, { product, colour, size: PRODUCTS[product].options.size[0] });
    if (!seen.has(item.file)) seen.set(item.file, { code, item });
  }
  return [...seen.values()];
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  let bytes = 0;
  const all = sayingPrints();
  for (const { code, item } of all) {
    const out = new URL(`../public${item.file}`, import.meta.url).pathname;
    const png = await sayingPrint(item, code);
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, png);
    bytes += png.length;
  }
  console.log(all.length, 'files,', Math.round(bytes / 1024), 'KB');
}
