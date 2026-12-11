import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeChart } from '../src/bazi.js';
import { buildReading } from '../src/reading.js';
import { recommendMerch } from '../src/merch.js';
import { branchRelation } from '../src/content.js';

test('every Day Master and animal produces a complete reading and merch list', () => {
  const seenDm = new Set();
  const seenAnimal = new Set();
  // 60 consecutive days cover all ten stems; 12 consecutive years cover all animals.
  for (let i = 0; i < 12; i++) {
    for (let day = 1; day <= 10; day++) {
      const date = `${1990 + i}-06-${String(day).padStart(2, '0')}`;
      for (const time of [null, '10:15']) {
        const chart = computeChart({ date, time });
        const r = buildReading(chart);
        assert.ok(r.dayMaster.essence && r.animal.text && r.yearAhead.text && r.elements.weak.length);
        const merch = recommendMerch(chart);
        assert.equal(merch.length, 5);
        for (const m of merch) assert.ok(m.id && m.title && m.why && m.kind && m.art.glyph);
        seenDm.add(chart.dayMaster.stem);
        seenAnimal.add(chart.animal);
      }
    }
  }
  assert.equal(seenDm.size, 10);
  assert.equal(seenAnimal.size, 12);
});

test('2027 Goat relationships', () => {
  assert.equal(branchRelation('未', '未'), 'same');
  assert.equal(branchRelation('午', '未'), 'harmony');
  assert.equal(branchRelation('卯', '未'), 'trine');
  assert.equal(branchRelation('丑', '未'), 'clash');
  assert.equal(branchRelation('子', '未'), 'harm');
  assert.equal(branchRelation('寅', '未'), 'neutral');
});

test('Ox and Goat-year people are offered red socks for 2027', () => {
  const ox = computeChart({ date: '1985-06-01' });
  assert.equal(ox.animal, 'ox');
  assert.ok(recommendMerch(ox).some((m) => m.id === 'benming-socks'));
});
