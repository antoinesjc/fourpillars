// Accounts: free sign-up by emailed code (no passwords), a saved chart, merch orders, the Sunday
// forecast email, luck pillars and the relationship deep dive. Everything is free (Antoine dropped
// the paid membership on Dec 19 2026).
//
// Sign-in: POST /api/account/start emails a 6-digit code (10 minutes, 5 tries). Typing it on the
// page (POST /api/account/code) creates the account on first use and sets a 90-day session cookie.
// Only SHA-256 hashes of codes and session ids are stored. Asking for a new code cancels the old one.

import { cleanVisit } from './visit.js';
import { computeChart, ChartInputError } from './bazi.js';
import { resolvePlace } from './places.js';
import { designCode, DESIGN_VERSION } from './design/layout.js';
import { publicCatalog, sayingCatalog, SAYING_VERSION } from './shop/catalog.js';
import { weekForecast, mondayOf, nextMonday, fmtWeek } from './forecast.js';
import { sendEmail } from './email.js';
import { signInEmail, forecastEmail, accountWelcomeEmail } from './account-email.js';
import { randomPromo, weeklyPromo } from './merch-promo.js';
import { favourable } from './lucky.js';
import { sayingFor } from './saying.js';
import { sayingCode } from './design/saying.js';
import { luckPillars } from './luck.js';
import { board, publicBoard, incomingInvites, peopleRoutes, invitePreview, deleteStatements, BOARD_MAX, INVITES_PER_MONTH, RELATIONS } from './people.js';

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
  if (path === '/me' && m === 'GET') return acc ? json(await me(env, acc)) : json({ signedIn: false });
  if (!acc) return json({ error: 'Please sign in again.', signedIn: false }, 401);
  if (path === '/update' && m === 'POST') return update(request, env, acc);
  if (path === '/logout' && m === 'POST') return logout(request, env);
  if (path === '/delete' && m === 'POST') return remove(env, acc);
  if (path === '/forecast' && m === 'GET') return pastForecast(url, env, acc);
  const ppl = await peopleRoutes(path, m, request, env, acc, url, ctx, chartOf);
  if (ppl) return ppl;
  return json({ error: 'Not found' }, 404);
}

// POST /api/account/start { email, name?, birth?: { date, time, place, tz, solar }, keep? }
// keep: from the email box on a reading, which may be a friend's chart. Logging in there never
// replaces a chart the account already has.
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
  if (body.forecastTz) payload.forecastTz = String(body.forecastTz).slice(0, 60);
  // Where the sign-up started (for /stats): last page before the form and the visit's source.
  const v = cleanVisit(body.visit);
  payload.visit = { from: v.from, ref: v.ref, src: v.src };
  if (body.keep === true) payload.keep = true;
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
  return new Response(JSON.stringify({ ok: true, next: '/account?welcome=1' }), { headers });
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
  const headers = new Headers({ location: `${site}/account?welcome=1`, 'cache-control': 'no-store' });
  for (const c of sessionCookies(sid, SESSION_DAYS * 86400)) headers.append('set-cookie', c);
  return new Response(null, { status: 303, headers });
}

