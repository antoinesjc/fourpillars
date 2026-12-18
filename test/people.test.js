import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import { computeChart } from '../src/bazi.js';
import { favourable, strength } from '../src/lucky.js';
import { compareCharts, animalScore } from '../src/compat.js';
import { accountRoutes, sha256 } from '../src/account.js';
import { inviteEmail } from '../src/people.js';
import { designCode } from '../src/design/layout.js';

function fakeDb() {
  const db = new DatabaseSync(':memory:');
  for (const f of readdirSync('migrations').sort()) db.exec(readFileSync(`migrations/${f}`, 'utf8'));
  const stmt = (sql, args = []) => ({
    bind: (...a) => stmt(sql, a),
    first: async () => db.prepare(sql).get(...args) ?? null,
    all: async () => ({ results: db.prepare(sql).all(...args) }),
    run: async () => { const r = db.prepare(sql).run(...args); return { meta: { changes: r.changes } }; },
  });
  return { raw: db, prepare: (sql) => stmt(sql), batch: async (list) => { for (const x of list) await x.run(); } };
}

test('favourable element: weak Metal in summer is helped by Earth and Metal', () => {
  const c = computeChart({ date: '1994-06-14', time: '09:30', timeZone: 'Asia/Taipei' });
  assert.deepEqual(strength(c), { support: 4, total: 9, strong: false });
  const f = favourable(c);
  assert.equal(f.primary, 'earth');
  assert.equal(f.secondary, 'metal');
  assert.equal(f.avoid, 'fire');
  assert.deepEqual(f.numbers.map((n) => n.n), [5, 0, 4, 9]);
  assert.deepEqual(f.directions, { earth: ['NE', 'SW', 'C'], metal: ['W', 'NW'] });
  assert.equal(f.colours.length, 6);
});

test('favourable element: a strong Day Master is helped by its outlets', () => {
  // Yang Earth in an Ox month with five Earth and three Fire: strong, so Metal (output) and Water (wealth).
  const c = computeChart({ date: '1990-02-02', time: '08:00', timeZone: 'Asia/Taipei' });
  assert.equal(strength(c).strong, true);
  const f = favourable(c);
  assert.deepEqual([f.primary, f.secondary, f.avoid], ['metal', 'water', 'fire']);
  assert.match(f.why, /born in an Ox month/);
});

test('compare: animal score matches the /compatibility pages, full score in range', () => {
  assert.equal(animalScore(10, 11), 56); // dog-pig
  assert.equal(animalScore(0, 6), 26); // rat-horse
  assert.equal(animalScore(0, 1), 94); // rat-ox
  const me = computeChart({ date: '1994-06-14', time: '09:30', timeZone: 'Asia/Taipei' });
  const lea = computeChart({ date: '1995-03-02', time: '14:00', timeZone: 'Asia/Taipei' });
  const r = compareCharts({ name: 'A', chart: me }, { name: 'B', chart: lea });
  assert.equal(r.dayMasters.title, 'A feeds B');
  assert.equal(r.animals.slug, 'dog-pig');
  assert.ok(r.score >= 25 && r.score <= 98);
});

