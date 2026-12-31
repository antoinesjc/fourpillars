// Shop endpoints: design preview and print files, Stripe Checkout, and the Stripe
// webhook that places the Printify order.

import { parseCode, placePrint, DESIGN_VERSION } from '../design/layout.js';
import { renderPng } from '../design/png.js';
import { renderSvg } from '../design/svg.js';
import { parseSaying, placeSaying } from '../design/saying.js';
import { parsePaper, paperScene, PAPER_VERSION } from '../design/paper.js';
import { resolveItem, resolveSayingItem } from './catalog.js';
import { resolveFixed } from './fixed.js';
import { madeMockup } from './made.js';
import { openCheckout, verifyStripeSignature } from './stripe.js';
import { buildOrder, createOrder, sendToProduction } from './printify.js';
import { sendOrderEmail } from './notify.js';
import { orderConfirmEmail, sendConfirm } from '../confirm-email.js';
import { currentAccount } from '../account.js';
import { resolveCardPrint } from '../card/print.js';
import { cleanVisit } from '../visit.js';
import { codePillars, cardPrintUrl } from '../card/routes.js';
import { CARD_VERSION } from '../card/cards.js';
import { DAY_MASTERS } from '../content.js';

const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
});

const ANIMAL_ZH = { rat: '鼠', ox: '牛', tiger: '虎', rabbit: '兔', dragon: '龍', snake: '蛇', horse: '馬', goat: '羊', monkey: '猴', rooster: '雞', dog: '狗', pig: '豬' };

// A made-to-order design is either a chart (parseCode) or a personal saying (parseSaying), in the
// pixel / brush look or, with a "p" in front of its code, in the paper-cut one (parsePaper).
const parseDesign = (code) => parseCode(code) || parseSaying(code) || parsePaper(code);
function itemFor(design, choice) {
  const item = design?.kind === 'saying' ? resolveSayingItem(design.code.replace(/^p/, ''), choice) : resolveItem(choice);
  // Paper-cut pieces are drawn on request; the ready-made saying files are the brush look.
  return item && design?.look === 'paper' ? { ...item, file: null, look: 'paper' } : item;
}
const place = (design, canvas) => (design.kind === 'saying' ? placeSaying(design, canvas) : placePrint(design, canvas));
const chartChars = (design) => design.columns.map((c) => c.stem + c.branch).join(' ');
const designText = (design) => (design.kind === 'saying'
  ? `${design.lines.join(' ')} · ${design.en}`
  : `${design.animal[0].toUpperCase()}${design.animal.slice(1)} ${ANIMAL_ZH[design.animal] || ''} · ${chartChars(design)}`);
const lineName = (design) => `${design.kind === 'saying' ? 'Your Chinese saying' : 'The Zodiac Collection'}${design.look === 'paper' ? ', paper-cut' : ''}`;

