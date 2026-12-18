// Accounts: free sign-up by emailed link (no passwords), a saved chart, merch orders, and the
// paid membership ($5/month subscription or $37 lifetime) that unlocks the Sunday forecast email.
//
// Sign-in: POST /api/account/start emails a 6-digit code (10 minutes, 5 tries). Typing it on the
// page (POST /api/account/code) creates the account on first use and sets a 90-day session cookie.
// Only SHA-256 hashes of codes and session ids are stored. Asking for a new code cancels the old one.

import { computeChart, ChartInputError } from './bazi.js';
import { resolvePlace } from './places.js';
import { designCode, DESIGN_VERSION } from './design/layout.js';
import { publicCatalog } from './shop/catalog.js';
import { weekForecast, teaser, mondayOf, nextMonday, fmtWeek } from './forecast.js';
import { sendEmail, sendWelcome } from './email.js';
import { signInEmail, forecastEmail } from './account-email.js';
import { membershipConfirmEmail, sendConfirm } from './confirm-email.js';
import { stripe, openCheckout } from './shop/stripe.js';
import { favourable } from './lucky.js';
import { luckPillars, luckPreview } from './luck.js';
import { board, publicBoard, incomingInvites, peopleRoutes, invitePreview, deleteStatements, BOARD_MAX, INVITES_PER_MONTH, RELATIONS } from './people.js';

export const PLANS = {
  monthly: { amount: 500, lookupKey: 'fp_membership_monthly_v1', name: 'Four Pillars Membership (monthly)', recurring: { interval: 'month' } },
  lifetime: { amount: 3700, lookupKey: 'fp_membership_lifetime_v1', name: 'Four Pillars Membership (lifetime)' },
};
const COOKIE = 'fp_session';
const SESSION_DAYS = 90;
const CODE_MINUTES = 10;
const CODE_TRIES = 5;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), {
  status,
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
});

// --- small helpers ----------------------------------------------------------------------

export function randomHex(bytes = 32) {
  const a = crypto.getRandomValues(new Uint8Array(bytes));
  return [...a].map((b) => b.toString(16).padStart(2, '0')).join('');
}
export async function sha256(s) {
  const d = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
  return [...d].map((b) => b.toString(16).padStart(2, '0')).join('');
}
export function cookies(request) {
  const out = {};
  for (const part of (request.headers.get('cookie') || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = part.slice(i + 1).trim();
  }
  return out;
}
const sessionCookies = (id, maxAge) => [
  `${COOKIE}=${id}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`,
  // Not secret: lets the static pages show "my account" instead of "create account".
  `fp_in=${maxAge ? 1 : ''}; Path=/; Secure; SameSite=Lax; Max-Age=${maxAge}`,
];

// Requests that change something must come from our own pages (the session cookie is SameSite=Lax,
// this is a second check).
function sameOrigin(request, env) {
  const origin = request.headers.get('origin');
  if (!origin) return true; // older browsers on same-origin fetch; the cookie is SameSite=Lax anyway
  try { return new URL(origin).host === new URL(request.url).host || new URL(origin).host === new URL(env.SITE_URL).host; } catch { return false; }
}

/** The signed-in account for this request, or null. */
export async function currentAccount(request, env) {
  const id = cookies(request)[COOKIE];
  if (!id || !/^[a-f0-9]{64}$/.test(id) || !env.DB) return null;
  return env.DB.prepare(
    `SELECT a.* FROM sessions s JOIN accounts a ON a.id = s.account_id
     WHERE s.id_hash = ? AND s.expires_at > datetime('now')`,
  ).bind(await sha256(id)).first();
}

// Turn birth details from a form into what we store, checking them with the chart engine.
export async function birthFields(env, input) {
  const date = String(input.date || '').trim();
  if (!date) return null;
  let timeZone = input.tz ? String(input.tz) : null;
  let longitude = null;
  let place = input.place ? String(input.place).slice(0, 120) : null;
  if (place) {
    const city = await resolvePlace(env, place);
    if (!city) throw new ChartInputError(`We could not find "${place.slice(0, 60)}". Try the nearest larger town.`);
    place = city.label;
    timeZone = city.timeZone;
    longitude = city.longitude;
  }
  const time = input.time ? String(input.time) : null;
  const solar = input.solar === true || input.solar === '1' || input.solar === 1;
  const chart = computeChart({ date, time, timeZone, longitude, trueSolarTime: solar });
  return {
    birth_date: date, birth_time: chart.input.time, birth_place: place, birth_tz: timeZone,
    birth_lon: longitude, true_solar: chart.input.trueSolarTime ? 1 : 0, design_code: designCode(chart.pillars),
  };
}

export function chartOf(acc) {
  if (!acc?.birth_date) return null;
  return computeChart({
    date: acc.birth_date, time: acc.birth_time, timeZone: acc.birth_tz,
    longitude: acc.birth_lon ?? null, trueSolarTime: Boolean(acc.true_solar),
  });
}

/** Membership that currently unlocks the weekly forecast. */
// member_status 'comp' = free lifetime access given by hand (e.g. the owner); left out of counts and revenue.
export function isMember(acc, now = Date.now()) {
  if (!acc?.plan) return false;
  if (acc.plan === 'lifetime') return acc.member_status !== 'refunded';
  if (['active', 'trialing', 'past_due'].includes(acc.member_status)) return true;
  // Cancelled at period end: keep access until the paid month runs out.
  return Boolean(acc.member_until && Date.parse(`${acc.member_until.replace(' ', 'T')}Z`) > now);
}

/** Today's date (YYYY-MM-DD) and hour in a time zone. */
export function localNow(timeZone, now = Date.now()) {
  let tz = timeZone;
  try { new Intl.DateTimeFormat('en-US', { timeZone: tz }); } catch { tz = 'UTC'; }
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
    timeZone: tz || 'UTC', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', weekday: 'short',
  }).formatToParts(new Date(now)).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour) % 24, weekday: p.weekday };
}

