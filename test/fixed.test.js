import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { resolveFixed, fixedCatalog, parseFixed, ANIMALS, MOTIFS, PAPER, PAPER_ANIMAL, TOTE } from '../src/shop/fixed.js';
import { MADE, PRINTIFY_PRODUCTS, madeMockup, coloursOf } from '../src/shop/made.js';
import { orderKey } from '../src/stats.js';
import { fulfil } from '../src/shop/routes.js';

const STRIPE = (p) => p * 0.029 + 30;
// Worst-case Printify cost (product + standard shipping) in cents, US and abroad.
const COST = {
  tee: [535, 1299], print: [1077 + 739, 1077 + 1219], mug: [503 + 769, 503 + 2209], tote: [967 + 495, 967 + 1299],
  sticker: [514 + 499, 514 + 1099], card: [1532 + 699, null], cap: [2136 + 509, 2136 + 1299],
  crew: [879, 2279], hoodie: [2158 + 919, 2158 + 2279], phone: [1122 + 499, 1122 + 1599], socks: [744 + 529, 744 + 1449],
  door: [1264 + 739, 1264 + 1219], deck: [1393 + 749, 1393 + 1249], runner: [2102 + 899, 2102 + 2219], wrap: [547 + 1389, 547 + 1979],
  fivecards: [1598 + 939, 1598 + 1519], kids: [713 + 535, 713 + 1299], baby: [1077 + 535, 1077 + 1299], pillow: [2035 + 1249, 2035 + 1739], candle: [1458 + 959, 1458 + 2139],
};
const BASE = { hoodie: (s) => ({ '2XL': 231, '3XL': 376 })[s] ?? 0, tee: (s) => ({ '2XL': 1389, '3XL': 1603 })[s] ?? 1265, crew: (s) => ({ '2XL': 2895, '3XL': 3119 })[s] ?? 2674, phone: (s) => (s === 'galaxy-s26' ? 161 : 0) };
// Which designs each product is sold in.
const sold = (design, product) => (design.startsWith('paper-') ? PAPER[design.slice(6)].products.includes(product) : design.startsWith('paper') ? PAPER_ANIMAL.includes(product) && (product !== 'card' || design === 'paperanimal-goat') : design.startsWith('motif-') ? MOTIFS[design.slice(6)].products.includes(product) : MADE[product]?.designs ? MADE[product].designs.includes(design) : MADE[product] || product === 'mug' ? design !== 'twelve' : true);

