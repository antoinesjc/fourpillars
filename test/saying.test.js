import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SAYINGS, sayingFor } from '../src/saying.js';
import { strength } from '../src/lucky.js';
import { computeChart } from '../src/bazi.js';
import { buildReading } from '../src/reading.js';

test('every Day Master has a strong and a gentle saying, all different', () => {
  assert.deepEqual(Object.keys(SAYINGS), [...'甲乙丙丁戊己庚辛壬癸']);
  const all = Object.values(SAYINGS).flatMap((s) => [s.strong, s.gentle]);
  assert.equal(new Set(all.map((s) => s.zh.join(''))).size, 20);
  for (const s of all) {
    for (const k of ['py', 'en', 'from', 'why', 'carry']) assert.ok(s[k], `${s.zh}: ${k}`);
    // one pinyin syllable per character
    const syllables = s.py.normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[ ,]+/).length;
    assert.equal(syllables, s.zh.join('').length, s.zh.join(''));
  }
});

test('the saying follows the Day Master and its strength, and is stable', () => {
  const seen = new Set();
  for (let i = 0; i < 400; i++) {
    const date = new Date(Date.UTC(1990, 0, 1 + i * 3)).toISOString().slice(0, 10);
    const chart = computeChart({ date, time: '08:30', timeZone: 'Asia/Taipei' });
    const s = sayingFor(chart);
    assert.equal(s.stem, chart.dayMaster.stem);
    assert.equal(s.strong, strength(chart).strong);
    assert.deepEqual(sayingFor(chart), s);
    seen.add(s.en);
  }
  assert.equal(seen.size, 20);
});

test('the free reading never contains the saying', () => {
  const chart = computeChart({ date: '1994-06-21', time: '08:30', timeZone: 'Asia/Taipei' });
  const out = JSON.stringify(buildReading(chart));
  assert.ok(!out.includes(sayingFor(chart).zh[0]));
  assert.ok(!('saying' in buildReading(chart)));
});

test('the brush font covers every character of the sayings', () => {
  const css = readFileSync('public/css/brush.css', 'utf8');
  const has = new Set([...css.matchAll(/U\+([0-9A-F]+)/g)].map((m) => String.fromCodePoint(parseInt(m[1], 16))));
  for (const s of Object.values(SAYINGS)) for (const c of [...s.strong.zh, ...s.gentle.zh].join('')) assert.ok(has.has(c), c);
});