test('invite email says what is shared and that there are no reminders', () => {
  const e = inviteEmail({ site: 'https://fourpillarsastro.com', from: 'Mei <x>', url: 'https://fourpillarsastro.com/account?invite=abc' });
  assert.equal(e.subject, 'Mei <x> invited you to compare charts');
  assert.match(e.html, /Mei &lt;x&gt;/);
  assert.match(e.html, /never your birth date, time or place/);
  assert.match(e.text, /won't send another one/);
});

test('my people: add, cap, invites (3 a month), accept, mutual, remove, delete', async () => {
  const DB = fakeDb();
  const env = { DB, SITE_URL: 'https://fourpillarsastro.com', RESEND_API_KEY: 'x', EMAIL_FROM: 'a@b.co' };
  const sent = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (_u, init) => { sent.push(JSON.parse(init.body)); return new Response('{"id":"1"}'); };
  const ins = DB.raw.prepare(`INSERT INTO accounts (email, email_token, name, birth_date, birth_time, birth_tz) VALUES (?, 'x', ?, ?, ?, 'Asia/Taipei')`);
  ins.run('a@x.co', 'Ann', '1994-06-14', '09:30');
  ins.run('b@x.co', 'Ben', '1995-03-02', '14:00');
  const sess = DB.raw.prepare("INSERT INTO sessions (id_hash, account_id, expires_at) VALUES (?, ?, datetime('now', '+1 day'))");
  sess.run(await sha256('a'.repeat(64)), 1);
  sess.run(await sha256('b'.repeat(64)), 2);
  const call = (who, path, body) => {
    const req = new Request(`https://fourpillarsastro.com/api/account/${path}`, body === undefined
      ? { headers: { cookie: `fp_session=${who.repeat(64)}` } }
      : { method: 'POST', headers: { 'content-type': 'application/json', cookie: `fp_session=${who.repeat(64)}`, origin: 'https://fourpillarsastro.com' }, body: JSON.stringify(body) });
    return accountRoutes(req, env, { waitUntil() {} }, new URL(req.url));
  };
  const me = async (who) => (await call(who, 'me')).json();
  try {
    // typed-in person
    let r = await call('a', 'people', { name: 'Kid', relation: 'son', date: '2022-08-19', time: '06:10' });
    assert.equal(r.status, 200);
    let d = await me('a');
    assert.equal(d.people.length, 2);
    assert.equal(d.people[1].chart.pillars.day, '甲辰');
    // gifts: the design code the merch is made from, same as designCode(pillars)
    assert.equal(d.people[1].chart.code, designCode(computeChart({ date: '2022-08-19', time: '06:10', timeZone: d.people[1].birth.tz, longitude: null }).pillars));
    assert.equal(d.lucky.primary, 'earth');
    assert.equal((await call('a', 'people', { name: '', date: '2000-01-01' })).status, 400);
    r = await call('a', 'compare?a=me&b=p1');
    assert.equal((await r.json()).result.a, 'Ann');

    // invite: one email, not visible until accepted
    r = await call('a', 'invite', { email: 'B@x.co', name: 'Benny', relation: 'partner' });
    assert.equal(r.status, 200);
    assert.equal(sent.length, 1);
    assert.equal(sent[0].to[0], 'b@x.co');
    const token = sent[0].text.match(/invite=([a-f0-9]{48})/)[1];
    assert.equal((await call('a', 'invite', { email: 'b@x.co' })).status, 400); // already invited
    assert.equal((await call('a', 'invite', { email: 'a@x.co' })).status, 400); // self
    d = await me('a');
    assert.equal(d.people.find((x) => x.kind === 'pending').chart, null);
    // Ben sees it on his account page too (sent to his email), and via the public preview
    d = await me('b');
    assert.equal(d.invites.length, 1);
    assert.equal(d.invites[0].from, 'Ann');
    assert.deepEqual(await (await accountRoutes(new Request(`https://fourpillarsastro.com/api/account/invite?token=${token}`), env, {}, new URL(`https://fourpillarsastro.com/api/account/invite?token=${token}`))).json(), { valid: true, from: 'Ann', relation: 'partner' });
    assert.equal((await call('a', 'invite/accept', { token })).status, 400); // can't accept your own
    r = await call('b', 'invite/accept', { token, relation: 'partner' });
    assert.equal(r.status, 200);
    d = await me('a');
    const linked = d.people.find((x) => x.kind === 'linked');
    assert.equal(linked.name, 'Benny');
    assert.equal(linked.chart.pillars.day, '壬辰');
    assert.match(linked.chart.code, /^\d+-\d+-\d+-(\d+|x)$/);
    assert.equal(linked.birth, undefined); // no birth details for linked accounts
    assert.ok(!JSON.stringify(linked).includes('1995'));
    d = await me('b');
    assert.equal(d.people.find((x) => x.kind === 'linked').name, 'Ann');
    assert.equal(d.invites.length, 0);
    r = await call('b', `compare?a=me&b=${d.people[1].id}`);
    assert.equal((await r.json()).result.b, 'Ann');
    assert.equal((await call('b', 'invite/accept', { token })).status, 400); // answered already

    // 3 invites a month
    assert.equal((await call('a', 'invite', { email: 'c@x.co' })).status, 200);
    assert.equal((await call('a', 'invite', { email: 'd@x.co' })).status, 200);
    r = await call('a', 'invite', { email: 'e@x.co' });
    assert.equal(r.status, 429);
    assert.equal(sent.length, 3);
    assert.equal((await me('a')).peopleLimits.invitesLeft, 0);

    // Ben removes the link: both boards drop it
    await call('b', 'people/remove', { id: `l${linked.id.slice(1)}` });
    assert.equal((await me('a')).people.filter((x) => x.kind === 'linked').length, 0);
    assert.equal((await me('b')).people.length, 1);

    // board cap: 20 people
    for (let i = 0; i < 17; i++) await call('a', 'people', { name: `P${i}`, date: '2000-01-01' });
    d = await me('a');
    assert.equal(d.people.length - 1, 20); // 18 typed + 2 pending invites
    assert.equal((await call('a', 'people', { name: 'One more', date: '2000-01-01' })).status, 400);

    // deleting the account deletes its people and links
    await call('a', 'delete', {});
    assert.equal(DB.raw.prepare('SELECT COUNT(*) AS n FROM people').get().n, 0);
    assert.equal(DB.raw.prepare('SELECT COUNT(*) AS n FROM links').get().n, 0);
  } finally {
    globalThis.fetch = realFetch;
  }
});