export function printUrl(env, item, code) {
  if (item.file) return `${env.SITE_URL.replace(/\/$/, '')}${item.file}`;
  return `${env.SITE_URL}/api/design/print/v${item.look === 'paper' ? PAPER_VERSION : DESIGN_VERSION}/${item.product}/${item.colour}/${item.size}/${code}.png`;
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

// GET /api/design/preview.svg?code=&product=&colour=&size=&v=&crop=1&paper=0 (paper=0: ink only)
export async function designPreview(request, url, ctx) {
  const q = url.searchParams;
  const design = parseDesign(q.get('code'));
  const item = itemFor(design, { product: q.get('product'), colour: q.get('colour'), size: q.get('size') });
  if (!design || !item) return json({ error: 'Unknown design.' }, 400);
  return cached(request, ctx, async () => {
    // Ink only (paper=0) is laid over product photos, so engraving takes the metal's own look.
    const inkOnly = q.get('paper') === '0';
    const headers = { 'content-type': 'image/svg+xml; charset=utf-8', 'cache-control': 'public, max-age=31536000, immutable' };
    if (design.look === 'paper') {
      const v = paperScene(design, item);
      if (inkOnly) v.background = null;
      return new Response(v.svg({ fill: inkOnly ? item.shown : null }), { headers });
    }
    const placed = place(design, item.canvas);
    const svg = renderSvg(placed, { ...item.canvas, ink: (inkOnly && item.shown) || item.ink, paper: inkOnly ? null : item.paper, labelAlpha: item.labelAlpha, sealInk: item.sealInk, crop: q.get('crop') === '1' });
    return new Response(svg, { headers });
  });
}

// GET /api/design/print/v:version/:product/:colour/:size/:code.png  (what Printify downloads)
export async function designPrint(request, url, ctx) {
  const m = /^\/api\/design\/print\/v\d+\/(\w+)\/(\w+)\/(\w+)\/([\dxpsg-]+)\.png$/.exec(url.pathname);
  const design = m && (parseCode(m[4]) || parsePaper(m[4]));
  const item = design && itemFor(design, { product: m[1], colour: m[2], size: m[3] });
  if (!design || !item) return json({ error: 'Unknown design.' }, 404);
  return cached(request, ctx, async () => {
    const scene = design.look === 'paper' ? paperScene(design, item) : null;
    const png = scene ? scene.png({ dpi: scene.dpi }) : await renderPng(placePrint(design, item.canvas), { ...item.canvas, ink: item.ink, paper: item.paper, labelAlpha: item.labelAlpha, dpi: item.canvas.dpi });
    return new Response(png, { headers: { 'content-type': 'image/png', 'cache-control': 'public, max-age=31536000, immutable' } });
  });
}

// Printify's own product photos of blank draft products in the API shop ("Site mockup: ...
// (do not publish)"). Proxied so the page loads them from our domain and the edge keeps a
// copy. Deleting one of those drafts breaks its photos (the page then falls back).
const MOCKUPS = {
  tee: {
    colours: { ivory: ['6b1caf4b7771576db5098d7d', 78993], black: ['6b1caf4b7771576db5098d7d', 73204] },
    cameras: { front: 98445, 'person-4-front': 100634, 'person-2': 98448, 'person-3-front': 100630, 'person-1-front': 112433 },
  },
  print: {
    colours: { paper: ['6b1cba1fcf8c3ed42d00d7b6', 101110] },
    cameras: { front: 94682, 'context-3': 95232, 'context-5': 95348 },
  },
  mug: {
    colours: { white: ['6b1cba0dedc1cc68a70441d4', 65216] },
    cameras: { right: 6311, 'context-4': 71723, 'context-7': 71754 },
  },
  // "Four Pillars: Paper dragon mug (site photos, do not delete)": the art is already on it.
  'mug-paperdragon': {
    colours: { white: ['6b2d4157d4de58738500212e', 65216] },
    cameras: { right: 6311, 'context-4': 71723, 'context-7': 71754 },
  },
  // "Four Pillars: Paper New Year mug (site photos, do not delete)"
  'mug-papernewyear': {
    colours: { white: ['6b33c468e9b7c305f50aecbf', 65216] },
    cameras: { right: 6311, 'context-4': 71723, 'context-7': 71754 },
  },
  journal: {
    colours: { cream: ['6b1cba1ccf8c3ed42d00d7b1', 65223], black: ['6b1cba1d9b4f81664e0cd1ad', 65223] },
    cameras: { front: 7338, opened: 7340, cover: 7342, context: 7343 },
  },
  // Day Master card prints: "Site mockup: blank card poster 10x17 / framed card print 12x18".
  'card-poster': {
    colours: { card: ['6b24df36f0ed5afc77089fc0', 101123] },
    cameras: { front: 94674, 'front-2': 94716, 'context-3': 95225, 'context-5': 95341 },
  },
  'card-framed': {
    colours: { card: ['6b24df37f0ed5afc77089fc1', 93818] },
    cameras: { front: 76659, side: 76679, 'context-1': 76589, 'context-2': 76609 },
  },
  // Engraved birth chart jewellery: "Site mockup: blank pendant / dog tag / bar necklace /
  // bar bracelet (do not publish)".
  pendant: {
    colours: { steel: ['6b24e9acfe785bf2260c9174', 244819], gold: ['6b24e9acfe785bf2260c9174', 253876] },
    cameras: { front: 126625 },
  },
  dogtag: {
    colours: { steel: ['6b24e9ad79a72e1912085f46', 253889], gold: ['6b24e9ad79a72e1912085f46', 253890] },
    cameras: { front: 127683 },
  },
  bar: {
    colours: Object.fromEntries(Object.entries({ steel: 147726, gold: 147723, rose: 147725, black: 147722 }).map(([c, v]) => [c, ['6b24e9ae79a72e1912085f47', v]])),
    cameras: { front: 111800 },
  },
  bracelet: {
    colours: Object.fromEntries(Object.entries({ steel: 164456, gold: 164454, rose: 164455 }).map(([c, v]) => [c, ['6b24e9b0fe785bf2260c917c', v]])),
    cameras: { front: 113779 },
  },
  tote: {
    colours: { natural: ['6b1cbefe32f8c4fad2021dfb', 101409] },
    cameras: { front: 93895, 'context-front': 94288, 'person-4-front': 109939, 'person-front': 94286, 'person-2-front': 109937, 'lifestyle-front': 109940 },
  },
};

// GET /api/mockup/:product/:colour/:camera.jpg, where :product may be a made piece such as
// cap-dragon (see made.js)  (and the older /api/mockup/tee/:colour.jpg = front)
export async function productMockup(request, url, ctx) {
  const m = /^\/api\/mockup\/([\w-]+)\/(\w+)(?:\/([\w-]+))?\.jpg$/.exec(url.pathname);
  const set = m && (MOCKUPS[m[1]] || madeMockup(m[1]));
  const ids = set && set.colours[m[2]];
  const label = m && (m[3] || 'front');
  const camera = set && set.cameras[label];
  if (!ids || !camera) return json({ error: 'Unknown mockup.' }, 404);
  return cached(request, ctx, async () => {
    const src = `https://images-api.printify.com/mockup/${ids[0]}/${ids[1]}/${camera}/mockup.jpg?camera_label=${label}`;
    const res = await fetch(src, { cf: { cacheTtl: 2592000, cacheEverything: true } }).catch(() => null);
    if (!res || !res.ok) return new Response('Mockup unavailable', { status: 502 });
    return new Response(res.body, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=2592000' } });
  });
}

// POST /api/checkout { code, product, colour, size }  ->  { url }
export async function checkout(request, env) {
  const body = await request.json().catch(() => ({}));
  // Signed in: the order shows up on the account page.
  const acc = await currentAccount(request, env).catch(() => null);
  const accountId = acc?.id ?? null;
  if (body.design) return checkoutFixed(body, env, accountId);
  if (body.cardPrint) return checkoutCardPrint(body, env, accountId);
  const embedded = body.embedded === true;
  const design = parseDesign(body.code);
  const item = itemFor(design, { product: body.product, colour: body.colour, size: body.size, region: body.region === 'intl' ? 'intl' : 'us' });
  if (!design || !item) return json({ error: 'Please pick a product, colour and size.' }, 400);
  if (!env.STRIPE_SECRET_KEY) return json({ error: 'The shop opens very soon. Please try again in a few days.' }, 503);

  const saying = design.kind === 'saying';
  const chars = saying ? design.text : chartChars(design);
  const meta = { design: design.code, product: item.product, colour: item.colour, size: item.size, variant_id: String(item.variantId), region: item.region };
  const { session, reply } = await openCheckout(env, {
    mode: 'payment',
    line_items: [{
      quantity: 1,
      price_data: {
        currency: 'usd',
        unit_amount: item.price,
        product_data: { name: `${lineName(design)} · ${item.title}`, description: saying ? designText(design) : `${ANIMAL_ZH[design.animal]} · ${chars}` },
      },
    }],
    shipping_address_collection: { allowed_countries: item.countries },
    shipping_options: freeShipping(item.region),
    phone_number_collection: { enabled: true },
    metadata: meta,
    payment_intent_data: { metadata: meta, description: `${saying ? 'Chinese saying' : 'Zodiac Collection'} ${item.title} ${chars}` },
    success_url: `${env.SITE_URL}/order?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${env.SITE_URL}${saying ? `/account?pick=saying-${item.product}#merch` : '/reading?resume=1#merch'}`,
  }, { embedded });

  if (env.DB) {
    await env.DB.prepare(
      `INSERT INTO orders (stripe_session_id, design_code, product, colour, size, variant_id, amount, currency, status, account_id, tab, ref, src, medium, campaign, placement, owner)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'usd', 'checkout', ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).bind(session.id, design.code, item.product, item.colour, item.size, item.variantId, item.price, accountId, ...attribution(body)).run();
  }
  return json(reply);
}

// Making it (2-7 business days) plus Printify's standard delivery: 2-5 in the US, 10-30 abroad.
const freeShipping = (region) => [{
  shipping_rate_data: {
    type: 'fixed_amount',
    display_name: 'Free shipping',
    fixed_amount: { amount: 0, currency: 'usd' },
    delivery_estimate: region === 'intl'
      ? { minimum: { unit: 'business_day', value: 12 }, maximum: { unit: 'business_day', value: 37 } }
      : { minimum: { unit: 'business_day', value: 5 }, maximum: { unit: 'business_day', value: 15 } },
  },
}];

// Fixed homepage merch: { design: 'twelve' | 'animal-<name>', product, colour, size, region }
async function checkoutFixed(body, env, accountId = null) {
  const item = resolveFixed({ design: body.design, product: body.product, colour: body.colour, size: body.size, region: body.region === 'intl' ? 'intl' : 'us' });
  if (!item) return json({ error: 'Please pick a design, product, colour and size.' }, 400);
  if (!env.STRIPE_SECRET_KEY) return json({ error: 'The shop opens very soon. Please try again in a few days.' }, 503);
  const code = `fixed:${item.design}`;
  const meta = { design: code, product: item.product, colour: item.colour, size: item.size, variant_id: String(item.variantId), region: item.region };
  const { session, reply } = await openCheckout(env, {
    mode: 'payment',
    line_items: [{
      quantity: 1,
      price_data: {
        currency: 'usd',
        unit_amount: item.price,
        product_data: { name: `Four Pillars · ${item.designLabel} ${item.designZh} · ${item.title}`, description: item.description },
      },
    }],
    shipping_address_collection: { allowed_countries: item.countries },
    shipping_options: freeShipping(item.region),
    phone_number_collection: { enabled: true },
    metadata: meta,
    payment_intent_data: { metadata: meta, description: `Four Pillars ${item.designLabel} ${item.title}` },
    success_url: `${env.SITE_URL}/order?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${env.SITE_URL}/shop`,
  }, { embedded: body.embedded === true });
  if (env.DB) {
    await env.DB.prepare(
      `INSERT INTO orders (stripe_session_id, design_code, product, colour, size, variant_id, amount, currency, status, account_id, tab, ref, src, medium, campaign, placement, owner)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'usd', 'checkout', ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).bind(session.id, code, item.product, item.colour, item.size, item.variantId, item.price, accountId, ...attribution(body)).run();
  }
  return json(reply);
}

// A Day Master card print: the chart's own card as the tarot design.
const pillarsText = (pillars) => pillars.filter(Boolean).map((p) => p.stem + p.branch).join(' ');
function cardLabel(pillars) {
  const dm = DAY_MASTERS[pillars[2].stem];
  return `${dm.image.replace(/\b\w/g, (c) => c.toUpperCase())} · ${dm.name} ${pillars[2].stem}`;
}

// { cardPrint: 'poster' | 'framed' | 'card', code, region }
async function checkoutCardPrint(body, env, accountId = null) {
  const pillars = codePillars(body.code);
  const item = resolveCardPrint(body.cardPrint, body.region === 'intl' ? 'intl' : 'us');
  if (!pillars || !item) return json({ error: 'Please pick a print.' }, 400);
  if (!env.STRIPE_SECRET_KEY) return json({ error: 'The shop opens very soon. Please try again in a few days.' }, 503);
  const code = `card:${body.look === 'paper' ? 'p' : ''}${String(body.code).replace(/^p/, '')}`;
  const meta = { design: code, product: item.product, colour: item.colour, size: item.size, variant_id: String(item.variantId), region: item.region };
  const { session, reply } = await openCheckout(env, {
    mode: 'payment',
    line_items: [{
      quantity: 1,
      price_data: {
        currency: 'usd',
        unit_amount: item.price,
        product_data: { name: `Day Master card${body.look === 'paper' ? ', paper-cut' : ''} · ${item.title}`, description: `${cardLabel(pillars)} · ${pillarsText(pillars)}` },
      },
    }],
    shipping_address_collection: { allowed_countries: item.countries },
    shipping_options: freeShipping(item.region),
    phone_number_collection: { enabled: true },
    metadata: meta,
    payment_intent_data: { metadata: meta, description: `Day Master card ${item.title} ${pillarsText(pillars)}` },
    success_url: `${env.SITE_URL}/order?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${env.SITE_URL}${body.from === 'account' ? '/account#ac-cards' : '/reading?resume=1#rd-share'}`,
  }, { embedded: body.embedded === true });
  if (env.DB) {
    await env.DB.prepare(
      `INSERT INTO orders (stripe_session_id, design_code, product, colour, size, variant_id, amount, currency, status, account_id, tab, ref, src, medium, campaign, placement, owner)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'usd', 'checkout', ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).bind(session.id, code, item.product, item.colour, item.size, item.variantId, item.price, accountId, ...attribution(body)).run();
  }
  return json(reply);
}

// POST /api/stripe/webhook
export async function stripeWebhook(request, env, ctx) {
  const payload = await request.text();
  const ok = await verifyStripeSignature(payload, request.headers.get('stripe-signature'), env.STRIPE_WEBHOOK_SECRET);
  if (!ok) return json({ error: 'Bad signature.' }, 400);
  const event = JSON.parse(payload);
  if (event.type === 'charge.refunded') return refunded(env, event.data.object);
  if (!['checkout.session.completed', 'checkout.session.async_payment_succeeded'].includes(event.type)) return json({ received: true });
  const session = event.data.object;
  if (session.payment_status !== 'paid') return json({ received: true, note: 'not paid yet' });
  // The paid membership ended on Dec 19 2026 (everything is free); ignore any stray old session.
  if (session.metadata?.kind === 'membership') return json({ received: true });
  await fulfil(env, session);
  return json({ received: true });
}

// A refund made in the Stripe dashboard (full or partial): kept on the order for /stats.
// Printify is not touched: cancelling a print job stays a manual step.
async function refunded(env, charge) {
  if (charge?.payment_intent && env.DB) {
    await env.DB.prepare(
      "UPDATE orders SET refunded_amount = ?, refunded_at = datetime('now'), updated_at = datetime('now') WHERE payment_intent = ?",
    ).bind(charge.amount_refunded ?? null, charge.payment_intent).run();
  }
  return json({ received: true });
}

// Order attribution from public/js/hit.js visit(): tab, referrer, utm tags, page with the button.
function attribution(body) {
  const v = cleanVisit(body?.visit);
  return [v.tab, v.ref, v.src, v.medium, v.campaign, v.page, v.owner];
}

// Create the Printify order for a paid session. Safe to call more than once.
export async function fulfil(env, session) {
  const m = session.metadata || {};
  const fixed = String(m.design || '').startsWith('fixed:');
  const cardCode = String(m.design || '').startsWith('card:') ? m.design.slice(5) : null;
  const card = cardCode ? codePillars(cardCode.replace(/^p/, '')) : null;
  const design = fixed || cardCode ? null : parseDesign(m.design);
  const item = cardCode
    ? resolveCardPrint(String(m.product || '').replace(/^tarot-/, ''), m.region)
    : fixed
      ? resolveFixed({ design: m.design.slice(6), product: m.product, colour: m.colour, size: m.size })
      : itemFor(design, { product: m.product, colour: m.colour, size: m.size });
  const row = await env.DB.prepare('SELECT * FROM orders WHERE stripe_session_id = ?').bind(session.id).first();
  // What was really paid, and the payment id a later refund will name (for /stats).
  if (row) {
    await env.DB.prepare('UPDATE orders SET amount = COALESCE(?, amount), payment_intent = COALESCE(?, payment_intent) WHERE stripe_session_id = ?')
      .bind(session.amount_total ?? null, session.payment_intent ?? null, session.id).run();
  }
  if (row?.printify_order_id) return row;
  if (!row) {
    await env.DB.prepare(
      `INSERT INTO orders (stripe_session_id, design_code, product, colour, size, variant_id, amount, currency, status, payment_intent)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'paid', ?)`,
    ).bind(session.id, m.design || '', m.product || '', m.colour || '', m.size || '', item?.variantId ?? null, session.amount_total ?? null, session.currency || 'usd', session.payment_intent ?? null).run();
  }
  const setStatus = (status, extra = {}) => env.DB.prepare(
    `UPDATE orders SET status = ?, printify_order_id = COALESCE(?, printify_order_id), error = ?, updated_at = datetime('now') WHERE stripe_session_id = ?`,
  ).bind(status, extra.printifyId ?? null, extra.error ?? null, session.id).run();

  // Thank the buyer once, whatever happens with Printify next.
  if (item && (design || fixed || card)) await confirmToBuyer(env, session, item, design, fixed, card && { pillars: card, code: cardCode }).catch((e) => console.error('order confirmation', e));

  if ((!design && !fixed && !card) || !item) {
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
  const imageUrl = card ? cardPrintUrl(env, item.print, cardCode) : fixed ? `${env.SITE_URL}${item.file}` : printUrl(env, item, design.code);
  const notice = {
    product: card ? `Day Master card · ${item.title} (personalised)` : fixed ? `${item.title} (shop)` : `${item.title} (personalised)`,
    design: card
      ? `${cardLabel(card)} · ${pillarsText(card)}`
      : fixed
        ? `${item.designLabel || item.design}${item.designZh ? ` ${item.designZh}` : ''}`
        : designText(design),
    imageUrl,
    // Light ink (black tee, black journal) needs a dark backdrop to be seen in the email.
    imageBg: card ? '#FFFFFF' : item.paper || (/^#[cdef]/i.test(item.ink || '') ? '#1E1E1E' : '#FFFFFF'),
    amount: session.amount_total,
    currency: session.currency,
    country: (shipping?.address || cust.address || {}).country,
    customer: [shipping?.name || cust.name, cust.email].filter(Boolean).join(', '),
    sessionId: session.id,
  };
  try {
    const order = await createOrder(env, buildOrder({
      externalId: session.id,
      item,
      imageUrl,
      shipping: { name: shipping?.name || cust.name, address: shipping?.address || cust.address || {} },
      email: cust.email,
      phone: cust.phone,
    }));
    // Record the Printify order straight away, so a retried webhook can never place it twice.
    await setStatus('on_hold', { printifyId: order.id });
    let status = 'on_hold';
    let mailStatus = 'on_hold';
    let sendError = null;
    if (env.PRINTIFY_SEND_TO_PRODUCTION === 'true') {
      try {
        await sendToProduction(env, order.id);
        status = mailStatus = 'in_production';
        await setStatus(status, { printifyId: order.id });
      } catch (err) {
        // The order exists On hold; the owner approves it by hand.
        mailStatus = 'send_failed';
        sendError = String(err.message).slice(0, 300);
        await setStatus('on_hold', { printifyId: order.id, error: String(err.message).slice(0, 1000) });
      }
    }
    await sendOrderEmail(env, { ...notice, status: mailStatus, printifyId: order.id, error: sendError || undefined });
    return { ...row, printify_order_id: order.id, status };
  } catch (err) {
    await setStatus('printify_failed', { error: String(err.message).slice(0, 1000) });
    // Tell the owner once; Stripe retries the webhook and later failures stay quiet.
    if (row?.status !== 'printify_failed') await sendOrderEmail(env, { ...notice, status: 'failed', error: String(err.message).slice(0, 300) });
    throw err; // 500, so Stripe retries the webhook
  }
}

async function confirmToBuyer(env, session, item, design, fixed, card = null) {
  const cust = session.customer_details || {};
  if (!cust.email || !env.RESEND_API_KEY || !env.EMAIL_FROM) return;
  const claim = await env.DB.prepare(
    "UPDATE orders SET confirm_sent_at = datetime('now') WHERE stripe_session_id = ? AND confirm_sent_at IS NULL",
  ).bind(session.id).run();
  if (!claim.meta?.changes) return;
  const shipping = session.collected_information?.shipping_details || session.shipping_details;
  const site = env.SITE_URL.replace(/\/$/, '');
  const name = shipping?.name || cust.name || '';
  const mail = orderConfirmEmail(site, {
    product: card ? `Day Master card · ${item.title}` : fixed ? `${item.designLabel || item.design}${item.designZh ? ` ${item.designZh}` : ''} · ${item.title}` : `${lineName(design)} · ${item.title}`,
    design: card ? `${cardLabel(card.pillars)} · ${pillarsText(card.pillars)}` : fixed ? (item.description || item.designLabel || item.design) : designText(design),
    imageUrl: card ? `${site}/api/card/print/v${CARD_VERSION}/${item.print}/${card.code}.png?preview=1` : fixed ? `${site}${item.file}` : printUrl(env, item, design.code),
    imageBg: card ? '#FFFFFF' : item.paper || (/^#[cdef]/i.test(item.ink || '') ? '#1E1E1E' : '#FFFFFF'),
    amount: session.amount_total,
    currency: session.currency,
    shipName: shipping?.name,
    shipAddress: shipping?.address,
    ref: `FP-${session.id.slice(-8).toUpperCase()}`,
    firstName: name.split(/\s+/)[0],
  });
  try {
    await sendConfirm(env, cust.email, mail, 'order');
  } catch (err) {
    await env.DB.prepare('UPDATE orders SET confirm_sent_at = NULL WHERE stripe_session_id = ?').bind(session.id).run();
    throw err;
  }
}