test('every fixed design has a print file for every product, colour and size', () => {
  const cat = fixedCatalog();
  for (const design of ['twelve', ...ANIMALS.map((a) => `animal-${a}`), ...Object.keys(MOTIFS).map((m) => `motif-${m}`), ...Object.keys(PAPER).map((x) => `paper-${x}`), ...ANIMALS.map((a) => `paperanimal-${a}`)]) {
    for (const [product, p] of Object.entries(cat.products)) {
      for (const c of p.colours) {
        for (const s of p.sizes) {
          const item = resolveFixed({ design, product, colour: c.id, size: s.id });
          if (!sold(design, product)) { assert.equal(item, null, `${design} ${product}`); continue; }
          if (MADE[product] && !coloursOf(MADE[product], parseFixed(design).made || parseFixed(design).motif || design).includes(c.id)) { assert.equal(item, null, `${design} ${product} ${c.id}`); continue; }
          if (p.sizesBy?.[c.id] && !p.sizesBy[c.id].includes(s.id)) { assert.equal(item, null, `${design} ${product} ${c.id} ${s.id}`); continue; }
          assert.ok(item, `${design} ${product} ${c.id} ${s.id}`);
          const path = new URL(`../public${item.file}`, import.meta.url);
          assert.ok(existsSync(path), item.file);
          const png = readFileSync(path);
          assert.equal(png.subarray(1, 4).toString(), 'PNG');
          assert.ok(item.description, `${design} ${product} description`);
          assert.ok(existsSync(new URL(`../public/merch/scene/v1/${design}/${product}-${c.id}.jpg`, import.meta.url)), `${design} ${product} ${c.id} photo`);
        }
      }
    }
  }
  assert.equal(parseFixed('animal-cat'), null);
  assert.equal(parseFixed('paperanimal-cat'), null);
  assert.equal(resolveFixed({ design: 'paper-dragon', product: 'hoodie', colour: 'black', size: 'L' }).productId, PRINTIFY_PRODUCTS.hoodie.paperdragon);
  // The New Year hoodie is red or black; the others stay black or sand.
  assert.equal(resolveFixed({ design: 'paper-newyear', product: 'hoodie', colour: 'red', size: '2XL' }).variantId, 33389);
  assert.equal(resolveFixed({ design: 'paper-newyear', product: 'hoodie', colour: 'sand', size: 'L' }), null);
  assert.equal(resolveFixed({ design: 'paper-gate', product: 'hoodie', colour: 'red', size: 'L' }), null);
  // Red bodysuits start at 12 months.
  assert.equal(resolveFixed({ design: 'paper-newyear', product: 'baby', colour: 'red', size: 'NB' }), null);
  assert.equal(resolveFixed({ design: 'paper-newyear', product: 'baby', colour: 'white', size: 'NB' }).variantId, 62371);
  assert.equal(parseFixed('motif-toString'), null);
  assert.equal(parseFixed('paper-toString'), null);
  // Paper-cut and pixel animals are different Printify products.
  assert.equal(resolveFixed({ design: 'paperanimal-ox', product: 'cap', colour: 'black', size: 'one' }).productId, PRINTIFY_PRODUCTS.cap.paperox);
  assert.equal(resolveFixed({ design: 'animal-ox', product: 'cap', colour: 'black', size: 'one' }).productId, PRINTIFY_PRODUCTS.cap.ox);
  assert.equal(resolveFixed({ design: 'twelve', product: 'journal', colour: 'cream', size: 'A5' }), null);
});

test('each fixed piece keeps at least about $8 after Printify and Stripe, US and abroad', () => {
  const cat = fixedCatalog();
  for (const [product, p] of Object.entries(cat.products)) {
    for (const s of p.sizes) {
      const base = BASE[product]?.(s.id) ?? 0;
      const [us, intl] = COST[product].map((c) => (c == null ? null : c + base));
      assert.ok(s.price - STRIPE(s.price) - us >= 780, `${product} ${s.id} US ${s.price}`);
      if (intl == null) { assert.equal(s.priceIntl, null, `${product} is US only`); continue; }
      assert.ok(s.priceIntl - STRIPE(s.priceIntl) - intl >= 780, `${product} ${s.id} intl ${s.priceIntl}`);
    }
  }
  assert.equal(TOTE.price.default, 2400);
});

test('a paid fixed order goes to Printify with the static print file', async () => {
  const calls = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => { calls.push({ url, body: JSON.parse(init.body || 'null') }); return new Response(JSON.stringify({ id: 'pf_9' }), { status: 200 }); };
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
    const env = { DB, SITE_URL: 'https://fourpillarsastro.com', PRINTIFY_API_TOKEN: 't', PRINTIFY_SHOP_ID: '30106505' };
    await fulfil(env, {
      id: 'cs_fixed', payment_status: 'paid', amount_total: 2400, currency: 'usd',
      metadata: { design: 'fixed:animal-dragon', product: 'tote', colour: 'natural', size: 'one' },
      customer_details: { email: 'b@example.com', name: 'Ada Lovelace' },
      collected_information: { shipping_details: { name: 'Ada Lovelace', address: { line1: '1 Main St', city: 'Austin', state: 'TX', postal_code: '78701', country: 'US' } } },
    });
    assert.equal(calls.length, 1);
    assert.deepEqual(calls[0].body.line_items[0], {
      blueprint_id: 1313, print_provider_id: 99, variant_id: 101409, quantity: 1,
      print_areas: { front: 'https://fourpillarsastro.com/merch/print/v1/animal-dragon/tote-natural.png' },
    });
    assert.equal(rows.get('cs_fixed').status, 'on_hold');
  } finally { globalThis.fetch = realFetch; }
});

