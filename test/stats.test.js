import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import { stats, keyMatches, gatherStats, parseRange, classify, orderKey, orderChart } from '../src/stats.js';

// Minimal D1 stand-in over node:sqlite with the real migrations.
function fakeDb() {
  const db = new DatabaseSync(':memory:');
  for (const f of readdirSync('migrations').sort()) db.exec(readFileSync(`migrations/${f}`, 'utf8'));
  return {
    raw: db,
    prepare: (sql) => ({ all: async () => ({ results: db.prepare(sql).all() }) }),
  };
}

test('stats key must match exactly', () => {
  assert.equal(keyMatches('abc', 'abc'), true);
  assert.equal(keyMatches('abd', 'abc'), false);
  assert.equal(keyMatches(null, 'abc'), false);
  assert.equal(keyMatches('', undefined), false);
});

test('/stats is hidden without the key; merch, traffic and email numbers add up', async () => {
  const DB = fakeDb();
  const ins = DB.raw.prepare("INSERT INTO readings (animal, day_master, has_time, has_place, repeat, tab, created_at) VALUES (?, ?, ?, 1, ?, ?, datetime('now', ?))");
  ins.run('goat', '丁', 1, 0, 'aaaaaaaaaaaa', '-1 minutes');
  ins.run('goat', '丁', 1, 1, 'aaaaaaaaaaaa', '-1 minutes'); // recalculation in the same tab
  ins.run('dragon', '甲', 0, 0, 'bbbbbbbbbbbb', '-3 days');
  ins.run('dog', '庚', 1, null, null, '-40 days'); // logged before repeats were told apart
  const ev = DB.raw.prepare("INSERT INTO events (kind, path, label, entry, ref, tab, animal, dm, src, medium, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now', ?))");
  ev.run('view', '/', null, 1, 'l.instagram.com', 'aaaaaaaaaaaa', null, null, 'instagram', 'bio', '-2 minutes');
  ev.run('view', '/reading', null, 0, null, 'aaaaaaaaaaaa', null, null, null, null, '-1 minutes');
  ev.run('open', '/reading', 'chart-tee', 0, null, 'aaaaaaaaaaaa', 'goat', '丁', null, null, '-1 minutes');
  ev.run('pick', '/reading', 'chart-mug', 0, null, 'aaaaaaaaaaaa', 'goat', '丁', null, null, '-1 minutes');
  ev.run('buy', '/reading', 'chart-mug', 0, null, 'aaaaaaaaaaaa', 'goat', '丁', null, null, '-1 minutes');
  ev.run('view', '/', null, 1, null, 'bbbbbbbbbbbb', null, null, null, null, '-3 days');
  ev.run('view', '/', null, 1, 'admin.cmh.corp.stripe.com', null, null, null, null, null, '-1 minutes'); // us, not a visitor
  ev.run('view', '/', null, 1, 'com.google.android.gm', null, null, null, null, null, '-10 days'); // prior week
  ev.run('view', '/shop/twelve-tote', null, 0, null, null, null, null, null, null, '-1 minutes');
  const ord = DB.raw.prepare("INSERT INTO orders (stripe_session_id, design_code, product, colour, size, amount, currency, status, tab, ref, src, placement, created_at) VALUES (?, ?, ?, 'white', '11oz', ?, 'usd', ?, ?, ?, ?, ?, datetime('now', '-1 minutes'))");
  ord.run('cs_live_1', '4-56-33-43', 'mug', 2200, 'in_production', 'aaaaaaaaaaaa', 'l.instagram.com', 'instagram', '/reading');
  ord.run('cs_live_2', 'fixed:twelve', 'tote', 2400, 'checkout', null, null, null, '/shop/twelve-tote');
  ord.run('cs_test_3', '4-56-33-43', 'tee', 3800, 'paid', null, null, null, null); // test mode
  ord.run('cs_live_4', '4-56-33-43', 'tee', 3800, 'cancelled_test', null, null, null, null);
  DB.raw.exec("INSERT INTO orders (stripe_session_id, design_code, product, colour, size, amount, currency, status, owner) VALUES ('cs_live_5', 'fixed:twelve', 'tote', 'natural', 'one', 2400, 'usd', 'checkout', 1)");
  const sub = DB.raw.prepare("INSERT INTO subscribers (email, source, consent_at, unsubscribe_token, unsubscribed_at, signup_from) VALUES (?, ?, datetime('now'), 't', ?, ?)");
  sub.run('a@x.com', 'import', null, null);
  sub.run('b@x.com', 'import-nosub', null, null);
  sub.run('c@x.com', 'account', null, '/reading');
  sub.run('d@x.com', 'waitlist', '2026-12-01', null);
  sub.run('delivered@resend.dev', 'waitlist', null, null);
  const acc = DB.raw.prepare("INSERT INTO accounts (email, email_token, signup_from, created_at) VALUES (?, 'x', ?, datetime('now', ?))");
  acc.run('c@x.com', '/reading', '-1 minutes');
  acc.run('old@x.co', null, '-10 days');
  const env = { DB, STATS_KEY: 'k'.repeat(24) };

  assert.equal((await stats(new URL('https://x/stats'), env)).status, 404);
  assert.equal((await stats(new URL('https://x/stats?key=wrong'), env)).status, 404);
  assert.equal((await stats(new URL('https://x/stats'), { DB })).status, 404);

  const s = await gatherStats(env, parseRange(new URLSearchParams('range=7d')));
  assert.equal(s.cur.visitors, 2, 'stripe dashboard visit left out');
  assert.equal(s.prev.visitors, 1);
  assert.equal(s.cur.charts, 2);
  assert.equal(s.cur.readings, 3);
  assert.equal(s.cur.orders, 1, 'test orders and unpaid checkouts are not orders');
  assert.equal(s.cur.revenue, 2200);
  assert.equal(s.cur.abandoned, 1);
  assert.deepEqual([s.cur.merchPeople, s.cur.buyers, s.cur.checkouts], [2, 1, 2], 'one person per tab; our own unpaid checkout left out');
  assert.deepEqual([s.cur.shopPeople, s.cur.productPeople, s.cur.ownSeen, s.cur.ownPicked, s.cur.ownBuyers], [1, 1, 1, 1, 1]);
  assert.equal(s.cur.tabs, 2);
  assert.equal(s.cur.tabsPicked, 1);
  assert.equal(s.cur.tabsBought, 1);
  assert.equal(s.cur.accountsFromReading, 1);
  assert.equal(s.list.active, 3);
  assert.equal(s.list.withAccount, 1);
  assert.equal(s.list.accountsNotListed, 1);

  const res = await stats(new URL(`https://x/stats?key=${'k'.repeat(24)}&range=7d`), env);
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.match(html, /noindex/);
  assert.match(html, /<td class="" data-v="Your chart: mug">Your chart: mug <span class="pill">reading \/ account<\/span><\/td>(<td class="n[^"]*" data-v="\d+">1?0?<\/td>)*<td class="n" data-v="2200">\$22<\/td>/);
  assert.match(html, /Twelve tote/);
  assert.match(html, /<b>Social<\/b>/);
  assert.match(html, /instagram \(tagged\)/i);
  assert.match(html, /1 visit from our own tools left out/);
  for (const t of ['overview', 'sales', 'website', 'emails', 'data']) assert.match(html, new RegExp(`<section id="t-${t}"`));
  assert.match(html, /<section id="t-overview" aria-label="Overview">/, 'overview is open by default');
  const onSales = await (await stats(new URL(`https://x/stats?key=${'k'.repeat(24)}&range=7d&tab=sales`), env)).text();
  assert.match(onSales, /<section id="t-sales" aria-label="Sales">/);
  assert.match(onSales, /<section id="t-overview" aria-label="Overview" hidden>/);
  assert.match(onSales, /tab=sales&amp;range=30d/, 'changing the dates keeps the tab');
  assert.doesNotMatch(html, /\$5\)|\$37\)/, 'no membership tiles');
  assert.match(html, /id="fp-data"/);
  const data = JSON.parse(html.match(/<script type="application\/json" id="fp-data">([^<]*)<\/script>/)[1]);
  assert.equal(data.executive[0].orders, 1);
  assert.ok(data.merch.some((m) => m.key === 'chart-mug' && m.paid === 1));
  assert.ok(Array.isArray(data.ledger) && data.ledger.length === 7);
  assert.match(html, /<svg viewBox/);

  const all = await (await stats(new URL(`https://x/stats?key=${'k'.repeat(24)}&range=all`), env)).text();
  assert.doesNotMatch(all, /vs prior/, 'no comparison for all time');
});

