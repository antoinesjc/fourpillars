import test from 'node:test';
import assert from 'node:assert/strict';
import { inflateSync } from 'node:zlib';
import { computeChart } from '../src/bazi.js';
import { designCode, parseCode, placeDesign, placePrint, ganZhiIndex } from '../src/design/layout.js';
import { renderPng } from '../src/design/png.js';
import { renderSvg } from '../src/design/svg.js';
import { PRODUCTS, resolveItem } from '../src/shop/catalog.js';
import { verifyStripeSignature, formEncode } from '../src/shop/stripe.js';
import { buildOrder } from '../src/shop/printify.js';
import { fulfil } from '../src/shop/routes.js';

function decodePng(buf) {
  const dv = new DataView(buf.buffer, buf.byteOffset);
  let o = 8; let w; let h; const idat = [];
  while (o < buf.length) {
    const len = dv.getUint32(o); const type = String.fromCharCode(...buf.subarray(o + 4, o + 8));
    if (type === 'IHDR') { w = dv.getUint32(o + 8); h = dv.getUint32(o + 12); }
    if (type === 'IDAT') idat.push(buf.subarray(o + 8, o + 8 + len));
    o += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat)); // also checks Adler-32
  assert.equal(raw.length, h * (w + 1));
  return { w, h, at: (x, y) => raw[y * (w + 1) + 1 + x] };
}

test('design code round-trips every pillar and handles a missing hour', () => {
  const chart = computeChart({ date: '1988-08-10', time: '14:30', timeZone: 'Asia/Taipei' });
  const code = designCode(chart.pillars);
  const d = parseCode(code);
  assert.equal(d.animal, chart.animal);
  assert.deepEqual(d.columns.map((c) => c.stem + c.branch), ['year', 'month', 'day', 'hour'].map((k) => chart.pillars[k].ganZhi));
  assert.deepEqual(d.columns.map((c) => c.label), ['年', '月', '日', '時']);
  const noTime = parseCode(designCode(computeChart({ date: '1996-02-20' }).pillars));
  assert.equal(noTime.columns.length, 3);
  assert.equal(ganZhiIndex('戊', '辰'), 4);
  for (const bad of ['', '1-2-3', '60-1-1-1', '1-1-1-61', 'a-b-c-d', '1-2-3-4-5']) assert.equal(parseCode(bad), null);
});

test('print PNGs are valid, the right size, and put ink where the layout says', async () => {
  for (const [product, p] of Object.entries(PRODUCTS)) {
    for (const colour of Object.keys(p.options.colour)) {
      for (const size of p.options.size) {
        const item = resolveItem({ product, colour, size });
        assert.ok(item, `${product}/${colour}/${size}`);
        for (const code of ['4-55-13-43', '11-0-59-x', '9-33-22-47']) {
          const placed = placePrint(parseCode(code), item.canvas);
          const png = decodePng(await renderPng(placed, { ...item.canvas, ink: item.ink, labelAlpha: item.labelAlpha }));
          assert.equal(png.w, item.canvas.width);
          assert.equal(png.h, item.canvas.height);
          const r = placed.rows.find((row) => row.spans.length);
          if (r) {
            const [a, b] = r.spans[0];
            assert.equal(png.at(Math.floor((a + b) / 2), r.y + r.h / 2), 255);
          } else {
            // Characters only (jewellery): some ink inside each glyph's box.
            for (const g of placed.glyphs) {
              let ink = 0;
              for (let y = g.y; y < g.y + g.em; y += 3) for (let x = g.x; x < g.x + g.em; x += 3) ink = Math.max(ink, png.at(x, y));
              assert.equal(ink, 255, `${product} ${g.key}`);
            }
          }
          assert.equal(png.at(5, 5), 0);
          assert.equal(png.at(png.w - 1, png.h - 1), 0);
        }
      }
    }
  }
});

