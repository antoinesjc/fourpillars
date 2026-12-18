import test from 'node:test';
import assert from 'node:assert/strict';
import { tarotPrint, CARD_VERSION } from '../src/card/cards.js';
import { CARD_PRINTS, resolveCardPrint } from '../src/card/print.js';
import { codePillars } from '../src/card/routes.js';
import { fulfil } from '../src/shop/routes.js';

const size = (png) => { const dv = new DataView(png.buffer, png.byteOffset); return [dv.getUint32(16), dv.getUint32(20)]; };
const STRIPE = (cents) => Math.round(cents * 0.029 + 30);

// Printify print-area sizes in pixels (catalog, 18 Dec 2026).
const AREA = { poster: [3000, 5100], framed: [3600, 5400], card: [1860, 2460] };

test('each print file fills its Printify print area exactly', async () => {
  const pillars = codePillars('9-53-52-29');
  for (const [id, p] of Object.entries(CARD_PRINTS)) {
    const r = await tarotPrint(pillars, p.page);
    assert.ok(r.pal.length <= 256, id);
    assert.deepEqual(size(r.png()), AREA[id], id);
  }
});

test('each print keeps at least about $8 after Printify and Stripe, US and abroad', () => {
  // [product cost, US shipping, highest shipping abroad among the countries sold to] in cents.
  const COST = { poster: [934, 739, 1219], framed: [6372, 1459, 2599], card: [297, 1679, 1219] };
  for (const [id, p] of Object.entries(CARD_PRINTS)) {
    const [base, us, intl] = COST[id];
    assert.ok(p.price - STRIPE(p.price) - base - us >= 780, `${id} US`);
    assert.ok(p.priceIntl - STRIPE(p.priceIntl) - base - intl >= 780, `${id} abroad`);
  }
});

test('a paid card print goes to Printify with the chart\'s print file', async () => {
  const calls = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => { calls.push({ url, body: JSON.parse(init.body || 'null') }); return new Response(JSON.stringify({ id: 'pf_7' }), { status: 200 }); };
  const rows = new Map();
  const DB = { prepare(sql) { return { bind(...a) { return {
    async first() { return rows.get(a[0]) || null; },
    async run() {
      if (sql.startsWith('INSERT')) rows.set(a[0], { status: 'paid', printify_order_id: null });
      else if (sql.includes("status = 'placing'")) rows.get(a[0]).status = 'placing';
      else if (sql.includes('confirm_sent_at')) return { meta: { changes: 0 } };
      else Object.assign(rows.get(a[3]), { status: a[0], printify_order_id: a[1] });
      return { meta: { changes: 1 } };
    } }; } }; } };
  try {
    const env = { DB, SITE_URL: 'https://fourpillarsastro.com', PRINTIFY_API_TOKEN: 't', PRINTIFY_SHOP_ID: '30106505' };
    const item = resolveCardPrint('framed', 'us');
    await fulfil(env, {
      id: 'cs_card', payment_status: 'paid', amount_total: 9900, currency: 'usd',
      metadata: { design: 'card:9-53-52-29', product: item.product, colour: item.colour, size: item.size, region: 'us' },
      customer_details: { email: 'b@example.com', name: 'Ada Lovelace' },
      collected_information: { shipping_details: { name: 'Ada Lovelace', address: { line1: '1 Main St', city: 'Austin', state: 'TX', postal_code: '78701', country: 'US' } } },
    });
    assert.equal(calls.length, 1);
    assert.deepEqual(calls[0].body.line_items[0], {
      blueprint_id: 1236, print_provider_id: 99, variant_id: 93818, quantity: 1,
      print_areas: { front: `https://fourpillarsastro.com/api/card/print/v${CARD_VERSION}/framed/9-53-52-29.png` },
    });
    assert.equal(rows.get('cs_card').status, 'on_hold');
  } finally { globalThis.fetch = realFetch; }
});
