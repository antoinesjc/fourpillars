import { computeChart, ChartInputError } from './bazi.js';
import { buildReading } from './reading.js';
import { designCode, DESIGN_VERSION } from './design/layout.js';
import { publicCatalog } from './shop/catalog.js';
import { fixedCatalog } from './shop/fixed.js';
import { designPreview, designPrint, productMockup, checkout, stripeWebhook } from './shop/routes.js';
import { search, resolvePlace } from './places.js';
import { sendWelcome } from './email.js';
import { runSeries, runCards, CARDS_CRON } from './series.js';
import { stats } from './stats.js';
import { resendWebhook } from './email-log.js';
import { cardRoutes } from './card/routes.js';
import { accountRoutes, accountsExport, subscribersExport, runForecasts } from './account.js';

const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
});

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const STEMS = '甲乙丙丁戊己庚辛壬癸';
const ANIMALS = ['rat', 'ox', 'tiger', 'rabbit', 'dragon', 'snake', 'horse', 'goat', 'monkey', 'rooster', 'dog', 'pig'];

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    try {
      if (url.pathname === '/api/reading' && request.method === 'GET') return await reading(url, env, ctx);
      if (url.pathname === '/api/places' && request.method === 'GET') return await places(url, env);
      if (url.pathname === '/api/subscribe' && request.method === 'POST') return await subscribe(request, env, ctx);
      if (url.pathname === '/api/interest' && request.method === 'POST') return await interest(request, env);
      if (url.pathname === '/api/hit' && request.method === 'POST') return await hit(request, env, ctx);
      if (url.pathname === '/api/unsubscribe') return await unsubscribe(url, env);
      if (url.pathname === '/api/design/preview.svg' && request.method === 'GET') return await designPreview(request, url, ctx);
      if (url.pathname.startsWith('/api/mockup/') && request.method === 'GET') return await productMockup(request, url, ctx);
      if (url.pathname.startsWith('/api/design/print/') && request.method === 'GET') return await designPrint(request, url, ctx);
      if (url.pathname === '/api/shop' && request.method === 'GET') return json({ ...fixedCatalog(), open: Boolean(env.STRIPE_SECRET_KEY) });
      if (url.pathname === '/api/checkout' && request.method === 'POST') return await checkout(request, env);
      if (url.pathname === '/api/stripe/webhook' && request.method === 'POST') return await stripeWebhook(request, env, ctx);
      if (url.pathname === '/api/resend/webhook' && request.method === 'POST') return await resendWebhook(request, env);
      if (url.pathname.startsWith('/api/account/')) return await accountRoutes(request, env, ctx, url);
      if (url.pathname.startsWith('/api/card/')) return await cardRoutes(request, url, env, ctx);
      if (url.pathname === '/api/admin/accounts.csv' && request.method === 'GET') return await accountsExport(url, env);
      if (url.pathname === '/api/admin/subscribers.csv' && request.method === 'GET') return await subscribersExport(url, env);
      if (url.pathname.startsWith('/api/')) return json({ error: 'Not found' }, 404);
      if (url.pathname === '/stats') return await stats(url, env);
    } catch (err) {
      console.error(err);
      return json({ error: 'Something went wrong. Please try again.' }, 500);
    }
    // Product pages share one HTML file; the script reads the slug from the path.
    if (url.pathname.startsWith('/shop/')) return env.ASSETS.fetch(new Request(new URL('/product', url), request));
    return env.ASSETS.fetch(request);
  },

  // Hourly cron (wrangler.jsonc): follow-up emails of the welcome series and the members' Sunday forecast.
  async scheduled(event, env, ctx) {
    // Every 10 minutes: the one-off "Which card are you?" email, nothing else.
    if (event.cron === CARDS_CRON) {
      ctx.waitUntil(runCards(env).then((n) => console.log('cards', n)).catch((e) => console.error('cards run failed', e)));
      return;
    }
    ctx.waitUntil(runSeries(env).then((r) => console.log('series', r)).catch((e) => console.error('series run failed', e)));
    // Members' weekly forecast, Sunday 08:00 in each member's time zone (src/account.js).
    ctx.waitUntil(runForecasts(env).then((r) => console.log('forecasts', r)).catch((e) => console.error('forecast run failed', e)));
  },
};

async function places(url, env) {
  const q = (url.searchParams.get('q') || '').slice(0, 80);
  const found = q.trim().length >= 2 ? await search(env, q, 8) : [];
  return new Response(JSON.stringify(found.map((p) => p.label)), {
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=86400' },
  });
}