test('jewellery uses bold glyphs, and slim pieces carry the eight characters only, in order', () => {
  const d = parseCode('4-55-13-43');
  const bar = placePrint(d, resolveItem({ product: 'bar', colour: 'steel', size: 'one' }).canvas);
  assert.deepEqual(bar.glyphs.map((g) => g.key).join(''), 'B戊B辰B己B未B丁B丑B丁B未');
  assert.ok(bar.glyphs.every((g, i) => i === 0 || g.y > bar.glyphs[i - 1].y));
  const bracelet = placePrint(d, resolveItem({ product: 'bracelet', colour: 'gold', size: 'one' }).canvas);
  assert.ok(bracelet.glyphs.every((g, i) => i === 0 || g.x > bracelet.glyphs[i - 1].x));
  assert.equal(bracelet.rows.length, 0);
  const tag = placePrint(d, resolveItem({ product: 'dogtag', colour: 'steel', size: 'one' }).canvas);
  assert.ok(tag.rows.length > 0);
  assert.ok(tag.glyphs.every((g) => g.key.startsWith('B')));
  // Pendant and dog tag: animal and eight characters, no 年 月 日 時 labels (too small).
  assert.equal(tag.glyphs.length, 8);
  assert.ok(!tag.glyphs.some((g) => g.key.startsWith('BL')));
  // The tee keeps its labels.
  const tee = placePrint(d, resolveItem({ product: 'tee', colour: 'ivory', size: 'M' }).canvas);
  assert.equal(tee.glyphs.filter((g) => g.key.startsWith('L')).length, 4);
  // The on-screen preview of engraving takes the metal's look; the print file stays black.
  const pendant = resolveItem({ product: 'pendant', colour: 'gold', size: 'one' });
  assert.equal(pendant.ink, '#1A1A18');
  assert.match(pendant.shown, /^#F/);
});

test('jewellery keeps about $30 margin after Printify and Stripe', () => {
  // Product + worst standard shipping, 18 Dec 2026 (US, abroad).
  const cost = { pendant: [1974 + 589, 1974 + 1289], dogtag: [1924 + 589, 1924 + 1289], bar: [2072 + 589, 2072 + 1349], bracelet: [1974 + 589, 1974 + 1349] };
  for (const [product, [us, abroad]] of Object.entries(cost)) {
    for (const [region, c] of [['us', us], ['intl', abroad]]) {
      const item = resolveItem({ product, colour: Object.keys(PRODUCTS[product].options.colour)[0], size: 'one', region });
      const stripe = Math.round(item.price * 0.044) + 30;
      assert.ok(item.price - c - stripe >= 2950, `${product} ${region}: ${item.price - c - stripe}`);
    }
  }
});

test('the preview SVG uses the same geometry', () => {
  const item = resolveItem({ product: 'print', colour: 'paper', size: '12x16' });
  const placed = placeDesign(parseCode('4-55-13-43'), item.canvas);
  const svg = renderSvg(placed, { ...item.canvas, ink: item.ink, crop: true });
  assert.match(svg, /^<svg xmlns/);
  assert.equal((svg.match(/<path transform/g) || []).length, 12);
});

test('Stripe signatures are checked', async () => {
  const secret = 'whsec_test';
  const payload = '{"id":"evt_1"}';
  const t = Math.floor(Date.now() / 1000);
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = Buffer.from(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${t}.${payload}`))).toString('hex');
  assert.equal(await verifyStripeSignature(payload, `t=${t},v1=${sig}`, secret), true);
  assert.equal(await verifyStripeSignature(payload + ' ', `t=${t},v1=${sig}`, secret), false);
  assert.equal(await verifyStripeSignature(payload, `t=${t - 3600},v1=${sig}`, secret), false);
  assert.equal(await verifyStripeSignature(payload, null, secret), false);
  assert.equal(formEncode({ a: { b: [{ c: 1 }, 'x'] } }).toString(), 'a%5Bb%5D%5B0%5D%5Bc%5D=1&a%5Bb%5D%5B1%5D=x');
});

// In-memory stand-in for the D1 orders table.
function fakeDb() {
  const rows = new Map();
  return {
    rows,
    prepare(sql) {
      return {
        bind(...a) {
          return {
            async first() { return rows.get(a[0]) || null; },
            async run() {
              if (sql.startsWith('INSERT')) rows.set(a[0], { stripe_session_id: a[0], status: 'paid', printify_order_id: null });
              else if (sql.includes('payment_intent = COALESCE')) { const r = rows.get(a[2]); if (r) Object.assign(r, { amount: a[0], payment_intent: a[1] }); }
              else if (sql.includes("status = 'placing'")) {
                const r = rows.get(a[0]);
                if (!r || r.printify_order_id || r.status === 'placing') return { meta: { changes: 0 } };
                r.status = 'placing';
              } else { const r = rows.get(a[3]); Object.assign(r, { status: a[0], printify_order_id: a[1] ?? r.printify_order_id, error: a[2] }); }
              return { meta: { changes: 1 } };
            },
          };
        },
      };
    },
  };
}

test('a paid session becomes one Printify order, on hold, with the print URL', async () => {
  const calls = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => { calls.push({ url, body: JSON.parse(init.body || 'null') }); return new Response(JSON.stringify({ id: 'pf_123' }), { status: 200 }); };
  try {
    const env = { DB: fakeDb(), SITE_URL: 'https://fourpillarsastro.com', PRINTIFY_API_TOKEN: 't', PRINTIFY_SHOP_ID: '30106505', PRINTIFY_SEND_TO_PRODUCTION: 'false' };
    const session = {
      id: 'cs_test_1', payment_status: 'paid', amount_total: 4800, currency: 'usd',
      metadata: { design: '4-55-13-43', product: 'tee', colour: 'black', size: 'L' },
      customer_details: { email: 'buyer@example.com', phone: '+15555550100', name: 'Ada Lovelace' },
      collected_information: { shipping_details: { name: 'Ada King Lovelace', address: { line1: '1 Main St', city: 'Austin', state: 'TX', postal_code: '78701', country: 'US' } } },
    };
    await fulfil(env, session);
    await fulfil(env, session); // a retried webhook must not order twice
    assert.equal(calls.length, 1);
    const { url, body } = calls[0];
    assert.equal(url, 'https://api.printify.com/v1/shops/30106505/orders.json');
    assert.equal(body.external_id, 'cs_test_1');
    assert.deepEqual(body.line_items[0], {
      blueprint_id: 706, print_provider_id: 99, variant_id: 73204, quantity: 1,
      print_areas: { front: 'https://fourpillarsastro.com/api/design/print/v1/tee/black/L/4-55-13-43.png' },
    });
    assert.equal(body.address_to.first_name, 'Ada King');
    assert.equal(body.address_to.region, 'TX');
    assert.equal(env.DB.rows.get('cs_test_1').status, 'on_hold');
    assert.equal(env.DB.rows.get('cs_test_1').printify_order_id, 'pf_123');
  } finally { globalThis.fetch = realFetch; }
});

test('production mode sends to production, and a failed send leaves one order On hold', async () => {
  const realFetch = globalThis.fetch;
  const session = (id) => ({
    id, payment_status: 'paid', amount_total: 4800, currency: 'usd',
    metadata: { design: '4-55-13-43', product: 'tee', colour: 'black', size: 'L' },
    customer_details: { email: 'buyer@example.com', name: 'Ada Lovelace' },
    collected_information: { shipping_details: { name: 'Ada Lovelace', address: { line1: '1 Main St', city: 'Austin', state: 'TX', postal_code: '78701', country: 'US' } } },
  });
  const env = { DB: fakeDb(), SITE_URL: 'https://fourpillarsastro.com', PRINTIFY_API_TOKEN: 't', PRINTIFY_SHOP_ID: '30106505', PRINTIFY_SEND_TO_PRODUCTION: 'true' };
  try {
    let calls = [];
    globalThis.fetch = async (url) => { calls.push(String(url)); return new Response(JSON.stringify({ id: 'pf_1' }), { status: 200 }); };
    await fulfil(env, session('cs_ok'));
    assert.equal(calls.length, 2);
    assert.match(calls[1], /orders\/pf_1\/send_to_production\.json$/);
    assert.equal(env.DB.rows.get('cs_ok').status, 'in_production');

    calls = [];
    globalThis.fetch = async (url) => {
      calls.push(String(url));
      if (String(url).includes('send_to_production')) return new Response('{"error":"no payment method"}', { status: 400 });
      return new Response(JSON.stringify({ id: 'pf_2' }), { status: 200 });
    };
    await fulfil(env, session('cs_fail'));
    await fulfil(env, session('cs_fail')); // Stripe retry must not create a second order
    assert.equal(calls.filter((u) => u.endsWith('/orders.json')).length, 1);
    const row = env.DB.rows.get('cs_fail');
    assert.equal(row.status, 'on_hold');
    assert.equal(row.printify_order_id, 'pf_2');
    assert.ok(row.error);
  } finally { globalThis.fetch = realFetch; }
});

test('buildOrder copes with one-word names', () => {
  const item = resolveItem({ product: 'print', colour: 'paper', size: '16x20' });
  const o = buildOrder({ externalId: 'x', item, imageUrl: 'u', shipping: { name: 'Cher', address: { country: 'FR' } }, email: 'e' });
  assert.equal(o.address_to.first_name, 'Cher');
  assert.equal(o.line_items[0].variant_id, 43141);
});

test('mug prints the design on both faces and the journal on an opaque cover', async () => {
  const d = parseCode('4-56-33-43');
  const mug = resolveItem({ product: 'mug', colour: 'white', size: '11oz' });
  assert.equal(mug.variantId, 65216);
  assert.deepEqual(mug.countries, ['US']);
  const placed = placePrint(d, mug.canvas);
  const xs = placed.rows.flatMap((r) => r.spans.flat());
  assert.ok(Math.min(...xs) < mug.canvas.width / 2 && Math.max(...xs) > mug.canvas.width / 2);
  const png = decodePng(await renderPng(placed, { ...mug.canvas, ink: mug.ink }));
  assert.equal(png.w / png.h, 2475 / 1155);
  const journal = resolveItem({ product: 'journal', colour: 'black', size: 'A5' });
  assert.equal(journal.paper, '#1E1E1E');
  const buf = await renderPng(placePrint(d, journal.canvas), { ...journal.canvas, ink: journal.ink, paper: journal.paper });
  assert.ok(!Buffer.from(buf).includes(Buffer.from('tRNS')));
  const j = decodePng(buf);
  assert.equal(j.w / j.h, 4065 / 2850);
});

test('addresses outside the US pay the international price and cannot pick the US', () => {
  const us = resolveItem({ product: 'journal', colour: 'cream', size: 'A5' });
  const intl = resolveItem({ product: 'journal', colour: 'cream', size: 'A5', region: 'intl' });
  assert.equal(us.price, 2900);
  assert.equal(intl.price, 3900);
  assert.deepEqual(us.countries, ['US']);
  assert.ok(!intl.countries.includes('US') && intl.countries.includes('DE'));
  assert.equal(resolveItem({ product: 'tee', colour: 'ivory', size: 'M', region: 'intl' }).price, 3800);
});

test('a paid order emails the owner once, with the design, amount and Printify link', async () => {
  const calls = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => { calls.push({ url, body: JSON.parse(init.body || 'null') }); return new Response(JSON.stringify({ id: 'pf_456' }), { status: 200 }); };
  try {
    const env = {
      DB: fakeDb(), SITE_URL: 'https://fourpillarsastro.com', PRINTIFY_API_TOKEN: 't', PRINTIFY_SHOP_ID: '30106505',
      PRINTIFY_SEND_TO_PRODUCTION: 'false', RESEND_API_KEY: 're_test', EMAIL_FROM: 'Four Pillars <hello@fourpillarsastro.com>', ORDER_NOTIFY_TO: 'owner@example.com',
    };
    const session = {
      id: 'cs_test_2', payment_status: 'paid', amount_total: 2200, currency: 'usd',
      metadata: { design: '10-3-36-17', product: 'mug', colour: 'white', size: '11oz' },
      customer_details: { email: 'buyer@example.com', name: 'Ada Lovelace' },
      collected_information: { shipping_details: { name: 'Ada Lovelace', address: { line1: '1 Main St', city: 'Austin', state: 'TX', postal_code: '78701', country: 'US' } } },
    };
    await fulfil(env, session);
    await fulfil(env, session);
    const mails = calls.filter((c) => c.url === 'https://api.resend.com/emails');
    assert.equal(mails.length, 1);
    const m = mails[0].body;
    assert.deepEqual(m.to, ['owner@example.com']);
    assert.match(m.subject, /approve it in Printify/);
    assert.match(m.subject, /22\.00 USD/);
    assert.match(m.html, /https:\/\/printify\.com\/app\/store\/30106505\/order\/pf_456/);
    assert.match(m.html, /\/api\/design\/print\/v1\/mug\/white\/11oz\/10-3-36-17\.png/);
    assert.match(m.text, /Ships to: US/);
    assert.match(m.text, /Design: Dog 狗 · 甲戌 丁卯 庚子 辛巳/);
  } finally { globalThis.fetch = realFetch; }
});

test('a failed Printify order emails the owner once, even when Stripe retries', async () => {
  const calls = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    calls.push({ url, body: JSON.parse(init.body || 'null') });
    if (String(url).includes('printify')) return new Response('nope', { status: 500 });
    return new Response('{}', { status: 200 });
  };
  try {
    const env = { DB: fakeDb(), SITE_URL: 'https://fourpillarsastro.com', PRINTIFY_API_TOKEN: 't', PRINTIFY_SHOP_ID: '30106505', RESEND_API_KEY: 're_test', EMAIL_FROM: 'x' };
    const session = {
      id: 'cs_test_3', payment_status: 'paid', amount_total: 3800, currency: 'usd',
      metadata: { design: '4-55-13-43', product: 'tee', colour: 'black', size: 'L' },
      customer_details: { email: 'buyer@example.com' },
      collected_information: { shipping_details: { name: 'Ada Lovelace', address: { country: 'DE' } } },
    };
    await assert.rejects(fulfil(env, session));
    await assert.rejects(fulfil(env, session));
    const mails = calls.filter((c) => c.url === 'https://api.resend.com/emails');
    assert.equal(mails.length, 1);
    assert.match(mails[0].body.subject, /NEEDS ATTENTION/);
    assert.deepEqual(mails[0].body.to, ['hello@fourpillarsastro.com']);
  } finally { globalThis.fetch = realFetch; }
});

test('a paid saying order prints the saying file, and says so to the owner and the buyer', async () => {
  const calls = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => { calls.push({ url: String(url), body: JSON.parse(init.body || 'null') }); return new Response(JSON.stringify({ id: 'pf_s' }), { status: 200 }); };
  try {
    const env = {
      DB: fakeDb(), SITE_URL: 'https://fourpillarsastro.com', PRINTIFY_API_TOKEN: 't', PRINTIFY_SHOP_ID: '30106505',
      PRINTIFY_SEND_TO_PRODUCTION: 'false', RESEND_API_KEY: 're_test', EMAIL_FROM: 'x', ORDER_NOTIFY_TO: 'owner@example.com',
    };
    await fulfil(env, {
      id: 'cs_saying', payment_status: 'paid', amount_total: 3800, currency: 'usd',
      metadata: { design: 's1s', product: 'tee', colour: 'black', size: 'L' },
      customer_details: { email: 'buyer@example.com', name: 'Ada Lovelace' },
      collected_information: { shipping_details: { name: 'Ada Lovelace', address: { line1: '1 Main St', city: 'Austin', state: 'TX', postal_code: '78701', country: 'US' } } },
    });
    const order = calls.find((c) => c.url.endsWith('/orders.json')).body;
    assert.equal(order.line_items[0].variant_id, 73204);
    assert.equal(order.line_items[0].print_areas.front, 'https://fourpillarsastro.com/merch/saying/v2/s1s/tee-black.png');
    const mails = calls.filter((c) => c.url.includes('resend'));
    assert.ok(mails.length >= 1);
    for (const m of mails) assert.match(m.body.html, /野火燒不盡 春風吹又生/);
  } finally { globalThis.fetch = realFetch; }
});
