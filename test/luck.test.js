import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import { computeChart } from '../src/bazi.js';
import { luckPillars, luckPreview, yearPillar } from '../src/luck.js';
import { deepDive, chartLinks } from '../src/compat-deep.js';
import { accountRoutes, sha256 } from '../src/account.js';

const NOW = new Date('2026-12-18T12:00:00Z');
const ann = computeChart({ date: '1994-06-14', time: '09:30', timeZone: 'Asia/Taipei' }); // 甲戌 year (yang)
const lea = computeChart({ date: '1995-11-20', time: '09:30', timeZone: 'Europe/Paris' });

test('year pillars', () => {
  assert.equal(yearPillar(2026), '丙午');
  assert.equal(yearPillar(2027), '丁未');
  assert.equal(yearPillar(1984), '甲子');
});

test('luck pillars: yang year runs forward when born male, backward when born female', () => {
  const m = luckPillars(ann, 'm', NOW);
  assert.equal(m.forward, true);
  assert.equal(m.decades.length, 9);
  assert.equal(m.decades[0].pillar, '辛未'); // month 庚午 + 1
  assert.equal(m.decades[0].from, 2002);
  assert.equal(m.current.pillar, '癸酉');
  assert.equal(m.current.title, 'Create and enjoy');
  assert.equal(m.years.length, 10);
  assert.equal(m.years.find((y) => y.now).year, 2026);
  for (const d of m.decades) assert.ok(d.tone >= 1 && d.tone <= 4);
  const f = luckPillars(ann, 'f', NOW);
  assert.equal(f.forward, false);
  assert.equal(f.decades[0].pillar, '己巳'); // month 庚午 - 1
});

test('luck preview for free accounts has no readings', () => {
  const p = luckPreview(ann, 'm', NOW);
  assert.equal(p.decades.length, 9);
  assert.equal(p.current.title, 'Create and enjoy');
  const s = JSON.stringify(p);
  assert.ok(!s.includes('"text"') && !s.includes('"tone"') && !s.includes('"years"'));
});

test('deep dive: links, roles, five areas, neutral for any pair', () => {
  const links = chartLinks(ann, lea);
  assert.ok(links.some((l) => l.kind === 'stemCombo' && l.a === 'month' && l.b === 'day')); // 庚 乙
  const r = deepDive({ name: 'Ann', chart: ann, sex: 'f' }, { name: 'Lea', chart: lea, sex: 'f' }, NOW);
  assert.equal(r.areas.length, 5);
  for (const a of r.areas) assert.ok(a.score >= 1 && a.score <= 5);
  assert.equal(r.roles.ab.tenGod, '偏財');
  assert.equal(r.roles.ba.tenGod, '七殺');
  assert.ok(r.timing && r.timing.a.length === 9);
  // Same scores whatever the sexes (they only move the luck timeline).
  const r2 = deepDive({ name: 'Ann', chart: ann, sex: 'm' }, { name: 'Lea', chart: lea, sex: 'm' }, NOW);
  assert.deepEqual(r.areas.slice(0, 4).map((a) => a.score), r2.areas.slice(0, 4).map((a) => a.score));
  assert.ok(!/husband|wife|\bman\b|\bwoman\b|spouse star/i.test(JSON.stringify(r)));
  // No sex given: no timing section, four areas.
  assert.equal(deepDive({ name: 'A', chart: ann }, { name: 'B', chart: lea }, NOW).areas.length, 4);
});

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

test('account: sex at birth unlocks luck pillars; full for members, preview for free; deep dive for members only', async () => {
  const DB = fakeDb();
  const env = { DB, SITE_URL: 'https://fourpillarsastro.com' };
  DB.raw.prepare(`INSERT INTO accounts (email, email_token, name, birth_date, birth_time, birth_tz) VALUES ('a@x.co', 'x', 'Ann', '1994-06-14', '09:30', 'Asia/Taipei')`).run();
  DB.raw.prepare("INSERT INTO sessions (id_hash, account_id, expires_at) VALUES (?, 1, datetime('now', '+1 day'))").run(await sha256('a'.repeat(64)));
  const call = (path, body) => {
    const req = new Request(`https://fourpillarsastro.com/api/account/${path}`, body === undefined
      ? { headers: { cookie: `fp_session=${'a'.repeat(64)}` } }
      : { method: 'POST', headers: { 'content-type': 'application/json', cookie: `fp_session=${'a'.repeat(64)}`, origin: 'https://fourpillarsastro.com' }, body: JSON.stringify(body) });
    return accountRoutes(req, env, { waitUntil() {} }, new URL(req.url));
  };
  const me = async () => (await call('me')).json();
  let d = await me();
  assert.equal(d.luck, null); // not asked yet
  await call('update', { sex: 'x' }); // ignored
  assert.equal((await me()).luck, null);
  await call('update', { sex: 'm' });
  d = await me();
  assert.equal(d.luck.preview, true);
  assert.equal(d.luck.decades.length, 9);
  assert.equal(d.luck.years, undefined);

  await call('people', { name: 'Kai', relation: 'partner', date: '1995-11-20', time: '09:30', sex: 'm' });
  d = await me();
  assert.equal(d.people[1].sex, 'm');
  let r = await (await call('compare?a=me&b=p1')).json();
  assert.equal(r.result.deep, undefined);

  DB.raw.prepare("UPDATE accounts SET plan = 'lifetime', member_status = 'comp' WHERE id = 1").run();
  d = await me();
  assert.equal(d.luck.preview, undefined);
  assert.equal(d.luck.years.length, 10);
  r = await (await call('compare?a=me&b=p1')).json();
  assert.equal(r.result.deep.areas.length, 5);
  assert.deepEqual(r.result.deep.timingMissing, []);
  await call('people/update', { id: 'p1', name: 'Kai', relation: 'partner', date: '1995-11-20', time: '09:30' });
  r = await (await call('compare?a=me&b=p1')).json();
  assert.equal(r.result.deep.timing, null);
  assert.equal(r.result.deep.timingMissing[0].name, 'Kai');
});

test('luck pillars read by life stage: school as a child, no career talk at 76', () => {
  const L = luckPillars(ann, 'm', NOW);
  const byAge = (a) => L.decades.find((d) => d.age === a);
  assert.equal(byAge(8).stage, 'child');
  assert.equal(byAge(28).stage, 'adult');
  assert.equal(byAge(78).stage, 'elder');
  for (const d of L.decades.filter((x) => x.age >= 60)) {
    assert.ok(!/career|work/i.test(d.text + d.moves.map((m) => m.text).join(' ')), `${d.age}: ${d.text}`);
  }
  for (const d of L.decades.filter((x) => x.age < 13)) {
    assert.ok(!/career|partner|marri/i.test(d.text + d.moves.map((m) => m.text).join(' ')), `${d.age}: ${d.text}`);
  }
});