/** The week to show: this week, or from Sunday on, the week the Sunday email is about. */
export function currentWeek(acc, now = Date.now()) {
  const local = localNow(acc.forecast_tz || acc.birth_tz || 'UTC', now);
  return local.weekday === 'Sun' ? nextMonday(local.date) : mondayOf(local.date);
}

// --- routes -----------------------------------------------------------------------------

export async function accountRoutes(request, env, ctx, url) {
  const path = url.pathname.slice('/api/account'.length) || '/';
  const m = request.method;
  if (m === 'POST' && !sameOrigin(request, env)) return json({ error: 'Bad origin.' }, 403);
  if (path === '/start' && m === 'POST') return start(request, env, ctx);
  if (path === '/code' && m === 'POST') return verifyCode(request, env, ctx);
  if (path === '/verify' && m === 'GET') return verify(url, env, ctx);
  if (path === '/stop-weekly' && m === 'GET') return stopWeekly(url, env);
  if (path === '/invite' && m === 'GET') return invitePreview(url, env);

  const acc = await currentAccount(request, env);
  if (path === '/me' && m === 'GET') return acc ? json(await me(env, acc, url)) : json({ signedIn: false });
  if (!acc) return json({ error: 'Please sign in again.', signedIn: false }, 401);
  if (path === '/update' && m === 'POST') return update(request, env, acc);
  if (path === '/logout' && m === 'POST') return logout(request, env);
  if (path === '/delete' && m === 'POST') return remove(env, acc);
  // A Stripe problem (e.g. a key without the needed permissions) shows a polite message, not an error page.
  const stripeSafe = (fn) => fn().catch((e) => {
    console.error('membership stripe error', e);
    return json({ error: 'Memberships are being set up and open very soon. Please try again later.' }, 503);
  });
  if (path === '/membership' && m === 'POST') return stripeSafe(() => membershipCheckout(request, env, acc));
  if (path === '/portal' && m === 'POST') return stripeSafe(() => portal(env, acc));
  if (path === '/forecast' && m === 'GET') return pastForecast(url, env, acc);
  const ppl = await peopleRoutes(path, m, request, env, acc, url, ctx, chartOf, isMember(acc));
  if (ppl) return ppl;
  return json({ error: 'Not found' }, 404);
}

// POST /api/account/start { email, name?, birth?: { date, time, place, tz, solar }, plan? }
async function start(request, env, ctx) {
  const body = await request.json().catch(() => ({}));
  if (body.website) return json({ ok: true }); // honeypot
  const email = String(body.email || '').trim().toLowerCase();
  if (!EMAIL_RE.test(email) || email.length > 254) return json({ error: 'Please enter a valid email address.' }, 400);
  if (!env.RESEND_API_KEY || !env.EMAIL_FROM) return json({ error: 'Accounts open very soon. Please try again later.' }, 503);

  // At most 3 codes per email per hour (the email provider has a daily cap).
  const recent = await env.DB.prepare("SELECT COUNT(*) AS n FROM login_tokens WHERE email = ? AND created_at > datetime('now', '-1 hour')").bind(email).first();
  if (recent.n >= 3) return json({ error: 'We already sent you a few codes. Please check your inbox (and spam), or try again in an hour.' }, 429);

  const payload = {};
  if (body.name) payload.name = String(body.name).trim().slice(0, 60);
  if (PLANS[body.plan]) payload.plan = body.plan;
  if (body.forecastTz) payload.forecastTz = String(body.forecastTz).slice(0, 60);
  if (body.birth?.date) {
    try { payload.birth = await birthFields(env, body.birth); } catch (err) {
      if (err instanceof ChartInputError) return json({ error: err.message }, 400);
      throw err;
    }
  }
  const code = randomCode();
  await env.DB.batch([
    env.DB.prepare("UPDATE login_tokens SET used_at = datetime('now') WHERE email = ? AND used_at IS NULL").bind(email),
    env.DB.prepare(`INSERT INTO login_tokens (token_hash, email, payload, expires_at) VALUES (?, ?, ?, datetime('now', '+${CODE_MINUTES} minutes'))`)
      .bind(await codeHash(email, code), email, JSON.stringify(payload)),
  ]);
  const exists = await env.DB.prepare('SELECT id FROM accounts WHERE email = ?').bind(email).first();
  const site = env.SITE_URL.replace(/\/$/, '');
  const mail = signInEmail({ site, code, isNew: !exists });
  await sendEmail(env, { to: email, ...mail, kind: 'signin' });
  return json({ ok: true, isNew: !exists });
}

export function randomCode() {
  // Uniform 000000-999999 (rejects the top sliver of 2^32 so no number is more likely).
  const a = new Uint32Array(1);
  do crypto.getRandomValues(a); while (a[0] >= 4294000000);
  return String(a[0] % 1000000).padStart(6, '0');
}
const codeHash = (email, code) => sha256(`code:${email}:${code}`);