async function reading(url, env, ctx) {
  const q = url.searchParams;
  let timeZone = q.get('tz') || null;
  let longitude = q.has('lon') ? Number(q.get('lon')) : null;
  let place = q.get('place');
  if (place) {
    const city = await resolvePlace(env, place.slice(0, 120));
    if (!city) return json({ error: `We could not find "${place.slice(0, 60)}". Try the nearest larger town, or pick a time zone under More options.` }, 400);
    place = city.label;
    timeZone = city.timeZone;
    longitude = city.longitude;
  }
  let chart;
  try {
    chart = computeChart({
      date: q.get('date'), time: q.get('time') || null, timeZone,
      longitude: Number.isFinite(longitude) ? longitude : null,
      trueSolarTime: q.get('solar') === '1',
    });
  } catch (err) {
    if (err instanceof ChartInputError) return json({ error: err.message }, 400);
    throw err;
  }
  // Anonymous count for /stats. The site owner's own browser (owner=1) is left out;
  // repeat=1 marks a recalculation or reload in a tab that already had a reading.
  if (env.DB && q.get('owner') !== '1') {
    ctx.waitUntil(env.DB.prepare('INSERT INTO readings (animal, day_master, has_time, has_place, repeat) VALUES (?, ?, ?, ?, ?)')
      .bind(chart.animal, chart.dayMaster.stem, chart.input.time ? 1 : 0, timeZone ? 1 : 0, q.get('again') === '1' ? 1 : 0)
      .run().catch((e) => console.error(e)));
  }
  const collection = { code: designCode(chart.pillars), v: DESIGN_VERSION, animal: chart.animal, products: publicCatalog(), open: Boolean(env.STRIPE_SECRET_KEY) };
  return json({ chart, reading: buildReading(chart), collection, place: place || null });
}

async function readBody(request) {
  const type = request.headers.get('content-type') || '';
  if (type.includes('application/json')) return request.json();
  return Object.fromEntries(await request.formData());
}

async function subscribe(request, env, ctx) {
  const body = await readBody(request);
  if (body.website) return json({ ok: true }); // honeypot: bots fill every field
  const email = String(body.email || '').trim().toLowerCase();
  if (!EMAIL_RE.test(email) || email.length > 254) return json({ error: 'Please enter a valid email address.' }, 400);
  if (!body.consent || body.consent === 'false') return json({ error: 'Please tick the box so we can email you.' }, 400);
  const source = ['waitlist', 'reading', 'merch'].includes(body.source) ? body.source : 'waitlist';
  const animal = ANIMALS.includes(body.animal) ? body.animal : null;
  const dayMaster = body.dayMaster && STEMS.includes(body.dayMaster) && body.dayMaster.length === 1 ? body.dayMaster : null;
  const token = crypto.randomUUID().replaceAll('-', '');

  const row = await env.DB.prepare(
    `INSERT INTO subscribers (email, source, animal, day_master, consent_at, unsubscribe_token)
     VALUES (?, ?, ?, ?, datetime('now'), ?)
     ON CONFLICT(email) DO UPDATE SET
       animal = COALESCE(excluded.animal, subscribers.animal),
       day_master = COALESCE(excluded.day_master, subscribers.day_master),
       unsubscribed_at = NULL
     RETURNING id, unsubscribe_token, welcome_sent_at`,
  ).bind(email, source, animal, dayMaster, token).first();

  if (!row.welcome_sent_at && env.RESEND_API_KEY && env.EMAIL_FROM) {
    ctx.waitUntil(sendWelcome(env, { email, token: row.unsubscribe_token })
      .then(() => env.DB.prepare("UPDATE subscribers SET welcome_sent_at = datetime('now') WHERE id = ?").bind(row.id).run())
      .catch((e) => console.error('welcome email failed', e)));
  }
  return json({ ok: true });
}

async function interest(request, env) {
  const body = await readBody(request);
  const productId = String(body.productId || '').slice(0, 80);
  if (!productId) return json({ error: 'Missing product.' }, 400);
  const animal = ANIMALS.includes(body.animal) ? body.animal : null;
  const dayMaster = body.dayMaster && STEMS.includes(body.dayMaster) && body.dayMaster.length === 1 ? body.dayMaster : null;
  await env.DB.prepare('INSERT INTO merch_interest (product_id, animal, day_master) VALUES (?, ?, ?)')
    .bind(productId, animal, dayMaster).run();
  return json({ ok: true });
}

// Anonymous page view or merch click from public/js/hit.js, for /stats.
const HIT_KINDS = ['view', 'pick', 'buy', 'card'];
async function hit(request, env, ctx) {
  const body = await request.json().catch(() => ({}));
  const kind = HIT_KINDS.includes(body.kind) ? body.kind : null;
  const path = typeof body.path === 'string' && /^\/[\w\-/.]{0,100}$/.test(body.path) ? body.path : null;
  if (!kind || !path || !env.DB) return new Response(null, { status: 204 });
  const label = typeof body.label === 'string' && /^[\w-]{1,60}$/.test(body.label) ? body.label : null;
  const ref = typeof body.ref === 'string' && /^[a-z0-9.-]{1,80}$/i.test(body.ref) ? body.ref.toLowerCase() : null;
  ctx.waitUntil(env.DB.prepare('INSERT INTO events (kind, path, label, entry, ref) VALUES (?, ?, ?, ?, ?)')
    .bind(kind, path, label, kind === 'view' && body.entry ? 1 : 0, ref).run().catch((e) => console.error(e)));
  return new Response(null, { status: 204 });
}

async function unsubscribe(url, env) {
  const token = url.searchParams.get('token') || '';
  if (/^[a-f0-9]{32}$/.test(token)) {
    await env.DB.prepare("UPDATE subscribers SET unsubscribed_at = datetime('now') WHERE unsubscribe_token = ? AND unsubscribed_at IS NULL")
      .bind(token).run();
  }
  return Response.redirect(new URL('/unsubscribed', url).toString(), 303);
}