// Creates the account on first sign-in, applies what was typed on the sign-up form, opens a session.
async function signIn(env, row, ctx) {
  const payload = JSON.parse(row.payload || '{}');

  let acc = await env.DB.prepare('SELECT * FROM accounts WHERE email = ?').bind(row.email).first();
  const isNew = !acc;
  if (isNew) {
    const v = payload.visit || {};
    acc = await env.DB.prepare('INSERT INTO accounts (email, email_token, signup_from, signup_ref, signup_src) VALUES (?, ?, ?, ?, ?) RETURNING *')
      .bind(row.email, randomHex(16), v.from ?? null, v.ref ?? null, v.src ?? null).first();
  }
  const b = payload.keep && acc.birth_date ? null : payload.birth;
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

  // Every new account joins the email list (the sign-up form says so). Someone already on the
  // list keeps their state: an earlier unsubscribe is respected. Every new account gets the
  // account welcome email (what the account gives them), which replaced the old welcome series.
  if (isNew) {
    await env.DB.prepare(
      `INSERT INTO subscribers (email, source, consent_at, unsubscribe_token, welcome_sent_at, signup_from) VALUES (?, 'account', datetime('now'), ?, datetime('now'), ?)
       ON CONFLICT(email) DO NOTHING`,
    ).bind(row.email, randomHex(16), payload.visit?.from ?? null).run();
    if (env.RESEND_API_KEY && env.EMAIL_FROM) {
      const fresh = await env.DB.prepare('SELECT * FROM accounts WHERE id = ?').bind(acc.id).first();
      const send = sendAccountWelcome(env, fresh).catch((e) => console.error('welcome email failed', e));
      if (ctx?.waitUntil) ctx.waitUntil(send); else await send;
    }
  }

  const sid = randomHex(32);
  await env.DB.prepare(`INSERT INTO sessions (id_hash, account_id, expires_at) VALUES (?, ?, datetime('now', '+${SESSION_DAYS} days'))`)
    .bind(await sha256(sid), acc.id).run();
  return { sid, payload };
}

/** The welcome email of a new account, with a random piece in the merch box. */
export async function sendAccountWelcome(env, acc, promo = randomPromo()) {
  const site = env.SITE_URL.replace(/\/$/, '');
  let chart = null;
  try { chart = chartOf(acc); } catch (e) { console.error('welcome chart', e); }
  const mail = accountWelcomeEmail({ site, name: acc.name, chart, promo, token: acc.email_token });
  await sendEmail(env, { to: acc.email, ...mail, kind: 'account-welcome', merch: promo });
}

async function logout(request, env) {
  const id = cookies(request)[COOKIE];
  if (id && /^[a-f0-9]{64}$/.test(id)) await env.DB.prepare('DELETE FROM sessions WHERE id_hash = ?').bind(await sha256(id)).run();
  const headers = new Headers({ 'content-type': 'application/json', 'cache-control': 'no-store' });
  for (const c of sessionCookies('', 0)) headers.append('set-cookie', c);
  return new Response('{"ok":true}', { headers });
}

