import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { SAYING_CODES, parseSaying, placeSaying, markBox, sayingCode } from '../src/design/saying.js';
import { SAYINGS } from '../src/saying.js';
import { BRUSH_PATHS } from '../src/design/saying-glyphs.js';
import { parseCode } from '../src/design/layout.js';
import { PRODUCTS, SAYING_PRODUCTS, resolveItem, resolveSayingItem, sayingCatalog } from '../src/shop/catalog.js';
import { designPreview, printUrl } from '../src/shop/routes.js';
import { orderKey, productName } from '../src/stats.js';
import { sayingPrint, sayingPrints } from '../scripts/build-saying-merch.mjs';

test('a code for each of the 20 sayings, never mistaken for a chart', () => {
  assert.equal(new Set(SAYING_CODES.map((c) => parseSaying(c).text)).size, 20);
  assert.equal(parseSaying(sayingCode('癸', false)).lines[0], SAYINGS['癸'].gentle.zh[0]);
  for (const c of SAYING_CODES) assert.equal(parseCode(c), null);
  for (const bad of ['', 's', 's1', 's10s', 's1x', '4-55-13-43', null]) assert.equal(parseSaying(bad), null);
  for (const c of SAYING_CODES) for (const ch of parseSaying(c).text) assert.ok(BRUSH_PATHS[ch], ch);
});

test('every saying fits every piece, whole and in reading order', () => {
  for (const code of SAYING_CODES) for (const product of SAYING_PRODUCTS) {
    const d = parseSaying(code);
    const { canvas } = resolveSayingItem(code, { product, colour: Object.keys(PRODUCTS[product].options.colour)[0], size: product === 'tee' ? 'L' : 'one' });
    const { marks } = placeSaying(d, canvas);
    const chars = marks.filter((m) => m.kind === 'brush');
    assert.equal(chars.map((m) => m.char).join(''), d.text);
    // Same print-area shape as the pillars version, so the photos and Printify line up.
    const { width, height } = PRODUCTS[product].canvas;
    assert.deepEqual([canvas.width, canvas.height], [width, height]);
    const m = product === 'tee' ? 200 : 20;
    for (const [x0, y0, x1, y1] of marks.map(markBox)) assert.ok(x0 >= m && y0 >= m && x1 <= width - m && y1 <= height - m, `${code} ${product}`);
    if (product === 'tee') {
      assert.deepEqual(marks.filter((k) => k.kind === 'seal').map((k) => k.char), [d.stem]);
      if (d.lines.length === 2) assert.ok(chars[0].x > chars[d.lines[0].length].x, 'right to left');
    } else {
      assert.equal(marks.length, chars.length, 'no seal on metal');
      const key = product === 'bar' ? 'y' : 'x';
      assert.ok(chars.every((c, i) => !i || c[key] > chars[i - 1][key]));
    }
  }
});

test('the ready-made print files are all there and match the drawing', async () => {
  const all = sayingPrints();
  assert.equal(all.length, 80); // 20 x (tee ivory, tee black, bar, bracelet)
  for (const { code, item } of all) {
    assert.ok(existsSync(`public${item.file}`), item.file);
    assert.ok(Buffer.from(await sayingPrint(item, code)).equals(readFileSync(`public${item.file}`)), `${item.file} is out of date: run scripts/build-saying-merch.mjs`);
  }
});

test('only the tee, bar necklace and bracelet carry a saying, at the usual price', () => {
  assert.deepEqual(Object.keys(sayingCatalog()), ['tee', 'bar', 'bracelet']);
  assert.equal(resolveSayingItem('s0s', { product: 'mug', colour: 'white', size: '11oz' }), null);
  assert.equal(resolveSayingItem('s0s', { product: 'constructor', colour: 'x', size: 'x' }), null);
  const choice = { product: 'bar', colour: 'gold', size: 'one', region: 'intl' };
  const [a, b] = [resolveSayingItem('s0s', choice), resolveItem(choice)];
  for (const k of ['price', 'variantId', 'blueprintId', 'printProviderId', 'title']) assert.equal(a[k], b[k]);
  assert.equal(printUrl({ SITE_URL: 'https://fourpillarsastro.com' }, a, 's0s'), 'https://fourpillarsastro.com/merch/saying/v2/s0s/bar.png');
});

test('preview, and names on /stats', async () => {
  const url = new URL('https://x/api/design/preview.svg?code=s1s&product=tee&colour=black&size=M&paper=0');
  const res = await designPreview(new Request(url), url, {});
  assert.equal(res.status, 200);
  const svg = await res.text();
  assert.equal((svg.match(/<path transform/g) || []).length, 10);
  assert.match(svg, /evenodd/);
  const mug = new URL('https://x/api/design/preview.svg?code=s1s&product=mug&colour=white&size=11oz');
  assert.equal((await designPreview(new Request(mug), mug, {})).status, 400);
  assert.equal(orderKey({ design_code: 's1s', product: 'bar' }), 'saying-bar');
  assert.equal(productName('saying-bar'), 'Your saying: bar necklace');
});

test('海 器 煉 鍊 use the Traditional Chinese drawing, not the Japanese one', () => {
  // Yuji Boku draws these the Japanese way; the site and the print files take them from the second font.
  const second = readFileSync('public/css/brush.css', 'utf8').split('fp-brush-2.woff2')[1];
  for (const c of '海器煉鍊') assert.ok(second.includes(`U+${c.codePointAt(0).toString(16).toUpperCase()}`), c);
});
