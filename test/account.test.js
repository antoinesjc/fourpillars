import { test } from 'node:test';
import assert from 'node:assert/strict';
import { accountsCsv, subscribersCsv, localNow, currentWeek, sha256, cookies } from '../src/account.js';
import { forecastEmail, signInEmail } from '../src/account-email.js';
import { computeChart } from '../src/bazi.js';
import { weekForecast } from '../src/forecast.js';

const NOW = Date.parse('2026-12-12T12:00:00Z');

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
    { id: 2, email: 'c@d.co', name: 'Mei, Lin', created_at: '2026-12-12 10:00:00', plan: 'monthly', member_status: 'canceled', member_since: '2026-12-12 10:00:00', member_until: '2027-01-12 10:00:00', weekly: 1, birth_date: '1990-01-01', orders: 2 },
  ]);
  const lines = csv.trim().split('\n');
  assert.equal(lines.length, 3);
  assert.match(lines[1], /^1,a@b\.co,"'=HYPERLINK\(""x""\)",2026-12-12 18:00,free,free,/);
  assert.match(lines[2], /^2,c@d\.co,"Mei, Lin",2026-12-12 18:00,monthly,ended,2026-12-12 18:00,2027-01-12 18:00,on,yes,2,$/);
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

test('the Sunday email: every picture it can point to exists, for every Day Master and merch piece', () => {
  const site = 'https://fourpillarsastro.com';
  const seen = new Set();
  for (let i = 0; i < 20; i++) {
    const chart = computeChart({ date: `1994-06-${String(i + 1).padStart(2, '0')}`, time: '08:30', timeZone: 'Asia/Taipei' });
    for (const promo of PROMO_IDS) {
      const e = forecastEmail({ site, forecast: weekForecast(chart, '2026-12-28'), accountUrl: `${site}/account`, stopUrl: `${site}/stop`, chart, promo });
      for (const m of e.html.matchAll(/src="https:\/\/fourpillarsastro\.com(\/email\/[^"]+)"/g)) seen.add(m[1]);
    }
  }
  assert.equal([...seen].filter((x) => x.includes('/day-')).length, 10);
  for (const x of seen) assert.ok(existsSync(`public${x}`), x);
});

// D1 stand-in over node:sqlite with the real migrations (first/all/run/bind).
import { DatabaseSync } from 'node:sqlite';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { PROMO_IDS } from '../src/merch-promo.js';
import { runForecasts, accountRoutes } from '../src/account.js';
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

test('Sunday forecast goes to every account with it on, at 8am their time, once', async () => {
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
    assert.equal((await runForecasts(env, sun)).sent, 2);
    assert.deepEqual(sent.map((m) => m.to[0]), ['member@x.co', 'free@x.co']);
    assert.match(sent[0].subject, /14–20 Dec/);
    assert.match(sent[1].html, /now part of your free Four Pillars account/); // first one says hello
    assert.match(sent[0].html, /go\/merch\?p=[\w-]+&(amp;)?e=forecast/); // ends with the merch box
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
  const codes = () => sent.filter((m) => /^\d{6}/.test(m.subject));
  try {
    assert.equal((await call('start', { email: 'Mei@X.co', name: 'Mei' })).status, 200);
    const code = codes()[0].subject.slice(0, 6);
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
    const code2 = codes()[1].subject.slice(0, 6);
    const bad = code2 === '000000' ? '111111' : '000000';
    for (let i = 0; i < 4; i++) assert.equal((await call('code', { email: 'mei@x.co', code: bad })).status, 400);
    assert.equal((await call('code', { email: 'mei@x.co', code: bad })).status, 429);
    assert.equal((await call('code', { email: 'mei@x.co', code: code2 })).status, 429);

    // A fresh code still works after a locked one; the hourly limit is 3 codes.
    await call('start', { email: 'mei@x.co' });
    const old = codes()[2].subject.slice(0, 6);
    // third start this hour is allowed (limit 3); a fourth is refused
    assert.equal((await call('start', { email: 'mei@x.co' })).status, 429);
    assert.equal((await call('code', { email: 'mei@x.co', code: old })).status, 200);
  } finally {
    globalThis.fetch = realFetch;
  }
});