// GET /api/account/me
async function me(env, acc) {
  const chart = chartOf(acc);
  const site = env.SITE_URL.replace(/\/$/, '');
  const week = chart ? weekForecast(chart, currentWeek(acc)) : null;
  const { results: orders } = await env.DB.prepare(
    `SELECT product, colour, size, design_code, amount, currency, status, created_at FROM orders
     WHERE account_id = ? AND status NOT IN ('checkout') ORDER BY id DESC LIMIT 50`,
  ).bind(acc.id).all();
  const past = [];
  if (chart) {
    let mon = currentWeek(acc);
    const since = (acc.created_at || '').slice(0, 10);
    for (let i = 0; i < 8; i++) {
      mon = new Date(Date.parse(`${mon}T00:00:00Z`) - 7 * 86400000).toISOString().slice(0, 10);
      if (since && mon < mondayOf(since)) break;
      past.push({ monday: mon, label: fmtWeek(mon) });
    }
  }
  const saying = chart ? sayingFor(chart) : null;
  return {
    signedIn: true,
    email: acc.email,
    name: acc.name,
    birth: acc.birth_date ? { date: acc.birth_date, time: acc.birth_time, place: acc.birth_place, tz: acc.birth_tz, solar: Boolean(acc.true_solar) } : null,
    chart,
    designCode: acc.design_code,
    // The pieces made from this chart (same shape as /api/reading's collection).
    collection: chart && acc.design_code ? {
      code: acc.design_code, v: DESIGN_VERSION, animal: chart.animal, products: publicCatalog(), open: Boolean(env.STRIPE_SECRET_KEY),
      // The same shop with the personal saying on the piece instead of the pillars.
      saying: { code: sayingCode(saying.stem, saying.strong), v: SAYING_VERSION, zh: saying.zh.join(' '), products: sayingCatalog() },
    } : null,
    // Without a chart of their own, the catalogue still comes for gifts to people on the board.
    shop: chart && acc.design_code ? null : { v: DESIGN_VERSION, products: publicCatalog(), open: Boolean(env.STRIPE_SECRET_KEY) },
    week,
    past,
    weekly: Boolean(acc.weekly),
    news: await onList(env, acc.email),
    forecastTz: acc.forecast_tz || acc.birth_tz || null,
    orders,
    site,
    // The saying that represents this chart: only ever sent to its account, never by /api/reading.
    saying,
    lucky: chart ? favourable(chart) : null,
    // Luck pillars need sex at birth (their direction).
    luck: chart && acc.sex ? luckPillars(chart, acc.sex) : null,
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
// Orders stay (needed for accounting) but are unlinked.
async function remove(env, acc) {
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

// GET /api/account/forecast?week=YYYY-MM-DD
async function pastForecast(url, env, acc) {
  const chart = chartOf(acc);
  if (!chart) return json({ error: 'Add your birth details first.' }, 400);
  const week = url.searchParams.get('week') || '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(week)) return json({ error: 'Bad week.' }, 400);
  return json({ week: weekForecast(chart, mondayOf(week)) });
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
  const cardUrl = `${site}/api/card/week.png?w=${monday}&look=paper&t=${acc.email_token}`;
  const promo = weeklyPromo(acc.id, monday);
  const mail = forecastEmail({ site, name: acc.name, forecast: weekForecast(chart, monday), accountUrl: `${site}/account`, stopUrl, first, cardUrl, shareUrl: `${site}/account#ac-cards`, chart, promo, token: acc.email_token });
  try {
    await sendEmail(env, {
      to: acc.email, ...mail, kind: 'forecast', merch: promo,
      headers: { 'List-Unsubscribe': `<${stopUrl}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
    });
  } catch (e) {
    await env.DB.prepare('UPDATE accounts SET last_forecast_week = ? WHERE id = ?').bind(acc.last_forecast_week, acc.id).run();
    throw e;
  }
  return true;
}

const SEND_HOUR = 8; // Sunday 08:00 in the account's time zone
const PER_RUN = 40;

/** Hourly cron: send next week's forecast to accounts whose local time is Sunday 8am or later. */
export async function runForecasts(env, now = Date.now()) {
  if (!env.RESEND_API_KEY || !env.EMAIL_FROM || !env.DB) return { sent: 0 };
  const { results } = await env.DB.prepare(
    `SELECT * FROM accounts WHERE weekly = 1 AND birth_date IS NOT NULL ORDER BY id`,
  ).all();
  let sent = 0;
  for (const acc of results) {
    if (sent >= PER_RUN) break;
    const local = localNow(acc.forecast_tz || acc.birth_tz || 'UTC', now);
    if (local.weekday !== 'Sun' || local.hour < SEND_HOUR) continue;
    const monday = nextMonday(local.date);
    if (acc.last_forecast_week && acc.last_forecast_week >= monday) continue;
    try {
      // The first one says hello (accounts made before the forecast was free have had none yet).
      if (await sendForecast(env, acc, monday, !acc.last_forecast_week)) sent += 1;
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

// The membership columns stay so the sheet's formulas keep working; since Dec 19 2026 every account
// is free, so they only show the old plan of the few accounts that had one.
export function accountsCsv(rows) {
  const head = ['Account #', 'Email', 'Name', 'Created (Taipei)', 'Membership', 'Status', 'Member since (Taipei)', 'Paid until / ends (Taipei)', 'Weekly email', 'Has chart', 'Orders', 'Last sign-in (Taipei)'];
  const lines = [head.map(csvCell).join(',')];
  for (const r of rows) {
    let status = 'free';
    if (r.plan === 'lifetime') status = r.member_status === 'comp' ? 'complimentary' : 'active';
    else if (r.plan === 'monthly') status = 'ended';
    lines.push([
      r.id, r.email, r.name, taipei(r.created_at), r.member_status === 'comp' ? 'comp' : (r.plan || 'free'), status, taipei(r.member_since),
      r.plan === 'monthly' ? taipei(r.member_until) : '', r.weekly ? 'on' : 'off', r.birth_date ? 'yes' : 'no', r.orders || 0, taipei(r.last_login_at),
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
