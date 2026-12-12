// Shop endpoints: design preview and print files, Stripe Checkout, and the Stripe
// webhook that places the Printify order.

import { parseCode, placeDesign, DESIGN_VERSION } from '../design/layout.js';
import { renderPng } from '../design/png.js';
import { renderSvg } from '../design/svg.js';
import { resolveItem } from './catalog.js';
import { createCheckoutSession, verifyStripeSignature } from './stripe.js';
import { buildOrder, createOrder, sendToProduction } from './printify.js';

const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
});

const ANIMAL_ZH = { rat: '鼠', ox: '牛', tiger: '虎', rabbit: '兔', dragon: '龍', snake: '蛇', horse: '馬', goat: '羊', monkey: '猴', rooster: '雞', dog: '狗', pig: '豬' };

export function printUrl(env, item, code) {
  return `${env.SITE_URL}/api/design/print/v${DESIGN_VERSION}/${item.product}/${item.colour}/${item.size}/${code}.png`;
}

// Serve from the edge cache when we can; designs never change for a given URL.
async function cached(request, ctx, make) {
  const cache = typeof caches !== 'undefined' ? caches.default : null;
  if (cache) {
    const hit = await cache.match(request);
    if (hit) return hit;
  }
  const res = await make();
  if (cache && res.ok) ctx.waitUntil(cache.put(request, res.clone()));
  return res;
}

// GET /api/design/preview.svg?code=&product=&colour=&size=&v=&crop=1
export async function designPreview(request, url, ctx) {
  const q = url.searchParams;
  const design = parseCode(q.get('code'));
  const item = resolveItem({ product: q.get('product'), colour: q.get('colour'), size: q.get('size') });
  if (!design || !item) return json({ error: 'Unknown design.' }, 400);
  return cached(request, ctx, async () => {
    const placed = placeDesign(design, item.canvas);
    const svg = renderSvg(placed, { ...item.canvas, ink: item.ink, labelAlpha: item.labelAlpha, crop: q.get('crop') === '1' });
    return new Response(svg, { headers: { 'content-type': 'image/svg+xml; charset=utf-8', 'cache-control': 'public, max-age=31536000, immutable' } });
  });
}

// GET /api/design/print/v:version/:product/:colour/:size/:code.png  (what Printify downloads)
export async function designPrint(request, url, ctx) {
  const m = /^\/api\/design\/print\/v\d+\/(\w+)\/(\w+)\/(\w+)\/([\dx-]+)\.png$/.exec(url.pathname);
  const design = m && parseCode(m[4]);
  const item = m && resolveItem({ product: m[1], colour: m[2], size: m[3] });
  if (!design || !item) return json({ error: 'Unknown design.' }, 404);
  return cached(request, ctx, async () => {
    const png = await renderPng(placeDesign(design, item.canvas), { ...item.canvas, ink: item.ink, labelAlpha: item.labelAlpha, dpi: item.canvas.dpi });
    return new Response(png, { headers: { 'content-type': 'image/png', 'cache-control': 'public, max-age=31536000, immutable' } });
  });
}

// Printify's own product photos of the blank tee (draft product "Site mockup: blank tee" in
// the API shop). Proxied so the page loads them from our domain and the edge keeps a copy.
const MOCKUP_PRODUCT = '6b1caf4b7771576db5098d7d';
const MOCKUP_VARIANT = { ivory: 78993, black: 73204 };
// Printify camera ids for the shots the reading page shows (front print visible in full).
const MOCKUP_CAMERA = { front: 98445, 'person-4-front': 100634, 'person-2': 98448, 'person-3-front': 100630, 'person-1-front': 112433 };

