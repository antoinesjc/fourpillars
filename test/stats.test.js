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
  const env = { DB, STATS_KEY: 'k'.repeat(24) };

  assert.equal((await stats(new URL('https://x/stats'), env)).status, 404);
  assert.equal((await stats(new URL('https://x/stats?key=wrong'), env)).status, 404);
  assert.equal((await stats(new URL('https://x/stats'), { DB })).status, 404);

  const res = await stats(new URL(`https://x/stats?key=${'k'.repeat(24)}`), env);
  assert.equal(res.status, 200);
  const html = await res.text();
  const tile = (label) => Number(html.match(new RegExp(`<b>([^<]*)</b><span>${label}`))[1]);
  assert.equal(tile('today'), 1);
  assert.equal(tile('last 7 days'), 2);
  assert.equal(tile('last 30 days'), 2);
  assert.equal(tile('all time'), 3);
  assert.equal(tile('readings incl. recalculations'), 4);
  assert.match(html, /Yin Fire/);
  assert.match(html, /noindex/);
});
