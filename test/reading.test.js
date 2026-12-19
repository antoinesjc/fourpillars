import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeChart } from '../src/bazi.js';
import { buildReading } from '../src/reading.js';
import { designCode, parseCode } from '../src/design/layout.js';
import { branchRelation } from '../src/content.js';

test('every Day Master and animal produces a complete reading and a collection design', () => {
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
        const design = parseCode(designCode(chart.pillars));
        assert.equal(design.animal, chart.animal);
        assert.equal(design.columns.length, time ? 4 : 3);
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

test('life-area cards: seven plain cards for every Day Master, with no hour too', async () => {
  const { families } = await import('../src/life.js');
  for (let day = 1; day <= 10; day++) {
    for (const time of [null, '03:30']) {
      const chart = computeChart({ date: `1988-11-${String(day).padStart(2, '0')}`, time });
      const cards = buildReading(chart).lifeAreas;
      assert.deepEqual(cards.map((c) => c.key), ['career', 'money', 'love', 'friends', 'learning', 'creativity', 'energy']);
      for (const c of cards) assert.ok(c.title && c.head && c.body && c.tip && c.why && c.term && c.element, c.key);
      const fam = families(chart.dayMaster.element);
      assert.equal(new Set(Object.values(fam)).size, 5);
    }
  }
});