test('date ranges are Taiwan days with an equal prior period', () => {
  const now = Date.parse('2026-12-19T02:00:00Z'); // 10:00 in Taipei
  const r = parseRange(new URLSearchParams('range=7d'), now);
  assert.deepEqual([r.from, r.to, r.prev.from, r.prev.to], ['2026-12-13', '2026-12-19', '2026-12-06', '2026-12-12']);
  const t = parseRange(new URLSearchParams('range=today'), Date.parse('2026-12-18T17:00:00Z'));
  assert.deepEqual([t.from, t.to, t.prev.label], ['2026-12-19', '2026-12-19', 'yesterday']);
  const c = parseRange(new URLSearchParams('range=custom&from=2026-12-18&to=2026-12-14'), now);
  assert.deepEqual([c.from, c.to, c.len], ['2026-12-14', '2026-12-18', 5]);
  assert.equal(parseRange(new URLSearchParams('range=all'), now).prev, null);
  assert.equal(parseRange(new URLSearchParams('range=custom&from=bad'), now).from, '2026-12-13');
});

test('referrers are grouped into channels and our own tools are left out', () => {
  assert.deepEqual(classify('instagram.com'), { channel: 'Social', source: 'Instagram' });
  assert.deepEqual(classify('com.google.android.gm'), { channel: 'Email', source: 'Gmail' });
  assert.deepEqual(classify('com.google.android.googlequicksearchbox'), { channel: 'Search', source: 'Google app' });
  assert.deepEqual(classify('baidu.com'), { channel: 'Search', source: 'Baidu' });
  assert.equal(classify('admin.cmh.corp.stripe.com').channel, 'Excluded (us)');
  assert.equal(classify('', '', '').channel, 'Direct / app / unknown');
  assert.deepEqual(classify('', 'instagram', 'bio'), { channel: 'Social', source: 'Instagram (tagged)' });
  assert.equal(classify('', 'newsletter', '').channel, 'Email');
  assert.equal(classify('someblog.net').channel, 'Referral');
});