test('new accounts join the email list once, with the welcome email; toggle and export', async () => {
  const { accountRoutes } = await import('../src/account.js');
  const DB = fakeDb();
  const env = { DB, SITE_URL: 'https://fourpillarsastro.com', RESEND_API_KEY: 'x', EMAIL_FROM: 'a@b.co' };
  const sent = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (_u, init) => { sent.push(JSON.parse(init.body)); return new Response('{"id":"1"}'); };
  const pending = [];
  const ctx = { waitUntil: (p) => pending.push(p) };
  const call = async (path, body, cookie) => {
    const headers = { 'content-type': 'application/json' };
    if (cookie) headers.cookie = cookie;
    const req = new Request(`https://fourpillarsastro.com/api/account/${path}`, { method: body ? 'POST' : 'GET', headers, body: body ? JSON.stringify(body) : undefined });
    const r = await accountRoutes(req, env, ctx, new URL(req.url));
    await Promise.all(pending);
    return r;
  };
  const signIn = async (email) => {
    await call('start', { email });
    const code = sent.filter((m) => /^\d{6}/.test(m.subject)).at(-1).subject.slice(0, 6);
    const r = await call('code', { email, code });
    return r.headers.get('set-cookie').match(/fp_session=[a-f0-9]{64}/)[0];
  };
  const sub = (email) => DB.raw.prepare('SELECT * FROM subscribers WHERE email = ?').get(email);
  try {
    // A waitlister who unsubscribed stays unsubscribed when they make an account.
    DB.raw.prepare("INSERT INTO subscribers (email, source, consent_at, unsubscribe_token, unsubscribed_at) VALUES ('old@x.co', 'import', '2026-12-01', 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', '2026-12-02')").run();
    await signIn('old@x.co');
    assert.ok(sub('old@x.co').unsubscribed_at);
    // ...but still gets the account welcome email: it is about the account, not the letter.
    assert.equal(sent.filter((m) => m.to[0] === 'old@x.co' && /Welcome/.test(m.subject)).length, 1);

    const cookie = await signIn('new@x.co');
    assert.equal(sub('new@x.co').source, 'account');
    assert.ok(sub('new@x.co').welcome_sent_at);
    assert.equal(sent.filter((m) => m.to[0] === 'new@x.co' && /Welcome/.test(m.subject)).length, 1);
    assert.equal((await (await call('me', null, cookie)).json()).news, true);

    await call('update', { news: false }, cookie);
    assert.ok(sub('new@x.co').unsubscribed_at);
    assert.equal((await (await call('me', null, cookie)).json()).news, false);
    await signIn('new@x.co'); // signing in again does not re-subscribe
    assert.ok(sub('new@x.co').unsubscribed_at);
    await call('update', { news: true }, cookie);
    assert.equal(sub('new@x.co').unsubscribed_at, null);
    assert.equal(sent.filter((m) => m.to[0] === 'new@x.co' && /Welcome/.test(m.subject)).length, 1); // no second welcome
    const w = sent.find((m) => m.to[0] === 'new@x.co' && /Welcome/.test(m.subject));
    assert.match(w.html, /WHAT YOUR ACCOUNT GIVES YOU/);
    assert.match(w.html, /\/go\/merch\?p=[\w-]+&amp;e=account-welcome&amp;t=[a-f0-9]{32}|\/go\/merch\?p=[\w-]+&e=account-welcome&t=[a-f0-9]{32}/);
    assert.deepEqual(w.tags, [{ name: 'kind', value: 'account-welcome' }]);

    // The chart's merch shows on the account page once a chart is saved.
    assert.equal((await (await call('me', null, cookie)).json()).collection, null);
    await call('update', { birth: { date: '1988-08-10', time: '14:30', tz: 'Asia/Taipei' } }, cookie);
    const me = await (await call('me', null, cookie)).json();
    assert.equal(me.collection.code, me.designCode);
    assert.equal(me.collection.animal, 'dragon');
    assert.ok(['tee', 'pendant', 'dogtag', 'bar', 'bracelet'].every((k) => me.collection.products[k]));
  } finally {
    globalThis.fetch = realFetch;
  }
});