test('every made piece has a Printify product for each animal it is sold in', () => {
  for (const [product, p] of Object.entries(MADE)) {
    const motifs = Object.keys(MOTIFS).filter((m) => MOTIFS[m].products.includes(product));
    const keys = p.designs ? p.designs.map((d) => (d === 'twelve' ? 'twelve' : d.replace(/^(animal|motif)-/, '').replace(/^paper(animal)?-/, 'paper'))) : [...ANIMALS, ...motifs, ...ANIMALS.map((a) => `paper${a}`)];
    assert.deepEqual(Object.keys(PRINTIFY_PRODUCTS[product]).sort(), [...keys].sort(), product);
    for (const k of keys) {
      const m = madeMockup(`${product}-${k}`);
      assert.ok(m && Object.keys(m.cameras).length, `${product}-${k}`);
      assert.deepEqual(Object.keys(m.colours).sort(), [...coloursOf(p, k)].sort());
    }
  }
  assert.equal(madeMockup('cap-cat'), null);
  assert.equal(resolveFixed({ design: 'animal-goat', product: 'card', colour: 'red', size: 'one', region: 'intl' }), null);
  assert.deepEqual(resolveFixed({ design: 'animal-goat', product: 'card', colour: 'red', size: 'one' }).countries, ['US']);
});

test('a paid made piece is ordered from its own Printify product', async () => {
  const calls = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => { calls.push({ url, body: JSON.parse(init.body || 'null') }); return new Response(JSON.stringify({ id: 'pf_10' }), { status: 200 }); };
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
    const env = { DB, SITE_URL: 'https://fourpillarsastro.com', PRINTIFY_API_TOKEN: 't', PRINTIFY_SHOP_ID: '30106505' };
    await fulfil(env, {
      id: 'cs_made', payment_status: 'paid', amount_total: 4600, currency: 'usd',
      metadata: { design: 'fixed:animal-dragon', product: 'crew', colour: 'black', size: 'L' },
      customer_details: { email: 'b@example.com', name: 'Ada Lovelace' },
      collected_information: { shipping_details: { name: 'Ada Lovelace', address: { line1: '1 Main St', city: 'Austin', state: 'TX', postal_code: '78701', country: 'US' } } },
    });
    assert.equal(calls.length, 1);
    assert.deepEqual(calls[0].body.line_items, [{ product_id: '6b1cce81106e39543402d512', variant_id: 25459, quantity: 1 }]);
    assert.equal(rows.get('cs_made').status, 'on_hold');
  } finally { globalThis.fetch = realFetch; }
});

test('every pixel piece in the shop has a paper-cut version, and every page can be ordered', () => {
  const src = readFileSync(new URL('../public/js/shop.js', import.meta.url), 'utf8');
  const LISTINGS = new Function(`return ${/export const LISTINGS = (\[[\s\S]*?\n\]);/.exec(src)[1]}`)();
  const cat = fixedCatalog();
  const paper = (l) => l.design.startsWith('paper');
  const piece = (l) => `${l.art || l.motif || l.design.replace('paperanimal', 'animal')} ${l.product}`;
  assert.equal(new Set(LISTINGS.map((l) => l.slug)).size, LISTINGS.length);
  for (const l of LISTINGS) {
    if (!paper(l)) assert.ok(LISTINGS.some((x) => paper(x) && piece(x) === piece(l)), `${l.slug} in paper-cut`);
    const design = l.design === 'twelve' ? 'twelve' : `${l.design}-${l.art || l.motif || l.fixed || l.demo}`;
    const p = cat.products[l.product];
    assert.ok(resolveFixed({ design, product: l.product, colour: l.colour || p.colours[0].id, size: p.defaultSize || p.sizes[0].id }), l.slug);
    if (paper(l)) assert.equal(orderKey({ design_code: `fixed:${design}`, product: l.product }), l.slug); // clicks and orders share a name in /stats
  }
});