// POST /api/account/code { email, code } -> { ok, next } and the session cookies.
async function verifyCode(request, env, ctx) {
  const body = await request.json().catch(() => ({}));
  const email = String(body.email || '').trim().toLowerCase();
  const code = String(body.code || '').replace(/\D/g, '');
  const again = 'Enter your email again for a new code.';
  const row = await env.DB.prepare(
    `SELECT token_hash, email, payload, attempts FROM login_tokens
     WHERE email = ? AND used_at IS NULL AND expires_at > datetime('now') ORDER BY created_at DESC LIMIT 1`,
  ).bind(email).first();
  if (!row) return json({ error: `That code has expired. ${again}`, expired: true }, 400);
  if (row.attempts >= CODE_TRIES) return json({ error: `Too many wrong tries. ${again}`, expired: true }, 429);
  if (code.length !== 6 || (await codeHash(email, code)) !== row.token_hash) {
    const used = await env.DB.prepare('UPDATE login_tokens SET attempts = attempts + 1 WHERE token_hash = ? RETURNING attempts').bind(row.token_hash).first();
    const left = CODE_TRIES - (used?.attempts ?? CODE_TRIES);
    if (left <= 0) return json({ error: `Too many wrong tries. ${again}`, expired: true }, 429);
    return json({ error: `That code is not right. ${left} ${left === 1 ? 'try' : 'tries'} left.` }, 400);
  }
  const claimed = await env.DB.prepare(
    "UPDATE login_tokens SET used_at = datetime('now') WHERE token_hash = ? AND used_at IS NULL RETURNING email, payload",
  ).bind(row.token_hash).first();
  if (!claimed) return json({ error: `That code was already used. ${again}`, expired: true }, 400);
  const { sid, payload } = await signIn(env, claimed, ctx);
  const headers = new Headers({ 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  for (const c of sessionCookies(sid, SESSION_DAYS * 86400)) headers.append('set-cookie', c);
  return new Response(JSON.stringify({ ok: true, next: `/account${payload.plan ? `?plan=${payload.plan}` : '?welcome=1'}` }), { headers });
}

// GET /api/account/verify?token=... (links emailed before sign-in codes; they expire within 30 minutes)
async function verify(url, env, ctx) {
  const site = env.SITE_URL.replace(/\/$/, '');
  const token = url.searchParams.get('token') || '';
  const fail = (why) => Response.redirect(`${site}/account?link=${why}`, 303);
  if (!/^[a-f0-9]{64}$/.test(token)) return fail('invalid');
  const hash = await sha256(token);
  const row = await env.DB.prepare(
    `UPDATE login_tokens SET used_at = datetime('now')
     WHERE token_hash = ? AND used_at IS NULL AND expires_at > datetime('now') RETURNING email, payload`,
  ).bind(hash).first();
  if (!row) return fail('expired');
  const { sid, payload } = await signIn(env, row, ctx);
  const headers = new Headers({ location: `${site}/account${payload.plan ? `?plan=${payload.plan}` : '?welcome=1'}`, 'cache-control': 'no-store' });
  for (const c of sessionCookies(sid, SESSION_DAYS * 86400)) headers.append('set-cookie', c);
  return new Response(null, { status: 303, headers });
}

// Creates the account on first sign-in, applies what was typed on the sign-up form, opens a session.
async function signIn(env, row, ctx) {
  const payload = JSON.parse(row.payload || '{}');

  let acc = await env.DB.prepare('SELECT * FROM accounts WHERE email = ?').bind(row.email).first();
  const isNew = !acc;
  if (isNew) {
    acc = await env.DB.prepare('INSERT INTO accounts (email, email_token) VALUES (?, ?) RETURNING *').bind(row.email, randomHex(16)).first();
  }
  const b = payload.birth;
  const sets = ["last_login_at = datetime('now')", "updated_at = datetime('now')"];
  const vals = [];
  if (payload.name) { sets.push('name = ?'); vals.push(payload.name); }
  if (b) {
    sets.push('birth_date = ?, birth_time = ?, birth_place = ?, birth_tz = ?, birth_lon = ?, true_solar = ?, design_code = ?');
    vals.push(b.birth_date, b.birth_time, b.birth_place, b.birth_tz, b.birth_lon, b.true_solar, b.design_code);
  }
  const ftz = payload.forecastTz || b?.birth_tz;
  if (ftz && !acc.forecast_tz) { sets.push('forecast_tz = ?'); vals.push(ftz); }
  await env.DB.prepare(`UPDATE accounts SET ${sets.join(', ')} WHERE id = ?`).bind(...vals, acc.id).run();

  // Every new account joins the email list (the sign-up form says so) and gets the welcome series.
  // Someone already on the list keeps their state: an earlier unsubscribe is respected.
  if (isNew) {
    const sub = await env.DB.prepare(
      `INSERT INTO subscribers (email, source, consent_at, unsubscribe_token) VALUES (?, 'account', datetime('now'), ?)
       ON CONFLICT(email) DO NOTHING RETURNING id, unsubscribe_token`,
    ).bind(row.email, randomHex(16)).first();
    if (sub && env.RESEND_API_KEY && env.EMAIL_FROM) {
      const send = sendWelcome(env, { email: row.email, token: sub.unsubscribe_token })
        .then(() => env.DB.prepare("UPDATE subscribers SET welcome_sent_at = datetime('now') WHERE id = ?").bind(sub.id).run())
        .catch((e) => console.error('welcome email failed', e));
      if (ctx?.waitUntil) ctx.waitUntil(send); else await send;
    }
  }

  const sid = randomHex(32);
  await env.DB.prepare(`INSERT INTO sessions (id_hash, account_id, expires_at) VALUES (?, ?, datetime('now', '+${SESSION_DAYS} days'))`)
    .bind(await sha256(sid), acc.id).run();
  return { sid, payload };
}

async function logout(request, env) {
  const id = cookies(request)[COOKIE];
  if (id && /^[a-f0-9]{64}$/.test(id)) await env.DB.prepare('DELETE FROM sessions WHERE id_hash = ?').bind(await sha256(id)).run();
  const headers = new Headers({ 'content-type': 'application/json', 'cache-control': 'no-store' });
  for (const c of sessionCookies('', 0)) headers.append('set-cookie', c);
  return new Response('{"ok":true}', { headers });
}

// GET /api/account/me
async function me(env, acc, url) {
  // Just back from Stripe: make sure the membership shows even if the webhook is still on its way.
  if (url.searchParams.get('check') === '1' && !isMember(acc) && env.STRIPE_SECRET_KEY) {
    acc = (await syncFromStripe(env, acc).catch((e) => { console.error(e); return null; })) || acc;
  }
  const chart = chartOf(acc);
  const member = isMember(acc);
  const site = env.SITE_URL.replace(/\/$/, '');
  let week = null;
  if (chart) {
    const f = weekForecast(chart, currentWeek(acc));
    week = member ? f : teaser(f);
  }
  const { results: orders } = await env.DB.prepare(
    `SELECT product, colour, size, design_code, amount, currency, status, created_at FROM orders
     WHERE account_id = ? AND status NOT IN ('checkout') ORDER BY id DESC LIMIT 50`,
  ).bind(acc.id).all();
  const past = [];
  if (member && chart) {
    let mon = currentWeek(acc);
    const since = (acc.member_since || acc.created_at || '').slice(0, 10);
    for (let i = 0; i < 8; i++) {
      mon = new Date(Date.parse(`${mon}T00:00:00Z`) - 7 * 86400000).toISOString().slice(0, 10);
      if (since && mon < mondayOf(since)) break;
      past.push({ monday: mon, label: fmtWeek(mon) });
    }
  }
  return {
    signedIn: true,
    email: acc.email,
    name: acc.name,
    birth: acc.birth_date ? { date: acc.birth_date, time: acc.birth_time, place: acc.birth_place, tz: acc.birth_tz, solar: Boolean(acc.true_solar) } : null,
    chart,
    designCode: acc.design_code,
    // The pieces made from this chart (same shape as /api/reading's collection).
    collection: chart && acc.design_code ? { code: acc.design_code, v: DESIGN_VERSION, animal: chart.animal, products: publicCatalog(), open: Boolean(env.STRIPE_SECRET_KEY) } : null,
    // Without a chart of their own, the catalogue still comes for gifts to people on the board.
    shop: chart && acc.design_code ? null : { v: DESIGN_VERSION, products: publicCatalog(), open: Boolean(env.STRIPE_SECRET_KEY) },
    week,
    past,
    weekly: Boolean(acc.weekly),
    news: await onList(env, acc.email),
    forecastTz: acc.forecast_tz || acc.birth_tz || null,
    membership: {
      member,
      plan: acc.plan,
      status: acc.member_status,
      since: acc.member_since,
      until: acc.member_until,
      cancelAtPeriodEnd: Boolean(acc.cancel_at_period_end),
      canManage: Boolean(acc.stripe_customer_id && acc.plan === 'monthly'),
      prices: { monthly: PLANS.monthly.amount, lifetime: PLANS.lifetime.amount },
      open: Boolean(env.STRIPE_SECRET_KEY),
    },
    orders,
    site,
    lucky: chart ? favourable(chart) : null,
    // Luck pillars need sex at birth (their direction). Members get the full reading, others a preview.
    luck: chart && acc.sex ? (member ? luckPillars(chart, acc.sex) : luckPreview(chart, acc.sex)) : null,
    people: publicBoard(await board(env, acc, chart)),
    invites: await incomingInvites(env, acc),
    peopleLimits: { board: BOARD_MAX, invitesPerMonth: INVITES_PER_MONTH, invitesLeft: await invitesLeft(env, acc) },
    relations: RELATIONS,
  };
}

async function invitesLeft(env, acc) {
  const r = await env.DB.prepare("SELECT COUNT(*) AS n FROM links WHERE inviter_id = ? AND created_at > datetime('now', '-30 days')").bind(acc.id).first();
  return Math.max(0, INVITES_PER_MONTH - r.n);
}

const onList = async (env, email) => Boolean(await env.DB.prepare(
  'SELECT 1 AS y FROM subscribers WHERE email = ? AND unsubscribed_at IS NULL',
).bind(email).first());

// The "Four Pillars letter" toggle on the account page: the same list the unsubscribe links use.
export async function setNews(env, email, on) {
  if (on) {
    await env.DB.prepare(
      `INSERT INTO subscribers (email, source, consent_at, unsubscribe_token) VALUES (?, 'account', datetime('now'), ?)
       ON CONFLICT(email) DO UPDATE SET unsubscribed_at = NULL, consent_at = datetime('now')`,
    ).bind(email, randomHex(16)).run();
  } else {
    await env.DB.prepare("UPDATE subscribers SET unsubscribed_at = datetime('now') WHERE email = ? AND unsubscribed_at IS NULL").bind(email).run();
  }
}

// POST /api/account/update { name?, weekly?, news?, forecastTz?, birth?, sex? }
async function update(request, env, acc) {
  const body = await request.json().catch(() => ({}));
  const sets = ["updated_at = datetime('now')"];
  const vals = [];
  if (typeof body.name === 'string') { sets.push('name = ?'); vals.push(body.name.trim().slice(0, 60) || null); }
  if (body.sex === 'm' || body.sex === 'f') { sets.push('sex = ?'); vals.push(body.sex); }
  if (typeof body.weekly === 'boolean') { sets.push('weekly = ?'); vals.push(body.weekly ? 1 : 0); }
  if (typeof body.forecastTz === 'string' && body.forecastTz) {
    try { new Intl.DateTimeFormat('en-US', { timeZone: body.forecastTz }); } catch { return json({ error: 'Unknown time zone.' }, 400); }
    sets.push('forecast_tz = ?'); vals.push(body.forecastTz);
  }
  if (body.birth) {
    let b;
    try { b = await birthFields(env, body.birth); } catch (err) {
      if (err instanceof ChartInputError) return json({ error: err.message }, 400);
      throw err;
    }
    if (!b) return json({ error: 'Please enter your birth date.' }, 400);
    sets.push('birth_date = ?, birth_time = ?, birth_place = ?, birth_tz = ?, birth_lon = ?, true_solar = ?, design_code = ?');
    vals.push(b.birth_date, b.birth_time, b.birth_place, b.birth_tz, b.birth_lon, b.true_solar, b.design_code);
    if (!acc.forecast_tz && b.birth_tz) { sets.push('forecast_tz = ?'); vals.push(b.birth_tz); }
  }
  await env.DB.prepare(`UPDATE accounts SET ${sets.join(', ')} WHERE id = ?`).bind(...vals, acc.id).run();
  if (typeof body.news === 'boolean') await setNews(env, acc.email, body.news);
  return json({ ok: true });
}

// POST /api/account/delete: the account, its birth details and sessions are deleted.
// A running monthly subscription is cancelled at Stripe first. Orders stay (needed for accounting) but are unlinked.
async function remove(env, acc) {
  if (acc.plan === 'monthly' && acc.stripe_subscription_id && ['active', 'trialing', 'past_due'].includes(acc.member_status) && env.STRIPE_SECRET_KEY) {
    await stripe(env, 'DELETE', `/subscriptions/${encodeURIComponent(acc.stripe_subscription_id)}`).catch((e) => console.error('cancel on delete', e));
  }
  await env.DB.batch([
    env.DB.prepare('DELETE FROM sessions WHERE account_id = ?').bind(acc.id),
    env.DB.prepare('UPDATE orders SET account_id = NULL WHERE account_id = ?').bind(acc.id),
    env.DB.prepare('DELETE FROM login_tokens WHERE email = ?').bind(acc.email),
    ...deleteStatements(env, acc.id),
    env.DB.prepare('DELETE FROM accounts WHERE id = ?').bind(acc.id),
  ]);
  const headers = new Headers({ 'content-type': 'application/json', 'cache-control': 'no-store' });
  for (const c of sessionCookies('', 0)) headers.append('set-cookie', c);
  return new Response('{"ok":true}', { headers });
}

// GET /api/account/stop-weekly?token=... (one-click link in the forecast email)
async function stopWeekly(url, env) {
  const token = url.searchParams.get('token') || '';
  if (/^[a-f0-9]{32}$/.test(token)) {
    await env.DB.prepare("UPDATE accounts SET weekly = 0, updated_at = datetime('now') WHERE email_token = ?").bind(token).run();
  }
  return Response.redirect(new URL('/account?stopped=1', env.SITE_URL).toString(), 303);
}

// GET /api/account/forecast?week=YYYY-MM-DD (members)
async function pastForecast(url, env, acc) {
  if (!isMember(acc)) return json({ error: 'The full weekly forecast is for members.' }, 403);
  const chart = chartOf(acc);
  if (!chart) return json({ error: 'Add your birth details first.' }, 400);
  const week = url.searchParams.get('week') || '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(week)) return json({ error: 'Bad week.' }, 400);
  return json({ week: weekForecast(chart, mondayOf(week)) });
}

// --- membership (Stripe) -------------------------------------------------------------------

const priceCache = {};
// Find the price by its lookup key, creating product and price on first use (test and live alike).
export async function planPrice(env, plan) {
  const p = PLANS[plan];
  const cacheKey = `${env.STRIPE_SECRET_KEY?.slice(0, 8)}:${plan}`;
  if (priceCache[cacheKey]) return priceCache[cacheKey];
  const found = await stripe(env, 'GET', `/prices?active=true&lookup_keys[]=${p.lookupKey}`);
  let price = found.data?.[0];
  if (!price) {
    price = await stripe(env, 'POST', '/prices', {
      params: {
        currency: 'usd', unit_amount: p.amount, lookup_key: p.lookupKey, recurring: p.recurring,
        product_data: { name: p.name, statement_descriptor: 'FOUR PILLARS' },
        metadata: { kind: 'membership', plan },
      },
      idempotencyKey: `price-${p.lookupKey}`,
    });
  }
  priceCache[cacheKey] = price.id;
  return price.id;
}

// POST /api/account/membership { plan: 'monthly' | 'lifetime', embedded? } -> { url } or { clientSecret, publishableKey }
async function membershipCheckout(request, env, acc) {
  const body = await request.json().catch(() => ({}));
  const plan = PLANS[body.plan] ? body.plan : null;
  if (!plan) return json({ error: 'Please pick monthly or lifetime.' }, 400);
  if (!env.STRIPE_SECRET_KEY) return json({ error: 'Memberships open very soon.' }, 503);
  if (!acc.birth_date) return json({ error: 'Add your birth details first: the forecast is built from your chart.' }, 400);
  if (isMember(acc) && (acc.plan === 'lifetime' || plan === 'monthly')) return json({ error: 'You are already a member.' }, 400);
  const site = env.SITE_URL.replace(/\/$/, '');
  const meta = { kind: 'membership', plan, account_id: String(acc.id) };
  const params = {
    mode: plan === 'monthly' ? 'subscription' : 'payment',
    line_items: [{ price: await planPrice(env, plan), quantity: 1 }],
    client_reference_id: String(acc.id),
    metadata: meta,
    allow_promotion_codes: true,
    success_url: `${site}/account?joined=${plan}`,
    cancel_url: `${site}/account`,
  };
  if (acc.stripe_customer_id) params.customer = acc.stripe_customer_id;
  else {
    params.customer_email = acc.email;
    if (plan === 'lifetime') params.customer_creation = 'always';
  }
  if (plan === 'monthly') params.subscription_data = { metadata: meta, description: 'Four Pillars weekly forecast' };
  else params.payment_intent_data = { metadata: meta, description: 'Four Pillars lifetime membership' };
  const { reply } = await openCheckout(env, params, { embedded: body.embedded === true });
  return json(reply);
}

// POST /api/account/portal -> { url } (Stripe's page to cancel or change card)
async function portal(env, acc) {
  if (!acc.stripe_customer_id || !env.STRIPE_SECRET_KEY) return json({ error: 'No subscription to manage.' }, 400);
  const site = env.SITE_URL.replace(/\/$/, '');
  const params = { customer: acc.stripe_customer_id, return_url: `${site}/account` };
  const mode = env.STRIPE_SECRET_KEY.includes('_live_') ? 'live' : 'test';
  let conf = await env.DB.prepare('SELECT value FROM settings WHERE key = ?').bind(`portal_config_${mode}`).first();
  if (!conf) {
    const c = await stripe(env, 'POST', '/billing_portal/configurations', {
      params: {
        business_profile: { headline: 'Four Pillars membership', privacy_policy_url: `${site}/privacy`, terms_of_service_url: `${site}/terms` },
        features: {
          subscription_cancel: { enabled: true, mode: 'at_period_end', cancellation_reason: { enabled: true, options: ['too_expensive', 'unused', 'other'] } },
          payment_method_update: { enabled: true },
          invoice_history: { enabled: true },
          customer_update: { enabled: true, allowed_updates: ['email'] },
        },
      },
    });
    await env.DB.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').bind(`portal_config_${mode}`, c.id).run();
    conf = { value: c.id };
  }
  params.configuration = conf.value;
  const s = await stripe(env, 'POST', '/billing_portal/sessions', { params });
  return json({ url: s.url });
}

const periodEnd = (sub) => sub.current_period_end ?? sub.items?.data?.[0]?.current_period_end ?? null;
const sqlTime = (unix) => (unix ? new Date(unix * 1000).toISOString().slice(0, 19).replace('T', ' ') : null);

/** Copy a subscription's state onto the account. */
export async function applySubscription(env, sub) {
  const status = sub.status === 'canceled' || sub.status === 'incomplete_expired' ? 'canceled' : sub.status;
  const until = sqlTime(sub.status === 'canceled' ? (sub.ended_at || periodEnd(sub)) : periodEnd(sub));
  await env.DB.prepare(
    `UPDATE accounts SET member_status = ?, member_until = ?, cancel_at_period_end = ?, updated_at = datetime('now')
     WHERE stripe_subscription_id = ? AND plan = 'monthly'`,
  ).bind(status, until, sub.cancel_at_period_end || sub.cancel_at ? 1 : 0, sub.id).run();
}

/** Called from the Stripe webhook for a paid membership Checkout Session. Safe to repeat. */
export async function activateMembership(env, session, ctx) {
  const m = session.metadata || {};
  const plan = PLANS[m.plan] ? m.plan : null;
  const accountId = Number(m.account_id || session.client_reference_id);
  if (!plan || !accountId) return;
  const before = await env.DB.prepare('SELECT * FROM accounts WHERE id = ?').bind(accountId).first();
  if (!before) return;
  const customer = typeof session.customer === 'string' ? session.customer : session.customer?.id || null;
  if (plan === 'lifetime') {
    // Lifetime replaces a running monthly subscription.
    if (before.plan === 'monthly' && before.stripe_subscription_id && ['active', 'trialing', 'past_due'].includes(before.member_status)) {
      await stripe(env, 'DELETE', `/subscriptions/${encodeURIComponent(before.stripe_subscription_id)}`).catch((e) => console.error('cancel monthly for lifetime', e));
    }
    await env.DB.prepare(
      `UPDATE accounts SET plan = 'lifetime', member_status = 'active', member_until = NULL, cancel_at_period_end = 0,
         member_since = COALESCE(member_since, datetime('now')), stripe_customer_id = COALESCE(?, stripe_customer_id), updated_at = datetime('now')
       WHERE id = ?`,
    ).bind(customer, accountId).run();
  } else {
    const subId = typeof session.subscription === 'string' ? session.subscription : session.subscription?.id;
    let until = null;
    if (subId) {
      const sub = await stripe(env, 'GET', `/subscriptions/${encodeURIComponent(subId)}`).catch(() => null);
      until = sub ? sqlTime(periodEnd(sub)) : null;
    }
    await env.DB.prepare(
      `UPDATE accounts SET plan = 'monthly', member_status = 'active', member_until = ?, cancel_at_period_end = 0, stripe_subscription_id = ?,
         member_since = COALESCE(member_since, datetime('now')), stripe_customer_id = COALESCE(?, stripe_customer_id), updated_at = datetime('now')
       WHERE id = ? AND (plan IS NULL OR plan = 'monthly')`,
    ).bind(until, subId, customer, accountId).run();
  }
  const acc = await env.DB.prepare('SELECT * FROM accounts WHERE id = ?').bind(accountId).first();
  // Confirmation to the buyer: new member, or monthly -> lifetime. A retried webhook finds the plan already set.
  if (acc && acc.plan === plan && (!isMember(before) || before.plan !== plan) && env.RESEND_API_KEY) {
    const site = env.SITE_URL.replace(/\/$/, '');
    const mail = membershipConfirmEmail(site, { plan, amount: session.amount_total ?? PLANS[plan].amount, currency: session.currency || 'usd', name: acc.name, upgraded: isMember(before) && before.plan === 'monthly' });
    const job = sendConfirm(env, acc.email, mail, 'membership').catch((e) => console.error('membership confirmation', e));
    if (ctx?.waitUntil) ctx.waitUntil(job); else await job;
  }
  // First forecast straight away (the rest of this week), if they have not had one this week.
  if (acc && !isMember(before)) {
    const job = sendForecast(env, acc, currentWeek(acc), true).catch((e) => console.error('first forecast', e));
    if (ctx?.waitUntil) ctx.waitUntil(job); else await job;
  }
}

// Ask Stripe directly (used right after checkout, and before each Sunday send for monthly members).
export async function syncFromStripe(env, acc) {
  if (acc.plan === 'monthly' && acc.stripe_subscription_id) {
    const sub = await stripe(env, 'GET', `/subscriptions/${encodeURIComponent(acc.stripe_subscription_id)}`);
    await applySubscription(env, sub);
  } else if (!acc.plan) {
    // Look for a membership checkout of this account completed in the last day.
    const list = await stripe(env, 'GET', `/checkout/sessions?limit=10&created[gte]=${Math.floor(Date.now() / 1000) - 86400}${acc.stripe_customer_id ? `&customer=${acc.stripe_customer_id}` : ''}`);
    const done = (list.data || []).find((s) => s.metadata?.kind === 'membership' && Number(s.metadata.account_id) === acc.id && s.status === 'complete' && s.payment_status === 'paid');
    if (done) await activateMembership(env, done);
  }
  return env.DB.prepare('SELECT * FROM accounts WHERE id = ?').bind(acc.id).first();
}

// --- the Sunday forecast ------------------------------------------------------------------

export async function sendForecast(env, acc, monday, first = false) {
  const chart = chartOf(acc);
  if (!chart || !env.RESEND_API_KEY || !env.EMAIL_FROM) return false;
  // Claim the week first so overlapping runs cannot send twice.
  const claim = await env.DB.prepare('UPDATE accounts SET last_forecast_week = ? WHERE id = ? AND (last_forecast_week IS NULL OR last_forecast_week < ?)')
    .bind(monday, acc.id, monday).run();
  if (!claim.meta?.changes) return false;
  const site = env.SITE_URL.replace(/\/$/, '');
  const stopUrl = `${site}/api/account/stop-weekly?token=${acc.email_token}`;
  const cardUrl = `${site}/api/card/week.png?w=${monday}&t=${acc.email_token}`;
  const mail = forecastEmail({ site, name: acc.name, forecast: weekForecast(chart, monday), accountUrl: `${site}/account`, stopUrl, first, cardUrl, shareUrl: `${site}/account#ac-cards` });
  try {
    await sendEmail(env, {
      to: acc.email, ...mail, kind: 'forecast',
      headers: { 'List-Unsubscribe': `<${stopUrl}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
    });
  } catch (e) {
    await env.DB.prepare('UPDATE accounts SET last_forecast_week = ? WHERE id = ?').bind(acc.last_forecast_week, acc.id).run();
    throw e;
  }
  return true;
}

const SEND_HOUR = 8; // Sunday 08:00 in the member's time zone
const PER_RUN = 40;

/** Hourly cron: send next week's forecast to members whose local time is Sunday 8am or later. */
export async function runForecasts(env, now = Date.now()) {
  if (!env.RESEND_API_KEY || !env.EMAIL_FROM || !env.DB) return { sent: 0 };
  const { results } = await env.DB.prepare(
    `SELECT * FROM accounts WHERE plan IS NOT NULL AND weekly = 1 AND birth_date IS NOT NULL ORDER BY id`,
  ).all();
  let sent = 0;
  for (let acc of results) {
    if (sent >= PER_RUN) break;
    const local = localNow(acc.forecast_tz || acc.birth_tz || 'UTC', now);
    if (local.weekday !== 'Sun' || local.hour < SEND_HOUR) continue;
    const monday = nextMonday(local.date);
    if (acc.last_forecast_week && acc.last_forecast_week >= monday) continue;
    if (acc.plan === 'monthly' && env.STRIPE_SECRET_KEY) acc = (await syncFromStripe(env, acc).catch((e) => { console.error(e); return acc; })) || acc;
    if (!isMember(acc, now)) continue;
    try {
      if (await sendForecast(env, acc, monday)) sent += 1;
    } catch (e) { console.error(`forecast failed for ${acc.id}`, e); }
    await new Promise((r) => setTimeout(r, 600));
  }
  return { sent };
}

// --- export for the tracking sheet --------------------------------------------------------

const csvCell = (v) => {
  const s = v === null || v === undefined ? '' : String(v);
  // Keep spreadsheet formulas out of the cells (CSV injection).
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return /[",\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
};
const taipei = (t) => (t ? new Date(Date.parse(`${t.replace(' ', 'T')}Z`) + 8 * 3600e3).toISOString().slice(0, 16).replace('T', ' ') : '');

export function accountsCsv(rows, now = Date.now()) {
  const head = ['Account #', 'Email', 'Name', 'Created (Taipei)', 'Membership', 'Status', 'Member since (Taipei)', 'Paid until / ends (Taipei)', 'Weekly email', 'Has chart', 'Orders', 'Last sign-in (Taipei)'];
  const lines = [head.map(csvCell).join(',')];
  for (const r of rows) {
    const member = isMember(r, now);
    let status = 'free';
    if (r.plan === 'lifetime') status = r.member_status === 'comp' ? 'complimentary' : 'active';
    else if (r.plan === 'monthly') status = r.cancel_at_period_end && member ? 'cancels at period end' : (member ? r.member_status : 'ended');
    lines.push([
      r.id, r.email, r.name, taipei(r.created_at), r.member_status === 'comp' ? 'comp' : (r.plan || 'free'), status, taipei(r.member_since),
      r.plan === 'monthly' ? taipei(r.member_until) : '', r.plan ? (r.weekly ? 'on' : 'off') : '', r.birth_date ? 'yes' : 'no', r.orders || 0, taipei(r.last_login_at),
    ].map(csvCell).join(','));
  }
  return `${lines.join('\n')}\n`;
}

const SOURCES = {
  import: 'waiting list', 'import-nosub': 'waiting list (Linktree: not subscribed)', waitlist: 'homepage',
  reading: 'free reading', merch: 'merch', account: 'account',
};

export function subscribersCsv(rows) {
  const head = ['#', 'Email', 'Status', 'Joined from', 'Joined (Taipei)', 'Unsubscribed (Taipei)', 'Has account', 'Animal', 'Day Master', 'Welcome sent (Taipei)', 'Launch email sent (Taipei)'];
  const lines = [head.map(csvCell).join(',')];
  for (const r of rows) {
    if (/@resend\.dev$/i.test(r.email)) continue;
    lines.push([
      r.id, r.email, r.unsubscribed_at ? 'unsubscribed' : 'subscribed', SOURCES[r.source] || r.source, taipei(r.created_at), taipei(r.unsubscribed_at),
      r.has_account ? 'yes' : 'no', r.animal, r.day_master, taipei(r.welcome_sent_at), taipei(r.launch_sent_at),
    ].map(csvCell).join(','));
  }
  return `${lines.join('\n')}\n`;
}

const sheetKeyOk = async (url, env) => {
  const key = url.searchParams.get('key') || '';
  return Boolean(env.SHEET_KEY_SHA256 && key.length >= 32 && (await sha256(key)) === env.SHEET_KEY_SHA256);
};
const csvResponse = (body) => new Response(body, {
  headers: { 'content-type': 'text/csv; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' },
});

// GET /api/admin/subscribers.csv?key=...  Same key as the accounts export ("Mailing list" tab of the sheet).
export async function subscribersExport(url, env) {
  if (!(await sheetKeyOk(url, env))) return new Response('Not found', { status: 404 });
  const { results } = await env.DB.prepare(
    `SELECT s.*, EXISTS (SELECT 1 FROM accounts a WHERE a.email = s.email) AS has_account
     FROM subscribers s WHERE s.email NOT LIKE '%@resend.dev' ORDER BY s.id`,
  ).all();
  return csvResponse(subscribersCsv(results));
}

// GET /api/admin/accounts.csv?key=...  The key's SHA-256 is SHEET_KEY_SHA256 in wrangler.jsonc, so the
// key itself is never in the repo. The Google Sheet reads this with IMPORTDATA.
export async function accountsExport(url, env) {
  if (!(await sheetKeyOk(url, env))) return new Response('Not found', { status: 404 });
  const { results } = await env.DB.prepare(
    `SELECT a.*, (SELECT COUNT(*) FROM orders o WHERE o.account_id = a.id AND o.status <> 'checkout') AS orders
     FROM accounts a ORDER BY a.id`,
  ).all();
  return csvResponse(accountsCsv(results));
}
