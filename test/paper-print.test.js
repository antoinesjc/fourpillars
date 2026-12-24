import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parsePaper, paperScene, PAPER_VERSION } from '../src/design/paper.js';
import { SAYING_CODES } from '../src/design/saying.js';
import { designPrint, printUrl, fulfil } from '../src/shop/routes.js';
import { cardRoutes, codePillars } from '../src/card/routes.js';
import { paperTarotPrint } from '../src/card/paper-print.js';
import { CARD_PRINTS } from '../src/card/print.js';
import { PRODUCTS, resolveItem, resolveSayingItem, SAYING_PRODUCTS } from '../src/shop/catalog.js';

const size = (png) => { const dv = new DataView(png.buffer, png.byteOffset); return [dv.getUint32(16), dv.getUint32(20)]; };
const SITE = { SITE_URL: 'https://fourpillarsastro.com' };
const ctx = { waitUntil() {} };

test('a "p" in front of a design code is its paper-cut look', () => {
  assert.equal(parsePaper('p4-55-13-43').animal, 'dragon');
  assert.equal(parsePaper('p4-55-13-x').look, 'paper');
  assert.equal(parsePaper('ps1s').kind, 'saying');
  for (const bad of ['4-55-13-43', 'pp4-55-13-43', 'p', 'ps1x', '', null]) assert.equal(parsePaper(bad), null, String(bad));
});

test('the page asks for the version of the drawings the server makes', () => {
  assert.match(readFileSync('public/js/collection.js', 'utf8'), new RegExp(`export const PAPER_V = ${PAPER_VERSION};`));
});

test('every chart and saying piece can be drawn in paper-cut, in the shape of the pixel one', () => {
  const draw = (code, item, what) => {
    const v = paperScene(parsePaper(code), item);
    const { width, height } = item.canvas;
    assert.ok(Math.abs(v.w / v.h - width / height) < 0.03, `${what} shape`);
    assert.match(v.svg({}), /^<svg[\s\S]*<path/, what);
    assert.ok(!/NaN|undefined/.test(v.svg({})), what);
  };
  for (const [product, p] of Object.entries(PRODUCTS)) for (const colour of Object.keys(p.options.colour)) for (const s of p.options.size) {
    const item = resolveItem({ product, colour, size: s });
    if (item) for (const code of ['p4-55-13-43', 'p4-55-13-x']) draw(code, item, `${product} ${colour} ${s}`);
  }
  for (const code of SAYING_CODES) for (const product of SAYING_PRODUCTS) for (const colour of Object.keys(PRODUCTS[product].options.colour)) {
    draw(`p${code}`, resolveSayingItem(code, { product, colour, size: product === 'tee' ? 'L' : 'one' }), `${code} ${product} ${colour}`);
  }
});

test('Printify gets a print file at the address an order names', async () => {
  const item = { ...resolveItem({ product: 'mug', colour: 'white', size: '11oz' }), file: null, look: 'paper' };
  const url = new URL(printUrl(SITE, item, 'p4-55-13-43'));
  assert.equal(url.pathname, `/api/design/print/v${PAPER_VERSION}/mug/white/11oz/p4-55-13-43.png`);
  const res = await designPrint(new Request(url), url, ctx);
  assert.equal(res.headers.get('content-type'), 'image/png');
  assert.deepEqual(size(new Uint8Array(await res.arrayBuffer())), [4950, 2310]);
  const bar = new URL(printUrl(SITE, { ...resolveSayingItem('s1s', { product: 'bar', colour: 'gold', size: 'one' }), file: null, look: 'paper' }, 'ps1s'));
  assert.equal((await designPrint(new Request(bar), bar, ctx)).status, 200);
});

test('the paper-cut card fills the same print areas as the pixel one', async () => {
  for (const [id, area] of Object.entries({ poster: [3000, 5100], framed: [3600, 5400] })) {
    assert.deepEqual(size(paperTarotPrint(codePillars('9-53-52-29'), CARD_PRINTS[id].page).png()), area, id);
  }
  const url = new URL('https://x/api/card/print/v1/poster/p9-53-52-29.png?preview=1');
  assert.equal((await cardRoutes(new Request(url), url, {}, ctx)).status, 200);
});

test('a paid paper-cut order goes to Printify with the paper-cut print file', async () => {
  const calls = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => { calls.push({ url: String(url), body: JSON.parse(init?.body || 'null') }); return new Response(JSON.stringify({ id: 'pf_p' }), { status: 200 }); };
  const rows = new Map();
  const DB = { prepare(sql) { return { bind(...a) { return {
    async first() { return rows.get(a[0]) || null; },
    async run() {
      if (sql.startsWith('INSERT')) rows.set(a[0], { status: 'paid', printify_order_id: null });
      else if (sql.includes("status = 'placing'")) rows.get(a[0]).status = 'placing';
      else Object.assign(rows.get(a[3]), { status: a[0], printify_order_id: a[1] });
      return { meta: { changes: 1 } };
    } }; } }; } };
  try {
    const order = (id, metadata) => fulfil({ DB, ...SITE, PRINTIFY_API_TOKEN: 't', PRINTIFY_SHOP_ID: '30106505' }, {
      id, payment_status: 'paid', amount_total: 3800, currency: 'usd', metadata,
      customer_details: { email: 'b@example.com', name: 'Ada Lovelace' },
      collected_information: { shipping_details: { name: 'Ada Lovelace', address: { line1: '1 Main St', city: 'Austin', state: 'TX', postal_code: '78701', country: 'US' } } },
    });
    await order('cs_1', { design: 'p4-55-13-43', product: 'tee', colour: 'black', size: 'L' });
    await order('cs_2', { design: 'ps1s', product: 'tee', colour: 'ivory', size: 'L' });
    await order('cs_3', { design: 'card:p4-55-13-43', product: 'tarot-poster', colour: 'card', size: '10x17' });
    const files = calls.filter((c) => c.body?.line_items).map((c) => JSON.stringify(c.body.line_items[0].print_areas));
    assert.equal(files.length, 3);
    assert.match(files[0], /\/api\/design\/print\/v\d+\/tee\/black\/L\/p4-55-13-43\.png/);
    assert.match(files[1], /\/api\/design\/print\/v\d+\/tee\/ivory\/L\/ps1s\.png/);
    assert.match(files[2], /\/api\/card\/print\/v\d+\/\w+\/p4-55-13-43\.png/);
  } finally { globalThis.fetch = realFetch; }
});