test('orders map to the same product keys as clicks, and to their chart', () => {
  assert.equal(orderKey({ design_code: '4-56-33-43', product: 'mug' }), 'chart-mug');
  assert.equal(orderKey({ design_code: 'fixed:twelve', product: 'tote' }), 'twelve-tote');
  assert.equal(orderKey({ design_code: 'fixed:animal-tiger', product: 'tee' }), 'zodiac-tee');
  assert.equal(orderKey({ design_code: 'fixed:paper-dragon', product: 'hoodie' }), 'paper-dragon-hoodie');
  assert.equal(orderKey({ design_code: 'fixed:paperanimal-goat', product: 'tee' }), 'paper-animal-tee');
  assert.equal(orderKey({ design_code: 'fixed:paper-lionhead', product: 'hoodie' }), 'paper-lion-head-hoodie');
  assert.equal(orderKey({ design_code: 'fixed:paperanimal-ox', product: 'crew' }), 'paper-animal-crewneck');
  assert.equal(orderKey({ design_code: 'p4-56-33-43', product: 'mug' }), 'chart-mug');
  assert.equal(orderKey({ design_code: 'ps1s', product: 'tee' }), 'saying-tee');
  assert.equal(orderKey({ design_code: 'card:4-56-33-43', product: 'tarot-poster' }), 'card-poster');
  assert.deepEqual(orderChart({ design_code: '4-56-33-43' }), { animal: 'dragon', dm: '丁' });
  assert.deepEqual(orderChart({ design_code: 'fixed:twelve' }), {});
});

test('/api/hit stores only kind, path, product and referring host', async () => {
  const { default: worker } = await import('../src/index.js');
  const DB = fakeDb();
  const env = { DB: { prepare: (sql) => ({ bind: (...a) => ({ run: async () => DB.raw.prepare(sql).run(...a) }) }) } };
  const waits = [];
  const ctx = { waitUntil: (p) => waits.push(p) };
  const post = (body) => worker.fetch(new Request('https://x/api/hit', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }), env, ctx);
  assert.equal((await post({ kind: 'view', path: '/shop/zodiac-tee', entry: 1, ref: 'Instagram.com' })).status, 204);
  await post({ kind: 'view', path: '/reading?date=1990-01-01' }); // query string: refused
  await post({ kind: 'hack', path: '/' });
  await post({ kind: 'buy', path: '/reading', label: 'chart-tee', tab: 'abcdefabcdef', animal: 'goat', dm: '丁' });
  await post({ kind: 'open', path: '/reading', label: 'chart-tee', tab: 'not a tab', animal: 'cat', dm: 'x', src: 'evil' });
  await Promise.all(waits);
  const rows = DB.raw.prepare('SELECT kind, path, label, entry, ref FROM events ORDER BY id').all().map((r) => ({ ...r }));
  assert.deepEqual(rows, [
    { kind: 'view', path: '/shop/zodiac-tee', label: null, entry: 1, ref: 'instagram.com' },
    { kind: 'buy', path: '/reading', label: 'chart-tee', entry: 0, ref: null },
    { kind: 'open', path: '/reading', label: 'chart-tee', entry: 0, ref: null },
  ]);
  const extra = DB.raw.prepare('SELECT tab, animal, dm, src FROM events WHERE kind IN (\'buy\', \'open\') ORDER BY id').all().map((r) => ({ ...r }));
  assert.deepEqual(extra, [{ tab: 'abcdefabcdef', animal: 'goat', dm: '丁', src: null }, { tab: null, animal: null, dm: null, src: null }]);
});
