import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { resolveFixed, fixedCatalog, parseFixed, ANIMALS, TOTE } from '../src/shop/fixed.js';
import { fulfil } from '../src/shop/routes.js';

const STRIPE = (p) => p * 0.029 + 30;
// Worst-case Printify cost (product + standard shipping) in cents, US and abroad.
const TEE = { '2XL': 1389, '3XL': 1603 };
const COST = { tee: [535, 1299], print: [1077 + 739, 1077 + 1219], mug: [503 + 769, 503 + 2209], tote: [967 + 495, 967 + 1299] };

test('every fixed design has a print file for every product, colour and size', () => {
  const cat = fixedCatalog();
  for (const design of ['twelve', ...ANIMALS.map((a) => `animal-${a}`)]) {
    for (const [product, p] of Object.entries(cat.products)) {
      for (const c of p.colours) {
        for (const s of p.sizes) {
          const item = resolveFixed({ design, product, colour: c.id, size: s.id });
          if (design === 'twelve' && product === 'mug') { assert.equal(item, null); continue; }
          assert.ok(item, `${design} ${product} ${c.id} ${s.id}`);
          const path = new URL(`../public${item.file}`, import.meta.url);
          assert.ok(existsSync(path), item.file);
          const png = readFileSync(path);
          assert.equal(png.subarray(1, 4).toString(), 'PNG');
        }
      }
    }
  }
  assert.equal(parseFixed('animal-cat'), null);
  assert.equal(resolveFixed({ design: 'twelve', product: 'journal', colour: 'cream', size: 'A5' }), null);
});

test('each fixed piece keeps at least about $8 after Printify and Stripe, US and abroad', () => {
  const cat = fixedCatalog();
  for (const [product, p] of Object.entries(cat.products)) {
    for (const s of p.sizes) {
      const base = product === 'tee' ? TEE[s.id] ?? 1265 : 0;
      const [us, intl] = COST[product].map((c) => c + base);
      assert.ok(s.price - STRIPE(s.price) - us >= 780, `${product} ${s.id} US ${s.price}`);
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