// GET /api/mockup/tee/:colour/:camera.jpg  (and the older /api/mockup/tee/:colour.jpg = front)
export async function teeMockup(request, url, ctx) {
  const m = /^\/api\/mockup\/tee\/(\w+)(?:\/([\w-]+))?\.jpg$/.exec(url.pathname);
  const variant = m && MOCKUP_VARIANT[m[1]];
  const label = m && (m[2] || 'front');
  const camera = m && MOCKUP_CAMERA[label];
  if (!variant || !camera) return json({ error: 'Unknown mockup.' }, 404);
  return cached(request, ctx, async () => {
    const src = `https://images-api.printify.com/mockup/${MOCKUP_PRODUCT}/${variant}/${camera}/site-mockup-blank-tee-do-not-publish.jpg?camera_label=${label}`;
    const res = await fetch(src, { cf: { cacheTtl: 2592000, cacheEverything: true } }).catch(() => null);
    if (!res || !res.ok) return new Response('Mockup unavailable', { status: 502 });
    return new Response(res.body, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=2592000' } });
  });
}

// POST /api/checkout { code, product, colour, size }  ->  { url }
export async function checkout(request, env) {
  const body = await request.json().catch(() => ({}));
  const design = parseCode(body.code);
  const item = resolveItem({ product: body.product, colour: body.colour, size: body.size });
  if (!design || !item) return json({ error: 'Please pick a product, colour and size.' }, 400);
  if (!env.STRIPE_SECRET_KEY) return json({ error: 'The shop opens very soon. Please try again in a few days.' }, 503);

  const chars = design.columns.map((c) => c.stem + c.branch).join(' ');
  const meta = { design: design.code, product: item.product, colour: item.colour, size: item.size, variant_id: String(item.variantId) };
  const session = await createCheckoutSession(env, {
    mode: 'payment',
    line_items: [{
      quantity: 1,
      price_data: {
        currency: 'usd',
        unit_amount: item.price,
        product_data: { name: `The Zodiac Collection · ${item.title}`, description: `${ANIMAL_ZH[design.animal]} · ${chars}` },
      },
    }],
    shipping_address_collection: { allowed_countries: item.countries },
    shipping_options: [{
      shipping_rate_data: {
        type: 'fixed_amount',
        display_name: 'Free shipping',
        fixed_amount: { amount: 0, currency: 'usd' },
        delivery_estimate: { minimum: { unit: 'business_day', value: 5 }, maximum: { unit: 'business_day', value: 15 } },
      },
    }],
    phone_number_collection: { enabled: true },
    metadata: meta,
    payment_intent_data: { metadata: meta, description: `Zodiac Collection ${item.title} ${chars}` },
    success_url: `${env.SITE_URL}/order?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${env.SITE_URL}/reading?resume=1#merch`,
  });

  if (env.DB) {
    await env.DB.prepare(
      `INSERT INTO orders (stripe_session_id, design_code, product, colour, size, variant_id, amount, currency, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'usd', 'checkout')`,
    ).bind(session.id, design.code, item.product, item.colour, item.size, item.variantId, item.price).run();
  }
  return json({ url: session.url });
}

// POST /api/stripe/webhook
export async function stripeWebhook(request, env) {
  const payload = await request.text();
  const ok = await verifyStripeSignature(payload, request.headers.get('stripe-signature'), env.STRIPE_WEBHOOK_SECRET);
  if (!ok) return json({ error: 'Bad signature.' }, 400);
  const event = JSON.parse(payload);
  if (!['checkout.session.completed', 'checkout.session.async_payment_succeeded'].includes(event.type)) return json({ received: true });
  const session = event.data.object;
  if (session.payment_status !== 'paid') return json({ received: true, note: 'not paid yet' });
  await fulfil(env, session);
  return json({ received: true });
}

// Create the Printify order for a paid session. Safe to call more than once.
export async function fulfil(env, session) {
  const m = session.metadata || {};
  const design = parseCode(m.design);
  const item = resolveItem({ product: m.product, colour: m.colour, size: m.size });
  const row = await env.DB.prepare('SELECT * FROM orders WHERE stripe_session_id = ?').bind(session.id).first();
  if (row?.printify_order_id) return row;
  if (!row) {
    await env.DB.prepare(
      `INSERT INTO orders (stripe_session_id, design_code, product, colour, size, variant_id, amount, currency, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'paid')`,
    ).bind(session.id, m.design || '', m.product || '', m.colour || '', m.size || '', item?.variantId ?? null, session.amount_total ?? null, session.currency || 'usd').run();
  }
  const setStatus = (status, extra = {}) => env.DB.prepare(
    `UPDATE orders SET status = ?, printify_order_id = COALESCE(?, printify_order_id), error = ?, updated_at = datetime('now') WHERE stripe_session_id = ?`,
  ).bind(status, extra.printifyId ?? null, extra.error ?? null, session.id).run();

  if (!design || !item) {
    await setStatus('needs_attention', { error: `Unknown item in session metadata: ${JSON.stringify(m)}` });
    return null;
  }
  if (!env.PRINTIFY_API_TOKEN || !env.PRINTIFY_SHOP_ID) {
    await setStatus('needs_attention', { error: 'Printify is not configured (PRINTIFY_API_TOKEN / PRINTIFY_SHOP_ID).' });
    return null;
  }
  // Claim the order so a retried webhook arriving mid-request cannot place it twice.
  const claim = await env.DB.prepare(
    `UPDATE orders SET status = 'placing', updated_at = datetime('now')
     WHERE stripe_session_id = ? AND printify_order_id IS NULL
       AND (status != 'placing' OR updated_at < datetime('now', '-5 minutes'))`,
  ).bind(session.id).run();
  if (!claim.meta?.changes) throw new Error(`order ${session.id} is already being placed`);

  const shipping = session.collected_information?.shipping_details || session.shipping_details;
  const cust = session.customer_details || {};
  try {
    const order = await createOrder(env, buildOrder({
      externalId: session.id,
      item,
      imageUrl: printUrl(env, item, design.code),
      shipping: { name: shipping?.name || cust.name, address: shipping?.address || cust.address || {} },
      email: cust.email,
      phone: cust.phone,
    }));
    let status = 'on_hold';
    if (env.PRINTIFY_SEND_TO_PRODUCTION === 'true') {
      await sendToProduction(env, order.id);
      status = 'in_production';
    }
    await setStatus(status, { printifyId: order.id });
    return { ...row, printify_order_id: order.id, status };
  } catch (err) {
    await setStatus('printify_failed', { error: String(err.message).slice(0, 1000) });
    throw err; // 500, so Stripe retries the webhook
  }
}
