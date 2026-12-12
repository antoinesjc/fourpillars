import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isMember, accountsCsv, localNow, currentWeek, sha256, cookies } from '../src/account.js';
import { forecastEmail, signInEmail } from '../src/account-email.js';
import { computeChart } from '../src/bazi.js';
import { weekForecast } from '../src/forecast.js';

const NOW = Date.parse('2026-12-12T12:00:00Z');

test('membership rules', () => {
  assert.equal(isMember({ plan: null }), false);
  assert.equal(isMember({ plan: 'lifetime', member_status: 'active' }), true);
  assert.equal(isMember({ plan: 'monthly', member_status: 'active' }), true);
  assert.equal(isMember({ plan: 'monthly', member_status: 'past_due' }), true);
  // cancelled: access until the paid period ends
  assert.equal(isMember({ plan: 'monthly', member_status: 'canceled', member_until: '2026-12-20 00:00:00' }, NOW), true);
  assert.equal(isMember({ plan: 'monthly', member_status: 'canceled', member_until: '2026-12-01 00:00:00' }, NOW), false);
});

test('local time and the week to show', () => {
  const sun = Date.parse('2026-12-13T01:00:00Z'); // Sunday 09:00 in Taipei, still Saturday in New York
  assert.deepEqual(localNow('Asia/Taipei', sun), { date: '2026-12-13', hour: 9, weekday: 'Sun' });
  assert.equal(localNow('America/New_York', sun).weekday, 'Sat');
  assert.equal(currentWeek({ forecast_tz: 'Asia/Taipei' }, sun), '2026-12-14');
  assert.equal(currentWeek({ forecast_tz: 'America/New_York' }, sun), '2026-12-07');
  assert.equal(localNow('Not/AZone', sun).weekday, 'Sun'); // falls back to UTC
});

test('csv for the tracking sheet', () => {
  const csv = accountsCsv([
    { id: 1, email: 'a@b.co', name: '=HYPERLINK("x")', created_at: '2026-12-12 10:00:00', plan: null, weekly: 1, birth_date: '1990-01-01', orders: 0 },
    { id: 2, email: 'c@d.co', name: 'Mei, Lin', created_at: '2026-12-12 10:00:00', plan: 'monthly', member_status: 'active', member_since: '2026-12-12 10:00:00', member_until: '2027-01-12 10:00:00', weekly: 1, birth_date: '1990-01-01', orders: 2 },
  ], NOW);
  const lines = csv.trim().split('\n');
  assert.equal(lines.length, 3);
  assert.match(lines[1], /^1,a@b\.co,"'=HYPERLINK\(""x""\)",2026-12-12 18:00,free,free,/);
  assert.match(lines[2], /^2,c@d\.co,"Mei, Lin",2026-12-12 18:00,monthly,active,2026-12-12 18:00,2027-01-12 18:00,on,yes,2,$/);
});

test('helpers', async () => {
  assert.equal(await sha256('abc'), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  assert.deepEqual(cookies(new Request('https://x', { headers: { cookie: 'a=1; fp_session=abc' } })), { a: '1', fp_session: 'abc' });
});

test('emails render', () => {
  const site = 'https://fourpillarsastro.com';
  const s = signInEmail({ site, link: `${site}/api/account/verify?token=t`, isNew: true });
  assert.match(s.html, /verify\?token=t/);
  const chart = computeChart({ date: '1994-06-21', time: '08:30', timeZone: 'Asia/Taipei' });
  const e = forecastEmail({ site, name: 'Mei <b>', forecast: weekForecast(chart, '2026-12-14'), accountUrl: `${site}/account`, stopUrl: `${site}/stop` });
  assert.match(e.subject, /14–20 Dec/);
  assert.match(e.html, /Hi Mei &lt;b&gt;/);
  assert.match(e.html, /href="https:\/\/fourpillarsastro.com\/stop"/);
  assert.match(e.text, /WED 16 Dec 甲子/);
});

// D1 stand-in over node:sqlite with the real migrations (first/all/run/bind).
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import { runForecasts } from '../src/account.js';
function fakeDb() {
  const db = new DatabaseSync(':memory:');
  for (const f of readdirSync('migrations').sort()) db.exec(readFileSync(`migrations/${f}`, 'utf8'));
  const stmt = (sql, args = []) => ({
    bind: (...a) => stmt(sql, a),
    first: async () => db.prepare(sql).get(...args) ?? null,
    all: async () => ({ results: db.prepare(sql).all(...args) }),
    run: async () => { const r = db.prepare(sql).run(...args); return { meta: { changes: r.changes } }; },
  });
  return { raw: db, prepare: (sql) => stmt(sql) };
}

test('Sunday forecast goes to members at 8am their time, once', async () => {
  const DB = fakeDb();
  const add = DB.raw.prepare(`INSERT INTO accounts (email, email_token, birth_date, birth_time, birth_tz, forecast_tz, plan, member_status, weekly)
    VALUES (?, 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', '1994-06-21', '08:30', 'Asia/Taipei', ?, ?, ?, ?)`);
  add.run('member@x.co', 'Asia/Taipei', 'lifetime', 'active', 1);
  add.run('free@x.co', 'Asia/Taipei', null, null, 1);
  add.run('off@x.co', 'Asia/Taipei', 'lifetime', 'active', 0);
  add.run('ny@x.co', 'America/New_York', 'lifetime', 'active', 1);
  const sent = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => { sent.push(JSON.parse(init.body)); return new Response('{}'); };
  const realTimeout = globalThis.setTimeout;
  globalThis.setTimeout = (fn) => realTimeout(fn, 0);
  try {
    const env = { DB, RESEND_API_KEY: 'k', EMAIL_FROM: 'Four Pillars <hello@x.co>', SITE_URL: 'https://fourpillarsastro.com' };
    const sat = Date.parse('2026-12-12T23:00:00Z'); // Sunday 07:00 in Taipei: too early
    assert.equal((await runForecasts(env, sat)).sent, 0);
    const sun = Date.parse('2026-12-13T00:30:00Z'); // Sunday 08:30 in Taipei
    assert.equal((await runForecasts(env, sun)).sent, 1);
    assert.deepEqual(sent.map((m) => m.to[0]), ['member@x.co']);
    assert.match(sent[0].subject, /14–20 Dec/);
    assert.equal((await runForecasts(env, sun + 3600e3)).sent, 0); // not twice
    assert.equal(DB.raw.prepare("SELECT last_forecast_week FROM accounts WHERE email = 'member@x.co'").get().last_forecast_week, '2026-12-14');
  } finally {
    globalThis.fetch = realFetch;
    globalThis.setTimeout = realTimeout;
  }
});
