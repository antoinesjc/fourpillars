import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import { stats, keyMatches } from '../src/stats.js';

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

test('/stats is hidden without the key and counts people, not recalculations', async () => {
  const DB = fakeDb();
  const ins = DB.raw.prepare("INSERT INTO readings (animal, day_master, has_time, has_place, repeat, created_at) VALUES (?, ?, 1, 1, ?, datetime('now', ?))");
  ins.run('goat', '丁', 0, '-1 minutes');
  ins.run('goat', '丁', 1, '-1 minutes'); // recalculation in the same tab
  ins.run('dragon', '甲', 0, '-3 days');
  ins.run('dog', '庚', null, '-40 days'); // logged before repeats were told apart
  const ev = DB.raw.prepare("INSERT INTO events (kind, path, label, entry, ref, created_at) VALUES (?, ?, ?, ?, ?, datetime('now', '-1 minutes'))");
  ev.run('view', '/', null, 1, 'instagram.com');
  ev.run('view', '/reading', null, 0, null);
  ev.run('view', '/shop/zodiac-tee', null, 0, null);
  ev.run('view', '/', null, 1, null);
  ev.run('pick', '/reading', 'chart-mug', 0, null);
  ev.run('buy', '/shop/zodiac-tee', 'zodiac-tee', 0, null);
  const sub = DB.raw.prepare("INSERT INTO subscribers (email, source, consent_at, unsubscribe_token, unsubscribed_at) VALUES (?, ?, datetime('now'), 't', ?)");
  sub.run('a@x.com', 'import', null);
  sub.run('b@x.com', 'import-nosub', null);
  sub.run('c@x.com', 'reading', null);
  sub.run('d@x.com', 'waitlist', '2026-12-01');
  sub.run('delivered@resend.dev', 'waitlist', null);
  const acc = DB.raw.prepare("INSERT INTO accounts (email, email_token, created_at) VALUES (?, 'x', datetime('now', ?))");
  acc.run('inviter@x.co', '-10 days');
  acc.run('friend@x.co', '-1 minutes'); // joined after the invite
  const link = DB.raw.prepare("INSERT INTO links (inviter_id, invitee_id, email, token_hash, status, expires_at, created_at) VALUES (1, ?, ?, ?, ?, datetime('now', ?), datetime('now', ?))");
  link.run(2, 'friend@x.co', 'h1', 'accepted', '+29 days', '-1 hours');
  link.run(null, 'b@x.co', 'h2', 'pending', '+25 days', '-5 days');
  link.run(null, 'c@x.co', 'h3', 'declined', '+20 days', '-10 days');
  DB.raw.prepare("INSERT INTO people (account_id, name, birth_date) VALUES (1, 'Kid', '2020-01-01')").run();
  const env = { DB, STATS_KEY: 'k'.repeat(24) };

  assert.equal((await stats(new URL('https://x/stats'), env)).status, 404);
  assert.equal((await stats(new URL('https://x/stats?key=wrong'), env)).status, 404);
  assert.equal((await stats(new URL('https://x/stats'), { DB })).status, 404);

  const res = await stats(new URL(`https://x/stats?key=${'k'.repeat(24)}`), env);
  assert.equal(res.status, 200);
  const html = await res.text();
  const chartsHtml = html.slice(html.indexOf('<h2>Free charts'));
  const tile = (label, part = chartsHtml) => Number(part.match(new RegExp(`<b>([^<]*)</b><span>${label}`))[1]);
  assert.equal(tile('today'), 1);
  assert.equal(tile('last 7 days'), 2);
  assert.equal(tile('last 30 days'), 2);
  assert.equal(tile('all time'), 3);
  assert.equal(tile('today', html), 2, 'two visits started today');
  assert.equal(tile('pages viewed, 30 days', html), 4);
  assert.match(html, /instagram\.com/);
  assert.match(html, /<td>Zodiac tee<\/td><td class="n">1<\/td><td class="n">–<\/td><td class="n">1<\/td>/);
  assert.match(html, /<td>Your chart: mug<\/td><td class="n">–<\/td><td class="n">1<\/td>/);
  assert.equal(tile('on the list', html), 3);
  assert.equal(tile('from the waiting list', html), 2);
  assert.equal(tile('signed up on the site', html), 1);
  assert.equal(tile('unsubscribed', html), 1);
  assert.match(html, /<svg viewBox/);
  assert.equal(tile('readings incl. recalculations'), 4);
  assert.match(html, /Yin Fire/);
  assert.match(html, /noindex/);
  const inv = html.slice(html.indexOf('<h2>Invites'));
  assert.equal(tile('last 7 days', inv), 2);
  assert.equal(tile('all time', inv), 3);
  assert.equal(tile('accepted', inv), 1);
  assert.equal(tile('waiting for an answer', inv), 1);
  assert.equal(tile('new accounts from invites', inv), 1);
  assert.equal(tile('charts typed in for family and friends', inv), 1);
  assert.match(inv, /<b>50%<\/b><span>accept rate/);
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
  await post({ kind: 'buy', path: '/reading', label: 'chart-tee' });
  await Promise.all(waits);
  const rows = DB.raw.prepare('SELECT kind, path, label, entry, ref FROM events ORDER BY id').all().map((r) => ({ ...r }));
  assert.deepEqual(rows, [
    { kind: 'view', path: '/shop/zodiac-tee', label: null, entry: 1, ref: 'instagram.com' },
    { kind: 'buy', path: '/reading', label: 'chart-tee', entry: 0, ref: null },
  ]);
});