test('mailing list CSV leaves out test addresses', () => {
  const csv = subscribersCsv([
    { id: 1, email: 'delivered@resend.dev', source: 'waitlist', created_at: '2026-12-11 00:00:00' },
    { id: 2, email: 'mei@x.co', source: 'import', created_at: '2026-12-12 00:00:00', has_account: 1, launch_sent_at: '2026-12-12 07:30:00' },
    { id: 3, email: '=cmd@x.co', source: 'account', created_at: '2026-12-15 00:00:00', unsubscribed_at: '2026-12-15 01:00:00' },
  ]).trim().split('\n');
  assert.equal(csv.length, 3);
  assert.match(csv[1], /^2,mei@x\.co,subscribed,waiting list,2026-12-12 08:00,,yes,,,,2026-12-12 15:30$/);
  assert.match(csv[2], /^3,'=cmd@x\.co,unsubscribed,account,/);
});

test('merch box: a different piece each week, tracked clicks land on the piece', async () => {
  const { weeklyPromo, randomPromo, PROMO_IDS, merchClick, promoBlock } = await import('../src/merch-promo.js');
  const weeks = ['2026-12-21', '2026-12-28', '2027-01-04', '2027-01-11', '2027-01-18', '2027-01-25', '2027-02-01', '2027-02-08', '2027-02-15', '2027-02-22'];
  const seq = weeks.map((w) => weeklyPromo(7, w));
  for (let i = 1; i < seq.length; i++) assert.notEqual(seq[i], seq[i - 1]);
  assert.equal(new Set(seq.slice(0, PROMO_IDS.length)).size, PROMO_IDS.length); // all pieces before any repeats
  assert.ok(PROMO_IDS.includes(randomPromo()));
  assert.equal(randomPromo(() => 0.999), PROMO_IDS.at(-1));

  const chart = computeChart({ date: '1994-06-21', time: '08:30', timeZone: 'Asia/Taipei' });
  const b = promoBlock({ site: 'https://x.co', id: 'pendant', kind: 'forecast', token: 'a'.repeat(32), chart });
  assert.match(b.html, /email\/merch\/pendant\.jpg/);
  assert.match(b.html, /Dog and your eight characters/);
  // The saying pieces show the reader's own saying, in words and in the photo.
  const { sayingFor } = await import('../src/saying.js');
  const { SAYING_CODES, sayingCode } = await import('../src/design/saying.js');
  const s = sayingFor(chart);
  const own = promoBlock({ site: 'https://x.co', id: 'saying-bar', kind: 'forecast', token: 'a'.repeat(32), chart });
  assert.ok(own.html.includes(`email/merch/saying/bar-${sayingCode(s.stem, s.strong)}.jpg`) && own.html.includes(s.zh.join(' ')));
  assert.match(promoBlock({ site: 'https://x.co', id: 'saying-tee', kind: 'account-welcome' }).html, /saying\/tee-s1s\.jpg/);
  for (const c of SAYING_CODES) for (const k of ['tee', 'bar', 'bracelet']) assert.ok(readFileSync(`public/email/merch/saying/${k}-${c}.jpg`).length > 3000);

  const DB = fakeDb();
  DB.raw.prepare("INSERT INTO accounts (email, email_token) VALUES ('a@x.co', ?)").run('b'.repeat(32));
  const env = { DB, SITE_URL: 'https://fourpillarsastro.com' };
  let r = await merchClick(new URL(`https://fourpillarsastro.com/go/merch?p=pendant&e=forecast&t=${'b'.repeat(32)}`), env);
  assert.equal(r.headers.get('location'), 'https://fourpillarsastro.com/account?pick=pendant#merch');
  r = await merchClick(new URL('https://fourpillarsastro.com/go/merch?p=cardprint&e=account-welcome'), env);
  assert.equal(r.headers.get('location'), 'https://fourpillarsastro.com/account#ac-cards');
  r = await merchClick(new URL('https://fourpillarsastro.com/go/merch?p=saying-bar&e=nope'), env);
  assert.equal(r.headers.get('location'), 'https://fourpillarsastro.com/account?pick=saying-bar#merch');
  r = await merchClick(new URL('https://fourpillarsastro.com/go/merch?p=nope&e=forecast'), env);
  assert.equal(r.headers.get('location'), 'https://fourpillarsastro.com/account#merch');
  const rows = DB.raw.prepare('SELECT kind, product, account_id FROM email_merch_clicks ORDER BY id').all();
  assert.deepEqual(rows.map((x) => [x.kind, x.product, x.account_id]), [['forecast', 'pendant', 1], ['account-welcome', 'cardprint', null]]);
});

test('the email box on a reading: code in place, chart saved, and an account that has a chart keeps it', async () => {
  const DB = fakeDb();
  const env = { DB, RESEND_API_KEY: 'k', EMAIL_FROM: 'Four Pillars <hello@x.co>', SITE_URL: 'https://fourpillarsastro.com' };
  const sent = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => { sent.push(JSON.parse(init.body)); return new Response('{}'); };
  const post = (path, body) => {
    const url = new URL(`https://fourpillarsastro.com/api/account/${path}`);
    return accountRoutes(new Request(url, { method: 'POST', body: JSON.stringify(body) }), env, null, url);
  };
  const signUp = async (date, extra) => {
    sent.length = 0;
    assert.equal((await post('start', { email: 'mei@x.co', birth: { date, tz: 'Asia/Taipei' }, visit: { from: '/reading/popup' }, ...extra })).status, 200);
    const code = sent[0].subject.slice(0, 6);
    const res = await post('code', { email: 'mei@x.co', code });
    assert.equal(res.status, 200);
    assert.match(res.headers.get('set-cookie'), /fp_session=/);
  };
  const saved = () => DB.raw.prepare('SELECT birth_date, signup_from FROM accounts').all().map((r) => ({ ...r }));
  try {
    await signUp('1994-06-21', { keep: true });
    assert.deepEqual(saved(), [{ birth_date: '1994-06-21', signup_from: '/reading/popup' }]);
    await signUp('1988-01-05', { keep: true }); // a friend's reading, then logging in
    assert.equal(saved()[0].birth_date, '1994-06-21');
    await signUp('1988-01-05'); // the form on /account still updates the chart
    assert.equal(saved()[0].birth_date, '1988-01-05');
  } finally { globalThis.fetch = realFetch; }
});
