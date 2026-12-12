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
  const s = signInEmail({ site, code: '042917', isNew: true });
  assert.match(s.html, /042917/);
  assert.equal(s.subject, '042917 is your Four Pillars code');
  assert.match(s.text, /042917/);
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
  return { raw: db, prepare: (sql) => stmt(sql), batch: async (list) => Promise.all(list.map((x) => x.run())) };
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

test('sign-in code: 6 digits, wrong tries counted, works once', async () => {
  const { accountRoutes, randomCode } = await import('../src/account.js');
  for (let i = 0; i < 50; i++) assert.match(randomCode(), /^\d{6}$/);
  const DB = fakeDb();
  const env = { DB, SITE_URL: 'https://fourpillarsastro.com', RESEND_API_KEY: 'x', EMAIL_FROM: 'a@b.co' };
  const sent = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (_u, init) => { sent.push(JSON.parse(init.body)); return new Response('{"id":"1"}'); };
  const call = (path, body) => {
    const req = new Request(`https://fourpillarsastro.com/api/account/${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    return accountRoutes(req, env, { waitUntil() {} }, new URL(req.url));
  };
  try {
    assert.equal((await call('start', { email: 'Mei@X.co', name: 'Mei' })).status, 200);
    const code = sent[0].subject.slice(0, 6);
    assert.match(code, /^\d{6}$/);
    const wrong = code === '000000' ? '111111' : '000000';
    let r = await call('code', { email: 'mei@x.co', code: wrong });
    assert.equal(r.status, 400);
    assert.match((await r.json()).error, /4 tries left/);
    r = await call('code', { email: 'mei@x.co', code: `${code.slice(0, 3)} ${code.slice(3)}` });
    assert.equal(r.status, 200);
    assert.match(r.headers.get('set-cookie'), /fp_session=[a-f0-9]{64}/);
    assert.equal((await r.json()).next, '/account?welcome=1');
    assert.equal(DB.raw.prepare("SELECT name FROM accounts WHERE email = 'mei@x.co'").get().name, 'Mei');
    r = await call('code', { email: 'mei@x.co', code });
    assert.equal(r.status, 400); // used once already

    // Five wrong tries lock the code, even the right one afterwards.
    await call('start', { email: 'mei@x.co' });
    const code2 = sent[1].subject.slice(0, 6);
    const bad = code2 === '000000' ? '111111' : '000000';
    for (let i = 0; i < 4; i++) assert.equal((await call('code', { email: 'mei@x.co', code: bad })).status, 400);
    assert.equal((await call('code', { email: 'mei@x.co', code: bad })).status, 429);
    assert.equal((await call('code', { email: 'mei@x.co', code: code2 })).status, 429);

    // A fresh code still works after a locked one; the hourly limit is 3 codes.
    await call('start', { email: 'mei@x.co' });
    const old = sent[2].subject.slice(0, 6);
    // third start this hour is allowed (limit 3); a fourth is refused
    assert.equal((await call('start', { email: 'mei@x.co' })).status, 429);
    assert.equal((await call('code', { email: 'mei@x.co', code: old })).status, 200);
  } finally {
    globalThis.fetch = realFetch;
  }
});
